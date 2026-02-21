# Feature Research: Security Hardening for v1.1

**Domain:** Web application security -- credit system integrity, API protection, OWASP compliance
**Researched:** 2026-02-22
**Confidence:** HIGH

---

## Current State (What Exists)

Based on the codebase analysis, the app already has:

- **Auth:** JWT access tokens (15m) + refresh tokens (7d) in httpOnly cookies, SameSite=strict, bcrypt (12 rounds), email verification, password strength validation
- **Rate limiting:** IP-based via `express-rate-limit` -- 5/30s on auth, 10/hr on analyze, 60/min on reads, 100/15min general
- **Credit system:** Balance tracking with free tier (100/month), debit/credit transactions, credit costs per operation -- but NOT atomic (read-then-write pattern with race condition window)
- **API keys:** SHA-256 hashed, permissions array (`analyze`, `read`, `admin`), per-key rate limit field (defined but NOT enforced), expiry, max 10 per user
- **Input validation:** Zod schemas on auth routes, key routes, and video URLs -- but NOT on all endpoints
- **Security headers:** Helmet.js with basic CSP, CORS whitelist, body size limits (1mb)
- **Error handling:** Centralized error handler, no stack traces in production, request IDs
- **Cookie parser:** Used for auth token extraction

Key gaps identified:
1. Credit deductions are NOT atomic -- race conditions possible on concurrent requests
2. `apiKeyRateLimit` middleware exists as a pass-through stub (does nothing)
3. No CSRF protection (csurf or equivalent)
4. No idempotency keys on mutating endpoints
5. No duplicate account detection
6. No abuse detection beyond basic IP rate limiting
7. Permissions on API keys exist but are only checked when explicitly used via `requirePermission`
8. No request signing or replay protection
9. `X-API-Key` header not included in CORS `allowedHeaders`
10. JWT_SECRET has a hardcoded fallback `'dev-secret-change-in-production'`

---

## Table Stakes (Must Have for Public Launch)

These are non-negotiable for a production application handling user credits and API access. Missing any of these is a security liability.

### TS-1. Atomic Credit Deductions (Prevent Race Conditions)

| Aspect | Detail |
|--------|--------|
| **Why Expected** | Current `deductCredits` does read-then-write without locks. Two concurrent requests can both pass the balance check and overdraw the account. This is a known class of financial bugs. |
| **Complexity** | MEDIUM |
| **What to Build** | Wrap credit check + deduction in a Prisma `$transaction` with serializable isolation, or use `UPDATE ... SET balance = balance - cost WHERE balance >= cost` and check affected rows. Prisma supports `$transaction` interactive mode for this. |
| **Dependencies** | Existing `creditService.js`, Prisma, PostgreSQL |
| **Implementation Notes** | Prisma does NOT support `SELECT FOR UPDATE` natively. Use `$queryRaw` inside `$transaction` for row-level locking, or use atomic `decrement` operations with a post-check. The simplest approach: `prisma.$transaction` with `isolationLevel: Serializable`, or a raw `UPDATE credit_balances SET balance = balance - $1, lifetime_used = lifetime_used + $2 WHERE user_id = $3 AND (balance + (free_credits - free_used)) >= $1 RETURNING *`. |

### TS-2. Idempotency Keys on Credit-Consuming Endpoints

| Aspect | Detail |
|--------|--------|
| **Why Expected** | Without idempotency, network retries or double-clicks can cause double charges. The IETF has a draft standard for `Idempotency-Key` headers. Any credit/payment system needs this. |
| **Complexity** | MEDIUM |
| **What to Build** | Accept `Idempotency-Key` header on POST `/api/v1/analyze` and other mutating endpoints. Store key + response in DB or Redis with TTL (24h). If duplicate key received, return cached response. Reject reuse of key with different request body. |
| **Dependencies** | Existing analyze route, credit middleware, database or Redis for key storage |
| **Implementation Notes** | Store as a new `IdempotencyKey` table: `{key, userId, endpoint, requestHash, response, createdAt}` with unique constraint on `(key, userId)`. Use `$transaction` to atomically check + create. |

