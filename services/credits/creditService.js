/**
 * Credit Service
 *
 * Handles credit balance management, transactions, and consumption.
 */

const { prisma } = require('../../db')
const { creditLogger } = require('../../api/lib/logger')

// ============ Credit Costs ============

const CREDIT_COSTS = {
  VIDEO_ANALYSIS: 10, // New video analysis
  TRANSCRIPT_ANALYSIS: 5, // New transcript analysis
  CACHED_OPERATION: 0, // Cached results - free
  READ_OPERATION: 0, // GET endpoints - free
}

// Free tier configuration
const FREE_TIER = {
  MONTHLY_CREDITS: 100,
  RESET_DAY: 1, // First day of month
}

// ============ Balance Operations ============

/**
 * Get or create credit balance for a user
 * @param {number} userId
 * @returns {Object} Credit balance record
 */
async function getOrCreateBalance(userId) {
  let balance = await prisma.creditBalance.findUnique({
    where: { userId },
  })

  if (!balance) {
    // Create with free tier allocation
    balance = await prisma.creditBalance.create({
      data: {
        userId,
        balance: FREE_TIER.MONTHLY_CREDITS,
        freeCredits: FREE_TIER.MONTHLY_CREDITS,
      },
    })

    // Record free allocation transaction
    await recordTransaction(userId, {
      type: 'free_allocation',
      amount: FREE_TIER.MONTHLY_CREDITS,
      balanceAfter: FREE_TIER.MONTHLY_CREDITS,
      description: 'Initial free tier allocation',
    })
  }

  // Check if free credits need reset
  balance = await checkFreeCreditsReset(balance)

  return balance
}

/**
 * Get credit balance for a user
 * @param {number} userId
 * @returns {Object} Credit balance with summary
 */
async function getBalance(userId) {
  const balance = await getOrCreateBalance(userId)

  return {
    balance: balance.balance,
    lifetimeUsed: balance.lifetimeUsed,
    freeCredits: {
      total: balance.freeCredits,
      used: balance.freeUsed,
      remaining: balance.freeCredits - balance.freeUsed,
      resetAt: balance.freeResetAt,
    },
  }
}

/**
 * Check and reset free credits if new month
 * @param {Object} balance - Credit balance record
 * @returns {Object} Updated balance
 */
async function checkFreeCreditsReset(balance) {
  const now = new Date()
  const resetDate = new Date(balance.freeResetAt)

  // Check if we've passed the reset date
  if (now >= resetDate) {
    // Calculate next reset (first day of next month)
    const nextReset = new Date(now.getFullYear(), now.getMonth() + 1, FREE_TIER.RESET_DAY)

    // Reset free credits
    const updatedBalance = await prisma.creditBalance.update({
      where: { id: balance.id },
      data: {
        balance: balance.balance + (balance.freeCredits - balance.freeUsed), // Add unused free credits
        freeUsed: 0,
        freeResetAt: nextReset,
      },
    })

    // Record reset transaction if credits were added
    if (balance.freeUsed > 0) {
      await recordTransaction(balance.userId, {
        type: 'free_allocation',
        amount: balance.freeCredits,
        balanceAfter: updatedBalance.balance,
        description: 'Monthly free tier reset',
      })
    }

    return updatedBalance
  }

  return balance
}

// ============ Credit Consumption ============

/**
 * Check if user has sufficient credits
 * @param {number} userId
 * @param {number} amount - Credits needed
 * @returns {boolean}
 */
async function hasCredits(userId, amount) {
  const balance = await getOrCreateBalance(userId)
  const availableFree = balance.freeCredits - balance.freeUsed
  const totalAvailable = availableFree + balance.balance

  return totalAvailable >= amount
}

/**
 * Deduct credits from user's balance
 * Uses free credits first, then paid credits
 * @param {number} userId
 * @param {number} amount
 * @param {Object} options - { description, metadata }
 * @returns {Object} { success, newBalance, transaction }
 */
