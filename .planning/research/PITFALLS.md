# Pitfalls Research

**Domain:** Security hardening for Express.js + Prisma + JWT credit-based API system
**Researched:** 2026-02-22
**Confidence:** HIGH (based on codebase audit + OWASP + Prisma docs + community patterns)

## Critical Pitfalls

### Pitfall 1: Credit Deduction Race Condition (TOCTOU)

**What goes wrong:**
The current `deductCredits()` in `services/credits/creditService.js` performs a classic Time-Of-Check-Time-Of-Use (TOCTOU) race condition. It reads the balance with `getOrCreateBalance()`, checks sufficiency, then does a separate `prisma.creditBalance.update()` with `{ increment }` / `{ decrement }`. If two concurrent requests arrive (e.g., user rapidly clicks "Analyze" twice), both read the same balance, both pass the check, and both deduct -- potentially driving the balance negative.

The `creditDeductionMiddleware` compounds this: it checks credits in middleware, then deducts later when `res.json()` fires. The gap between check and deduction can be hundreds of milliseconds during which another request sneaks through.

Confirmed by codebase audit: zero `$transaction` calls exist anywhere in `services/credits/creditService.js`.

**Why it happens:**
Prisma's `update({ increment })` is atomic at the database level, but the check-then-act pattern across separate queries is not. Developers assume that because Node.js is single-threaded, concurrent database operations cannot interleave -- but they absolutely can when `await` yields to the event loop between the read and the write.

**How to avoid:**
Use Prisma interactive transactions with `$transaction` and serializable isolation, or use raw SQL `SELECT ... FOR UPDATE` within an interactive transaction to acquire a row-level lock before checking and deducting:

```javascript
await prisma.$transaction(async (tx) => {
  // Lock the row
  const [balance] = await tx.$queryRaw`
    SELECT * FROM credit_balances
    WHERE user_id = ${userId}
    FOR UPDATE
  `;

  const available = (balance.free_credits - balance.free_used) + balance.balance;
  if (available < amount) throw new CreditError('INSUFFICIENT_CREDITS', '...');

  await tx.creditBalance.update({
    where: { id: balance.id },
    data: { /* deductions */ }
  });

  await tx.creditTransaction.create({ data: { /* ... */ } });
});
```

Additionally, add a database-level `CHECK` constraint on the `balance` column (`balance >= 0`) as a safety net so the database rejects any update that would go negative.

**Warning signs:**
- `CreditTransaction` records showing negative `balanceAfter` values
- Total deductions exceeding what the user ever had
- No `$transaction` calls in `creditService.js` (currently zero -- confirmed by grep)

**Phase to address:**
Phase 1: Credit System Tamper-Proofing -- this must be the first hardening target because the existing system is actively exploitable.

---

### Pitfall 2: Credit Check and Deduction Are Decoupled (Middleware vs. Response Interception)

**What goes wrong:**
The `creditDeductionMiddleware` checks credits in the middleware phase, stores the cost on `req.creditCost`, then monkey-patches `res.json()` to intercept the response and deduct credits on success. This pattern has multiple failure modes:
1. **Race window:** Hundreds of milliseconds between check and deduction.
2. **Silent failure:** The deduction uses `.catch(() => {})` to swallow errors, meaning failed deductions are silently ignored -- the user gets the analysis for free.
3. **Response patching fragility:** If the route handler uses `res.send()`, `res.end()`, or streaming instead of `res.json()`, no deduction occurs.
4. **Double-deduction risk:** If middleware is applied twice on a route (misconfiguration), the check passes twice and the response interceptor deducts twice.

**Why it happens:**
The pattern tries to be clever -- only charge on success. But the separation between the check (middleware) and the deduction (response interception) creates a fragile, hard-to-reason-about flow.

**How to avoid:**
Move to an atomic check-and-reserve pattern: reserve credits in a single transaction at the start (mark them as "pending"), then confirm or rollback based on operation success. This eliminates the race window and removes the need for response monkey-patching.

```
1. BEGIN TRANSACTION
2. SELECT balance FOR UPDATE
3. Deduct and mark transaction as "pending"
4. COMMIT
5. Do the work
6. If work fails: create refund transaction
7. If work succeeds: update transaction status to "confirmed"
```