### TS-3. Granular Per-Key Rate Limiting (Enforce What Exists)

| Aspect | Detail |
|--------|--------|
| **Why Expected** | The `ApiKey` model already has a `rateLimit` field (default 60 req/min). The `apiKeyRateLimit` middleware exists but is a no-op. Users expect their configured rate limits to be enforced, and the system needs per-key limits to prevent a single key from exhausting shared resources. |
| **Complexity** | MEDIUM |
| **What to Build** | Implement the `apiKeyRateLimit` middleware using in-memory (Map with TTL) or Redis-backed sliding window counter keyed by `apiKey.id`. Check `req.apiKey.rateLimit` for the limit. Return `429` with `Retry-After` header when exceeded. |
| **Dependencies** | Existing `auth.js` middleware (populates `req.apiKey`), existing `apiKeyRateLimit` stub |
| **Implementation Notes** | For a solo project without Redis, use an in-memory sliding window (Map of `{keyId -> [{timestamp}]}`) with periodic cleanup. This works for single-process deployments. Upgrade to `rate-limit-redis` if/when scaling to multiple processes. |

### TS-4. API Key Scope Enforcement (Endpoint-Level Permissions)

| Aspect | Detail |
|--------|--------|
| **Why Expected** | Keys have `permissions: ["analyze", "read"]` but this is only enforced when a route explicitly calls `requirePermission()`. A key with only `["read"]` permission can still hit the analyze endpoint if that route does not check permissions. Every protected route needs scope enforcement. |
| **Complexity** | LOW |
| **What to Build** | Add `requirePermission('analyze')` to the analyze route, `requirePermission('read')` to data-reading routes, and `requirePermission('admin')` to admin routes. Create a route-level audit to ensure coverage. |
| **Dependencies** | Existing `requirePermission` middleware, all API routes |
| **Implementation Notes** | This is configuration work, not new code. Map every route to its required permission and add the middleware. The `requirePermission` function already exists and works correctly -- it just is not applied everywhere. |

### TS-5. CSRF Protection (Double Submit Cookie)

| Aspect | Detail |
|--------|--------|
| **Why Expected** | The app uses cookie-based auth (httpOnly cookies for JWT). Any cookie-based auth is vulnerable to CSRF unless explicitly protected. SameSite=strict mitigates most attacks but is not sufficient alone -- older browsers and some redirect flows bypass it. OWASP explicitly requires CSRF protection for state-changing operations. |
| **Complexity** | MEDIUM |
| **What to Build** | Use `csrf-csrf` package (the modern replacement for deprecated `csurf`). Implements Double Submit Cookie pattern: server sets an HMAC-signed CSRF token in a non-httpOnly cookie, frontend reads it and sends it back in a header (`X-CSRF-Token`) or body field. Server validates the cookie matches the header. |
| **Dependencies** | Existing cookie-parser, auth flow, all state-changing routes |
| **Implementation Notes** | `csurf` is deprecated since 2022 due to security issues. Use `csrf-csrf` which implements stateless Double Submit Cookie pattern correctly. Apply to all POST/PUT/PATCH/DELETE routes. Exclude API-key-authenticated requests (API keys are CSRF-immune since they are not auto-sent by browsers). |

### TS-6. Comprehensive Input Validation on All Endpoints

