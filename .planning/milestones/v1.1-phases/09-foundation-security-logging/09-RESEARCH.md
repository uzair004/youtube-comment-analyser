# Phase 9: Foundation & Security Logging - Research

**Researched:** 2026-02-22
**Domain:** Express.js auth bug fixes + structured security event logging
**Confidence:** HIGH

## Summary

Phase 9 addresses three confirmed auth bugs in the Express.js backend and introduces structured security event logging. The bugs are well-understood single-line or small fixes: (1) `cookieParser` is imported but never registered as middleware, breaking cookie-based JWT auth; (2) `JWT_SECRET` falls back to a hardcoded insecure default instead of crashing on missing env var; (3) CORS `allowedHeaders` omits `X-API-Key`, causing browser-based API key auth to fail silently. The logging work introduces a lightweight structured logger that emits JSON to stdout for credit operations, auth events, and rate limit violations.

The codebase currently uses `console.log` / `console.error` / `console.warn` throughout (40+ call sites across the `api/` directory). This phase does NOT require replacing all of those -- it only needs to add structured logging for security-relevant events as specified by LOG-01, LOG-02, and LOG-03. General application logging migration can happen later.

**Primary recommendation:** Fix the three auth bugs first (they are preconditions for the rest of v1.1), then create a dedicated security logger module using pino that emits structured JSON to stdout. Wire it into credit operations and auth flows. Do not introduce a database table for logs.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Audit log granularity for credit operations: Full context per log entry -- user ID, amount deducted, old balance, new balance, which analysis triggered it, video URL, request ID, timestamp. Rich enough to reconstruct exactly what happened without querying other tables.
- Audit log granularity for auth events: Identity + context -- user ID/email, event type, success/fail, IP address, user agent, failure reason (e.g. "expired token", "wrong password"), timestamp. Captures enough to detect patterns (repeated failures from same IP, unusual user agents).
- Log storage: Structured JSON to stdout only -- no database table for logs. Keeps the app simple; logs can be piped to any external aggregator (CloudWatch, Datadog, etc.) when needed.
- Log severity levels: Leveled logging with distinct severities -- INFO for normal events (successful login, credit deduction), WARN for suspicious activity (failed auth attempts, unusual patterns), ERROR for critical issues (missing JWT_SECRET, startup failures).

### Claude's Discretion
- Auth error response messages (generic vs specific)
- Startup validation behavior beyond JWT_SECRET
- Log output format details (exact JSON field names, structure)
- Choice of logging library or approach (console, winston, pino, etc.)
- Error handling patterns for the auth bug fixes

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | cookieParser middleware is registered so cookie-based JWT auth functions correctly | Bug confirmed: `cookieParser` is imported on line 9 of `server.js` but never called as `app.use(cookieParser())`. Fix is a single line addition. Must be placed before route handlers and after body parsers. See "Pattern 1: cookieParser Registration" below. |
| AUTH-02 | JWT secret fallback is removed -- app refuses to start without explicit JWT_SECRET env var | Bug confirmed: `auth.js` line 14 has `const JWT_SECRET = process.env.JWT_SECRET \|\| 'dev-secret-change-in-production'`. The fallback must be removed and `validateEnv.js` must add JWT_SECRET to the required vars list. App should call `process.exit(1)` when missing. See "Pattern 2: JWT_SECRET Enforcement" below. |
| AUTH-03 | CORS configuration allows X-API-Key header for browser-based API key auth | Bug confirmed: `server.js` line 138 has `allowedHeaders: ['Content-Type', 'Authorization']`. Must add `'X-API-Key'` to this array. The auth middleware already reads from `req.headers['x-api-key']` (auth.js line 119) but browsers strip it in cross-origin requests because CORS preflight rejects it. See "Pattern 3: CORS X-API-Key Fix" below. |
| LOG-01 | Credit operations (deductions, balance changes) produce audit log entries | The `deductCredits()` and `addCredits()` functions in `services/credits/creditService.js` are the integration points. After each credit operation, emit a structured log entry with user ID, amount, old balance, new balance, operation type, request ID, and timestamp. See "Pattern 4: Credit Audit Logging" below. |
| LOG-02 | Auth events (login, signup, token refresh, failed attempts) are logged with metadata | The `authService.js` functions (`register`, `login`, `refreshTokens`) and the auth middleware (`requireAuth`) are the integration points. Log success and failure events with user ID/email, event type, IP, user agent, and failure reason. See "Pattern 5: Auth Event Logging" below. |
| LOG-03 | Rate limit violations and abuse detection triggers are logged for review | The rate limiter `handler` callbacks in `server.js` (lines 52-59, 75-83) are the integration points. Log when a rate limit is triggered with IP, endpoint, user ID if authenticated, and the specific limiter that fired. See "Pattern 6: Rate Limit Violation Logging" below. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| pino | ^9.6.0 | Structured JSON logger | 5x faster than winston, JSON output by default, minimal config needed, designed for containerized environments where you pipe stdout to log aggregators. Perfect match for "structured JSON to stdout" requirement. |
| cookie-parser | ^1.4.7 | Parse Cookie header into req.cookies | Already installed in package.json but not registered as middleware. No version change needed. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| pino-pretty | ^13.0.0 | Human-readable log formatting for development | Dev dependency only. Pipe pino output through it during development: `node server.js \| pino-pretty`. Never use in production. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| pino | winston | Winston is more configurable with transports but slower (5x), requires more setup for JSON output, and is heavier. For "JSON to stdout" pino is the simpler, faster choice. |
| pino | console.log with JSON.stringify | No dependency added, but loses leveled logging, child loggers, request context binding, timestamp formatting, and safe serialization of circular objects. Would need to hand-roll all of that. |
| pino | bunyan | Bunyan is effectively unmaintained (last release years ago). Pino is its spiritual successor. |

