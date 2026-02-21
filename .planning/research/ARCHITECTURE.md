# Architecture Research: Security Hardening Integration

**Domain:** Security hardening for existing Express.js + Prisma + JWT web application
**Researched:** 2026-02-22
**Confidence:** HIGH

## System Overview: Current vs. Hardened Architecture

### Current Architecture (Pre-Hardening)

```
Client (Next.js 15)
    |
    v
Express.js Server (api/server.js)
    |
    +-- helmet (basic security headers)
    +-- cors (origin whitelist)
    +-- express-rate-limit (IP-based, 4 limiters)
    +-- requestIdMiddleware
    |
    v
Route Middleware Chain
    |
    +-- optionalAuth / requireAuth (JWT or API key)
    +-- creditDeductionMiddleware (check-then-deduct, non-atomic)
    +-- usageLogger (request telemetry)
    |
    v
Route Handlers --> Services --> Prisma --> PostgreSQL
```

### Target Architecture (Post-Hardening)

```
Client (Next.js 15)
    |
    v
Express.js Server (api/server.js)
    |
    +-- helmet (ENHANCED: strict CSP, full header suite)
    +-- cors (unchanged)
    +-- cookieParser (BUG FIX: currently imported but never registered)
    +-- [NEW] csrf-csrf (Double Submit Cookie for state-changing routes)
    +-- express-rate-limit (ENHANCED: per-key + per-tier limiters)
    +-- requestIdMiddleware
    +-- [NEW] requestSanitizer (XSS/injection scrubbing)
    |
    v
Route Middleware Chain
    |
    +-- optionalAuth / requireAuth (ENHANCED: token type enforcement)
    +-- [NEW] apiKeyRateLimit (per-key dynamic limits from DB)
    +-- [REWRITTEN] creditDeductionMiddleware (atomic via $transaction)
    +-- [NEW] replayGuard (idempotency key enforcement)
    +-- [NEW] abuseDetector (behavioral pattern flagging)
    +-- usageLogger (ENHANCED: security event logging)
    |
    v
Route Handlers --> Services --> Prisma ($transaction) --> PostgreSQL
                                                             |
                                                    [NEW] version column on CreditBalance
                                                    [NEW] SecurityEvent model
                                                    [NEW] idempotency_key on CreditTransaction
```

## Component Inventory: New vs. Modified

### Files to CREATE (New Components)

| File | Purpose | Depends On |
|------|---------|------------|
| `api/middleware/csrf.js` | CSRF protection via Double Submit Cookie pattern | `csrf-csrf` package, `cookieParser` |
| `api/middleware/sanitize.js` | Input sanitization (XSS, HTML injection) | `express-validator` or custom |
| `api/middleware/abuseDetection.js` | Behavioral abuse detection and flagging | `services/security/`, Prisma |
| `api/middleware/replayGuard.js` | Idempotency key enforcement for credit operations | Prisma, `CreditTransaction` model |
| `services/security/abuseService.js` | Abuse pattern analysis and scoring | Prisma, `SecurityEvent` model |
| `services/security/fingerprintService.js` | Server-side request fingerprinting for duplicate detection | `express-fingerprint` or custom |

### Files to MODIFY (Existing Components)

| File | Changes | Scope |
|------|---------|-------|
| `api/server.js` | Register `cookieParser()`, CSRF middleware, sanitizer, tighten helmet, tighten CORS | Medium |
| `api/middleware/auth.js` | Separate access/refresh token secrets, enforce `aud`/`iss` claims in JWT | Small |
| `api/middleware/credits.js` | Rewrite `creditDeductionMiddleware` to use Prisma `$transaction`, add replay guard | Large |
| `services/credits/creditService.js` | Rewrite `deductCredits` with `$transaction` + optimistic locking (version field) | Large |
| `api/middleware/validate.js` | Add sanitization pass (strip HTML/scripts), add missing schemas | Medium |
| `api/middleware/usage.js` | Add security event logging alongside usage logging | Small |
| `api/middleware/errorHandler.js` | Ensure error messages never leak internal state in production | Small |
| `api/routes/auth.js` | Add CSRF token rotation on login/register, tighten cookie attributes | Medium |
| `api/routes/analyze.js` | Add idempotency key support, enforce validated schemas | Small |
| `api/routes/keys.js` | Add scope validation, restrict key creation rate | Small |
| `prisma/schema.prisma` | Add `version` to CreditBalance, add `idempotencyKey` to CreditTransaction, add `SecurityEvent` model | Medium |