| Aspect | Detail |
|--------|--------|
| **Why Expected** | Zod validation exists on auth and key routes but is incomplete. The analyze route does manual URL validation instead of using the Zod schema. Blog, leaderboard, video, and other routes may lack validation. OWASP A03 (Injection) requires all input to be validated, sanitized, and parameterized. |
| **Complexity** | MEDIUM |
| **What to Build** | Audit every route for input validation. Add Zod schemas for: all query parameters (pagination bounds, sort fields, filter values), all URL params (IDs, slugs), all request bodies. Validate content types. Reject unexpected fields. |
| **Dependencies** | Existing `validate.js` middleware, Zod, all API routes |
| **Implementation Notes** | Zod's `.strict()` mode rejects extra fields, which prevents mass assignment attacks. Add `.strip()` to remove unknown fields or `.strict()` to reject them. Validate `Content-Type` header on POST requests. |

### TS-7. XSS Prevention (Output Encoding)

| Aspect | Detail |
|--------|--------|
| **Why Expected** | The app stores and serves user-generated content (YouTube comments, user names). While React auto-escapes JSX output, the API returns JSON that could be rendered with `dangerouslySetInnerHTML` or injected into non-React contexts. Blog content is stored as text that may contain HTML. OWASP requires output encoding in all contexts. |
| **Complexity** | LOW |
| **What to Build** | Sanitize all user-provided strings before storage (comment text, user names, blog content). Use a library like `dompurify` (server-side via `jsdom`) or `sanitize-html` for HTML content. Ensure API responses set `Content-Type: application/json` (prevents browser sniffing). Strengthen CSP to disallow inline scripts. |
| **Dependencies** | Existing API responses, blog content storage, comment ingestion |
| **Implementation Notes** | YouTube comment text from InnerTube API may contain HTML entities or markup. Sanitize on ingestion. For blog content (admin-created), allow a whitelist of safe HTML tags via `sanitize-html`. Tighten CSP: remove `'unsafe-inline'` from `styleSrc` (use nonces or hashes instead). |

### TS-8. Security Headers Hardening

| Aspect | Detail |
|--------|--------|
| **Why Expected** | Helmet.js is configured but with weak CSP (`'unsafe-inline'` in styleSrc). Several recommended headers may be missing or improperly configured. OWASP Security Misconfiguration (A02:2025) is the #2 risk. |
| **Complexity** | LOW |
| **What to Build** | Audit and strengthen Helmet configuration: remove `'unsafe-inline'` where possible (use nonces), add `Permissions-Policy` (disable camera, microphone, geolocation), ensure `Strict-Transport-Security` (HSTS) is set in production, add `X-Content-Type-Options: nosniff`, verify `X-Frame-Options: DENY` (not just SAMEORIGIN since no embedding needed), add `Referrer-Policy: strict-origin-when-cross-origin`. |
| **Dependencies** | Existing `helmet()` call in `server.js` |
| **Implementation Notes** | Most of these are Helmet config changes. For CSP nonces, generate a nonce per request and pass it to helmet's CSP config and to the frontend for inline styles. If removing `'unsafe-inline'` for styles is too disruptive (Tailwind injects inline styles), keep it but document the tradeoff. |

### TS-9. Secure JWT Configuration

| Aspect | Detail |
|--------|--------|
| **Why Expected** | JWT_SECRET has a hardcoded fallback: `'dev-secret-change-in-production'`. If `process.env.JWT_SECRET` is not set, the app runs with a known secret. This is a critical auth bypass. Access and refresh tokens use the same secret, meaning a refresh token could theoretically be crafted as an access token if the `type` claim is not checked everywhere. |
| **Complexity** | LOW |
| **What to Build** | Make JWT_SECRET required (fail to start if missing). Use separate secrets for access and refresh tokens. Add `validateEnv` check for JWT_SECRET. Consider adding `aud` (audience) and `iss` (issuer) claims to tokens for additional validation. |
| **Dependencies** | Existing `auth.js` middleware, `validateEnv.js`, `authService.js` |
| **Implementation Notes** | The `validateEnv.js` module already exists for env validation. Add `JWT_SECRET` and `JWT_REFRESH_SECRET` to required vars. Using separate secrets means a stolen refresh token cannot be used as an access token even if `type` checking has a bug. |