**Installation:**
```bash
npm install pino@^9.6.0
npm install --save-dev pino-pretty@^13.0.0
```

## Architecture Patterns

### Recommended Project Structure
```
api/
├── lib/
│   └── logger.js           # Central pino logger instance + child logger factories
├── middleware/
│   └── auth.js              # Modified: remove JWT_SECRET fallback
├── config/
│   └── validateEnv.js       # Modified: add JWT_SECRET to required vars
├── server.js                # Modified: register cookieParser(), fix CORS allowedHeaders
services/
├── auth/
│   └── authService.js       # Modified: add security event logging to login/register/refresh
├── credits/
│   └── creditService.js     # Modified: add audit logging to deductCredits/addCredits
```

### Pattern 1: cookieParser Registration (AUTH-01)
**What:** Register the already-imported `cookieParser` middleware
**When to use:** Immediately -- this is a prerequisite for cookie-based JWT auth
**Where in server.js:** After body parsing middleware, before route handlers. Specifically after `express.urlencoded()` and before `requestIdMiddleware`.

```javascript
// server.js -- CURRENT (broken):
// Line 9: const cookieParser = require('cookie-parser')
// ... cookieParser is never used ...

// FIX: Add after line 145 (express.urlencoded), before line 148 (requestIdMiddleware)
app.use(cookieParser())
```

**Why this placement matters:** cookieParser must run before any middleware that reads `req.cookies` (auth middleware, refresh token routes). It must run after body parsing because it only handles the Cookie header, not the body.

**Confidence:** HIGH -- confirmed by reading server.js and auth.js. The import exists on line 9, `req.cookies` is read in auth middleware on line 108 and auth routes on line 132, but `app.use(cookieParser())` is never called.

### Pattern 2: JWT_SECRET Enforcement (AUTH-02)
**What:** Remove the insecure fallback default for JWT_SECRET and crash on startup if missing
**Two files need changes:**

```javascript
// api/middleware/auth.js -- CURRENT (line 14):
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production'

// FIX:
const JWT_SECRET = process.env.JWT_SECRET
// No fallback. If undefined, jwt.sign() and jwt.verify() will throw,
// but we prevent that by crashing at startup via validateEnv.
```

```javascript
// api/config/validateEnv.js -- Add JWT_SECRET to required vars:
const requiredVars = {
  production: [
    'DATABASE_URL',
    'POSTGRES_PASSWORD',
  ],
  always: [
    'JWT_SECRET',  // ADD THIS -- required in all environments
  ],
}
```

The `validateEnv()` function already calls `process.exit(1)` in production when required vars are missing (line 91-93). For development, it logs errors but continues. The phase requirement says "Application refuses to start when JWT_SECRET environment variable is missing" -- so we need to make `validateEnv()` also exit in development for JWT_SECRET specifically, or move JWT_SECRET to the always-exit category.

