# Project Research Summary

**Project:** v1.1 Security Hardening
**Domain:** Web application security -- credit system integrity, API protection, OWASP compliance
**Researched:** 2026-02-22
**Confidence:** HIGH

## Executive Summary

The v1.1 security hardening milestone requires surprisingly minimal new dependencies while delivering comprehensive protection. The existing stack (Express.js, Prisma, JWT, helmet, express-rate-limit) provides a strong foundation, but critical vulnerabilities exist: atomic credit deductions are broken (TOCTOU race condition), API key rate limiting is a no-op stub, and cookie-based authentication is silently broken due to missing cookieParser middleware registration.

The recommended approach prioritizes fixing the credit system race condition first (financial integrity cannot be compromised), then addressing API protection gaps, and finally implementing OWASP compliance layers. The entire hardening requires only 4 new production dependencies: csrf-csrf (CSRF protection), sanitize-html (XSS prevention), rate-limiter-flexible (granular abuse detection), and zod (missing backend dependency fix). Most improvements are configuration changes and service-layer rewrites using existing Prisma transaction capabilities.

The key risk is introducing CSRF protection carelessly -- the app already uses SameSite=strict cookies which provide strong CSRF defense. Over-engineering CSRF could break legitimate frontend flows. The mitigation strategy is to use Double Submit Cookie pattern (csrf-csrf package) only on state-changing routes, exempting API key authentication which is inherently CSRF-safe. With atomic transactions for credits, per-key rate limiting enforcement, and systematic input validation, this milestone transforms the security posture from "vulnerable in multiple dimensions" to "production-hardened."

## Key Findings

### Recommended Stack

The research reveals that 90% of security hardening uses existing dependencies with better configuration. Only four new packages are needed, all with high confidence recommendations based on official OWASP guidance and Express.js best practices.

**Core technologies (NEW):**
- **csrf-csrf ^4.0.3**: Double Submit Cookie CSRF protection — modern replacement for deprecated csurf, works with stateless JWT architecture
- **sanitize-html ^2.16.0**: Server-side XSS input sanitization — lightweight HTML stripping without DOM dependency
- **rate-limiter-flexible ^5.0.4**: Per-user/per-key atomic rate limiting — supports in-memory + future Redis, complements express-rate-limit
- **zod ^3.24.2**: Input validation schemas (MISSING DEPENDENCY FIX) — already used in middleware but not in package.json

**Existing dependencies to reconfigure:**
- **helmet ^8.1.0**: Tighten CSP directives, add formAction/baseUri, explicit HSTS with preload
- **express-rate-limit ^8.2.1**: Add keyGenerator for per-user/per-key awareness instead of IP-only
- **@prisma/client ^5.10.0**: Use $transaction with FOR UPDATE for atomic credit operations
- **jsonwebtoken ^9.0.3**: Separate secrets for access/refresh tokens, remove hardcoded fallback

**Critical finding:** The app imports `cookie-parser` but never registers it via `app.use(cookieParser())` — cookie-based JWT authentication is completely broken. This is a pre-existing bug that must be fixed before any security hardening work begins.

### Expected Features

**Must have (table stakes — all security liabilities if missing):**
- **Atomic credit deductions** — current check-then-deduct pattern has race condition; two concurrent requests can overdraw balance
- **Idempotency keys on credit operations** — network retries or double-clicks cause double charges without this
- **Per-key rate limiting enforcement** — ApiKey.rateLimit field exists in DB but middleware is a no-op stub
- **API key scope enforcement** — permissions array exists but not validated on most routes
- **CSRF protection** — required for cookie-based auth per OWASP despite SameSite=strict
- **Comprehensive input validation** — Zod schemas exist on auth routes but missing on analyze, blog, leaderboard
- **XSS prevention** — sanitize stored user content (comment text, names, blog content)
- **Security headers hardening** — current helmet config allows unsafe-inline, missing Permissions-Policy
- **Secure JWT configuration** — remove hardcoded 'dev-secret-change-in-production' fallback
- **Security logging** — log failed logins, permission denials, rate limit violations, CSRF failures

