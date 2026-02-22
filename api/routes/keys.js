/**
 * API Key Management Routes
 *
 * Handles CRUD operations for API keys.
 */

const express = require('express')
const router = express.Router()

const response = require('../utils/response')
const { validate, z } = require('../middleware/validate')
const { requireAuth } = require('../middleware/auth')
const keyService = require('../../services/auth/keyService')
const { sanitizeText } = require('../lib/sanitize')

// ============ Validation Schemas ============

const createKeySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    permissions: z
      .array(z.enum(['analyze', 'read', 'admin']))
      .optional()
      .default(['analyze', 'read']),
    expiresAt: z.string().datetime().optional(),
  }),
})

const updateKeySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    permissions: z.array(z.enum(['analyze', 'read', 'admin'])).optional(),
    isActive: z.boolean().optional(),
  }),
})

const keyIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
})

// ============ Routes ============

// All routes require authentication
router.use(requireAuth)

/**
 * GET /api/v1/keys
 * List all API keys for current user
 */
router.get('/', async (req, res) => {
  try {
    const keys = await keyService.listKeys(req.user.id)
    response.success(res, { keys })
  } catch (err) {
    handleKeyError(res, err)
  }
})

/**
 * POST /api/v1/keys
 * Create a new API key
 */
router.post('/', validate(createKeySchema), async (req, res) => {
  try {
    const { name, permissions, expiresAt } = req.body

    // Admin permission requires admin role
    if (permissions?.includes('admin') && req.user.role !== 'admin') {
      return response.forbidden(res, 'Admin permission requires admin role')
    }

    const result = await keyService.createKey(req.user.id, {
      name: sanitizeText(name),
      permissions,
      expiresAt,
    })

    // Return full key - only time it's shown
    response.created(res, {
      key: result.key,
      apiKey: result.apiKey,
      warning: 'Save this key now. It will not be shown again.',
    })
  } catch (err) {
    handleKeyError(res, err)
  }
})

/**
 * GET /api/v1/keys/:id
 * Get a single API key
 */
router.get('/:id', validate(keyIdParamSchema), async (req, res) => {
  try {
    const key = await keyService.getKey(req.user.id, req.params.id)
    response.success(res, { key })
  } catch (err) {
    handleKeyError(res, err)
  }
})

/**
 * PATCH /api/v1/keys/:id
 * Update an API key
 */
router.patch(
  '/:id',
  validate(keyIdParamSchema),
  validate(updateKeySchema),
  async (req, res) => {
    try {
      const { name, permissions, isActive } = req.body

      // Admin permission requires admin role
      if (permissions?.includes('admin') && req.user.role !== 'admin') {
        return response.forbidden(res, 'Admin permission requires admin role')
      }

      const key = await keyService.updateKey(req.user.id, req.params.id, {
        name: sanitizeText(name),
        permissions,
        isActive,
      })

      response.success(res, { key })
    } catch (err) {
      handleKeyError(res, err)
    }
  }
)

/**
 * DELETE /api/v1/keys/:id
 * Delete (revoke) an API key
 */
router.delete('/:id', validate(keyIdParamSchema), async (req, res) => {
  try {
    await keyService.deleteKey(req.user.id, req.params.id)
    response.noContent(res)
  } catch (err) {
    handleKeyError(res, err)
  }
})

/**
 * POST /api/v1/keys/:id/regenerate
 * Regenerate an API key secret
 */
router.post('/:id/regenerate', validate(keyIdParamSchema), async (req, res) => {
  try {
    const result = await keyService.regenerateKey(req.user.id, req.params.id)

    response.success(res, {
      key: result.key,
      apiKey: result.apiKey,
      warning: 'Save this key now. It will not be shown again.',
    })
  } catch (err) {
    handleKeyError(res, err)
  }
})

// ============ Helpers ============

/**
 * Handle KeyError and other errors
 */
function handleKeyError(res, err) {
  if (err.name === 'KeyError') {
    switch (err.code) {
      case 'KEY_NOT_FOUND':
        return response.notFound(res, 'API key')
      case 'KEY_LIMIT_EXCEEDED':
        return response.badRequest(res, err.message)
      default:
        return response.badRequest(res, err.message)
    }
  }

  // Log unexpected errors
  console.error('Key error:', err)
  response.error(res, 'KEY_ERROR', 'Operation failed', 500)
}

module.exports = router