async function deductCredits(userId, amount, options = {}) {
  const { description, metadata } = options

  const balance = await getOrCreateBalance(userId)
  const availableFree = balance.freeCredits - balance.freeUsed
  const totalAvailable = availableFree + balance.balance

  if (totalAvailable < amount) {
    throw new CreditError(
      'INSUFFICIENT_CREDITS',
      `Insufficient credits. Need ${amount}, have ${totalAvailable}`
    )
  }

  // Calculate deductions
  let freeDeduction = 0
  let paidDeduction = 0

  if (availableFree >= amount) {
    // Can cover entirely with free credits
    freeDeduction = amount
  } else {
    // Use all free credits and some paid
    freeDeduction = availableFree
    paidDeduction = amount - availableFree
  }

  // Update balance
  const newBalance = await prisma.creditBalance.update({
    where: { id: balance.id },
    data: {
      freeUsed: { increment: freeDeduction },
      balance: { decrement: paidDeduction },
      lifetimeUsed: { increment: amount },
    },
  })

  // Calculate new total
  const newAvailableFree = newBalance.freeCredits - newBalance.freeUsed
  const newTotal = newAvailableFree + newBalance.balance

  // Record transaction
  const transaction = await recordTransaction(userId, {
    type: 'debit',
    amount: -amount,
    balanceAfter: newTotal,
    description,
    metadata,
  })

  creditLogger.info({
    event: 'credit_deduction',
    userId,
    amount,
    oldBalance: totalAvailable,
    newBalance: newTotal,
    reason: description || 'unknown',
    videoUrl: metadata?.videoUrl || null,
    requestId: metadata?.requestId || null,
  }, 'Credit deduction completed')

  return {
    success: true,
    newBalance: newTotal,
    transaction,
  }
}

/**
 * Add credits to user's balance
 * @param {number} userId
 * @param {number} amount
 * @param {Object} options - { type, description, reference, metadata }
 * @returns {Object} { success, newBalance, transaction }
 */
async function addCredits(userId, amount, options = {}) {
  const { type = 'credit', description, reference, metadata } = options

  const balance = await getOrCreateBalance(userId)

  // Calculate old total before addition
  const oldAvailableFree = balance.freeCredits - balance.freeUsed
  const oldTotal = oldAvailableFree + balance.balance

  // Update balance
  const newBalance = await prisma.creditBalance.update({
    where: { id: balance.id },
    data: {
      balance: { increment: amount },
    },
  })

  // Calculate new total
  const newAvailableFree = newBalance.freeCredits - newBalance.freeUsed
  const newTotal = newAvailableFree + newBalance.balance

  // Record transaction
  const transaction = await recordTransaction(userId, {
    type,
    amount,
    balanceAfter: newTotal,
    description,
    reference,
    metadata,
  })

  creditLogger.info({
    event: 'credit_addition',
    userId,
    amount,
    oldBalance: oldTotal,
    newBalance: newTotal,
    type: type || 'unknown',
    reason: description || 'unknown',
    reference: reference || null,
  }, 'Credits added')

  return {
    success: true,
    newBalance: newTotal,
    transaction,
  }
}

// ============ Transaction History ============

/**
 * Record a credit transaction
 * @param {number} userId
 * @param {Object} data - Transaction data
 * @returns {Object} Transaction record
 */
async function recordTransaction(userId, data) {
  const { type, amount, balanceAfter, description, reference, metadata } = data

  return prisma.creditTransaction.create({
    data: {
      userId,
      type,
      amount,
      balanceAfter,
      description,
      reference,
      metadata,
    },
  })
}

/**
 * Get transaction history for a user
 * @param {number} userId
 * @param {Object} options - { limit, offset, type }
 * @returns {Object} { transactions, total }
 */
async function getTransactionHistory(userId, options = {}) {
  const { limit = 50, offset = 0, type } = options

  const where = { userId }
  if (type) where.type = type

  const [transactions, total] = await Promise.all([
    prisma.creditTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.creditTransaction.count({ where }),
  ])

  return { transactions, total }
}

// ============ Admin Operations ============

/**
 * Adjust user credits (admin only)
 * @param {number} userId
 * @param {number} amount - Can be positive or negative
 * @param {Object} options - { description, adminId }
 * @returns {Object} Result
 */
async function adjustCredits(userId, amount, options = {}) {
  const { description, adminId } = options

  if (amount > 0) {
    return addCredits(userId, amount, {
      type: 'adjustment',
      description: description || 'Admin credit adjustment',
      metadata: adminId ? { adjustedBy: adminId } : undefined,
    })
  } else {
    return deductCredits(userId, Math.abs(amount), {
      description: description || 'Admin credit adjustment',
      metadata: adminId ? { adjustedBy: adminId } : undefined,
    })
  }
}

// ============ Helpers ============

/**
 * Custom error class for credit errors
 */
class CreditError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
    this.name = 'CreditError'
  }
}

module.exports = {
  // Constants
  CREDIT_COSTS,
  FREE_TIER,

  // Balance operations
  getBalance,
  getOrCreateBalance,
  hasCredits,

  // Credit operations
  deductCredits,
  addCredits,
  adjustCredits,

  // Transaction history
  getTransactionHistory,
  recordTransaction,

  // Error class
  CreditError,
}