**Should have (competitive differentiators for solo project):**
- **Duplicate account detection** — IP + email normalization + disposable domain blocking (prevents credit abuse)
- **Refresh token rotation** — invalidate old tokens, detect reuse (theft protection)
- **Abuse pattern detection** — flag users hitting 90%+ of rate limits consistently
- **Request signing for API keys** — HMAC-based replay protection (advanced, defer to v2)

**Defer (v2+ or unnecessary):**
- **Blockchain credit ledger** — PostgreSQL transactions solve this; blockchain adds massive overhead
- **In-app WAF** — use Cloudflare/nginx instead; in-app WAFs are brittle
- **Client-side credit enforcement** — always bypassable; server is authority
- **CSP nonces for Next.js** — significant frontend build changes; unsafe-inline for styles is acceptable tradeoff

### Architecture Approach

The security hardening integrates as middleware layers and service rewrites without changing the fundamental Express + Prisma + JWT architecture. Critical changes cluster around three integration points: credit service transaction atomicity, auth middleware token validation, and request middleware chain order.

**Major components:**
1. **Credit System Integrity** — Rewrite `creditService.deductCredits` to use Prisma `$transaction` with `SELECT FOR UPDATE` row locking, add `version` column for optimistic locking, store idempotency keys in `CreditTransaction` table
2. **API Protection Layer** — Replace IP-based rate limiting with per-key dynamic limits via `keyGenerator`, implement abandoned `apiKeyRateLimit` stub using rate-limiter-flexible, add `requirePermission` enforcement to all protected routes
3. **OWASP Compliance Stack** — Add csrf-csrf middleware after cookieParser (which must be registered first), add sanitize-html input scrubbing before validation, tighten helmet CSP/HSTS/Permissions-Policy, separate JWT secrets per token type
4. **Security Observability** — New `SecurityEvent` model for structured event logging, abuse detection service analyzing `UsageLog` patterns, fire-and-forget async logging (never blocks request pipeline)

**Architecture pattern:** The credit deduction flow changes from "check in middleware → respond → deduct in response interceptor" (fragile, racy) to "reserve credits atomically in transaction → do work → confirm/refund." This eliminates race windows and makes success-only charging structurally correct instead of relying on response monkey-patching.

**Schema changes (additive only):** New `SecurityEvent` model, `version` column on `CreditBalance`, `idempotencyKey` column on `CreditTransaction`, optional `RefreshToken` model for token rotation (differentiator feature).

### Critical Pitfalls

1. **Credit deduction TOCTOU race condition** — Current code does read-then-write without transaction; two concurrent requests both pass balance check and both deduct, going negative. Fix: Prisma `$transaction` with `SELECT FOR UPDATE`, plus database CHECK constraint `balance >= 0` as failsafe. Add version column for optimistic locking. This is the #1 financial integrity bug.

2. **Missing cookieParser() middleware registration** — Imported on line 9 of server.js but never called; `req.cookies` is always undefined; cookie-based JWT auth silently broken. Fix: Single line `app.use(cookieParser())` before any routes. Must be fixed pre-hardening as it affects auth foundation.

3. **IP-only rate limiting trivially bypassed** — All limiters use default `req.ip` keyGenerator; VPN rotation bypasses limits, NAT punishes innocent users, apiKeyRateLimit middleware is literally `next()` stub. Fix: Implement keyGenerator that uses `req.user.id` or `req.apiKey.id` when authenticated, fall back to IP for anonymous. Replace stub with rate-limiter-flexible using DB rateLimit field.

4. **Free tier abuse via disposable emails** — 100 credits/month makes bulk account creation economically worthwhile; Gmail plus-addressing and disposable domains bypass email uniqueness. Industry data: 33% of freemium accounts use disposable emails. Fix: Layer defenses (disposable-email-domains blocklist, email normalization stripping dots/plus-aliases, IP registration throttling, behavioral flagging).

