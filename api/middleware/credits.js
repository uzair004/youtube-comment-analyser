/**
 * Credits Middleware
 *
 * Handles credit checking and deduction for API requests.
 */

const response = require('../utils/response')
const creditService = require('../../services/credits/creditService')
const { creditLogger } = require('../lib/logger')

const { CREDIT_COSTS } = creditService

// ============ Middleware Functions ============

/**
 * Check if user has sufficient credits for an operation
 * Skips check for anonymous users (uses IP rate limiting instead)
 * @param {number} cost - Credit cost of the operation
 */
function requireCredits(cost) {
  return async (req, res, next) => {
    // Skip credit check for anonymous users
    if (!req.user) {
      return next()
    }

    try {
      const hasCredits = await creditService.hasCredits(req.user.id, cost)

      if (!hasCredits) {
        const balance = await creditService.getBalance(req.user.id)
        const available = balance.balance + balance.freeCredits.remaining
        return response.error(
          res,
          'INSUFFICIENT_CREDITS',
          `Insufficient credits (${available} remaining, ${cost} required). Upgrade your plan or purchase more credits.`,
          402, // Payment Required
          {
            required: cost,
            balance: available,
          }
        )
      }

      // Store cost for later deduction
      req.creditCost = cost
      next()
    } catch (err) {
      creditLogger.error({ event: 'credit_check_error', error: err.message, userId: req.user?.id }, 'Credit check error')
      response.error(res, 'CREDIT_ERROR', 'Failed to check credits', 500)
    }
  }
}

/**
 * Deduct credits after successful response
 * Should be used after the main handler completes successfully
 */
function deductCreditsOnSuccess(req, operationType) {
  // Skip for anonymous users
  if (!req.user) {
    return Promise.resolve()
  }

  // Skip if no cost (cached or free operation)
  const cost = req.creditCost
  if (!cost || cost === 0) {
    return Promise.resolve()
  }

  return creditService.deductCredits(req.user.id, cost, {
    description: `${operationType}`,
    metadata: {
      endpoint: req.originalUrl,
      method: req.method,
      operationType,
    },
  }).catch((err) => {
    creditLogger.error({
      event: 'credit_deduction_error',
      error: err.message,
      userId: req.user?.id,
      cost,
      operationType,
      endpoint: req.originalUrl,
    }, 'Credit deduction failed')
  })
}

/**
 * Middleware to automatically deduct credits on successful response
 * Wraps response methods to intercept successful responses
 */
function creditDeductionMiddleware(operationType, cost) {
  return async (req, res, next) => {
    // Skip for anonymous users
    if (!req.user) {
      return next()
    }

    // Check credits first
    try {
      const hasCredits = await creditService.hasCredits(req.user.id, cost)

      if (!hasCredits) {
        const balance = await creditService.getBalance(req.user.id)
        const available = balance.balance + balance.freeCredits.remaining
        return response.error(
          res,
          'INSUFFICIENT_CREDITS',
          `Insufficient credits (${available} remaining, ${cost} required). Upgrade your plan or purchase more credits.`,
          402,
          { required: cost, balance: available }
        )
      }

      // Store for deduction
      req.creditCost = cost
      req.creditOperationType = operationType

      // Intercept successful JSON response
      const originalJson = res.json.bind(res)
      res.json = function (data) {
        // Only deduct on success (2xx status)
        if (res.statusCode >= 200 && res.statusCode < 300 && data?.success !== false) {
          deductCreditsOnSuccess(req, operationType)
        }
        return originalJson(data)
      }

      next()
    } catch (err) {
      creditLogger.error({ event: 'credit_middleware_error', error: err.message, userId: req.user?.id }, 'Credit middleware error')
      response.error(res, 'CREDIT_ERROR', 'Failed to process credits', 500)
    }
  }
}

/**
 * Skip credit deduction for cached results
 * Call this before sending response to prevent deduction
 */
function skipCreditDeduction(req) {
  req.creditCost = 0
}

/**
 * Get credit cost for an operation type
 * @param {string} type - Operation type (e.g., 'VIDEO_ANALYSIS')
 * @returns {number} Credit cost
 */
function getCreditCost(type) {
  return CREDIT_COSTS[type] || 0
}

// ============ Pre-built middleware for common operations ============

/**
 * Credit check for video analysis
 */
const requireVideoAnalysisCredits = requireCredits(CREDIT_COSTS.VIDEO_ANALYSIS)

/**
 * Credit check for transcript analysis
 */
const requireTranscriptAnalysisCredits = requireCredits(CREDIT_COSTS.TRANSCRIPT_ANALYSIS)

module.exports = {
  // Core middleware
  requireCredits,
  creditDeductionMiddleware,
  deductCreditsOnSuccess,
  skipCreditDeduction,
  getCreditCost,

  // Pre-built middleware
  requireVideoAnalysisCredits,
  requireTranscriptAnalysisCredits,

  // Re-export costs
  CREDIT_COSTS,
}