### Files UNCHANGED

| File | Why No Changes |
|------|----------------|
| `services/scrapers/*` | Comment scraping is not a security surface |
| `services/sentiment_analysers/*` | AI providers are not a security surface |
| `service_managers/*` | Orchestration layer has no auth/credit concerns |
| `index.js` (CLI) | CLI is a local tool, not exposed to network |
| `frontend/*` | Frontend changes are minimal (CSRF token header injection at most) |
| `db/index.js` | Prisma client singleton is fine; transactions happen in service layer |

## Architectural Patterns

### Pattern 1: Atomic Credit Deduction via Prisma Interactive Transactions

**What:** Replace the current check-then-deduct pattern (two separate queries) with a single Prisma `$transaction` that reads the balance, validates sufficiency, and writes the deduction atomically.

**Why current approach is vulnerable:** The existing `creditDeductionMiddleware` calls `creditService.hasCredits()` (a SELECT), then later calls `creditService.deductCredits()` (an UPDATE). Between these two calls, a concurrent request could also pass the check, leading to a double-spend race condition where a user's balance goes negative.

**When to use:** Every credit-consuming operation (analyze, transcript insights).

**Trade-offs:** Interactive transactions hold a database connection for the duration of the callback. Keep logic minimal -- no network calls inside the transaction.

**Example:**

```javascript
// services/credits/creditService.js - REWRITTEN deductCredits
async function deductCredits(userId, amount, options = {}) {
  const { description, metadata, idempotencyKey } = options

  return prisma.$transaction(async (tx) => {
    // 1. Read current balance WITH lock (serializable within transaction)
    const balance = await tx.creditBalance.findUnique({
      where: { userId },
    })

    if (!balance) {
      throw new CreditError('NO_BALANCE', 'Credit balance not found')
    }

    // 2. Check idempotency (replay protection)
    if (idempotencyKey) {
      const existing = await tx.creditTransaction.findFirst({
        where: { idempotencyKey },
      })
      if (existing) {
        return { success: true, deduplicated: true, transaction: existing }
      }
    }

    // 3. Calculate availability
    const availableFree = balance.freeCredits - balance.freeUsed
    const totalAvailable = availableFree + balance.balance

    if (totalAvailable < amount) {
      throw new CreditError('INSUFFICIENT_CREDITS',
        `Need ${amount}, have ${totalAvailable}`)
    }

    // 4. Optimistic lock check (version field)
    const freeDeduction = Math.min(availableFree, amount)
    const paidDeduction = amount - freeDeduction

    const updated = await tx.creditBalance.updateMany({
      where: { id: balance.id, version: balance.version },
      data: {
        freeUsed: { increment: freeDeduction },
        balance: { decrement: paidDeduction },
        lifetimeUsed: { increment: amount },
        version: { increment: 1 },
      },
    })

    if (updated.count === 0) {
      throw new CreditError('CONCURRENT_MODIFICATION',
        'Balance was modified concurrently, please retry')
    }

    // 5. Record transaction (inside same tx)
    const transaction = await tx.creditTransaction.create({
      data: {
        userId,
        type: 'debit',
        amount: -amount,
        balanceAfter: totalAvailable - amount,
        description,
        metadata,
        idempotencyKey,
      },
    })

    return { success: true, newBalance: totalAvailable - amount, transaction }
  }, {
    isolationLevel: 'Serializable', // strongest isolation for financial ops
    timeout: 5000, // 5s max
  })
}
```

### Pattern 2: Double Submit Cookie CSRF Protection

**What:** Use the `csrf-csrf` package to implement stateless CSRF protection using the Double Submit Cookie pattern. A cryptographically random token is set in a cookie AND must be sent back in a custom header on every state-changing request.

**Why this over Synchronizer Token:** The app is stateless (JWT auth, no server sessions). The Double Submit Cookie pattern does not require server-side session storage, which matches the existing architecture. The deprecated `csurf` package should not be used -- `csrf-csrf` is the recommended replacement as of 2025.

**When to use:** All POST/PUT/PATCH/DELETE routes accessed by the browser frontend. API key-authenticated requests are exempt (they are inherently CSRF-safe because the API key itself acts as an unguessable token).