5. **No refresh token revocation** — Tokens are stateless JWTs; logout clears cookies but doesn't invalidate server-side; stolen token valid for 7 days. Additionally, refreshTokens() issues new token but doesn't invalidate old one — both remain valid. Fix: Store refresh tokens (or hashes) in DB with revokedAt column, implement rotation (invalidate old when issuing new), detect reuse of revoked tokens as theft signal.

## Implications for Roadmap

Based on research, the milestone naturally divides into 4 phases ordered by dependency and risk priority. Foundations must be fixed before building on top; credit system integrity cannot wait; API protection enables OWASP hardening.

### Phase 1: Foundation Fixes & Credit System Tamper-Proofing
**Rationale:** Fix pre-existing bugs that break authentication, then eliminate the critical financial race condition. Every other security layer assumes credits work correctly. This must come first because the credit system is actively exploitable.

**Delivers:**
- cookieParser() registration fix (enables cookie-based auth)
- Tightened helmet() configuration (CSP, HSTS, Permissions-Policy)
- Schema migration (SecurityEvent model, version column, idempotencyKey)
- Atomic credit deductions via Prisma $transaction with SELECT FOR UPDATE
- Idempotency key enforcement on credit operations
- Security event logging for credit anomalies

**Addresses (from FEATURES.md):**
- TS-1: Atomic Credit Deductions
- TS-2: Idempotency Keys
- TS-8: Security Headers Hardening
- TS-9: Secure JWT Configuration (remove default secret)
- TS-10: Security Logging Foundations

**Avoids (from PITFALLS.md):**
- Pitfall 1: Credit deduction TOCTOU race
- Pitfall 2: Decoupled check/deduction (middleware vs response interception)
- Pitfall 3: Missing cookieParser registration
- Pitfall 5: Free tier abuse (via schema prep for duplicate detection)

**Dependencies from STACK.md:**
- Prisma $transaction (existing capability)
- New SecurityEvent model, version column, idempotencyKey column

### Phase 2: API Protection & Rate Limiting
**Rationale:** With credits secure, harden the API attack surface. Per-key rate limiting prevents resource exhaustion and enforces the limits already promised in the schema. Scope enforcement closes permission bypass holes.

**Delivers:**
- Per-key dynamic rate limiting (replace apiKeyRateLimit stub)
- API key scope enforcement on all protected routes
- CORS header fix (add X-API-Key to allowedHeaders)
- Abuse detection service (behavioral pattern flagging)
- Rate limit persistence consideration (document in-memory vs Redis tradeoff)

**Addresses (from FEATURES.md):**
- TS-3: Per-Key Rate Limiting
- TS-4: API Key Scope Enforcement
- D-2: Abuse Detection and Anomaly Flagging (basic version)

**Uses (from STACK.md):**
- rate-limiter-flexible ^5.0.4 for granular limits
- express-rate-limit ^8.2.1 with keyGenerator enhancement

**Avoids (from PITFALLS.md):**
- Pitfall 4: IP-only rate limiting bypassed via VPN rotation
- Pitfall 8: CORS blocking X-API-Key header

**Implements (from ARCHITECTURE.md):**
- Pattern 3: Per-Key Dynamic Rate Limiting
- abuseService.js and abuseDetection middleware

### Phase 3: Input Validation & XSS Prevention
**Rationale:** With credit and rate limiting integrity established, close injection vectors. Systematic input validation across all endpoints prevents both injection attacks and mass assignment. XSS sanitization protects stored user content.

**Delivers:**
- Input sanitization middleware (sanitize-html)
- Comprehensive Zod schema audit and addition for all routes
- Fix: Install zod ^3.24.2 in backend package.json (missing dependency)
- XSS prevention on stored content (comments, names, blog posts)
- Input length/depth limiting middleware
- HTTP Parameter Pollution protection (custom middleware, not abandoned hpp package)

**Addresses (from FEATURES.md):**
- TS-6: Comprehensive Input Validation
- TS-7: XSS Prevention

**Uses (from STACK.md):**
- sanitize-html ^2.16.0 for server-side HTML stripping
- zod ^3.24.2 (add to package.json)