**Recommendation:** Make `validateEnv()` always exit (not just in production) when `JWT_SECRET` is missing. A missing JWT secret is a security issue in any environment. Modify the exit logic:

```javascript
// After collecting errors, before the production-only exit check:
const criticalVars = ['JWT_SECRET']
const hasCriticalError = errors.some(e =>
  criticalVars.some(v => e.includes(v))
)

if (errors.length > 0) {
  // ... print errors ...
  if (isProduction || hasCriticalError) {
    process.exit(1)
  }
}
```

**Confidence:** HIGH -- confirmed by reading auth.js line 14 and validateEnv.js. The fallback `'dev-secret-change-in-production'` is a known insecure pattern.

### Pattern 3: CORS X-API-Key Fix (AUTH-03)
**What:** Add `X-API-Key` to the CORS `allowedHeaders` array
**Single-line fix:**

```javascript
// server.js -- CURRENT (line 138):
allowedHeaders: ['Content-Type', 'Authorization'],

// FIX:
allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
```

**Why this matters:** Without this, browsers send a CORS preflight (OPTIONS) request for cross-origin requests containing `X-API-Key`. The server responds that this header is not allowed, so the browser strips it. The auth middleware then sees no API key and falls through to JWT auth, which also fails if there is no JWT token. The user gets an "Authentication required" error with no indication that CORS is the cause.

**Confidence:** HIGH -- confirmed by reading server.js line 138 and auth.js line 119.

### Pattern 4: Credit Audit Logging (LOG-01)
**What:** Emit structured log entries when credit balances change
**Integration point:** `services/credits/creditService.js` -- `deductCredits()` and `addCredits()` functions

```javascript
// lib/logger.js -- create a child logger for credit operations
const logger = require('./logger')
const creditLogger = logger.child({ component: 'credits' })

// In deductCredits(), after the balance update succeeds:
creditLogger.info({
  event: 'credit_deduction',
  userId,
  amount,
  oldBalance: totalAvailable,
  newBalance: newTotal,
  reason: options.description,
  metadata: options.metadata,
  requestId: options.requestId,
}, 'Credit deduction completed')

// In addCredits(), after the balance update succeeds:
creditLogger.info({
  event: 'credit_addition',
  userId,
  amount,
  oldBalance: previousTotal,
  newBalance: newTotal,
  type: options.type,
  reason: options.description,
  reference: options.reference,
}, 'Credits added')
```

**User requirement:** "Rich enough to reconstruct exactly what happened without querying other tables" -- the log entry must include user ID, amount, old balance, new balance, which analysis triggered it, video URL, request ID, timestamp. Pino adds timestamps automatically.

**Confidence:** HIGH -- the integration points are clear from reading creditService.js.

### Pattern 5: Auth Event Logging (LOG-02)
**What:** Log auth events with identity and context metadata
**Integration points:** `services/auth/authService.js` functions and `api/middleware/auth.js`

```javascript
const authLogger = logger.child({ component: 'auth' })

// Successful login:
authLogger.info({
  event: 'login_success',
  userId: user.id,
  email: user.email,
  ip: options.ip,
  userAgent: options.userAgent,
}, 'User logged in')

// Failed login:
authLogger.warn({
  event: 'login_failure',
  email,
  reason: 'invalid_credentials',  // or 'account_disabled', 'email_not_verified'
  ip: options.ip,
  userAgent: options.userAgent,
}, 'Login attempt failed')

// Registration:
authLogger.info({
  event: 'signup',
  userId: user.id,
  email: user.email,
  ip: options.ip,
}, 'New user registered')

// Token refresh:
authLogger.info({
  event: 'token_refresh',
  userId: user.id,
}, 'Access token refreshed')

// Failed auth middleware (requireAuth):
authLogger.warn({
  event: 'auth_rejected',
  reason: 'invalid_token',  // or 'expired_token', 'invalid_api_key', etc.
  ip: req.ip,
  userAgent: req.headers['user-agent'],
  path: req.path,
}, 'Authentication rejected')
```

**Key design decision:** The auth service functions (`login`, `register`, `refreshTokens`) currently don't receive IP/userAgent. The route handlers have access to `req.ip` and `req.headers['user-agent']`. Two options:
1. Pass IP/userAgent as parameters to service functions (cleaner separation)
2. Log in route handlers instead of service functions (less separation but simpler)

