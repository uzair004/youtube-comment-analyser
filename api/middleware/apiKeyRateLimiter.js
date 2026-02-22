/**
 * API Key Rate Limiter Middleware
 *
 * Enforces per-API-key sliding window rate limits.
 * Uses the in-memory rate limit store -- no external dependencies.
 *
 * Behavior:
 * - Blocks requests exceeding the key's rateLimit with 429 + Retry-After
 * - Fails open on internal errors (requests proceed if limiter throws)
 * - Rate limit headers only on 429 responses (not on every request)
 */

const { checkRateLimit } = require('../lib/rateLimitStore')
const { securityLogger } = require('../lib/logger')

async function apiKeyRateLimiter(req, res, next) {
  if (!req.apiKey) return next()

  try {
    const result = checkRateLimit(req.apiKey.id, req.apiKey.rateLimit)

    if (!result.allowed) {
      securityLogger.warn({
        event: 'api_key_rate_limit_exceeded',
        apiKeyId: req.apiKey.id,
        userId: req.user?.id,
        limit: req.apiKey.rateLimit,
        count: result.count,
        retryAfter: result.retryAfter,
        ip: req.ip,
        path: req.path,
        method: req.method,
      }, 'API key rate limit exceeded')

      res.set('X-RateLimit-Remaining', '0')
      res.set('Retry-After', String(result.retryAfter))
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: `Rate limit exceeded. Try again in ${result.retryAfter} seconds.`,
        },
      })
    }

    next()
  } catch (err) {
    securityLogger.warn(
      { event: 'rate_limiter_error', error: err.message, apiKeyId: req.apiKey?.id },
      'Rate limiter unavailable, allowing request'
    )
    next() // Fail open
  }
}

module.exports = { apiKeyRateLimiter }