**Avoids (from PITFALLS.md):**
- Injection via unvalidated inputs
- Mass assignment via unexpected fields
- Deeply nested JSON DoS payloads

**Implements (from ARCHITECTURE.md):**
- sanitize.js middleware
- Enhanced validate.js with missing schemas

### Phase 4: CSRF Protection & Token Security
**Rationale:** Final OWASP compliance layer. CSRF protection must be added carefully to avoid breaking existing flows. Token security improvements (separate secrets, rotation) harden the auth system without requiring frontend changes.

**Delivers:**
- CSRF protection via csrf-csrf (Double Submit Cookie pattern)
- Separate JWT secrets (JWT_ACCESS_SECRET, JWT_REFRESH_SECRET)
- Refresh token rotation with revocation (differentiator feature)
- Duplicate account detection (email normalization, disposable blocking, IP throttling)
- Final security audit (error message scrubbing, header verification)

**Addresses (from FEATURES.md):**
- TS-5: CSRF Protection
- TS-9: Secure JWT Config (separate secrets)
- D-1: Duplicate Account Detection
- D-4: Refresh Token Rotation

**Uses (from STACK.md):**
- csrf-csrf ^4.0.3 (successor to deprecated csurf)
- Existing cookie-parser (now properly registered)

**Avoids (from PITFALLS.md):**
- Pitfall 6: No refresh token revocation
- Pitfall 7: Shared JWT secret for all token types
- Pitfall 9: CSRF over-protection breaking existing flows
- Pitfall 5: Disposable email abuse

**Implements (from ARCHITECTURE.md):**
- Pattern 2: Double Submit Cookie CSRF protection
- csrf.js middleware with API key exemption
- RefreshToken model (optional, for rotation)

### Phase Ordering Rationale

- **Phase 1 first:** Credit race condition is a financial bug that must be eliminated before any other work. Pre-existing auth bugs (cookieParser) block everything else. Schema changes are additive and low-risk.
- **Phase 2 depends on Phase 1:** Rate limiting needs security event logging (Phase 1). Abuse detection analyzes patterns from the logging foundation.
- **Phase 3 builds on Phase 2:** Input validation benefits from knowing which endpoints are high-risk (rate limit data). Sanitization complements rate limiting for defense-in-depth.
- **Phase 4 last:** CSRF and token rotation are the most delicate changes (potential to break auth flows). Doing them last means if they cause issues, the core security (credits, rate limits, validation) is already solid. Refresh token rotation is optional (differentiator), can be deferred if timeline pressures.

**Dependency chain:**
```
Phase 1 (Foundation) → Phase 2 (API Protection) → Phase 3 (Input Validation) → Phase 4 (CSRF/Tokens)
      ↓                        ↓                          ↓                           ↓
  Logging enables       Limit data feeds           Validated inputs          Auth foundation
  all monitoring        abuse detection            reduce attack surface      hardened last
```

### Research Flags

**Phases needing deeper research during planning:**
- **Phase 1:** Prisma transaction patterns — research `SELECT FOR UPDATE` syntax and isolation level behavior with PostgreSQL to ensure correct row locking
- **Phase 4:** CSRF integration — research csrf-csrf configuration for Next.js frontend token handling and verify compatibility with existing auth flow

**Phases with standard patterns (skip research-phase):**
- **Phase 2:** Rate limiting patterns well-documented in express-rate-limit and rate-limiter-flexible docs
- **Phase 3:** Input validation and sanitization are standard OWASP patterns with clear implementation guides

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All recommended packages are official OWASP/Express community standards with active maintenance; alternatives evaluated and rejected with clear rationale |
| Features | HIGH | Table stakes derived from OWASP Top 10 2025 + codebase vulnerability audit; differentiators based on industry anti-abuse patterns |
| Architecture | HIGH | Integration points verified via codebase audit; Prisma transaction patterns confirmed in official docs; middleware ordering tested in existing stack |
| Pitfalls | HIGH | All critical pitfalls confirmed via actual codebase bugs (cookieParser, apiKeyRateLimit stub, credit race condition found by grep/audit) |