**Recommendation:** Pass IP/userAgent as an options parameter to service functions. This keeps logging centralized in the service layer and avoids scattering log calls across route files.

**Confidence:** HIGH -- integration points confirmed by reading authService.js and auth routes.

### Pattern 6: Rate Limit Violation Logging (LOG-03)
**What:** Log rate limit triggers with context
**Integration points:** The `handler` callbacks in rate limiter configurations in `server.js`

```javascript
const securityLogger = logger.child({ component: 'security' })

// In each rate limiter's handler callback:
const analyzeLimiter = rateLimit({
  // ... existing config ...
  handler: (req, res) => {
    securityLogger.warn({
      event: 'rate_limit_exceeded',
      limiter: 'analyze',
      ip: req.ip,
      userId: req.user?.id || null,
      path: req.path,
      method: req.method,
    }, 'Rate limit exceeded on analyze endpoint')

    res.status(429).json({ /* existing response */ })
  },
})
```

**Note:** The general `apiLimiter` uses `message` instead of `handler`. To add logging, convert it to use `handler` instead.

**Confidence:** HIGH -- rate limiter configurations are clearly visible in server.js lines 31-99.

### Anti-Patterns to Avoid
- **Writing logs to a database table:** The user explicitly decided "structured JSON to stdout only -- no database table for logs." Logging to the database would add latency to every operation and couple log availability to database uptime.
- **Using console.log for security events:** `console.log` lacks structured output, log levels, child loggers, and safe serialization. It is fine for general app output but not for security audit trails.
- **Logging sensitive data:** Never log passwords, full JWT tokens, or API key values. Log user IDs, emails, and key prefixes only.
- **Synchronous logging in hot paths:** Pino is async by default, which is correct. Never use `pino.destination({ sync: true })` in production.
- **Replacing all console.log calls in this phase:** That would be scope creep. This phase only adds security event logging. General logging migration is a separate concern.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Structured JSON logging | Custom `JSON.stringify` wrapper around console.log | pino | Pino handles timestamps, log levels, child loggers, circular reference safety, async I/O, and process crash safety (final flush). A hand-rolled solution would need to reimplement all of this. |
| Cookie parsing | Manual `Cookie` header parsing | cookie-parser (already installed) | Cookie parsing has edge cases around encoding, signed cookies, and multiple cookies with the same name. The library handles all of this. |
| Log level filtering | Custom `if (level >= threshold)` checks | pino log levels | Pino's level system is baked in, zero-cost for disabled levels (the function call is skipped entirely, not just the output). |

**Key insight:** The three auth bug fixes are all single-line or few-line changes to existing files. The logging work is the main effort, but pino's API is simple enough that the logging module itself is ~30 lines. The bulk of the work is wiring log calls into the right places in existing service functions.

## Common Pitfalls

### Pitfall 1: cookieParser placement order
**What goes wrong:** Registering `cookieParser()` after route handlers or after auth middleware. The cookies would not be parsed when auth middleware runs, so `req.cookies` remains undefined.
**Why it happens:** Express middleware order matters but it is easy to add a new `app.use()` in the wrong position.
**How to avoid:** Place `app.use(cookieParser())` immediately after `express.urlencoded()` and before any route-handling middleware. The current server.js has a clear sequential structure -- insert it between body parsing (line 145) and `requestIdMiddleware` (line 148).
**Warning signs:** `req.cookies` is undefined in auth middleware after the fix. Check middleware order.

### Pitfall 2: JWT_SECRET removal breaks tests or dev startup
**What goes wrong:** Removing the `JWT_SECRET` fallback without updating `.env.example` or test setup causes the app to crash in development or CI.
**Why it happens:** Developers rely on the insecure default during development. Removing it without providing an alternative breaks the workflow.
**How to avoid:** When removing the fallback: (1) add `JWT_SECRET` to `.env.example` with a placeholder value, (2) update any CI/test configuration to set `JWT_SECRET`, (3) ensure `validateEnv()` provides a clear error message telling the developer what to set.
**Warning signs:** App crashes on startup with cryptic `jwt.sign` error instead of the friendly "Missing JWT_SECRET" message from validateEnv.