### TS-10. Security Logging and Alerting Foundations

| Aspect | Detail |
|--------|--------|
| **Why Expected** | OWASP A09:2025 is "Security Logging & Alerting Failures." The app logs usage but does not specifically log security events (failed logins, permission denials, rate limit hits, suspicious patterns). Without security logging, attacks go undetected. |
| **Complexity** | MEDIUM |
| **What to Build** | Create a structured security event logger. Log: failed login attempts (with IP, email), permission denials, rate limit violations, invalid API key attempts, CSRF validation failures, unusual credit patterns. Include severity levels (INFO, WARN, ALERT). Store in a queryable format (JSON logs or dedicated table). |
| **Dependencies** | Existing error handler, auth middleware, rate limiting |
| **Implementation Notes** | Start with structured JSON logging to stdout (compatible with log aggregation services). A `SecurityEvent` model or a dedicated log file is more robust but adds complexity. For a solo project, structured console.log with a consistent format is the pragmatic starting point. |

---

## Differentiators (Above and Beyond for a Solo Project)

These features go beyond what is strictly required for launch security but would demonstrate exceptional security posture and prevent future problems.

### D-1. Duplicate Account Detection (IP + Device Fingerprinting)

| Aspect | Detail |
|--------|--------|
| **Value Proposition** | Prevents credit system abuse where users create multiple free accounts to get unlimited free credits. Without this, the 100 credits/month free tier is easily circumvented. |
| **Complexity** | HIGH |
| **What to Build** | Track registration metadata: IP address, User-Agent fingerprint, email domain patterns (disposable email detection). Flag accounts that share IP or device fingerprints with existing accounts. Do NOT auto-block (false positives with shared IPs like offices/VPNs) -- flag for admin review and optionally require additional verification. |
| **Dependencies** | Existing auth registration flow, new schema fields or table |
| **Implementation Notes** | Use a lightweight approach: hash IP + User-Agent at registration, store in a `RegistrationFingerprint` table, query for matches. Libraries like `disposable-email-domains` can detect throwaway emails. Full device fingerprinting (FingerprintJS) is heavy -- defer to v2+ unless abuse is observed. For now, IP + email domain heuristics cover 80% of abuse. |

### D-2. Abuse Detection and Anomaly Flagging

| Aspect | Detail |
|--------|--------|
| **Value Proposition** | Goes beyond rate limiting to detect patterns: rapid sequential requests just below rate limits, unusual time-of-day patterns, bulk API key creation, credit usage spikes. Proactive defense rather than reactive limits. |
| **Complexity** | HIGH |
| **What to Build** | A background process that analyzes `UsageLog` data for anomalies: users consistently hitting 90%+ of rate limits, keys with usage patterns that differ drastically from normal (e.g., 10x average requests), IPs that authenticate with multiple accounts. Generate admin alerts. |
| **Dependencies** | Existing `UsageLog` table, admin interface |
| **Implementation Notes** | Start simple: a scheduled job (cron or setInterval) that runs SQL queries against usage_logs for the past hour/day. Flag outliers. Store flags in a `SecurityAlert` table. This does not need ML -- rule-based detection covers the most impactful patterns. |

### D-3. Request Signing for API Keys

| Aspect | Detail |
|--------|--------|
| **Value Proposition** | Prevents replay attacks where an intercepted API request (with key in header) is re-sent by an attacker. Request signing ties the API key to the specific request payload and timestamp, making intercepted requests useless. |
| **Complexity** | HIGH |
| **What to Build** | Optional request signing: clients include `X-Signature` header with HMAC-SHA256 of `(timestamp + method + path + body)` using their API key. Server validates within a time window (5 minutes). Timestamp in `X-Timestamp` header. |
| **Dependencies** | Existing API key system |
| **Implementation Notes** | This is an advanced feature used by AWS, Stripe, and similar APIs. It adds significant client complexity. For a solo project, this is likely overkill unless API keys are shared with external developers. Defer to Milestone 2 (Developer APIs). |