**Overall confidence:** HIGH

All recommendations are grounded in official documentation (Prisma, Express, OWASP), community consensus (csrf-csrf as csurf successor), and direct codebase audit. No speculative features or experimental packages. The only MEDIUM-confidence area is exact transaction retry rates under load (requires real traffic profiling), but the mitigation (optimistic locking version field) is standard practice.

### Gaps to Address

- **Transaction retry rates under concurrent load:** Research identifies the pattern (Serializable isolation + optimistic locking) but cannot predict retry frequency without load testing. Plan to add monitoring on transaction retries and adjust isolation level if retry rate exceeds 5%.

- **Disposable email domain list maintenance:** Using a static blocklist (disposable-email-domains npm package) requires periodic updates as new domains emerge. Plan to add a cron job or manual review process for updating the list quarterly.

- **Rate limit tuning:** Research provides starting limits (10/hr analyze for free tier, 60 req/min per key) but actual optimal limits require real usage data. Plan to start conservative and adjust based on monitoring after launch.

- **CSRF token handling in Next.js frontend:** The csrf-csrf package is backend-only. During Phase 4 planning, research Next.js patterns for reading CSRF cookies and injecting X-CSRF-Token headers. The existing frontend auth code may need refactoring.

- **Refresh token rotation migration:** Implementing token rotation (Phase 4 differentiator) requires a migration strategy for existing sessions. Plan to either force re-login for all users (acceptable for a solo project pre-launch) or implement graceful migration where old-style tokens continue working until natural expiry.

## Sources

### Primary (HIGH confidence)
- [Prisma Transactions Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) — interactive transactions, isolation levels, SELECT FOR UPDATE patterns
- [OWASP Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) — input validation, session management, CSRF defense
- [OWASP Top 10:2025](https://owasp.org/Top10/2025/en/) — current web application security risks
- [Express.js Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html) — helmet, rate limiting, CORS configuration
- [csrf-csrf npm package](https://www.npmjs.com/package/csrf-csrf) — Double Submit Cookie implementation, csurf deprecation rationale
- [rate-limiter-flexible GitHub](https://github.com/animir/node-rate-limiter-flexible) — atomic counters, per-key patterns
- [sanitize-html npm package](https://www.npmjs.com/package/sanitize-html) — server-side HTML sanitization
- [Helmet.js documentation](https://helmetjs.github.io/) — security header configuration
- Direct codebase audit — all file paths and bugs verified via grep/read

### Secondary (MEDIUM confidence)
- [API Rate Limiting and Abuse Prevention in Node.js](https://arunangshudas.com/blog/api-rate-limiting-and-abuse-prevention-strategies-in-node-js-for-high-traffic-apis/) — per-user rate limiting patterns
- [How Bots Exploit Free Tiers in AI SaaS](https://securityboulevard.com/2025/02/how-bots-and-fraudsters-exploit-free-tiers-in-ai-saas/) — 33% disposable email usage statistic
- [JWT Security Best Practices (Curity)](https://curity.io/resources/learn/jwt-best-practices/) — separate secrets per token type
- [SameSite Cookie Bypass Techniques (PortSwigger)](https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions) — when SameSite alone is insufficient
- [10 Prisma Transaction Patterns That Avoid Deadlocks](https://medium.com/@connect.hashblock/10-prisma-transaction-patterns-that-avoid-deadlocks-4f52a174760b) — practical transaction patterns

### Tertiary (LOW confidence, needs validation)
- [Fingerprint.js for Duplicate Account Prevention](https://fingerprint.com/blog/prevent-multiple-signups-tutorial) — device fingerprinting (commercial solution, deferred to v2+)
- [Refresh Tokens Are Trickier Than Developers Think](https://medium.com/node-js-cybersecurity/refresh-tokens-are-trickier-than-many-developers-think-46190800ff92) — rotation edge cases

---
*Research completed: 2026-02-22*
*Ready for roadmap: yes*