**Warning signs:**
- `deductCreditsOnSuccess` has a `.catch(() => {})` that swallows all errors
- `res.json` is overridden in middleware (fragile monkey-patching)
- No "pending" state in `CreditTransaction` types
- Route handlers using `res.send()` instead of `res.json()` bypass deduction entirely

**Phase to address:**
Phase 1: Credit System Tamper-Proofing -- must be redesigned alongside the race condition fix.

---

### Pitfall 3: Missing `cookieParser()` Middleware (Pre-existing Bug)

**What goes wrong:**
The server imports `cookieParser` on line 9 of `api/server.js` but never calls `app.use(cookieParser())`. This means `req.cookies` is always `undefined`. The auth middleware (`auth.js` line 108) checks `req.cookies.accessToken` and the refresh route (`auth.js` line 132) checks `req.cookies?.refreshToken` -- both silently fail. Cookie-based authentication, the primary auth mechanism for the web UI (httpOnly cookies set on login), is broken unless the frontend sends tokens via `Authorization` headers instead.

**Why it happens:**
The middleware was imported during initial development but the `app.use()` line was either accidentally deleted or never added. Since the frontend may fall back to `Authorization` headers or body-based refresh tokens, this could go unnoticed in development.

**How to avoid:**
Add `app.use(cookieParser())` before any route handlers in `server.js`. Add an integration test that verifies cookie-based auth actually works end-to-end. This is a single-line fix that must happen before any security hardening work.

**Warning signs:**
- Cookie-based silent token refresh failing on the frontend
- Users getting logged out after 15-minute access token expiry
- `req.cookies` being `undefined` in auth middleware

**Phase to address:**
Pre-hardening bugfix -- fix before Phase 1 begins, as it affects the auth foundation everything else builds on.

---

### Pitfall 4: Rate Limiting Only by IP, Trivially Bypassed

**What goes wrong:**
All current rate limiters in `server.js` use `express-rate-limit`'s default `keyGenerator` which is `req.ip`. This means:
1. Users behind the same NAT/corporate proxy share a rate limit (innocent users blocked).
2. An attacker with multiple IPs (VPN, proxy rotation, cloud instances) trivially bypasses all limits.
3. Authenticated users with API keys are rate-limited by IP, not by their account/key -- a user with two IPs gets double the rate limit.
4. The `apiKeyRateLimit` middleware in `auth.js` is a no-op stub (literally just calls `next()` with a TODO comment).
5. All rate limit counters are stored in-memory and reset on server restart.

**Why it happens:**
IP-based rate limiting is the default and simplest to implement. Per-user or per-key rate limiting requires a custom `keyGenerator` that inspects auth state, which adds complexity. The `apiKeyRateLimit` stub was left as a placeholder during initial implementation.

**How to avoid:**
Implement layered rate limiting:
- **Unauthenticated:** Keep IP-based as the primary key, but use sliding window (not fixed window) to prevent boundary exploitation.
- **Authenticated (JWT):** Rate limit by `req.user.id` as the key, with limits based on their plan tier.
- **API Key:** Rate limit by `req.apiKey.id` using the per-key `rateLimit` field already in the database schema.
- Use `express-rate-limit`'s `keyGenerator` option: `keyGenerator: (req) => req.user?.id?.toString() || req.apiKey?.id?.toString() || req.ip`.
- For persistence across restarts and multi-process setups, use `rate-limit-redis` or `rate-limit-postgresql` stores.

**Warning signs:**
- The `apiKeyRateLimit` function body is literally `next()` with no logic
- All rate limiters use default `keyGenerator` (req.ip)
- No per-user or per-key rate limit enforcement
- Rate limit counters reset on server restart (in-memory store)

**Phase to address:**
Phase 2: API Protection -- this is core to the granular rate limiting requirement.

---

### Pitfall 5: Free Tier Abuse via Disposable Emails and Duplicate Accounts

**What goes wrong:**
The registration system only checks email uniqueness (`email.toLowerCase()`) and requires email verification. But disposable email services (Mailinator, Guerrilla Mail, etc.) provide unlimited throwaway addresses that pass verification. An abuser can create hundreds of accounts, each getting 100 free credits per month. Gmail "+" addressing (`user+1@gmail.com`, `user+2@gmail.com`) and dot-addressing (`u.ser@gmail.com`) create functionally duplicate accounts that bypass the uniqueness check.