### D-4. Refresh Token Rotation with Revocation

| Aspect | Detail |
|--------|--------|
| **Value Proposition** | Currently refresh tokens are stateless JWTs -- they cannot be revoked if compromised. Token rotation issues a new refresh token on each use and invalidates the old one. If a stolen refresh token is used after the legitimate user has refreshed, both get invalidated (theft detection). |
| **Complexity** | MEDIUM |
| **What to Build** | Store refresh tokens in a `RefreshToken` table (userId, tokenHash, familyId, isRevoked, expiresAt). On refresh, invalidate old token, issue new one with same familyId. If a revoked token is used, revoke the entire family (compromise detected). |
| **Dependencies** | Existing refresh token flow in `authService.js`, new DB table |
| **Implementation Notes** | This is the "refresh token rotation" pattern recommended by OWASP and OAuth 2.0 best practices. Adds a DB lookup per refresh but refresh happens infrequently (every 15 minutes). Well worth the security gain. |

### D-5. Content Security Policy Nonces

| Aspect | Detail |
|--------|--------|
| **Value Proposition** | Eliminates need for `'unsafe-inline'` in CSP by generating per-request nonces. Only scripts/styles with the matching nonce execute. Significantly hardens XSS protection. |
| **Complexity** | MEDIUM |
| **What to Build** | Generate a random nonce per request, pass to Helmet CSP config, and inject into HTML responses via a response header or template variable that the frontend can read. |
| **Dependencies** | Existing Helmet configuration, frontend build pipeline |
| **Implementation Notes** | Since the frontend is Next.js (separate process), this primarily applies to the Express API's own HTML responses (the static `index.html` served at `/`). For the Next.js frontend, CSP nonces are configured in `next.config.js` via the `headers` configuration or middleware. The Express API CSP mainly protects API responses and the static page. |

### D-6. API Versioning Security (Deprecation Headers)

| Aspect | Detail |
|--------|--------|
| **Value Proposition** | The app serves routes at both `/api/` and `/api/v1/`. When security patches are applied to v1, the unversioned aliases must also be patched. Adding deprecation headers (`Sunset`, `Deprecation`) on unversioned routes signals to consumers to migrate. |
| **Complexity** | LOW |
| **What to Build** | Add middleware on unversioned `/api/` routes that sets `Deprecation: true` and `Sunset: [date]` headers. Log usage of deprecated routes for tracking migration progress. |
| **Dependencies** | Existing route configuration in `server.js` |

---

## Anti-Features (Commonly Requested, Often Problematic)

### AF-1. Blockchain-Based Credit Ledger

| Aspect | Detail |
|--------|--------|
| **Why Requested** | "Tamper-proof" credits via blockchain sounds like the ultimate integrity guarantee. |
| **Why Problematic** | Massive infrastructure overhead for a problem that PostgreSQL transactions solve. Adds latency, complexity, and operational burden. A solo project does not need distributed consensus for a single-database credit system. |
| **Alternative** | Atomic database transactions with an immutable append-only transaction log (the existing `CreditTransaction` table, made truly immutable via DB policies). |

### AF-2. WAF (Web Application Firewall) In-App

| Aspect | Detail |
|--------|--------|
| **Why Requested** | "We need a WAF to block attacks." |
| **Why Problematic** | Building WAF logic in Express middleware reinvents what Cloudflare, AWS WAF, or nginx rate limiting does better. In-app WAFs are brittle, CPU-intensive, and always behind real WAFs in pattern detection. |
| **Alternative** | Use a reverse proxy or CDN with built-in WAF capabilities (Cloudflare free tier, nginx). Focus in-app security on proper input validation, parameterized queries, and output encoding. |

### AF-3. Client-Side Credit Balance Enforcement