### Pitfall 3: Logging sensitive data in audit entries
**What goes wrong:** Accidentally logging full passwords, JWT tokens, API key values, or other secrets in structured log entries.
**Why it happens:** When logging "full context" for debugging, it is tempting to log the entire request body or all headers.
**How to avoid:** Create an explicit allowlist of fields to log for each event type. Never log `req.body.password`, `req.headers.authorization` (full token), or full API key values. Log `req.apiKey?.keyPrefix` (first 8 chars) instead of the full key.
**Warning signs:** Grep log output for patterns like `"password":`, `"ey..."` (JWT prefix), or `"yt_live_"` followed by a long string.

### Pitfall 4: Passing request context to service layer for logging
**What goes wrong:** The service layer (`authService.js`, `creditService.js`) does not have access to `req.ip`, `req.headers['user-agent']`, or `req.requestId` because services are called with domain data only (email, password, userId, amount).
**Why it happens:** Clean architecture separates HTTP concerns from business logic. The service layer intentionally does not know about Express request objects.
**How to avoid:** Pass an `options` or `context` object from the route handler to the service function containing the request metadata needed for logging. Example: `authService.login({ email, password }, { ip: req.ip, userAgent: req.headers['user-agent'], requestId: req.requestId })`.
**Warning signs:** Auth event logs missing IP address and user agent because the service function has no access to request context.

### Pitfall 5: Rate limit handler vs message property
**What goes wrong:** The `apiLimiter` (line 31) uses the `message` property instead of `handler`. When you use `message`, express-rate-limit sends the response automatically and there is no callback to hook into for logging.
**Why it happens:** `message` is simpler for basic rate limiting. `handler` gives you a callback where you can add custom logic like logging.
**How to avoid:** Convert rate limiters that use `message` to use `handler` instead, so you can log the violation before sending the response. The `analyzeLimiter` and `authLimiter` already use `handler` and can have logging added directly.
**Warning signs:** Rate limit violations on the general API limiter are not appearing in logs while analyze/auth limiter violations are.

## Code Examples

Verified patterns from official sources:

### Creating the Logger Module
```javascript
// api/lib/logger.js
const pino = require('pino')

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  // In production, output pure JSON. In dev, pino-pretty handles formatting.
  ...(process.env.NODE_ENV !== 'production' && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
  }),
})

// Pre-built child loggers for security domains
const authLogger = logger.child({ component: 'auth' })
const creditLogger = logger.child({ component: 'credits' })
const securityLogger = logger.child({ component: 'security' })

module.exports = {
  logger,
  authLogger,
  creditLogger,
  securityLogger,
}
```

**Note on pino-pretty in dev:** Using the `transport` option in the pino constructor is the recommended approach for pino v9. It runs pino-pretty in a worker thread, keeping the main thread fast. In production, omit the transport entirely for raw JSON output.

