/**
 * Payment Service
 *
 * Handles credit purchases and payment processing.
 * Currently a placeholder - Stripe integration to be implemented.
 */

const { prisma } = require('../../db')
const creditService = require('../credits/creditService')

// ============ Credit Packages ============

const CREDIT_PACKAGES = [
  {
    id: 'starter_100',
    name: 'Starter Pack',
    credits: 100,
    price: 999, // cents ($9.99)
    currency: 'usd',
  },
  {
    id: 'pro_500',
    name: 'Pro Pack',
    credits: 500,
    price: 3999, // cents ($39.99)
    currency: 'usd',
    bonus: 50, // 10% bonus
  },
  {
    id: 'business_2000',
    name: 'Business Pack',
    credits: 2000,
    price: 14999, // cents ($149.99)
    currency: 'usd',
    bonus: 400, // 20% bonus
  },
]

// ============ Package Operations ============

/**
 * Get available credit packages
 * @returns {Array} Credit packages
 */
function getPackages() {
  return CREDIT_PACKAGES.map((pkg) => ({
    ...pkg,
    totalCredits: pkg.credits + (pkg.bonus || 0),
    priceFormatted: `$${(pkg.price / 100).toFixed(2)}`,
  }))
}

/**
 * Get a specific package by ID
 * @param {string} packageId
 * @returns {Object|null} Package or null
 */
function getPackage(packageId) {
  return CREDIT_PACKAGES.find((p) => p.id === packageId) || null
}

// ============ Purchase Flow (Placeholder) ============

/**
 * Initiate a credit purchase
 * NOTE: Stripe integration not yet implemented
 * @param {number} userId
 * @param {string} packageId
 * @returns {Object} Checkout session info
 */
async function initiatePurchase(userId, packageId) {
  const pkg = getPackage(packageId)

  if (!pkg) {
    throw new PaymentError('INVALID_PACKAGE', 'Invalid package selected')
  }

  // TODO: Implement Stripe checkout session creation
  // const session = await stripe.checkout.sessions.create({
  //   payment_method_types: ['card'],
  //   line_items: [{
  //     price_data: {
  //       currency: pkg.currency,
  //       product_data: { name: pkg.name },
  //       unit_amount: pkg.price,
  //     },
  //     quantity: 1,
  //   }],
  //   mode: 'payment',
  //   success_url: `${process.env.APP_URL}/credits/success?session_id={CHECKOUT_SESSION_ID}`,
  //   cancel_url: `${process.env.APP_URL}/credits/cancel`,
  //   metadata: { userId, packageId },
  // })

  throw new PaymentError(
    'NOT_IMPLEMENTED',
    'Payment processing is not yet available. Coming soon!'
  )
}

/**
 * Handle Stripe webhook
 * NOTE: Stripe integration not yet implemented
 * @param {Object} event - Stripe webhook event
 */
async function handleWebhook(event) {
  // TODO: Implement webhook handling
  // switch (event.type) {
  //   case 'checkout.session.completed':
  //     await fulfillPurchase(event.data.object)
  //     break
  //   case 'payment_intent.payment_failed':
  //     // Handle failed payment
  //     break
  // }

  throw new PaymentError('NOT_IMPLEMENTED', 'Webhook handling not yet available')
}

/**
 * Fulfill a completed purchase
 * @param {Object} session - Stripe checkout session
 */
async function fulfillPurchase(session) {
  const { userId, packageId } = session.metadata
  const pkg = getPackage(packageId)

  if (!pkg) {
    throw new PaymentError('INVALID_PACKAGE', 'Package not found')
  }

  const totalCredits = pkg.credits + (pkg.bonus || 0)

  // Add credits to user
  await creditService.addCredits(parseInt(userId), totalCredits, {
    type: 'purchase',
    description: `${pkg.name} - ${totalCredits} credits`,
    reference: session.id,
    metadata: {
      packageId,
      amount: pkg.price,
      currency: pkg.currency,
      stripeSessionId: session.id,
    },
  })

  return { success: true, creditsAdded: totalCredits }
}

// ============ Manual Purchase (for testing/admin) ============

/**
 * Manually add purchased credits (admin only)
 * For testing or manual order fulfillment
 * @param {number} userId
 * @param {string} packageId
 * @param {string} reference - External reference
 * @returns {Object} Result
 */
async function manualPurchase(userId, packageId, reference) {
  const pkg = getPackage(packageId)

  if (!pkg) {
    throw new PaymentError('INVALID_PACKAGE', 'Invalid package selected')
  }

  const totalCredits = pkg.credits + (pkg.bonus || 0)

  const result = await creditService.addCredits(userId, totalCredits, {
    type: 'purchase',
    description: `${pkg.name} - ${totalCredits} credits (manual)`,
    reference,
    metadata: {
      packageId,
      amount: pkg.price,
      currency: pkg.currency,
      manual: true,
    },
  })

  return {
    success: true,
    creditsAdded: totalCredits,
    newBalance: result.newBalance,
    transaction: result.transaction,
  }
}

// ============ Helpers ============

/**
 * Custom error class for payment errors
 */
class PaymentError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
    this.name = 'PaymentError'
  }
}

module.exports = {
  // Constants
  CREDIT_PACKAGES,

  // Package operations
  getPackages,
  getPackage,

  // Purchase flow
  initiatePurchase,
  handleWebhook,
  fulfillPurchase,

  // Manual operations
  manualPurchase,

  // Error class
  PaymentError,
}
