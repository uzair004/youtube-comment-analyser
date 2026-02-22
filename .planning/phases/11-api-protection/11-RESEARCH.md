# Phase 11: API Protection - Research

**Researched:** 2026-02-22
**Domain:** Per-API-key rate limiting, Redis-backed sliding window, burst detection and gradual throttling
**Confidence:** HIGH

## Summary

Phase 11 requires enforcing per-API-key rate limits using a Redis-backed sliding window algorithm and detecting/throttling abusive burst patterns. The existing codebase already has IP-based rate limiting via `express-rate-limit` (fixed window, in-memory) and a `rateLimit` field on the `ApiKey` Prisma model (default 60 requests/minute). The task is to add a **new** per-key rate limiting layer that reads each key's configured limit from the database, enforces it via Redis sorted sets (true sliding window), and layers burst detection with gradual response delays on top.

Redis is not currently in the stack (docker-compose has only PostgreSQL). It must be added as a new service. The `ioredis` client library is the recommended choice for Node.js Redis connectivity -- it has 10M+ weekly downloads, proven stability, and native sorted set command support needed for the sliding window implementation.

**Primary recommendation:** Build a custom sliding window rate limiter service using `ioredis` + Redis sorted sets (ZADD/ZREMRANGEBYSCORE/ZCARD via Lua script for atomicity). Wire it as Express middleware that runs after `requireAuth` (so `req.apiKey` is populated). Layer burst detection on top using a short-window counter (1-second window) that triggers progressive response delays via `setTimeout` before the response is sent.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Global rate limit per API key (single bucket across all endpoints, not per-endpoint)
- Sliding window algorithm for fair request distribution
- Redis-backed storage for rate limit state (persistent across restarts, supports horizontal scaling)
- Default limit: 60 requests per minute per API key
- Gradual throttle on burst detection -- progressively slow down responses before hard blocking
- Abuse events logged as structured security log entries (using Phase 9 pino logging infrastructure)
- No database flagging or external notifications -- log-only approach, reviewed via log monitoring
- Rate limit headers (X-RateLimit-Remaining, Retry-After) included only on 429 responses, not on every request

### Claude's Discretion
- Escalation model for repeated abuse (auto-suspend after N violations vs throttle-only)
- Exact burst detection thresholds (requests per second that trigger throttling)
- Throttle delay curve (how aggressively delays increase)
- Redis key structure and TTL management

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| API-01 | Per-API-key rate limits are enforced using the existing rateLimit field in the database | Sliding window rate limiter reads `req.apiKey.rateLimit` (already populated by `requireAuth` middleware) and enforces it via Redis sorted sets. The `ApiKey.rateLimit` field already exists in Prisma schema with default value 60. |
| API-02 | Abuse detection identifies burst patterns and anomalous usage, auto-throttling offenders | Burst detection uses a separate short-window Redis counter (1-second sliding window). When burst threshold is exceeded, progressive response delays are applied via middleware. Security log entries produced via existing `securityLogger`. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| ioredis | ^5.8.2 | Redis client for Node.js | 10M+ weekly downloads, proven stability, native sorted set support, async/await, auto-reconnect. Preferred over node-redis for its maturity and feature set. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Redis (server) | 7-alpine | In-memory data store for rate limit state | Docker service, required for all rate limiting operations |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| ioredis | node-redis (redis npm) | node-redis has official Redis backing but ioredis has wider adoption and more mature API. Either works; ioredis is simpler for sorted set operations. |
| Custom sliding window | rate-limit-redis + express-rate-limit | `rate-limit-redis` uses fixed window, NOT sliding window. Does not meet the locked decision. |
| Custom sliding window | rate-limiter-flexible | Uses fixed window internally ("much faster than rolling window" per their docs). Does not meet the locked decision. |
| Custom sliding window | express-slow-down | Built on express-rate-limit (fixed window). Useful for delay mechanics but not for the core sliding window requirement. |

**Installation:**
```bash
npm install ioredis
```

No other npm packages needed. The sliding window and burst detection are implemented as custom middleware using ioredis commands directly.