**Source:** [Pino documentation - Transports](https://getpino.io/#/docs/transports), [Pino Logger Guide - SigNoz](https://signoz.io/guides/pino-logger/)

### Structured Credit Audit Log Entry
```javascript
// Example output (JSON to stdout in production):
{
  "level": 30,
  "time": 1708617600000,
  "component": "credits",
  "event": "credit_deduction",
  "userId": 42,
  "amount": 10,
  "oldBalance": 90,
  "newBalance": 80,
  "reason": "VIDEO_ANALYSIS",
  "videoUrl": "https://youtube.com/watch?v=abc123",
  "requestId": "a1b2c3d4e5f6",
  "msg": "Credit deduction completed"
}
```

### Structured Auth Event Log Entry
```javascript
// Failed login (level: WARN)
{
  "level": 40,
  "time": 1708617600000,
  "component": "auth",
  "event": "login_failure",
  "email": "user@example.com",
  "reason": "invalid_credentials",
  "ip": "192.168.1.100",
  "userAgent": "Mozilla/5.0 ...",
  "msg": "Login attempt failed"
}
```

### Auth Service Function Signature Change
```javascript
// CURRENT:
async function login({ email, password }) { ... }

// AFTER (add context parameter):
async function login({ email, password }, context = {}) {
  const { ip, userAgent, requestId } = context
  // ... existing logic ...

  // On success:
  authLogger.info({ event: 'login_success', userId: user.id, email, ip, userAgent, requestId },
    'User logged in')

  // On failure (in catch block):
  authLogger.warn({ event: 'login_failure', email, reason: err.code, ip, userAgent, requestId },
    'Login attempt failed')
}
```

### Route Handler Passing Context
```javascript
// api/routes/auth.js -- login route
router.post('/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body
    const result = await authService.login(
      { email, password },
      { ip: req.ip, userAgent: req.headers['user-agent'], requestId: req.requestId }
    )
    // ... set cookies, send response ...
  } catch (err) {
    handleAuthError(res, err)
  }
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| winston for all Node.js logging | pino for performance-critical apps, winston for transport-heavy apps | 2022-2023 | Pino v9 is now the go-to for JSON-to-stdout logging in containerized apps. Winston remains popular for apps needing file rotation, database transports, etc. |
| Console.log with string formatting | Structured JSON logging to stdout | Industry shift 2020-2023 | Cloud log aggregators (CloudWatch, Datadog, ELK) expect structured JSON. String logs require parsing regex. |
| Logging to files with rotation | Stdout-only, let container runtime handle collection | Docker/K8s standard | 12-factor app methodology. The app should not manage log files. |

**Deprecated/outdated:**
- `bunyan`: Effectively unmaintained. Use pino as its successor.
- `debug` module for security logging: `debug` is for development debugging, not audit trails. It has no structured output and is disabled by default.
- Writing logs to database tables: Adds latency, couples availability, and creates a chicken-and-egg problem for database connection failures.

## Open Questions

1. **Should failed auth attempts in requireAuth middleware be logged?**
   - What we know: The `requireAuth` middleware in `auth.js` handles invalid/expired tokens and invalid API keys. These are auth failures that should be logged per LOG-02.
   - What's unclear: Whether logging every failed auth attempt in middleware (which runs on every protected request) would produce too much log volume for legitimate "token expired, refreshing" flows.
   - Recommendation: Log all failures at WARN level. Volume is manageable because (a) token refresh is a separate endpoint and (b) legitimate clients get a new token before the old one expires. Repeated failures from the same IP at high frequency genuinely indicate suspicious activity.

2. **Should the existing `console.error` calls in route handlers be migrated?**
   - What we know: There are 40+ `console.error` calls across the `api/` directory for non-security operational errors.
   - What's unclear: Whether migrating them to pino is in scope for this phase.
   - Recommendation: Out of scope for Phase 9. This phase adds security logging only. A future phase can migrate general application logging to pino for consistency.

3. **How to pass request context through the credit middleware chain?**
   - What we know: `creditDeductionMiddleware` calls `deductCreditsOnSuccess` which calls `creditService.deductCredits()`. The request ID and video URL need to reach the credit service for audit logging.
   - What's unclear: Whether to pass context through each function call or use a different pattern.
   - Recommendation: Pass via the existing `options` parameter: `deductCredits(userId, amount, { ...existingOptions, requestId: req.requestId, videoUrl: req.body.url })`. The `metadata` field in `options` already carries `endpoint` and `method` from the credits middleware.

## Sources

### Primary (HIGH confidence)
- Codebase audit of `api/server.js`, `api/middleware/auth.js`, `api/config/validateEnv.js`, `services/auth/authService.js`, `services/credits/creditService.js` -- all bugs confirmed by direct code reading
- [Pino documentation](https://getpino.io/) -- API, transports, child loggers, log levels
- [Pino Logger Guide - SigNoz](https://signoz.io/guides/pino-logger/) -- Configuration examples for pino v9
- Prior v1.1 research: `.planning/research/PITFALLS.md` (Pitfalls 3, 7, 8), `.planning/research/STACK.md`, `.planning/research/ARCHITECTURE.md`

### Secondary (MEDIUM confidence)
- [Pino vs Winston comparison - Better Stack](https://betterstack.com/community/comparisons/pino-vs-winston/) -- Performance benchmarks, feature comparison
- [Node.js Logging Best Practices - Various](https://www.dash0.com/guides/nodejs-logging-libraries) -- Ecosystem survey confirming pino as standard for JSON stdout logging

### Tertiary (LOW confidence)
- None -- all findings verified against codebase and official documentation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- pino is the clear choice for JSON-to-stdout structured logging. cookie-parser already installed.
- Architecture: HIGH -- all integration points identified by reading the actual source files. Bug fixes are confirmed single-line changes.
- Pitfalls: HIGH -- pitfalls are based on the actual code structure (middleware order, service function signatures, rate limiter configuration).

**Research date:** 2026-02-22
**Valid until:** 2026-03-22 (stable domain, no fast-moving dependencies)