**Trade-offs:** Requires the frontend to read the CSRF token from a cookie and include it as a header. Does NOT protect API-key-only endpoints (by design -- API keys are not vulnerable to CSRF).

**Example:**

```javascript
// api/middleware/csrf.js
const { doubleCsrf } = require('csrf-csrf')

const { doubleCsrfProtection, generateToken } = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  cookieName: '__csrf',
  cookieOptions: {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  },
  getTokenFromRequest: (req) => req.headers['x-csrf-token'],
})

// Skip CSRF for API-key authenticated requests
function csrfProtection(req, res, next) {
  if (req.headers['x-api-key']) {
    return next() // API keys are inherently CSRF-safe
  }
  return doubleCsrfProtection(req, res, next)
}

module.exports = { csrfProtection, generateToken }
```

### Pattern 3: Per-Key Dynamic Rate Limiting

**What:** Replace the static IP-based rate limiter with a composite limiter that respects per-API-key rate limits stored in the database. Each API key already has a `rateLimit` field (default 60 req/min) that is currently unused.

**Why current approach is insufficient:** The existing `apiKeyRateLimit` function in `auth.js` is a stub (`next()` passthrough). IP-based rate limiting has false positives (shared IPs) and false negatives (IP rotation).

**When to use:** All API-key-authenticated requests.

**Trade-offs:** Requires an in-memory store (or Redis for multi-instance) to track per-key request counts. The existing `express-rate-limit` supports custom `keyGenerator` and `limit` functions.

**Example:**

```javascript
// In server.js or a new middleware file
const rateLimit = require('express-rate-limit')

function createPerKeyLimiter() {
  return rateLimit({
    windowMs: 60 * 1000, // 1 minute
    limit: (req) => {
      // Use per-key limit if API key auth, otherwise default
      return req.apiKey?.rateLimit || 60
    },
    keyGenerator: (req) => {
      // Per-key if API key, per-IP otherwise
      if (req.apiKey) return `apikey:${req.apiKey.id}`
      if (req.user) return `user:${req.user.id}`
      return req.ip
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Rate limit exceeded' },
      })
    },
  })
}
```

### Pattern 4: Idempotency Key for Replay Protection

**What:** State-changing credit operations accept an optional `X-Idempotency-Key` header. If the same key has been seen before, return the original result instead of processing again. Stored alongside the `CreditTransaction` record.

**Why:** Protects against network retries, client bugs, and deliberate replay attacks that could cause duplicate deductions or duplicate credit additions.

**When to use:** POST routes that mutate credits (analyze, transcript-insights).

**Trade-offs:** Adds a unique index to `CreditTransaction.idempotencyKey`. Negligible storage overhead. Must handle key collisions gracefully.

## Data Flow Changes

### Credit Deduction Flow: Before vs. After

**BEFORE (vulnerable):**

```
Request --> optionalAuth --> creditDeductionMiddleware
                                |
                                +-- hasCredits(userId, cost)  [SELECT - non-locking]
                                |       ...time passes, another request could sneak in...
                                +-- [response interceptor] deductCredits(userId, cost)  [UPDATE]
                                        |
                                        +-- Separate SELECT + UPDATE (non-atomic)
```

**AFTER (tamper-proof):**

```
Request --> optionalAuth --> replayGuard (check X-Idempotency-Key)
                                |
                                v
                         creditDeductionMiddleware
                                |
                                +-- prisma.$transaction(async (tx) => {
                                |     balance = tx.creditBalance.findUnique(userId)
                                |     if (insufficient) throw
                                |     if (version mismatch) throw
                                |     tx.creditBalance.updateMany(where: {version})
                                |     tx.creditTransaction.create({idempotencyKey})
                                |   })
                                |
                                v
                         Route Handler (analysis)
```

### Authentication Flow: Fixes Required

```
CURRENT BUG:
  cookieParser is imported but NEVER registered as middleware.
  Result: req.cookies is always undefined.
  Impact: Cookie-based JWT auth is BROKEN -- only Authorization header works.
  The frontend sets httpOnly cookies on login but can never read them back.

FIX:
  server.js line ~144, add: app.use(cookieParser())
  Must be registered BEFORE any route that accesses req.cookies.
```

### Security Event Logging Flow (New)