## Architecture Patterns

### Recommended Project Structure
```
api/
├── lib/
│   ├── logger.js              # (existing) Pino structured logger
│   └── redis.js               # NEW: ioredis client singleton + connection management
├── middleware/
│   ├── auth.js                # (existing) Sets req.apiKey with rateLimit field
│   ├── rateLimiter.js         # NEW: Per-key sliding window rate limit middleware
│   └── burstDetector.js       # NEW: Burst detection + gradual throttle middleware
└── services/
    └── (none needed -- logic is in middleware + redis.js)
```

### Pattern 1: Redis Client Singleton
**What:** Single ioredis connection instance shared across all middleware
**When to use:** Always -- one connection is sufficient for this use case
**Example:**
```javascript
// api/lib/redis.js
const Redis = require('ioredis')

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379'

const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    if (times > 10) return null // Stop retrying after 10 attempts
    return Math.min(times * 200, 2000) // Exponential backoff, max 2s
  },
  lazyConnect: false, // Connect immediately
})

redis.on('error', (err) => {
  // Log but don't crash -- rate limiting degrades gracefully
  securityLogger.error({ event: 'redis_error', error: err.message }, 'Redis connection error')
})

module.exports = { redis }
```

### Pattern 2: Sliding Window Rate Limiter via Lua Script
**What:** Atomic Redis Lua script that prunes expired entries, counts current window, and conditionally adds new entry
**When to use:** Every API-key-authenticated request
**Example:**
```javascript
// Lua script for atomic sliding window check
const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local window_ms = tonumber(ARGV[1])
local max_requests = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local request_id = ARGV[4]

local window_start = now - window_ms
redis.call('ZREMRANGEBYSCORE', key, '-inf', window_start)

local current_count = redis.call('ZCARD', key)

if current_count >= max_requests then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry_after = 0
  if #oldest > 0 then
    retry_after = math.ceil((tonumber(oldest[2]) + window_ms - now) / 1000)
  end
  return {0, current_count, retry_after}
end

redis.call('ZADD', key, now, request_id)
redis.call('PEXPIRE', key, window_ms + 1000)

return {1, current_count + 1, 0}
`
// Returns: [allowed(0|1), currentCount, retryAfterSeconds]
```
**Source:** Redis official sliding window log pattern + OneUptime implementation guide (verified against Redis ZADD/ZCARD docs)

### Pattern 3: Burst Detection with Progressive Delay
**What:** Short-window (1-second) counter that detects rapid-fire requests and applies increasing response delays
**When to use:** Layered on top of rate limiter -- catches abusive patterns within the allowed rate
**Example:**
```javascript
// Burst detection: count requests in last 1 second
// If > threshold (e.g., 10 req/sec), apply delay
// Delay curve: delayMs = Math.min(baseDelay * (burstCount - threshold), maxDelay)
// e.g., baseDelay=200ms, maxDelay=5000ms
// 11th req/sec: 200ms delay, 12th: 400ms, ... 35th+: 5000ms (capped)

