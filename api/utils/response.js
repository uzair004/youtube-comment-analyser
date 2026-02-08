/**
 * API Response Helpers
 *
 * Provides consistent response format across all endpoints:
 *
 * Success: { success: true, data: {...}, meta?: {...} }
 * Error: { success: false, error: { code: "ERR_XXX", message: "..." } }
 */

/**
 * Standard success response
 * @param {Object} res - Express response object
 * @param {Object} data - Response data
 * @param {Object} meta - Optional metadata (pagination, etc.)
 * @param {number} statusCode - HTTP status code (default 200)
 */
function success(res, data, meta = null, statusCode = 200) {
  const response = {
    success: true,
    data,
  }

  if (meta) {
    response.meta = meta
  }

  res.status(statusCode).json(response)
}

/**
 * Success response with pagination metadata
 * @param {Object} res - Express response object
 * @param {Array} data - Array of items
 * @param {Object} pagination - Pagination info { page, limit, total, hasMore }
 */
function paginated(res, data, pagination) {
  success(res, data, {
    pagination: {
      page: pagination.page || 1,
      limit: pagination.limit,
      total: pagination.total,
      hasMore: pagination.hasMore ?? (pagination.page * pagination.limit < pagination.total),
    },
  })
}

/**
 * Created response (201)
 * @param {Object} res - Express response object
 * @param {Object} data - Created resource
 */
function created(res, data) {
  success(res, data, null, 201)
}

/**
 * No content response (204)
 * @param {Object} res - Express response object
 */
function noContent(res) {
  res.status(204).end()
}

/**
 * Error response
 * @param {Object} res - Express response object
 * @param {string} code - Error code
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {Object} details - Optional error details
 */
function error(res, code, message, statusCode = 500, details = null) {
  const response = {
    success: false,
    error: {
      code,
      message,
    },
  }

  if (details) {
    response.error.details = details
  }

  // Include request ID if available
  if (res.req?.requestId) {
    response.requestId = res.req.requestId
  }

  res.status(statusCode).json(response)
}

/**
 * Bad request error (400)
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {Object} details - Validation errors or details
 */
function badRequest(res, message = 'Bad request', details = null) {
  error(res, 'BAD_REQUEST', message, 400, details)
}

/**
 * Not found error (404)
 * @param {Object} res - Express response object
 * @param {string} resource - Name of resource not found
 */
function notFound(res, resource = 'Resource') {
  error(res, 'NOT_FOUND', `${resource} not found`, 404)
}

/**
 * Validation error (422)
 * @param {Object} res - Express response object
 * @param {Object} errors - Validation error details
 */
function validationError(res, errors) {
  error(res, 'VALIDATION_ERROR', 'Validation failed', 422, errors)
}

/**
 * Conflict error (409)
 * @param {Object} res - Express response object
 * @param {string} message - Conflict message
 */
function conflict(res, message = 'Resource already exists') {
  error(res, 'CONFLICT', message, 409)
}

/**
 * Rate limit error (429)
 * @param {Object} res - Express response object
 * @param {string} retryAfter - When to retry
 */
function rateLimited(res, retryAfter = '1 minute') {
  error(res, 'RATE_LIMITED', `Rate limit exceeded. Try again in ${retryAfter}`, 429)
}

/**
 * Service unavailable (503)
 * @param {Object} res - Express response object
 * @param {string} message - Service status message
 */
function serviceUnavailable(res, message = 'Service temporarily unavailable') {
  error(res, 'SERVICE_UNAVAILABLE', message, 503)
}

/**
 * Unauthorized error (401)
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 */
function unauthorized(res, message = 'Authentication required') {
  error(res, 'UNAUTHORIZED', message, 401)
}

/**
 * Forbidden error (403)
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 */
function forbidden(res, message = 'Access denied') {
  error(res, 'FORBIDDEN', message, 403)
}

module.exports = {
  success,
  paginated,
  created,
  noContent,
  error,
  badRequest,
  notFound,
  validationError,
  conflict,
  rateLimited,
  serviceUnavailable,
  unauthorized,
  forbidden,
}