| Aspect | Detail |
|--------|--------|
| **Why Requested** | Show a "you cannot do this" message on the frontend before the request is sent, preventing wasted roundtrips. |
| **Why Problematic** | Client-side balance checks are always bypassable. If the frontend is the only guard, attackers bypass it trivially. It also leads to a false sense of security, potentially causing the team to relax server-side checks. |
| **Alternative** | Server-side credit checks remain the authority (as currently implemented). The frontend may show a warning using the cached balance from `/api/v1/credits`, but the server always enforces. Never remove server-side checks because the frontend "handles it." |

### AF-4. Overly Aggressive Rate Limiting

| Aspect | Detail |
|--------|--------|
| **Why Requested** | "Lock everything down tight -- 1 request per second per user." |
| **Why Problematic** | Overly strict limits frustrate legitimate users, especially during normal browsing (page loads trigger multiple API calls). Users on mobile with high latency may trigger limits due to retries. Aggressive limits are a denial of service against your own users. |
| **Alternative** | Tiered limits that match usage patterns: generous on reads (120/min), moderate on analysis (10/hr for free, 30/hr for premium), strict only on auth (5/30s). Monitor actual usage patterns before tightening. |

### AF-5. Roll-Your-Own Encryption for API Keys

| Aspect | Detail |
|--------|--------|
| **Why Requested** | "Encrypt API keys in the database instead of hashing." |
| **Why Problematic** | Encryption is reversible -- if the encryption key is compromised, all API keys are exposed. Hashing (SHA-256, as currently implemented) is one-way and correct for API keys. You never need to recover the original key (user sees it once at creation). |
| **Alternative** | Keep SHA-256 hashing (already implemented correctly). This follows the same pattern as GitHub, Stripe, and AWS for API key storage. |

### AF-6. Session-Based Auth (Replace JWTs)

| Aspect | Detail |
|--------|--------|
| **Why Requested** | "Sessions are more secure than JWTs because they can be revoked immediately." |
| **Why Problematic** | The app already has a working JWT system with httpOnly cookies, short-lived access tokens (15m), and refresh tokens. Replacing the entire auth system is a rewrite with significant regression risk. Sessions require server-side storage (Redis or DB) which adds infrastructure. |
| **Alternative** | Keep JWT auth. Add refresh token rotation (D-4) for revocation capability. The short access token lifetime (15m) already limits the exposure window of a compromised token. |

---

## Feature Dependencies

```
TS-1 (Atomic Credits)
    |
    +-- TS-2 (Idempotency Keys) -- both prevent duplicate/invalid charges
    |
    +-- D-1 (Duplicate Account Detection) -- prevents credit abuse at source

TS-3 (Per-Key Rate Limiting)
    |
    +-- TS-4 (Key Scope Enforcement) -- both strengthen API key security
    |
    +-- D-2 (Abuse Detection) -- rate limit data feeds anomaly detection

TS-5 (CSRF Protection)
    +-- requires: existing cookie-based auth
    +-- blocks: nothing (independent)

TS-6 (Input Validation)
    +-- enhances: TS-7 (XSS Prevention) -- validated input reduces attack surface
    +-- enhances: TS-1 (Atomic Credits) -- validates credit operation parameters

TS-7 (XSS Prevention) + TS-8 (Security Headers)
    +-- complementary: both reduce XSS attack surface

TS-9 (Secure JWT)
    +-- enhances: D-4 (Refresh Token Rotation) -- both harden token security

TS-10 (Security Logging)
    +-- enhances: D-2 (Abuse Detection) -- logs are the data source for detection
    +-- enhances: all other features -- logging validates they work correctly

D-4 (Refresh Token Rotation)
    +-- requires: new DB table (RefreshToken)
    +-- requires: TS-9 (Secure JWT) -- fix JWT secret issues first
```

### Dependency Notes