async function detectBurst(apiKeyId) {
  const key = `burst:${apiKeyId}`
  const now = Date.now()
  const windowMs = 1000 // 1-second window

  // Use same Lua pattern but with 1-second window
  // Returns current count in window
  const count = await redis.eval(BURST_COUNT_SCRIPT, 1, key, windowMs, now, `${now}:${Math.random()}`)
  return count
}
```

### Pattern 4: Graceful Degradation on Redis Failure
**What:** If Redis is unavailable, rate limiting is skipped and requests proceed (fail-open)
**When to use:** Always -- Redis failure should not block API functionality
**Example:**
```javascript
async function rateLimiterMiddleware(req, res, next) {
  // Only applies to API key auth
  if (!req.apiKey) return next()

  try {
    const result = await checkRateLimit(req.apiKey)
    if (!result.allowed) {
      // Set headers only on 429
      res.set('X-RateLimit-Remaining', '0')
      res.set('Retry-After', String(result.retryAfter))
      return res.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message: `Rate limit exceeded. Try again in ${result.retryAfter} seconds.` }
      })
    }
    next()
  } catch (err) {
    // Redis down -- fail open, log warning
    securityLogger.warn({ event: 'rate_limit_degraded', error: err.message }, 'Rate limiter unavailable, allowing request')
    next()
  }
}
```

### Anti-Patterns to Avoid
- **Per-endpoint rate limits:** User decision is global per-key bucket. Do NOT create separate limits per route.
- **Headers on every response:** User decision is headers only on 429. Do NOT add X-RateLimit-* to successful responses.
- **Database queries for rate checks:** Rate limit value is already on `req.apiKey.rateLimit` (loaded in `requireAuth`). No additional DB query needed.
- **Blocking on Redis failure:** Always fail-open. Rate limiting is a protection layer, not a gating requirement.
- **Replacing existing IP-based rate limiters:** The existing `express-rate-limit` limiters (apiLimiter, analyzeLimiter, authLimiter, readLimiter) serve a different purpose (IP-based protection). Keep them. The new per-key limiter is an additional layer.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Redis connection management | Custom connection pool | ioredis built-in connection handling | ioredis handles reconnection, retries, and connection pooling internally |
| Atomic multi-step Redis operations | Sequential ZREMRANGEBYSCORE + ZCARD + ZADD | Single Lua script via `redis.eval()` | Non-atomic operations have race conditions between check and add |
| Unique sorted set members | Counter-based or sequential IDs | `${timestamp}:${Math.random()}` format | Prevents collision at same millisecond without external state |
| Redis key cleanup | Manual expiration logic | PEXPIRE in the Lua script | Redis handles TTL natively; sorted set auto-expires when key expires |

**Key insight:** The sliding window algorithm is simple enough (one Lua script, ~15 lines) that a custom implementation is cleaner and more correct than fighting library abstractions that don't support true sliding windows. Every major library evaluated uses fixed windows internally.

## Common Pitfalls

### Pitfall 1: Race Conditions in Rate Limit Check
**What goes wrong:** Checking count and adding entry in separate Redis commands allows concurrent requests to both pass the check
**Why it happens:** Multiple requests arrive simultaneously, all read the same count before any adds
**How to avoid:** Use a single Lua script that atomically checks AND adds. The Lua script approach ensures ZREMRANGEBYSCORE + ZCARD + ZADD execute as one atomic operation.
**Warning signs:** Rate limits occasionally exceeded by 1-2 requests under load

### Pitfall 2: Redis Memory Growth with Sorted Sets
**What goes wrong:** Sorted sets grow unbounded if PEXPIRE is not set or ZREMRANGEBYSCORE fails
**Why it happens:** Without TTL, old keys persist even after activity stops
**How to avoid:** Always set PEXPIRE in the Lua script (windowMs + buffer). The ZREMRANGEBYSCORE at the start of each check also prunes old entries.
**Warning signs:** Redis memory usage growing over time, `DBSIZE` increasing

### Pitfall 3: Clock Skew in Distributed Environments
**What goes wrong:** Different app instances have slightly different system clocks, causing inconsistent window calculations
**Why it happens:** System clocks drift, especially in containers
**How to avoid:** Use `Date.now()` from the application (not Redis TIME), which is consistent per-request. Since all instances talk to the same Redis, the timestamps are comparable. For production, consider using Redis TIME command if clock drift is significant.
**Warning signs:** Inconsistent rate limiting behavior between different server instances

### Pitfall 4: Burst Detection False Positives
**What goes wrong:** Legitimate batch operations (e.g., CI/CD pipelines) get throttled as abuse
**Why it happens:** Burst threshold too low or too rigid
**How to avoid:** Set burst threshold conservatively high (recommendation: 10+ requests/second). Log bursts at WARN level but only apply delays, never hard-block from burst detection alone. The rate limiter handles hard blocking.
**Warning signs:** Support tickets about slow API responses from programmatic users

### Pitfall 5: Forgetting to Handle JWT-Authenticated Requests
**What goes wrong:** JWT users (web UI) are not rate limited, or crash because `req.apiKey` is null
**Why it happens:** Rate limiter assumes all authenticated requests have an API key
**How to avoid:** Skip the per-key rate limiter when `req.authMethod !== 'apiKey'`. JWT users are still protected by the existing IP-based `express-rate-limit`.
**Warning signs:** Errors in rate limiter middleware for web UI users

### Pitfall 6: Redis Connection Not Ready at Startup
**What goes wrong:** First requests fail because Redis is still connecting
**Why it happens:** ioredis connects asynchronously; server may accept requests before Redis is ready
**How to avoid:** ioredis queues commands while connecting (default behavior). Verify with a `redis.ping()` at startup and log the result. The `lazyConnect: false` default handles this.
**Warning signs:** First few requests after restart have rate limiter errors

## Code Examples

Verified patterns from official sources:

### Redis Client Setup (ioredis)
```javascript
// api/lib/redis.js
// Source: ioredis npm docs (https://www.npmjs.com/package/ioredis)
const Redis = require('ioredis')
const { securityLogger } = require('./logger')

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379'