```
Any Middleware --> detects anomaly --> securityService.logEvent({
                                         userId, ipAddress, eventType,
                                         severity, details, requestId
                                      })
                                         |
                                         v
                                  SecurityEvent table (async, non-blocking)
                                         |
                                         v
                              abuseService.checkThresholds(userId)
                                  --> flag account if thresholds exceeded
```

## Schema Changes

### New Model: SecurityEvent

```prisma
model SecurityEvent {
  id          Int      @id @default(autoincrement())
  userId      Int?     @map("user_id")
  ipAddress   String?  @map("ip_address")
  eventType   String   @map("event_type")
  // Types: RATE_LIMIT_HIT, INVALID_TOKEN, CSRF_VIOLATION,
  //        REPLAY_ATTEMPT, CONCURRENT_CREDIT_CONFLICT,
  //        SUSPICIOUS_SIGNUP, BRUTE_FORCE_ATTEMPT
  severity    String   @default("low")  // low, medium, high, critical
  details     Json?
  requestId   String?  @map("request_id")
  createdAt   DateTime @default(now()) @map("created_at")

  @@index([userId])
  @@index([eventType])
  @@index([createdAt])
  @@index([ipAddress])
  @@map("security_events")
}
```

### Modified Model: CreditBalance (add version column)

```prisma
model CreditBalance {
  // ... existing fields ...
  version     Int      @default(0)  // Optimistic locking version
}
```

### Modified Model: CreditTransaction (add idempotency key)

```prisma
model CreditTransaction {
  // ... existing fields ...
  idempotencyKey String?  @unique @map("idempotency_key")
}
```

## Recommended Project Structure (New Files Only)

```
api/
  middleware/
    auth.js               # MODIFY: JWT claim validation, separate secrets
    credits.js            # MODIFY: atomic transaction, replay guard integration
    csrf.js               # NEW: Double Submit Cookie CSRF protection
    sanitize.js           # NEW: Input sanitization middleware
    abuseDetection.js     # NEW: Request pattern analysis middleware
    replayGuard.js        # NEW: Idempotency key enforcement
    validate.js           # MODIFY: add missing schemas, sanitization
    usage.js              # MODIFY: security event logging
    errorHandler.js       # MODIFY: scrub sensitive data from production errors
  server.js               # MODIFY: register cookieParser, CSRF, sanitizer
services/
  credits/
    creditService.js      # MODIFY: $transaction, optimistic locking
  security/               # NEW: security service directory
    abuseService.js       # NEW: abuse detection and scoring
    fingerprintService.js # NEW: server-side fingerprinting
    index.js              # NEW: security service exports
prisma/
  schema.prisma           # MODIFY: SecurityEvent, version column, idempotency key
  migrations/             # NEW: migration for schema changes
```

### Structure Rationale

- **`api/middleware/`**: All new security middleware follows the existing pattern of one-file-per-concern. Each can be composed independently in route chains.
- **`services/security/`**: Follows the existing `services/{domain}/` convention. Abuse detection is complex enough to warrant its own service layer rather than being embedded in middleware.
- **Schema changes are additive**: No existing columns are removed or renamed. Only new columns and a new model are added. This ensures zero downtime migration.

## Integration Points

### Where Each Security Feature Plugs In

| Feature | Integration Point | Existing Code Touched | New Code |
|---------|-------------------|----------------------|----------|
| Atomic credits | `creditService.deductCredits` | Complete rewrite of function body | None (rewrite in place) |
| Optimistic locking | `prisma/schema.prisma` + `creditService` | Add `version` field, use in updateMany | None |
| Replay guard | `api/middleware/replayGuard.js` + routes | Add to analyze/transcript route chains | New middleware file |
| CSRF protection | `api/server.js` + `api/middleware/csrf.js` | Register in server.js middleware chain | New middleware file |
| Cookie parser fix | `api/server.js` | Add `app.use(cookieParser())` | None (one line) |
| Input sanitization | `api/middleware/sanitize.js` + `server.js` | Register globally in server.js | New middleware file |
| Helmet hardening | `api/server.js` | Tighten helmet() configuration object | None (config change) |
| Per-key rate limits | `api/middleware/auth.js` or new file | Replace stub `apiKeyRateLimit` | Small new middleware |
| Security event log | `services/security/` + middleware | Add logging calls in existing middleware | New service + model |
| Abuse detection | `api/middleware/abuseDetection.js` | Hook into auth and credit middleware | New middleware + service |
| Duplicate account | `services/auth/authService.js` + schema | Add fingerprint checks to register | Small additions |

