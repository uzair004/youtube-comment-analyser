/**
 * Idempotency Middleware
 *
 * Express middleware that intercepts the Idempotency-Key header on requests.
 * When a duplicate request is detected (same key, same fingerprint), the
 * cached original response is returned without re-processing or charging credits.
 */

const {
  findIdempotencyKey,
  saveIdempotencyKey,
  generateFingerprint,
} = require('../../services/credits/idempotencyService')
const { creditLogger } = require('../lib/logger')

/**
 * Idempotency middleware for credit-consuming endpoints.
 *
 * Behavior:
 * - No Idempotency-Key header: request proceeds normally (idempotency is optional)
 * - Key found with matching fingerprint: cached response returned (no credit charge)
 * - Key found with different fingerprint: 422 error (key reuse with different request)
 * - Key not found: request proceeds, response is cached for future duplicate detection
 */
async function idempotencyMiddleware(req, res, next) {
  const key = req.headers['idempotency-key']

  // No key provided -- proceed normally without idempotency enforcement
  if (!key) {
    return next()
  }

  // Validate key format
  if (typeof key !== 'string' || key.length === 0 || key.length > 256) {
    return res.status(400).json({
      success: false,
      error: 'Invalid Idempotency-Key header format',
    })
  }

  try {
    // Look up existing key
    const existing = await findIdempotencyKey(key)

    if (existing) {
      // Generate fingerprint of current request to compare
      const currentFingerprint = generateFingerprint(
        req.originalUrl,
        req.method,
        req.body
      )

      // Fingerprint mismatch -- same key used with a different request
      if (existing.fingerprint && existing.fingerprint !== currentFingerprint) {
        return res.status(422).json({
          success: false,
          error: 'Idempotency-Key already used with a different request',
        })
      }

      // Fingerprint matches -- return cached response
      creditLogger.info(
        { event: 'idempotency_cache_hit', key, endpoint: req.originalUrl },
        'Returning cached idempotent response'
      )

      return res.status(existing.statusCode).json(existing.responseBody)
    }

    // Key not found -- intercept res.json to cache the response
    const originalJson = res.json.bind(res)

    res.json = function (body) {
      const fingerprint = generateFingerprint(
        req.originalUrl,
        req.method,
        req.body
      )

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

      // Save asynchronously -- don't block the response
      saveIdempotencyKey({
        key,
        userId: req.user?.id || null,
        endpoint: req.originalUrl,
        method: req.method,
        fingerprint,
        statusCode: res.statusCode,
        responseBody: body,
        expiresAt,
      }).catch((err) => {
        creditLogger.error(
          { event: 'idempotency_save_error', key, error: err.message },
          'Failed to save idempotency key after response'
        )
      })

      // Send the actual response
      return originalJson(body)
    }

    next()
  } catch (err) {
    creditLogger.error(
      { event: 'idempotency_error', key, error: err.message },
      'Idempotency middleware error'
    )
    // On error, proceed without idempotency rather than blocking the request
    next()
  }
}

module.exports = { idempotencyMiddleware }
