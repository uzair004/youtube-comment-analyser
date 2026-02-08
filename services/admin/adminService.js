/**
 * Admin Service
 *
 * Handles administrative operations and statistics.
 */

const { prisma } = require('../../db')
const creditService = require('../credits/creditService')

// ============ User Management ============

/**
 * List all users with pagination
 * @param {Object} options - { limit, offset, role, isActive }
 * @returns {Object} { users, total }
 */
async function listUsers(options = {}) {
  const { limit = 50, offset = 0, role, isActive } = options

  const where = {}
  if (role) where.role = role
  if (isActive !== undefined) where.isActive = isActive

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        lastLoginAt: true,
        _count: {
          select: { apiKeys: true },
        },
      },
    }),
    prisma.user.count({ where }),
  ])

  // Get credit balances
  const userIds = users.map((u) => u.id)
  const balances = await prisma.creditBalance.findMany({
    where: { userId: { in: userIds } },
    select: { userId: true, balance: true, freeCredits: true, freeUsed: true },
  })

  const balanceMap = balances.reduce((acc, b) => {
    acc[b.userId] = b.balance + (b.freeCredits - b.freeUsed)
    return acc
  }, {})

  const usersWithBalance = users.map((u) => ({
    ...u,
    creditBalance: balanceMap[u.id] || 0,
    apiKeyCount: u._count.apiKeys,
  }))

  return { users: usersWithBalance, total }
}

/**
 * Get user details by ID
 * @param {number} userId
 * @returns {Object} User with full details
 */
async function getUserDetails(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
      apiKeys: {
        select: {
          id: true,
          name: true,
          keyPrefix: true,
          permissions: true,
          isActive: true,
          lastUsedAt: true,
          createdAt: true,
        },
      },
      creditBalance: true,
      _count: {
        select: {
          transactions: true,
          usageLogs: true,
        },
      },
    },
  })

  if (!user) {
    throw new AdminError('USER_NOT_FOUND', 'User not found')
  }

  return user
}

/**
 * Update user (admin only)
 * @param {number} userId
 * @param {Object} data - { role, isActive }
 * @returns {Object} Updated user
 */
async function updateUser(userId, data) {
  const { role, isActive } = data

  const updateData = {}
  if (role !== undefined) updateData.role = role
  if (isActive !== undefined) updateData.isActive = isActive

  const user = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
    },
  })

  return user
}

// ============ Credit Management ============

/**
 * Adjust user credits (admin only)
 * @param {number} userId
 * @param {number} amount
 * @param {Object} options - { description, adminId }
 * @returns {Object} Result
 */
async function adjustUserCredits(userId, amount, options = {}) {
  return creditService.adjustCredits(userId, amount, options)
}

// ============ System Statistics ============

/**
 * Get system-wide statistics
 * @returns {Object} System stats
 */
async function getSystemStats() {
  const [
    userStats,
    videoStats,
    usageStats,
    creditStats,
  ] = await Promise.all([
    // User statistics
    Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.apiKey.count({ where: { isActive: true } }),
    ]),

    // Video statistics
    Promise.all([
      prisma.video.count(),
      prisma.comment.count(),
      prisma.video.count({
        where: {
          analyzedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      }),
    ]),

    // Usage statistics (last 24h)
    Promise.all([
      prisma.usageLog.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.usageLog.aggregate({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
        _sum: { creditsUsed: true },
        _avg: { responseTimeMs: true },
      }),
    ]),

    // Credit statistics
    prisma.creditBalance.aggregate({
      _sum: { balance: true, lifetimeUsed: true },
    }),
  ])

  return {
    users: {
      total: userStats[0],
      active: userStats[1],
      newLast24h: userStats[2],
      activeApiKeys: userStats[3],
    },
    content: {
      totalVideos: videoStats[0],
      totalComments: videoStats[1],
      analyzedLast24h: videoStats[2],
    },
    usage: {
      requestsLast24h: usageStats[0],
      creditsUsedLast24h: usageStats[1]._sum.creditsUsed || 0,
      avgResponseTimeMs: Math.round(usageStats[1]._avg.responseTimeMs || 0),
    },
    credits: {
      totalBalance: creditStats._sum.balance || 0,
      totalLifetimeUsed: creditStats._sum.lifetimeUsed || 0,
    },
  }
}

/**
 * Get top users by credit usage
 * @param {number} limit
 * @returns {Array} Top users
 */
async function getTopUsers(limit = 10) {
  const balances = await prisma.creditBalance.findMany({
    orderBy: { lifetimeUsed: 'desc' },
    take: limit,
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  })

  return balances.map((b) => ({
    user: b.user,
    balance: b.balance,
    lifetimeUsed: b.lifetimeUsed,
  }))
}

// ============ Helpers ============

/**
 * Custom error class for admin errors
 */
class AdminError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
    this.name = 'AdminError'
  }
}

module.exports = {
  // User management
  listUsers,
  getUserDetails,
  updateUser,

  // Credit management
  adjustUserCredits,

  // Statistics
  getSystemStats,
  getTopUsers,

  // Error class
  AdminError,
}