Industry data shows that about 33% of freemium accounts use disposable email domains, with a 99.99% correlation between temporary email usage and abusive behavior.

**Why it happens:**
Email-based uniqueness is the simplest anti-abuse measure and works against casual abuse. But it provides zero protection against even moderately motivated attackers. The 100 free credits/month per account makes this economically worthwhile to exploit if the service has value.

**How to avoid:**
Layer defenses:
1. **Disposable email blocking:** Use a library like `disposable-email-domains` (npm) to reject known throwaway domains at registration.
2. **Email normalization:** Strip Gmail dots and plus-addressing before uniqueness check. Normalize to canonical form.
3. **IP-based registration limits:** Limit new account creation to N per IP per day (e.g., 3 accounts per IP per 24 hours).
4. **Behavioral signals:** Flag accounts that immediately consume all free credits and never return.
5. **Phone verification (heavy):** Only if the above measures prove insufficient.

**Warning signs:**
- Spike in new account registrations from similar IPs
- Accounts with disposable email domains in the database
- Accounts that consume all free credits within minutes of registration
- Multiple accounts with the same normalized email prefix

**Phase to address:**
Phase 1: Credit System Tamper-Proofing -- duplicate account detection is a listed requirement in the milestone.

---

### Pitfall 6: No Refresh Token Revocation or Rotation

**What goes wrong:**
Refresh tokens are stateless JWTs with a 7-day lifespan. There is no token blacklist, no database-stored refresh tokens, and no token rotation. If a refresh token is stolen (e.g., from a compromised device), the attacker can generate new access tokens for up to 7 days. The logout endpoint clears cookies but does not invalidate the token server-side -- a previously extracted token remains valid.

Additionally, `refreshTokens()` in `authService.js` issues a new refresh token on every refresh but never invalidates the old one. Both the old and new refresh tokens remain valid simultaneously, creating an ever-growing set of valid tokens per user.

**Why it happens:**
Stateless JWTs are attractive precisely because they avoid server-side state. Adding revocation reintroduces state management, which developers defer. The "just use short-lived access tokens" argument obscures the refresh token problem.

**How to avoid:**
Store refresh tokens (or their jti/hash) in the database with a `revokedAt` column. On refresh, invalidate the old token and issue a new one (rotation). On logout, mark all user tokens as revoked. Detect reuse of revoked tokens -- this indicates theft, so invalidate all tokens for that user as a security measure.

Schema addition needed:
```prisma
model RefreshToken {
  id         Int       @id @default(autoincrement())
  userId     Int       @map("user_id")
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash  String    @unique @map("token_hash")
  expiresAt  DateTime  @map("expires_at")
  revokedAt  DateTime? @map("revoked_at")
  replacedBy Int?      @map("replaced_by")
  createdAt  DateTime  @default(now()) @map("created_at")

  @@index([userId])
  @@map("refresh_tokens")
}
```

**Warning signs:**
- No `RefreshToken` model in Prisma schema
- Logout only clears cookies, no server-side invalidation
- No mechanism to "log out all devices"
- Refresh tokens survive password changes
- Old and new refresh tokens both remain valid after rotation

**Phase to address:**
Phase 3: OWASP Hardening -- token lifecycle management.

---

### Pitfall 7: JWT Access and Refresh Tokens Share the Same Secret

**What goes wrong:**
Both `generateAccessToken()` and `generateRefreshToken()` in `api/middleware/auth.js` use the same `JWT_SECRET`. The `verifyToken()` function also uses this single secret. If the secret is compromised, an attacker can forge both access tokens (short-lived, 15min) and refresh tokens (long-lived, 7 days). The only distinction is the `type` field in the payload -- if a type check is skipped, a refresh token could be used as a long-lived access token.

The code also has a dangerous default: `JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production'`. If the environment variable is not set, every deployed instance uses a well-known secret.

**Why it happens:**
Using one secret is simpler and works in early development. Developers plan to separate later but never do. JWT best practices recommend different secrets for different token types to limit blast radius.

