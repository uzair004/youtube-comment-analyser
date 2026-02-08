/**
 * Usage Routes
 *
 * Handles usage data retrieval and export.
 */

const express = require('express')
const router = express.Router()

const response = require('../utils/response')
const { validate, z } = require('../middleware/validate')
const { requireAuth } = require('../middleware/auth')
const usageService = require('../../services/usage/usageService')

// ============ Validation Schemas ============

const usageQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).optional().default(0),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    endpoint: z.string().optional(),
  }),
})

const exportQuerySchema = z.object({
  query: z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
})

// ============ Routes ============

// All routes require authentication
router.use(requireAuth)

/**
 * GET /api/v1/usage
 * Get usage summary
 */
router.get('/', validate(usageQuerySchema), async (req, res) => {
  try {
    const { startDate, endDate } = req.query

    const summary = await usageService.getUserUsageSummary(req.user.id, {
      startDate,
      endDate,
    })

    response.success(res, summary)
  } catch (err) {
    console.error('Get usage summary error:', err)
    response.error(res, 'USAGE_ERROR', 'Failed to get usage summary', 500)
  }
})

/**
 * GET /api/v1/usage/details
 * Get detailed usage logs
 */
router.get('/details', validate(usageQuerySchema), async (req, res) => {
  try {
    const { limit, offset, startDate, endDate, endpoint } = req.query

    const { logs, total } = await usageService.getUserUsage(req.user.id, {
      limit,
      offset,
      startDate,
      endDate,
      endpoint,
    })

    response.paginated(res, logs, {
      limit,
      total,
      hasMore: offset + logs.length < total,
    })
  } catch (err) {
    console.error('Get usage details error:', err)
    response.error(res, 'USAGE_ERROR', 'Failed to get usage details', 500)
  }
})

/**
 * GET /api/v1/usage/daily
 * Get daily usage breakdown
 */
router.get('/daily', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30
    const data = await usageService.getDailyUsage(req.user.id, Math.min(days, 90))

    response.success(res, { daily: data })
  } catch (err) {
    console.error('Get daily usage error:', err)
    response.error(res, 'USAGE_ERROR', 'Failed to get daily usage', 500)
  }
})

/**
 * GET /api/v1/usage/export
 * Export usage data as CSV
 */
router.get('/export', validate(exportQuerySchema), async (req, res) => {
  try {
    const { startDate, endDate } = req.query

    const csv = await usageService.exportUsageCSV(req.user.id, {
      startDate,
      endDate,
    })

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="usage-export.csv"')
    res.send(csv)
  } catch (err) {
    console.error('Export usage error:', err)
    response.error(res, 'EXPORT_ERROR', 'Failed to export usage data', 500)
  }
})

module.exports = router