### Middleware Chain Order (server.js)

The final middleware registration order must be:

```javascript
// 1. Security headers (first -- sets response headers for all responses)
app.use(helmet({ /* hardened config */ }))

// 2. CORS (must be early for preflight handling)
app.use(cors({ /* existing config */ }))

// 3. Cookie parser (MUST be before any middleware that reads cookies)
app.use(cookieParser())

// 4. Body parsing
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// 5. Request ID (tracking for all requests)
app.use(requestIdMiddleware)

// 6. Input sanitization (BEFORE validation, AFTER body parsing)
app.use(sanitizeMiddleware)

// 7. Rate limiters (specific routes first, general fallback last)
app.use('/api/v1/auth/login', authLimiter)
app.use('/api/v1/auth/register', authLimiter)
app.use('/api/v1/analyze', analyzeLimiter)
// ... etc

// 8. CSRF protection (AFTER cookie parser, BEFORE routes)
//    Applied to state-changing routes only
app.use('/api/v1/auth', csrfProtection)
app.use('/api/v1/credits', csrfProtection)
app.use('/api/v1/keys', csrfProtection)
app.use('/api/v1/analyze', csrfProtection)

// 9. Routes (existing mount points)
// 10. 404 handler
// 11. Error handler (LAST)
```

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Middleware -> CreditService | Direct function call | Transaction boundary is INSIDE the service, not the middleware |
| Middleware -> AbuseService | Async fire-and-forget | Never blocks the request pipeline |
| Auth Middleware -> SecurityService | Async fire-and-forget for logging | Logs failed auth attempts |
| CreditService -> Prisma | `$transaction` callback | Interactive transaction with Serializable isolation |
| Frontend -> CSRF | Cookie + header | Frontend reads `__csrf` cookie, sends as `X-CSRF-Token` header |

## Anti-Patterns

### Anti-Pattern 1: Check-Then-Act Without Transaction

**What people do:** Read a balance, check if sufficient, then update in a separate query (the current implementation).
**Why it's wrong:** Race condition. Two concurrent requests can both see sufficient balance and both deduct, resulting in a negative balance.
**Do this instead:** Use Prisma `$transaction` with `isolationLevel: 'Serializable'` to make the check-and-deduct atomic. Use `updateMany` with a version field for optimistic locking as an additional safety net.

### Anti-Pattern 2: Same JWT Secret for All Token Types

**What people do:** Use a single `JWT_SECRET` for access tokens, refresh tokens, and verification tokens (the current implementation).
**Why it's wrong:** A refresh token could be used as an access token if the middleware only checks signature validity. The current code checks `payload.type`, which is better than nothing, but a dedicated secret per type makes token confusion structurally impossible.
**Do this instead:** Use `JWT_SECRET` for access tokens, `JWT_REFRESH_SECRET` for refresh tokens, and `JWT_VERIFY_SECRET` for email verification tokens. Each secret is a different env var.

### Anti-Pattern 3: CSRF Protection on API Key Routes

**What people do:** Apply CSRF protection uniformly to all routes.
**Why it's wrong:** API keys are sent explicitly by the client (in `X-API-Key` header), not automatically by the browser. Requiring CSRF tokens for API-key-only consumers adds friction without security benefit.
**Do this instead:** Skip CSRF for requests authenticated via API key. Only enforce CSRF for cookie-based (JWT) authentication.

### Anti-Pattern 4: Blocking Security Logging

**What people do:** `await securityService.logEvent(...)` in the hot path.
**Why it's wrong:** If the logging database is slow or fails, it delays or breaks the user's request.
**Do this instead:** Fire-and-forget with `.catch(console.error)`. Security logging must never block or fail the primary request.

### Anti-Pattern 5: Network Calls Inside Interactive Transactions

**What people do:** Make HTTP requests or slow queries inside a `prisma.$transaction` callback.
**Why it's wrong:** Interactive transactions hold a database connection for the entire callback duration. Slow callbacks cause connection pool exhaustion and deadlocks.
**Do this instead:** Do all external lookups BEFORE opening the transaction. Only include the minimum read-check-write logic inside the `$transaction` callback.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-1k users | In-memory rate limit stores (express-rate-limit default MemoryStore) are fine. Single PostgreSQL instance handles all transactions. |
| 1k-10k users | Consider moving rate limit counters to Redis for durability across server restarts. Add database connection pooling configuration to Prisma. Monitor Serializable transaction retry rates. |
| 10k+ users | Redis mandatory for rate limiting. Consider read replicas for security event queries. Idempotency key cleanup job (prune old keys after TTL). Dedicated security event table partitioning by date. |

