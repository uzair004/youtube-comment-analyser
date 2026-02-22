/**
 * Payment Routes
 *
 * Handles credit purchase and payment processing.
 * NOTE: Stripe integration is pending - endpoints return "coming soon" for now.
 */

const express = require('express')
const router = express.Router()

const response = require('../utils/response')
const { validate, z } = require('../middleware/validate')
const { requireAuth, requireRole } = require('../middleware/auth')
const paymentService = require('../../services/payments/paymentService')
const { sanitizeText } = require('../lib/sanitize')

// ============ Validation Schemas ============

const purchaseSchema = z.object({
  body: z.object({
    packageId: z.string().min(1),
  }),
})

const manualPurchaseSchema = z.object({
  body: z.object({
    userId: z.number().int().positive(),
    packageId: z.string().min(1),
    reference: z.string().min(1).max(200),
  }),
})

// ============ Public Routes ============

/**
 * GET /api/v1/payments/packages
 * Get available credit packages
 */
router.get('/packages', (_req, res) => {
  const packages = paymentService.getPackages()
  response.success(res, { packages })
})

// ============ Authenticated Routes ============

/**
 * POST /api/v1/payments/purchase
 * Initiate a credit purchase
 */
router.post('/purchase', requireAuth, validate(purchaseSchema), async (req, res) => {
  try {
    const { packageId } = req.body

    const result = await paymentService.initiatePurchase(req.user.id, packageId)

    response.success(res, result)
  } catch (err) {
    if (err.code === 'NOT_IMPLEMENTED') {
      return response.error(
        res,
        'COMING_SOON',
        'Credit purchases will be available soon. Free tier provides 100 credits/month.',
        501
      )
    }
    if (err.code === 'INVALID_PACKAGE') {
      return response.badRequest(res, err.message)
    }
    console.error('Purchase error:', err)
    response.error(res, 'PAYMENT_ERROR', 'Failed to initiate purchase', 500)
  }
})

/**
 * POST /api/v1/payments/webhook
 * Handle Stripe webhook
 * NOTE: Will be secured with Stripe signature verification when implemented
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    // TODO: Verify Stripe signature
    // const sig = req.headers['stripe-signature']
    // const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret)

    const event = req.body

    await paymentService.handleWebhook(event)

    res.json({ received: true })
  } catch (err) {
    if (err.code === 'NOT_IMPLEMENTED') {
      return res.status(501).json({ error: 'Webhook handling coming soon' })
    }
    console.error('Webhook error:', err)
    res.status(400).json({ error: 'Webhook processing failed' })
  }
})

// ============ Admin Routes ============

/**
 * POST /api/v1/payments/manual
 * Manual credit purchase (admin only)
 * For testing or manual order fulfillment
 */
router.post(
  '/manual',
  requireAuth,
  requireRole('admin'),
  validate(manualPurchaseSchema),
  async (req, res) => {
    try {
      const { userId, packageId, reference } = req.body

      const result = await paymentService.manualPurchase(userId, packageId, sanitizeText(reference))

      response.success(res, result)
    } catch (err) {
      if (err.code === 'INVALID_PACKAGE') {
        return response.badRequest(res, err.message)
      }
      console.error('Manual purchase error:', err)
      response.error(res, 'PAYMENT_ERROR', 'Failed to process manual purchase', 500)
    }
  }
)

module.exports = router
