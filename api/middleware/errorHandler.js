/**
 * Centralized Error Handler
 *
 * Provides consistent error responses with:
 * - Unique request IDs for debugging
 * - No stack traces in production
 * - Consistent error format
 */

const crypto = require('crypto')

// Error codes for common scenarios
const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
}

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(message, statusCode = 500, errorCode = ERROR_CODES.INTERNAL_ERROR) {
    super(message)
    this.statusCode = statusCode
    this.errorCode = errorCode
    this.isOperational = true // Marks expected operational errors vs programming errors
  }
}

/**
 * Generate a unique request ID for tracking
 */
function generateRequestId() {
  return crypto.randomBytes(8).toString('hex')
}

/**
 * Request ID middleware - adds unique ID to each request
 */
function requestIdMiddleware(req, _res, next) {
  req.requestId = req.headers['x-request-id'] || generateRequestId()
  next()
}

/**
 * Not found handler for undefined routes
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: `Route ${req.method} ${req.path} not found`,
    },
    requestId: req.requestId,
  })
}

/**
 * Central error handler middleware
 * Must be registered LAST after all routes
 */
function errorHandler(err, req, res, _next) {
  const requestId = req.requestId || generateRequestId()
  const isProduction = process.env.NODE_ENV === 'production'

  // Log error for debugging (always log full error server-side)
  console.error(`[${requestId}] Error:`, {
    message: err.message,
    code: err.errorCode,
    stack: err.stack,
    path: req.path,
    method: req.method,
  })

  // Determine status code
  let statusCode = err.statusCode || 500
  let errorCode = err.errorCode || ERROR_CODES.INTERNAL_ERROR
  let message = err.message || 'Internal server error'

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400
    errorCode = ERROR_CODES.VALIDATION_ERROR
  } else if (err.code === 'ECONNREFUSED') {
    statusCode = 503
    errorCode = ERROR_CODES.SERVICE_UNAVAILABLE
    message = 'Service temporarily unavailable'
  } else if (err.message?.includes('CORS')) {
    statusCode = 403
    errorCode = ERROR_CODES.FORBIDDEN
  }

  // Never expose internal details in production
  if (isProduction && !err.isOperational) {
    message = 'An unexpected error occurred'
  }

  // Send consistent error response
  const response = {
    success: false,
    error: {
      code: errorCode,
      message,
    },
    requestId,
  }

  // Include stack trace in development only
  if (!isProduction && err.stack) {
    response.error.stack = err.stack.split('\n')
  }

  res.status(statusCode).json(response)
}

/**
 * Wrap async route handlers to catch errors
 * Usage: router.get('/path', asyncHandler(async (req, res) => { ... }))
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

module.exports = {
  ApiError,
  ERROR_CODES,
  requestIdMiddleware,
  notFoundHandler,
  errorHandler,
  asyncHandler,
}