- **TS-1 requires TS-6:** Validating credit amounts and operation types before processing prevents injection into the credit system.
- **TS-3 before D-2:** Per-key rate limiting data is needed before abuse detection can analyze patterns.
- **TS-9 before D-4:** Fix the JWT secret fallback before building token rotation on top of it.
- **TS-10 enhances everything:** Security logging should be implemented early because it validates that all other security features are working and provides forensic capability from day one.

---

## MVP Definition (v1.1 Launch Requirements)

### Launch With (Critical for Public Deployment)

- [x] **TS-1: Atomic Credit Deductions** -- prevents financial loss from race conditions
- [x] **TS-2: Idempotency Keys** -- prevents double-charging on retries
- [x] **TS-3: Per-Key Rate Limiting** -- enforces the rate limits already promised in the schema
- [x] **TS-4: Key Scope Enforcement** -- prevents permission bypass
- [x] **TS-5: CSRF Protection** -- required for cookie-based auth per OWASP
- [x] **TS-6: Input Validation Audit** -- close injection vectors
- [x] **TS-7: XSS Prevention** -- sanitize stored content
- [x] **TS-8: Security Headers** -- harden Helmet config
- [x] **TS-9: Secure JWT Config** -- eliminate hardcoded secret fallback
- [x] **TS-10: Security Logging** -- detect attacks from day one

### Add After Launch (v1.1.x)

- [ ] **D-1: Duplicate Account Detection** -- add when free tier abuse is observed
- [ ] **D-4: Refresh Token Rotation** -- significant auth flow change, needs careful testing
- [ ] **D-5: CSP Nonces** -- adds complexity to frontend build, defer if `'unsafe-inline'` for styles is acceptable

### Future Consideration (v2+)

- [ ] **D-2: Abuse Detection** -- needs usage data to calibrate thresholds; build after sufficient traffic
- [ ] **D-3: Request Signing** -- only needed when API keys are shared with external developers (Milestone 2)
- [ ] **D-6: API Deprecation Headers** -- useful when v2 API is planned

---

## Feature Prioritization Matrix

| Feature | User/Security Value | Implementation Cost | Priority |
|---------|---------------------|---------------------|----------|
| TS-1: Atomic Credits | HIGH (prevents financial bugs) | MEDIUM | P1 |
| TS-2: Idempotency Keys | HIGH (prevents double charges) | MEDIUM | P1 |
| TS-3: Per-Key Rate Limiting | HIGH (enforces existing contract) | MEDIUM | P1 |
| TS-4: Key Scope Enforcement | HIGH (prevents authz bypass) | LOW | P1 |
| TS-5: CSRF Protection | HIGH (OWASP requirement) | MEDIUM | P1 |
| TS-6: Input Validation | HIGH (injection prevention) | MEDIUM | P1 |
| TS-7: XSS Prevention | HIGH (data integrity) | LOW | P1 |
| TS-8: Security Headers | MEDIUM (defense in depth) | LOW | P1 |
| TS-9: Secure JWT Config | HIGH (auth bypass prevention) | LOW | P1 |
| TS-10: Security Logging | MEDIUM (detection capability) | MEDIUM | P1 |
| D-1: Duplicate Accounts | MEDIUM (credit abuse) | HIGH | P2 |
| D-4: Token Rotation | MEDIUM (token theft defense) | MEDIUM | P2 |
| D-5: CSP Nonces | LOW (incremental XSS defense) | MEDIUM | P3 |
| D-2: Abuse Detection | MEDIUM (proactive defense) | HIGH | P3 |
| D-3: Request Signing | LOW (external API security) | HIGH | P3 |
| D-6: Deprecation Headers | LOW (API hygiene) | LOW | P3 |

**Priority key:**
- P1: Must have for v1.1 launch (all table stakes)
- P2: Should have, add when feasible post-launch
- P3: Nice to have, defer to future milestones

---

## Recommended Implementation Order