const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    if (times > 10) return null
    return Math.min(times * 200, 2000)
  },
})

redis.on('error', (err) => {
  securityLogger.error(
    { event: 'redis_connection_error', error: err.message },
    'Redis connection error'
  )
})

redis.on('connect', () => {
  securityLogger.info({ event: 'redis_connected' }, 'Redis connected')
})

module.exports = { redis }
```

### Sliding Window Lua Script
```javascript
// Source: Redis sorted set patterns (https://redis.io/tutorials/howtos/ratelimiting/)
const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local window_ms = tonumber(ARGV[1])
local max_requests = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local request_id = ARGV[4]

local window_start = now - window_ms
redis.call('ZREMRANGEBYSCORE', key, '-inf', window_start)

local current_count = redis.call('ZCARD', key)

if current_count >= max_requests then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry_after = 0
  if #oldest > 0 then
    retry_after = math.ceil((tonumber(oldest[2]) + window_ms - now) / 1000)
  end
  return {0, current_count, retry_after}
end

redis.call('ZADD', key, now, request_id)
redis.call('PEXPIRE', key, window_ms + 1000)

return {1, current_count + 1, 0}
`
```

### Rate Limiter Middleware
```javascript
// api/middleware/rateLimiter.js
const { redis } = require('../lib/redis')
const { securityLogger } = require('../lib/logger')

const WINDOW_MS = 60 * 1000 // 1 minute (matches rateLimit field unit)

async function apiKeyRateLimiter(req, res, next) {
  // Only rate-limit API key auth; JWT users use existing IP-based limiters
  if (!req.apiKey) return next()

  const key = `rl:${req.apiKey.id}`
  const limit = req.apiKey.rateLimit // From DB, default 60
  const now = Date.now()
  const requestId = `${now}:${Math.random().toString(36).slice(2, 10)}`

  try {
    const result = await redis.eval(
      SLIDING_WINDOW_SCRIPT, 1, key,
      WINDOW_MS, limit, now, requestId
    )

    const [allowed, count, retryAfter] = result

    if (!allowed) {
      securityLogger.warn({
        event: 'api_key_rate_limit_exceeded',
        apiKeyId: req.apiKey.id,
        userId: req.user.id,
        limit,
        count,
        retryAfter,
        ip: req.ip,
        path: req.path,
        method: req.method,
      }, 'API key rate limit exceeded')

      res.set('X-RateLimit-Remaining', '0')
      res.set('Retry-After', String(retryAfter))
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
        },
      })
    }

    next()
  } catch (err) {
    securityLogger.warn(
      { event: 'rate_limiter_error', error: err.message, apiKeyId: req.apiKey.id },
      'Rate limiter unavailable, allowing request'
    )
    next() // Fail open
  }
}
```