### Scaling Priorities

1. **First bottleneck:** Serializable transactions on `CreditBalance`. Under heavy concurrent load, transactions may retry frequently. Mitigation: The optimistic locking version check means most retries resolve in one attempt. If retry rate exceeds 5%, consider relaxing to `RepeatableRead` isolation.
2. **Second bottleneck:** SecurityEvent table growth. If logging every rate limit hit, this table grows fast. Mitigation: Only log above a severity threshold, add a TTL-based cleanup cron job.

## Build Order (Dependency-Aware)

The following order respects dependencies -- each phase can be built and tested independently.

**Phase 1: Foundation (no new features, just fixes and schema prep)**
1. Fix `cookieParser` registration in `server.js`
2. Tighten `helmet()` configuration
3. Schema migration: add `version` to CreditBalance, `idempotencyKey` to CreditTransaction, add SecurityEvent model

**Phase 2: Credit System Tamper-Proofing**
4. Rewrite `creditService.deductCredits` with `$transaction` + optimistic locking
5. Rewrite `creditDeductionMiddleware` to use new atomic service
6. Add `replayGuard` middleware (idempotency key)
7. Add security event logging for credit anomalies

**Phase 3: API Protection**
8. Implement per-key dynamic rate limiting (replace `apiKeyRateLimit` stub)
9. Add CSRF protection middleware (`csrf-csrf`)
10. Tighten API key creation (scope validation, creation rate limits)
11. Add abuse detection service and middleware

**Phase 4: OWASP Hardening**
12. Add input sanitization middleware
13. Tighten Zod schemas for all remaining routes
14. Separate JWT secrets per token type
15. Add security event monitoring queries/endpoints
16. Final OWASP audit pass (check all headers, error leakage, etc.)

## Pre-Existing Bugs Found During Research

| Bug | File | Impact | Fix Phase |
|-----|------|--------|-----------|
| `cookieParser` imported but never registered | `api/server.js` | Cookie-based JWT auth is broken; `req.cookies` always undefined | Phase 1 |
| `apiKeyRateLimit` is a passthrough stub | `api/middleware/auth.js` | Per-key rate limits in DB are never enforced | Phase 3 |
| Credit deduction is non-atomic (TOCTOU race condition) | `services/credits/creditService.js` | Possible double-spend under concurrent requests | Phase 2 |
| Single JWT secret for all token types | `api/middleware/auth.js` | Token confusion possible (mitigated by type field check) | Phase 4 |

## Sources

- [Prisma Transactions and Batch Queries Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) - HIGH confidence
- [OWASP Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) - HIGH confidence
- [Express.js Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html) - HIGH confidence
- [csrf-csrf npm package (Double Submit Cookie)](https://www.npmjs.com/package/csrf-csrf) - HIGH confidence
- [Express.js csurf deprecation announcement](https://expressjs.com/2025/05/16/express-cleanup-legacy-packages.html) - HIGH confidence
- [Helmet.js documentation](https://helmetjs.github.io/) - HIGH confidence
- [express-rate-limit npm package](https://www.npmjs.com/package/express-rate-limit) - HIGH confidence
- [API Rate Limiting and Abuse Prevention in Node.js](https://arunangshudas.com/blog/api-rate-limiting-and-abuse-prevention-strategies-in-node-js-for-high-traffic-apis/) - MEDIUM confidence
- [How to Secure Node.js APIs Against OWASP Top 10 (2026)](https://oneuptime.com/blog/post/2026-01-06-nodejs-api-security-owasp-top-10/view) - MEDIUM confidence
- [Prisma Optimistic Concurrency Discussion](https://github.com/prisma/prisma/discussions/24993) - MEDIUM confidence
- [Fingerprint.js for Duplicate Account Prevention](https://fingerprint.com/blog/prevent-multiple-signups-tutorial) - MEDIUM confidence

---
*Architecture research for: Security Hardening (v1.1) -- YouTube Comment Analyzer*
*Researched: 2026-02-22*
