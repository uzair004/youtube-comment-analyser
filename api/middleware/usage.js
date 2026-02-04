/**
 * Usage Logging Middleware
 *
 * Logs API requests and response times.
 */

const usageService = require('../../services/usage/usageService')

/**
 * Middleware to log API usage
 * Should be applied early in the middleware chain
 */
function usageLogger() {
  return (req, res, next) => {
    // Generate request ID
    const requestId = usageService.generateRequestId()
    req.requestId = requestId

    // Record start time
    const startTime = Date.now()

    // Intercept response finish
    res.on('finish', () => {
      const responseTimeMs = Date.now() - startTime

      // Build log data
      const logData = {
        userId: req.user?.id || null,
        apiKeyId: req.apiKey?.id || null,
        endpoint: req.route?.path || req.path,
        method: req.method,
        requestId,
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent']?.substring(0, 500),
        resourceType: req.resourceType || null,
        resourceId: req.resourceId || null,
        creditsUsed: req.creditCost || 0,
        statusCode: res.statusCode,
        responseTimeMs,
        wasCached: req.wasCached || false,
      }

      // Log asynchronously (don't block response)
      usageService.logRequest(logData).catch((err) => {
        console.error('Usage logging error:', err)
      })
    })

    next()
  }
}

/**
 * Get client IP address
 * Handles various proxy headers
 */
function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return req.ip || req.connection?.remoteAddress || null
}

/**
 * Mark request with resource info for logging
 * @param {Object} req - Express request
 * @param {string} type - Resource type (e.g., 'video', 'transcript')
 * @param {string} id - Resource ID
 */
function setResourceInfo(req, type, id) {
  req.resourceType = type
  req.resourceId = id
}

/**
 * Mark request as cached for logging
 * @param {Object} req - Express request
 */
function markAsCached(req) {
  req.wasCached = true
}

module.exports = {
  usageLogger,
  setResourceInfo,
  markAsCached,
  getClientIp,
}