**How to avoid:**
1. Use separate secrets: `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
2. Remove the fallback default entirely -- crash on startup if secrets are not configured.
3. Consider asymmetric keys (RS256) where the private key signs and only the issuing service holds it.
4. Ensure `validateEnv()` (which already exists in the codebase) enforces that both secrets are set.

**Warning signs:**
- A single `JWT_SECRET` environment variable serving all purposes
- A hardcoded fallback secret in source code
- No `kid` (Key ID) field in token headers
- Same `verifyToken()` function used for all token types without specifying which secret to use

**Phase to address:**
Phase 3: OWASP Hardening -- token security improvements.

---

### Pitfall 8: CORS Does Not Allow `X-API-Key` Header

**What goes wrong:**
The CORS configuration in `server.js` line 138 only allows `['Content-Type', 'Authorization']`. API key authentication reads from `req.headers['x-api-key']` (in `auth.js` line 119). Any browser-based client trying to send `X-API-Key` in a cross-origin request will have it stripped by the browser's CORS preflight check, causing API key auth to silently fail for frontend and third-party browser consumers.

**Why it happens:**
The API key feature was added after the initial CORS setup. Developers test with tools like Postman or curl that don't enforce CORS, so the browser-only failure is never noticed during development.

**How to avoid:**
Add `'X-API-Key'` to the `allowedHeaders` array in the CORS configuration. Test API key auth from the browser, not just from curl/Postman.

**Warning signs:**
- API key authentication works in Postman but fails from the browser
- CORS preflight errors in browser console mentioning `X-API-Key`
- Users reporting that API keys "don't work" in browser contexts

**Phase to address:**
Phase 2: API Protection -- should be fixed as part of granular API key scoping work.

---

### Pitfall 9: Adding CSRF Protection Breaks Existing Cookie Auth

**What goes wrong:**
When adding CSRF token validation to state-changing endpoints (POST, PUT, DELETE), developers often break their own frontend by not updating the client to include CSRF tokens in requests. The app uses `SameSite: 'strict'` cookies which already provides strong CSRF protection for browser-based requests -- adding explicit CSRF tokens on top can cause double-protection headaches where legitimate requests fail.

Additionally, the deprecated `csurf` package is still widely referenced in Express security tutorials. Installing it introduces a known vulnerability (CVE-2020-28470). The csurf maintainers explicitly deprecated it and recommend alternatives.

**Why it happens:**
Developers follow "add CSRF protection" as a checkbox item without analyzing whether existing cookie attributes already provide adequate defense. They reach for `csurf` because it appears in every Express security tutorial, not knowing it was deprecated in 2022.

**How to avoid:**
1. Verify that `SameSite: 'strict'` is correctly set on all auth cookies (it is, confirmed in auth routes).
2. Do NOT install `csurf` -- it is deprecated and vulnerable.
3. For API key endpoints, CSRF is not a concern (no cookies involved).
4. If additional CSRF protection is needed beyond SameSite (e.g., defense in depth), use the Synchronizer Token Pattern with a modern library like `csrf-csrf` or implement double-submit cookies.
5. Document the SameSite defense explicitly so future developers understand why `csurf` is absent.

Be aware of SameSite bypass techniques: GET requests with `Lax` cookies, HTTP method override (`_method=POST`), and client-side redirects. The current `strict` setting is the strongest defense against all of these.

**Warning signs:**
- `csurf` appearing in `package.json`
- Frontend POST requests suddenly returning 403 after CSRF middleware is added
- CSRF tokens required on API-key-authenticated endpoints (unnecessary)
- Legitimate browser requests failing with "invalid CSRF token" after adding protection

**Phase to address:**
Phase 3: OWASP Hardening -- must be handled carefully to avoid breaking existing auth flows.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| In-memory rate limit store | Zero setup, works immediately | Resets on restart, no multi-process support, memory grows with unique IPs | Development only, never production |
| Single JWT secret for all token types | One env var to manage | Compromised secret affects all tokens; no blast radius containment | Early MVP only, must separate before public launch |
| Credit deduction via `res.json` monkey-patch | Only charges on success | Fragile, race conditions, silent failures, bypassed by non-json responses | Never -- use atomic transactions instead |
| `.catch(() => {})` on credit deductions | Prevents unhandled rejection crashes | Gives away free service on DB failures; no alerting on lost revenue | Never -- log and alert on deduction failures |
| No refresh token storage/rotation | Simpler auth, no DB table needed | Stolen tokens valid for 7 days, no revocation, no "logout all devices" | Acceptable pre-launch only if access token lifetime is very short |
| IP-only rate limiting | Simple, no auth dependency | Bypassed by IP rotation, punishes shared IPs (NAT, corporate networks) | Acceptable for read-only endpoints, not for write/expensive operations |
| Hardcoded `'dev-secret-change-in-production'` fallback | Convenient in development | Attackers who read source can forge tokens on misconfigured deployments | Never in production -- crash on startup if unset |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Prisma + PostgreSQL financial operations | Using separate read/write queries assuming atomicity | Use `$transaction` with interactive mode and `SELECT FOR UPDATE` for balance mutations |
| Prisma `increment`/`decrement` + conditional check | Assuming `increment` is safe without a transaction when there is a condition before it | Wrap the entire check + increment in a single `$transaction` with row locking |
| express-rate-limit + reverse proxy | Rate limiting by `req.ip` behind a proxy without `trust proxy` gives everyone the same IP | `trust proxy` is set to 1 (good) -- verify the proxy chain length matches deployment architecture |
| Cookie auth + CORS credentials | Setting cookies but missing `cookieParser()` middleware, or not including custom headers in CORS allowlist | Ensure `credentials: true` (done), `cookieParser()` applied (MISSING -- must fix), and `allowedHeaders` includes `X-API-Key` |
| Helmet CSP + Next.js frontend | Helmet's default CSP blocks inline styles/scripts that Next.js needs for hydration | Current CSP allows `'unsafe-inline'` for styles (correct); if tightening CSP, add nonces for scripts |
| Email verification tokens + auth JWTs | Using the same `verifyToken()` for email verification and auth without checking `purpose` field | The code correctly checks `payload.purpose` for email tokens -- maintain this pattern for all new token types |
| express-rate-limit + authenticated users | Applying the same IP-based limiter to both anonymous and authenticated users | Use `keyGenerator` to switch between IP (anonymous) and userId/apiKeyId (authenticated) |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Per-request DB lookup for API key auth | Increasing latency under load | Add a short-lived in-memory cache (60s TTL) for API key lookups, invalidate on revocation | 50+ concurrent API key requests/sec |
| `credit_transactions` table growing unbounded | Slow balance queries, increasing storage costs | Add archival policy, partition by `created_at`, composite index on `(userId, createdAt)` | 100k+ transaction rows |
| `usage_logs` table growing unbounded | Same as above, plus slow analytics | Archive old logs, or use time-series DB for usage data | 500k+ log entries |
| In-memory rate limit store with many unique keys | Memory grows linearly with unique IPs per window | Use external store (Redis or PostgreSQL) for rate limit counters | 10k+ unique IPs per rate limit window |
| Prisma `findUnique` on every authenticated request | DB hit for every request in `requireAuth` middleware | Cache user objects in-memory with short TTL (30s), invalidate on role/plan/active changes | 100+ authenticated requests/sec |
| SELECT FOR UPDATE with long-running transactions | Database row locks held during slow operations (Gemini API calls) | Reserve credits quickly, release lock, then do expensive work; refund on failure | Any concurrent credit operations |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| `JWT_SECRET` defaults to `'dev-secret-change-in-production'` in code | Attackers who read source forge tokens if env var is unset | Remove default entirely; crash on startup if `JWT_SECRET` is not set via `validateEnv` |
| No API key permission enforcement per endpoint | `requirePermission` middleware exists but is not applied to routes | Audit all routes; add `requirePermission('analyze')`, `requirePermission('read')` where appropriate |
| Admin endpoints lack IP allowlisting | Admin routes (`/api/v1/admin`) protected by role check only | Add IP allowlisting or require additional auth factor for admin endpoints |
| `req.ip` spoofable via `X-Forwarded-For` if `trust proxy` misconfigured | Rate limiting and IP-based security bypassed | Verify `trust proxy: 1` matches actual proxy chain; consider `trust proxy: 'loopback'` for local proxies |
| No request body schema validation beyond Zod on some routes | Unexpected fields passed through to business logic | Apply strict Zod schemas (`.strict()`) to all endpoints; reject unknown fields |
| Password change does not invalidate existing sessions/tokens | Compromised account remains accessible via stolen tokens after password change | Invalidate all refresh tokens and increment a `tokenVersion` on password change |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Silent credit deduction errors (`.catch(() => {})`) | User gets free analysis but later sees confusing balance | Log failures, alert on deduction errors, show balance confirmation in response |
| CSRF protection showing generic 403 | User gets "Forbidden" with no idea why, especially after idle sessions | Return specific error codes so frontend can re-authenticate or re-fetch tokens |
| Rate limit hitting legitimate users behind NAT | Corporate/university users randomly blocked | Use user-based rate limiting for authenticated users; fall back to IP only for anonymous |
| Disposable email rejection with no explanation | Legitimate user with unusual email domain gets rejected | Show specific "This email domain is not supported" message with contact alternative |
| Security headers breaking embedded content | YouTube thumbnail images blocked by overly strict CSP | Keep current `imgSrc: ["'self'", "data:", "https:"]` and test with actual YouTube thumbnails |
| Password change not logging out other devices | User changes password after compromise but attacker retains access | Force re-login on all devices after password change; show "logged out everywhere" confirmation |

## "Looks Done But Isn't" Checklist

- [ ] **Cookie Parser:** Imported but never applied via `app.use(cookieParser())` -- cookie-based auth is silently broken. Verify `req.cookies` is populated in auth middleware.
- [ ] **API Key Rate Limiting:** `apiKeyRateLimit()` middleware exists but is a no-op (literally `next()`). Verify per-key rate limits from the DB `rateLimit` field are actually enforced.
- [ ] **Credit Transaction Atomicity:** `deductCredits()` uses separate read/write queries. Run a concurrent deduction test and verify no negative balances.
- [ ] **CORS Headers for API Keys:** `X-API-Key` is not in `allowedHeaders`. Verify browser-based API key authentication works cross-origin.
- [ ] **Refresh Token Invalidation:** Logout clears cookies but tokens remain valid server-side. Extract a refresh token, call logout, then try to use the old token -- it should be rejected (currently it is not).
- [ ] **Permission Enforcement:** `requirePermission()` middleware exists but check which routes actually apply it. Many routes may be missing permission checks.
- [ ] **Input Validation on Analyze:** URL validation checks format but not content injection. Verify the YouTube URL regex rejects crafted inputs beyond format.
- [ ] **Password Change Session Invalidation:** Change password and verify old tokens stop working. Currently they do not.
- [ ] **Rate Limit Persistence:** Restart the server and verify rate limits are maintained. Currently they are not (in-memory store).
- [ ] **Disposable Email Check:** Register with a Mailinator address and verify it is rejected. Currently it is accepted.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Negative credit balances from race conditions | LOW | Query for negative `balanceAfter` in transactions; create adjustment transactions to correct; deploy transactional fix |
| Stolen refresh token (no revocation) | MEDIUM | Add token revocation schema; force all users to re-login by changing JWT secret (nuclear) or adding `tokenVersion` to user model and incrementing it |
| Disposable email abuse (hundreds of free accounts) | MEDIUM | Bulk-deactivate accounts with known disposable domains; add domain blocking to registration; consider requiring re-verification for suspicious accounts |
| Missing cookie parser causing auth failures | LOW | Add `app.use(cookieParser())` to server.js -- single line fix, zero side effects |
| CORS blocking API key headers | LOW | Add `'X-API-Key'` to `allowedHeaders` array -- single line fix |
| In-memory rate limit store data loss on restart | LOW | Switch to Redis/PostgreSQL store; no data migration needed, reconfigure store option |
| JWT secret compromise (shared or default) | HIGH | Rotate to new secrets (separate access/refresh); all existing tokens immediately invalid; users must re-login; communicate the incident |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Credit deduction TOCTOU race condition | Phase 1: Credit Tamper-Proofing | Concurrent deduction test; verify no negative balances; `$transaction` with `FOR UPDATE` in credit service |
| Credit check/deduction decoupling | Phase 1: Credit Tamper-Proofing | Verify atomic reserve-confirm pattern; no `.catch(() => {})` error swallowing; test with non-JSON response handlers |
| Missing `cookieParser()` middleware | Pre-Phase 1: Bugfix | Integration test: login via cookies, hit protected endpoint, verify auth works without Authorization header |
| Disposable email / duplicate accounts | Phase 1: Credit Tamper-Proofing | Register with disposable email -- verify rejection; test Gmail plus-addressing normalization |
| IP-only rate limiting | Phase 2: API Protection | Load test: same user from different IPs gets combined limit; verify per-key limits from DB; test rate limit persistence across restart |
| CORS missing `X-API-Key` | Phase 2: API Protection | Browser test: send `X-API-Key` cross-origin; verify no preflight rejection |
| API key permission enforcement | Phase 2: API Protection | Audit all routes for `requirePermission` usage; test API key with limited permissions against restricted endpoints |
| No refresh token revocation | Phase 3: OWASP Hardening | Logout then attempt refresh with extracted old token; verify rejection; test password change invalidates tokens |
| JWT shared secret / default fallback | Phase 3: OWASP Hardening | Separate env vars for access/refresh secrets; remove default; verify server crashes if secrets unset |
| CSRF over-protection breaking auth | Phase 3: OWASP Hardening | Full auth flow test after any CSRF changes; document SameSite sufficiency; verify `csurf` is NOT installed |

## Sources

- [Prisma Transactions Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) -- interactive transactions, raw SQL in transactions (HIGH confidence)
- [Prisma SELECT FOR UPDATE discussion (#1918)](https://github.com/prisma/prisma/issues/1918) -- row-level locking patterns for financial operations (HIGH confidence)
- [10 Prisma Transaction Patterns That Avoid Deadlocks](https://medium.com/@connect.hashblock/10-prisma-transaction-patterns-that-avoid-deadlocks-4f52a174760b) -- practical transaction patterns (MEDIUM confidence)
- [OWASP Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) -- input validation, session management, CSRF, cookie security (HIGH confidence)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) -- SameSite defense, csurf deprecation (HIGH confidence)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html) -- helmet, rate limiting, CORS (HIGH confidence)
- [JWT Security Best Practices (Curity)](https://curity.io/resources/learn/jwt-best-practices/) -- separate secrets, algorithm selection, token separation (HIGH confidence)
- [JWT Vulnerabilities 2026 Guide (Red Sentry)](https://redsentry.com/resources/blog/jwt-vulnerabilities-list-2026-security-risks-mitigation-guide) -- six critical CVEs from 2025, signature flaws (MEDIUM confidence)
- [API Rate Limiting Bypass Techniques](https://instatunnel.my/blog/api-rate-limiting-fails-death-by-a-thousand-legitimate-requests) -- IP rotation, multi-key abuse, fixed window exploitation (MEDIUM confidence)
- [SameSite Cookie Bypass Techniques (PortSwigger)](https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions) -- GET exploitation, method override, subdomain attacks (HIGH confidence)
- [Refresh Tokens Are Trickier Than Developers Think](https://medium.com/node-js-cybersecurity/refresh-tokens-are-trickier-than-many-developers-think-46190800ff92) -- rotation, revocation, reuse detection (MEDIUM confidence)
- [SaaS Free Tier Abuse Prevention](https://vindevs.com/blog/how-to-prevent-users-from-abusing-free-tiers-and-creating-multiple-accounts-p68/) -- disposable emails, fingerprinting, multi-layer defense (MEDIUM confidence)
- [How Bots Exploit Free Tiers in AI SaaS (Security Boulevard)](https://securityboulevard.com/2025/02/how-bots-and-fraudsters-exploit-free-tiers-in-ai-saas/) -- 33% disposable email usage stat (MEDIUM confidence)
- [express-rate-limit npm](https://www.npmjs.com/package/express-rate-limit) -- keyGenerator, store options, sliding window (HIGH confidence)
- [MDN: Securing APIs with Express Rate Limit](https://developer.mozilla.org/en-US/blog/securing-apis-express-rate-limit-and-slow-down/) -- per-user patterns, slow-down integration (HIGH confidence)
- Codebase audit of `api/server.js`, `api/middleware/auth.js`, `api/middleware/credits.js`, `services/credits/creditService.js`, `services/auth/authService.js`, `prisma/schema.prisma` (HIGH confidence -- direct source)

---
*Pitfalls research for: YouTube Comment Analyzer v1.1 Security Hardening*
*Researched: 2026-02-22*
