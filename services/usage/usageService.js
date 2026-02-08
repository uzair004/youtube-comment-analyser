/**
 * Usage Service
 *
 * Handles usage logging and analytics.
 */

const { prisma } = require('../../db')
const crypto = require('crypto')

// ============ Logging ============

/**
 * Log an API request
 * @param {Object} data - Request data
 * @returns {Object} Usage log record
 */
async function logRequest(data) {
  const {
    userId,
    apiKeyId,
    endpoint,
    method,
    requestId,
    ipAddress,
    userAgent,
    resourceType,
    resourceId,
    creditsUsed,
    statusCode,
    responseTimeMs,
    wasCached,
  } = data

  return prisma.usageLog.create({
    data: {
      userId,
      apiKeyId,
      endpoint,
      method,
      requestId: requestId || generateRequestId(),
      ipAddress,
      userAgent,
      resourceType,
      resourceId,
      creditsUsed: creditsUsed || 0,
      statusCode,
      responseTimeMs,
      wasCached: wasCached || false,
    },
  })
}

/**
 * Generate a unique request ID
 * @returns {string} Request ID
 */
function generateRequestId() {
  return `req_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`
}

// ============ Queries ============

/**
 * Get usage logs for a user
 * @param {number} userId
 * @param {Object} options - { limit, offset, startDate, endDate, endpoint }
 * @returns {Object} { logs, total }
 */
async function getUserUsage(userId, options = {}) {
  const { limit = 50, offset = 0, startDate, endDate, endpoint } = options

  const where = { userId }

  if (startDate || endDate) {
    where.createdAt = {}
    if (startDate) where.createdAt.gte = new Date(startDate)
    if (endDate) where.createdAt.lte = new Date(endDate)
  }

  if (endpoint) {
    where.endpoint = { contains: endpoint }
  }

  const [logs, total] = await Promise.all([
    prisma.usageLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.usageLog.count({ where }),
  ])

  return { logs, total }
}

/**
 * Get usage logs for an API key
 * @param {number} apiKeyId
 * @param {Object} options - { limit, offset }
 * @returns {Object} { logs, total }
 */
async function getApiKeyUsage(apiKeyId, options = {}) {
  const { limit = 50, offset = 0 } = options

  const where = { apiKeyId }

  const [logs, total] = await Promise.all([
    prisma.usageLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.usageLog.count({ where }),
  ])

  return { logs, total }
}

/**
 * Get usage summary for a user
 * @param {number} userId
 * @param {Object} options - { startDate, endDate }
 * @returns {Object} Usage summary
 */
async function getUserUsageSummary(userId, options = {}) {
  const { startDate, endDate } = options

  const where = { userId }

  if (startDate || endDate) {
    where.createdAt = {}
    if (startDate) where.createdAt.gte = new Date(startDate)
    if (endDate) where.createdAt.lte = new Date(endDate)
  }

  // Get aggregates
  const [
    totalRequests,
    totalCreditsUsed,
    cachedRequests,
    endpointStats,
    statusStats,
  ] = await Promise.all([
    prisma.usageLog.count({ where }),
    prisma.usageLog.aggregate({
      where,
      _sum: { creditsUsed: true },
    }),
    prisma.usageLog.count({ where: { ...where, wasCached: true } }),
    prisma.usageLog.groupBy({
      by: ['endpoint'],
      where,
      _count: { id: true },
    }),
    prisma.usageLog.groupBy({
      by: ['statusCode'],
      where,
      _count: { id: true },
    }),
  ])

  return {
    totalRequests,
    totalCreditsUsed: totalCreditsUsed._sum.creditsUsed || 0,
    cachedRequests,
    cacheHitRate: totalRequests > 0 ? (cachedRequests / totalRequests * 100).toFixed(2) : 0,
    byEndpoint: endpointStats.reduce((acc, stat) => {
      acc[stat.endpoint] = stat._count.id
      return acc
    }, {}),
    byStatus: statusStats.reduce((acc, stat) => {
      acc[stat.statusCode] = stat._count.id
      return acc
    }, {}),
  }
}

/**
 * Get daily usage breakdown
 * @param {number} userId
 * @param {number} days - Number of days to look back
 * @returns {Array} Daily usage data
 */
async function getDailyUsage(userId, days = 30) {
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  const logs = await prisma.usageLog.findMany({
    where: {
      userId,
      createdAt: { gte: startDate },
    },
    select: {
      createdAt: true,
      creditsUsed: true,
    },
  })

  // Group by day
  const dailyData = {}
  for (let i = 0; i < days; i++) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const key = date.toISOString().split('T')[0]
    dailyData[key] = { requests: 0, creditsUsed: 0 }
  }

  logs.forEach((log) => {
    const key = log.createdAt.toISOString().split('T')[0]
    if (dailyData[key]) {
      dailyData[key].requests++
      dailyData[key].creditsUsed += log.creditsUsed
    }
  })

  return Object.entries(dailyData)
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

// ============ Export ============

/**
 * Export usage data as CSV
 * @param {number} userId
 * @param {Object} options - { startDate, endDate }
 * @returns {string} CSV string
 */
async function exportUsageCSV(userId, options = {}) {
  const { startDate, endDate } = options

  const where = { userId }
  if (startDate || endDate) {
    where.createdAt = {}
    if (startDate) where.createdAt.gte = new Date(startDate)
    if (endDate) where.createdAt.lte = new Date(endDate)
  }

  const logs = await prisma.usageLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 10000, // Limit export size
  })

  // Build CSV
  const headers = [
    'Date',
    'Endpoint',
    'Method',
    'Status',
    'Credits Used',
    'Response Time (ms)',
    'Cached',
    'Resource Type',
    'Resource ID',
  ]

  const rows = logs.map((log) => [
    log.createdAt.toISOString(),
    log.endpoint,
    log.method,
    log.statusCode,
    log.creditsUsed,
    log.responseTimeMs,
    log.wasCached ? 'Yes' : 'No',
    log.resourceType || '',
    log.resourceId || '',
  ])

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
}

module.exports = {
  // Logging
  logRequest,
  generateRequestId,

  // Queries
  getUserUsage,
  getApiKeyUsage,
  getUserUsageSummary,
  getDailyUsage,

  // Export
  exportUsageCSV,
}
