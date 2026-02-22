/**
 * Burst Detector Middleware
 *
 * Detects rapid-fire request patterns and applies progressive
 * response delays to throttle abuse without hard blocking.
 *
 * Throttle curve:
 * - <= 10 req/sec: no delay
 * - 15 req/sec: 1000ms delay
 * - 20 req/sec: 2000ms delay
 * - 35+ req/sec: 5000ms delay (capped)
 *
 * Fails open on errors -- requests proceed without throttling.
 */

const { checkBurst } = require('../lib/rateLimitStore')
const { securityLogger } = require('../lib/logger')

const BURST_THRESHOLD = 10   // requests per second before throttling
const BASE_DELAY_MS = 200    // delay per excess request
const MAX_DELAY_MS = 5000    // maximum delay cap

async function burstDetector(req, res, next) {
  if (!req.apiKey) return next()

  try {
    const count = checkBurst(req.apiKey.id)

    if (count > BURST_THRESHOLD) {
      const excess = count - BURST_THRESHOLD
      const delay = Math.min(BASE_DELAY_MS * excess, MAX_DELAY_MS)

      securityLogger.warn({
        event: 'burst_detected',
        apiKeyId: req.apiKey.id,
        userId: req.user?.id,
        requestsInSecond: count,
        delayMs: delay,
        ip: req.ip,
        path: req.path,
      }, 'Burst pattern detected, throttling response')

      await new Promise(resolve => setTimeout(resolve, delay))
    }

    next()
  } catch (_err) {
    next() // Fail open silently
  }
}

module.exports = { burstDetector }