### Burst Detection Middleware
```javascript
// api/middleware/burstDetector.js
const { redis } = require('../lib/redis')
const { securityLogger } = require('../lib/logger')

const BURST_WINDOW_MS = 1000  // 1-second window
const BURST_THRESHOLD = 10    // Requests per second before throttling starts
const BASE_DELAY_MS = 200     // Initial delay per excess request
const MAX_DELAY_MS = 5000     // Maximum delay cap

const BURST_SCRIPT = `
local key = KEYS[1]
local window_ms = tonumber(ARGV[1])
local now = tonumber(ARGV[2])
local request_id = ARGV[3]

local window_start = now - window_ms
redis.call('ZREMRANGEBYSCORE', key, '-inf', window_start)
redis.call('ZADD', key, now, request_id)
redis.call('PEXPIRE', key, window_ms + 500)

return redis.call('ZCARD', key)
`

async function burstDetector(req, res, next) {
  if (!req.apiKey) return next()

  try {
    const key = `burst:${req.apiKey.id}`
    const now = Date.now()
    const requestId = `${now}:${Math.random().toString(36).slice(2, 10)}`

    const count = await redis.eval(BURST_SCRIPT, 1, key, BURST_WINDOW_MS, now, requestId)

    if (count > BURST_THRESHOLD) {
      const excess = count - BURST_THRESHOLD
      const delay = Math.min(BASE_DELAY_MS * excess, MAX_DELAY_MS)

      securityLogger.warn({
        event: 'burst_detected',
        apiKeyId: req.apiKey.id,
        userId: req.user.id,
        requestsInSecond: count,
        delayMs: delay,
        ip: req.ip,
        path: req.path,
      }, 'Burst pattern detected, throttling response')

      await new Promise(resolve => setTimeout(resolve, delay))
    }

    next()
  } catch (err) {
    // Fail open
    next()
  }
}
```

### Docker Compose Redis Service
```yaml
# Addition to docker-compose.yml
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5
    restart: unless-stopped
```

### Middleware Wiring in Routes
```javascript
// In server.js or route files, after requireAuth:
// requireAuth -> burstDetector -> apiKeyRateLimiter -> route handler
// Burst detection runs BEFORE rate limiter so delays are applied
// even to requests that are within the rate limit
```

## Discretion Recommendations

### Escalation Model
**Recommendation: Throttle-only, no auto-suspend.**
Rationale: Auto-suspension is an irreversible action that could lock out legitimate users during temporary spikes. The gradual throttle naturally discourages abuse (5-second delays make rapid-fire requests impractical). If persistent abuse is detected through log review, manual suspension via admin panel is safer.

### Burst Detection Threshold
**Recommendation: 10 requests per second.**
Rationale: The default rate limit is 60/minute = 1/second average. A burst threshold of 10/sec is 10x the average, allowing legitimate batch patterns while catching obvious abuse. This is configurable via environment variable.

### Throttle Delay Curve
**Recommendation: Linear with cap.**
- Base delay: 200ms per excess request beyond threshold
- Maximum cap: 5000ms (5 seconds)
- Formula: `delay = min(200 * (count - threshold), 5000)`
- At 10 req/sec (threshold): 0ms delay
- At 15 req/sec: 1000ms delay
- At 20 req/sec: 2000ms delay
- At 35+ req/sec: 5000ms delay (capped)

Rationale: Linear is predictable and easy to reason about. The 5-second cap prevents load balancer timeouts. The curve makes automated abuse impractical without harming occasional bursts.

### Redis Key Structure and TTL
**Recommendation:**
- Rate limit keys: `rl:{apiKeyId}` with TTL = windowMs + 1000ms (61 seconds)
- Burst detection keys: `burst:{apiKeyId}` with TTL = 1500ms (1.5 seconds)
- Key prefix approach keeps rate limit and burst detection in separate namespaces
- All TTLs set via PEXPIRE in Lua scripts for automatic cleanup

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Fixed window rate limiting (express-rate-limit) | Sliding window via Redis sorted sets | Standard since Redis 3.2+ | Eliminates boundary burst problem; fairer distribution |
| In-memory rate limit stores | Redis-backed distributed stores | Standard for multi-instance | Persistent across restarts, shared across instances |
| Hard blocking on rate limit | Gradual throttle before hard block | Growing pattern ~2024+ | Better UX, discourages abuse without breaking integrations |
| node-redis as default client | ioredis as community standard | ioredis: 10M weekly downloads | More mature API, better reconnection handling |