The order is driven by dependencies and risk reduction. Tackle the highest-risk items first so that subsequent features build on a secure foundation.

**Phase 1 -- Foundations (Do First)**
1. TS-9: Secure JWT Configuration (10 minutes, eliminates critical auth bypass)
2. TS-10: Security Logging (enables monitoring for all subsequent changes)
3. TS-8: Security Headers (quick Helmet config hardening)

**Phase 2 -- Credit System Integrity**
4. TS-1: Atomic Credit Deductions (core financial security)
5. TS-2: Idempotency Keys (complements atomic credits)

**Phase 3 -- API Protection**
6. TS-4: Key Scope Enforcement (low effort, high impact)
7. TS-3: Per-Key Rate Limiting (enforce existing schema contract)

**Phase 4 -- OWASP Hardening**
8. TS-6: Input Validation Audit (systematic pass over all routes)
9. TS-7: XSS Prevention (sanitization on ingestion + CSP tightening)
10. TS-5: CSRF Protection (requires frontend changes for token handling)

---

## Competitor/Industry Feature Analysis

| Feature | Stripe | GitHub | YouTube Data API | Our Approach |
|---------|--------|--------|------------------|--------------|
| API key hashing | SHA-256 | SHA-256 | OAuth 2.0 | SHA-256 (already correct) |
| Rate limiting | Per-key sliding window | Per-token, per-IP | Per-project quotas | Per-key sliding window (TS-3) |
| Idempotency | `Idempotency-Key` header | N/A | N/A | `Idempotency-Key` header (TS-2) |
| CSRF | Token-based | Double submit cookie | N/A (API-only) | Double submit cookie (TS-5) |
| Credit atomicity | Stripe uses double-entry ledger | N/A | N/A | Atomic transactions (TS-1) |
| Key scoping | Restricted keys with granular perms | Fine-grained PATs | API key + OAuth scopes | Permission-based scoping (TS-4) |
| Abuse detection | ML-based fraud detection | Rate limiting + CAPTCHA | Quota enforcement | Rule-based flagging (D-2) |
| Token rotation | N/A (API keys) | Token rotation on PATs | Token refresh | Refresh token rotation (D-4) |

---

## Sources

- [OWASP Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html)
- [OWASP Top 10:2025](https://owasp.org/Top10/2025/en/)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Prisma Transactions and Batch Queries](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)
- [Prisma SELECT FOR UPDATE discussion (Issue #8580)](https://github.com/prisma/prisma/issues/8580)
- [IETF Idempotency-Key Header Draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)
- [csrf-csrf npm package](https://www.npmjs.com/package/csrf-csrf)
- [csrf-csrf GitHub (Double Submit Cookie Pattern)](https://github.com/Psifi-Solutions/csrf-csrf)
- [rate-limit-redis GitHub](https://github.com/express-rate-limit/rate-limit-redis)
- [Rate Limiting in Express.js (Better Stack)](https://betterstack.com/community/guides/scaling-nodejs/rate-limiting-express/)
- [OWASP Top 10 2025 vs 2021 (Equixly)](https://equixly.com/blog/2025/12/01/owasp-top-10-2025-vs-2021/)
- [OWASP 2025 Changes (GitLab)](https://about.gitlab.com/blog/2025-owasp-top-10-whats-changed-and-why-it-matters/)
- [Multi-Account Fraud Prevention (Didit)](https://didit.me/blog/multi-account-fraud-detection-prevention/)
- [Idempotency Keys in REST APIs (Zuplo)](https://zuplo.com/learning-center/implementing-idempotency-keys-in-rest-apis-a-complete-guide)
- [API Rate Limiting and Abuse Prevention in Node.js](https://arunangshudas.com/blog/api-rate-limiting-and-abuse-prevention-strategies-in-node-js-for-high-traffic-apis/)

---
*Feature research for: v1.1 Security Hardening*
*Researched: 2026-02-22*
