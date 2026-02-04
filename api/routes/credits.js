/**
 * Credits Routes
 *
 * Handles credit balance and transaction history endpoints.
 */

const express = require('express')
const router = express.Router()

const response = require('../utils/response')
const { validate, z } = require('../middleware/validate')
const { requireAuth } = require('../middleware/auth')
const creditService = require('../../services/credits/creditService')

// ============ Validation Schemas ============

const historyQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).optional().default(0),
    type: z.enum([
      'credit',
      'debit',
      'adjustment',
      'purchase',
      'refund',
      'free_allocation',
    ]).optional(),
  }),
})

// ============ Routes ============

// All routes require authentication
router.use(requireAuth)

/**
 * GET /api/v1/credits/balance
 * Get current credit balance
 */
router.get('/balance', async (req, res) => {
  try {
    const balance = await creditService.getBalance(req.user.id)

    response.success(res, {
      balance: balance.balance + balance.freeCredits.remaining,
      details: {
        paidCredits: balance.balance,
        freeCredits: balance.freeCredits,
        lifetimeUsed: balance.lifetimeUsed,
      },
    })
  } catch (err) {
    console.error('Get balance error:', err)
    response.error(res, 'BALANCE_ERROR', 'Failed to get balance', 500)
  }
})

/**
 * GET /api/v1/credits/history
 * Get transaction history
 */
router.get('/history', validate(historyQuerySchema), async (req, res) => {
  try {
    const { limit, offset, type } = req.query

    const { transactions, total } = await creditService.getTransactionHistory(
      req.user.id,
      { limit, offset, type }
    )

    response.paginated(res, transactions, {
      limit,
      total,
      hasMore: offset + transactions.length < total,
    })
  } catch (err) {
    console.error('Get history error:', err)
    response.error(res, 'HISTORY_ERROR', 'Failed to get transaction history', 500)
  }
})

/**
 * GET /api/v1/credits/costs
 * Get credit costs for operations
 */
router.get('/costs', (_req, res) => {
  response.success(res, {
    costs: creditService.CREDIT_COSTS,
    freeTier: creditService.FREE_TIER,
  })
})

/**
 * GET /api/v1/credits/summary
 * Get credit usage summary
 */
router.get('/summary', async (req, res) => {
  try {
    const balance = await creditService.getBalance(req.user.id)

    // Get recent transactions for summary
    const { transactions } = await creditService.getTransactionHistory(
      req.user.id,
      { limit: 30 }
    )

    // Calculate summary stats
    const last30DaysUsage = transactions
      .filter((t) => t.type === 'debit')
      .reduce((sum, t) => sum + Math.abs(t.amount), 0)

    const last30DaysPurchases = transactions
      .filter((t) => t.type === 'purchase')
      .reduce((sum, t) => sum + t.amount, 0)

    response.success(res, {
      currentBalance: balance.balance + balance.freeCredits.remaining,
      lifetimeUsed: balance.lifetimeUsed,
      freeCredits: balance.freeCredits,
      last30Days: {
        creditsUsed: last30DaysUsage,
        creditsPurchased: last30DaysPurchases,
        transactions: transactions.length,
      },
    })
  } catch (err) {
    console.error('Get summary error:', err)
    response.error(res, 'SUMMARY_ERROR', 'Failed to get summary', 500)
  }
})

module.exports = router