**Deprecated/outdated:**
- `express-slow-down` as standalone: Still maintained but built on fixed-window `express-rate-limit`. Custom implementation needed for true sliding window.
- `rate-limiter-flexible` for sliding window: Explicitly uses fixed windows ("much faster than rolling window" per docs). Not suitable for sliding window requirement.

## Open Questions

1. **REDIS_URL in production environment**
   - What we know: Docker compose will use `redis://redis:6379` internally. Local dev can use `redis://localhost:6379`.
   - What's unclear: Production deployment may need different Redis configuration (password, TLS).
   - Recommendation: Use `REDIS_URL` env var with sensible defaults. Add to docker-compose environment section.

2. **Interaction with existing express-rate-limit IP limiters**
   - What we know: Existing IP-based limiters (apiLimiter, analyzeLimiter, etc.) run BEFORE route handlers as global middleware in server.js. The new per-key limiter runs AFTER auth.
   - What's unclear: Whether a request could be blocked by both (double-429).
   - Recommendation: This is expected and correct. IP limiters protect against unauthenticated abuse; key limiters protect against authenticated abuse. A user could hit IP limits before key limits if many users share an IP. Document this as expected behavior.

3. **REQUIREMENTS.md "Out of Scope" conflict**
   - What we know: REQUIREMENTS.md lists "Redis-backed rate limiting" as out of scope with note "In-memory sufficient for single-instance deployment; add when scaling."
   - What's unclear: CONTEXT.md (from user discussion) explicitly locks Redis as the decision.
   - Recommendation: CONTEXT.md is the later, more specific decision and takes precedence. The REQUIREMENTS.md entry should be updated to reflect this phase's implementation. Note this for the planner.

## Sources

### Primary (HIGH confidence)
- Redis official rate limiting tutorial: https://redis.io/tutorials/howtos/ratelimiting/ - Sliding window log pattern with sorted sets
- ioredis npm: https://www.npmjs.com/package/ioredis - Client API, version 5.8.2, connection configuration
- Existing codebase: `prisma/schema.prisma` - ApiKey model with `rateLimit` field (default 60)
- Existing codebase: `api/middleware/auth.js` - `requireAuth` populates `req.apiKey` with rateLimit
- Existing codebase: `api/server.js` - Current express-rate-limit setup (IP-based)
- Existing codebase: `api/lib/logger.js` - Pino logger with securityLogger child

### Secondary (MEDIUM confidence)
- rate-limit-redis GitHub: https://github.com/express-rate-limit/rate-limit-redis - v4.3.1, confirmed uses fixed window (not sliding)
- rate-limiter-flexible GitHub: https://github.com/animir/node-rate-limiter-flexible - v9.1.1, confirmed uses fixed window
- express-slow-down GitHub: https://github.com/express-rate-limit/express-slow-down - Progressive delay pattern reference
- OneUptime sliding window guide: https://oneuptime.com/blog/post/2026-01-25-redis-sliding-window-rate-limiting/view - Lua script implementation verified against Redis docs

### Tertiary (LOW confidence)
- None. All claims verified against primary or secondary sources.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - ioredis is well-established, version confirmed via npm
- Architecture: HIGH - Sliding window via sorted sets is a documented Redis pattern with official tutorial. Lua script approach verified as atomic.
- Pitfalls: HIGH - Race conditions, memory growth, fail-open patterns are well-documented in Redis rate limiting literature
- Burst detection: MEDIUM - The gradual throttle delay curve is a recommendation based on general patterns, not a battle-tested specific configuration. Thresholds should be tunable via env vars.

**Research date:** 2026-02-22
**Valid until:** 2026-03-22 (30 days -- stable domain, unlikely to change)
