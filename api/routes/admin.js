/**
 * Admin Routes
 *
 * Administrative endpoints for user and system management.
 * All routes require admin role.
 */

const express = require('express')
const router = express.Router()

const response = require('../utils/response')
const { validate, z } = require('../middleware/validate')
const { requireAuth, requireRole } = require('../middleware/auth')
const adminService = require('../../services/admin/adminService')
const { sanitizeText } = require('../lib/sanitize')

// ============ Validation Schemas ============

const listUsersSchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).optional().default(0),
    role: z.enum(['user', 'admin']).optional(),
    isActive: z.coerce.boolean().optional(),
  }),
})

const userIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
})

const updateUserSchema = z.object({
  body: z.object({
    role: z.enum(['user', 'admin']).optional(),
    isActive: z.boolean().optional(),
  }),
})

const adjustCreditsSchema = z.object({
  body: z.object({
    userId: z.number().int().positive(),
    amount: z.number().int(), // Can be positive or negative
    description: z.string().max(500).optional(),
  }),
})

// ============ Middleware ============

// All routes require authentication and admin role
router.use(requireAuth)
router.use(requireRole('admin'))

// ============ User Routes ============

/**
 * GET /api/v1/admin/users
 * List all users
 */
router.get('/users', validate(listUsersSchema), async (req, res) => {
  try {
    const { limit, offset, role, isActive } = req.query

    const { users, total } = await adminService.listUsers({
      limit,
      offset,
      role,
      isActive,
    })

    response.paginated(res, users, {
      limit,
      total,
      hasMore: offset + users.length < total,
    })
  } catch (err) {
    console.error('List users error:', err)
    response.error(res, 'ADMIN_ERROR', 'Failed to list users', 500)
  }
})

/**
 * GET /api/v1/admin/users/:id
 * Get user details
 */
router.get('/users/:id', validate(userIdParamSchema), async (req, res) => {
  try {
    const user = await adminService.getUserDetails(req.params.id)
    response.success(res, { user })
  } catch (err) {
    if (err.code === 'USER_NOT_FOUND') {
      return response.notFound(res, 'User')
    }
    console.error('Get user error:', err)
    response.error(res, 'ADMIN_ERROR', 'Failed to get user', 500)
  }
})

/**
 * PATCH /api/v1/admin/users/:id
 * Update user
 */
router.patch(
  '/users/:id',
  validate(userIdParamSchema),
  validate(updateUserSchema),
  async (req, res) => {
    try {
      // Prevent self-demotion
      if (req.params.id === req.user.id && req.body.role === 'user') {
        return response.badRequest(res, 'Cannot demote yourself')
      }

      const user = await adminService.updateUser(req.params.id, req.body)
      response.success(res, { user })
    } catch (err) {
      console.error('Update user error:', err)
      response.error(res, 'ADMIN_ERROR', 'Failed to update user', 500)
    }
  }
)

// ============ Credit Routes ============

/**
 * POST /api/v1/admin/credits/adjust
 * Adjust user credits
 */
router.post('/credits/adjust', validate(adjustCreditsSchema), async (req, res) => {
  try {
    const { userId, amount, description } = req.body

    const result = await adminService.adjustUserCredits(userId, amount, {
      description: description ? sanitizeText(description) : undefined,
      adminId: req.user.id,
    })

    response.success(res, {
      newBalance: result.newBalance,
      transaction: result.transaction,
    })
  } catch (err) {
    if (err.code === 'INSUFFICIENT_CREDITS') {
      return response.badRequest(res, err.message)
    }
    console.error('Adjust credits error:', err)
    response.error(res, 'ADMIN_ERROR', 'Failed to adjust credits', 500)
  }
})

// ============ Statistics Routes ============

/**
 * GET /api/v1/admin/stats
 * Get system statistics
 */
router.get('/stats', async (_req, res) => {
  try {
    const stats = await adminService.getSystemStats()
    response.success(res, stats)
  } catch (err) {
    console.error('Get stats error:', err)
    response.error(res, 'ADMIN_ERROR', 'Failed to get statistics', 500)
  }
})

/**
 * GET /api/v1/admin/stats/top-users
 * Get top users by credit usage
 */
router.get('/stats/top-users', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 100)
    const topUsers = await adminService.getTopUsers(limit)
    response.success(res, { topUsers })
  } catch (err) {
    console.error('Get top users error:', err)
    response.error(res, 'ADMIN_ERROR', 'Failed to get top users', 500)
  }
})

module.exports = router
