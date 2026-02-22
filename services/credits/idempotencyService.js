/**
 * Idempotency Service
 *
 * Handles database operations for idempotency keys to prevent
 * duplicate credit charges from retried requests.
 */

const { prisma } = require('../../db')
const { creditLogger } = require('../../api/lib/logger')
const crypto = require('crypto')

/**
 * Generate a SHA-256 fingerprint of a request.
 * Used to detect key reuse with different request bodies.
 * @param {string} endpoint - Request endpoint (e.g., /api/analyze)
 * @param {string} method - HTTP method (e.g., POST)
 * @param {Object} body - Request body
 * @returns {string} Hex-encoded SHA-256 hash
 */
function generateFingerprint(endpoint, method, body) {
  const content = JSON.stringify({ endpoint, method, body: body || {} })
  return crypto.createHash('sha256').update(content).digest('hex')
}

/**
 * Look up an existing idempotency key.
 * Returns null if not found or expired (expired records are deleted on lookup).
 * @param {string} key - Idempotency key value
 * @returns {Object|null} Idempotency key record or null
 */
async function findIdempotencyKey(key) {
  const record = await prisma.idempotencyKey.findUnique({
    where: { key },
  })

  if (!record) {
    return null
  }

  // If expired, delete and return null
  if (record.expiresAt < new Date()) {
    await prisma.idempotencyKey.delete({
      where: { id: record.id },
    }).catch(() => {
      // Ignore deletion errors (may already be cleaned up)
    })
    return null
  }

  return record
}

/**
 * Save a new idempotency key record.
 * Silently ignores unique constraint violations (race condition where
 * another request with the same key was saved first).
 * @param {Object} data - Idempotency key data
 * @param {string} data.key - Unique idempotency key
 * @param {number|null} data.userId - User ID (null for anonymous)
 * @param {string} data.endpoint - Request endpoint
 * @param {string} data.method - HTTP method
 * @param {string} data.fingerprint - Request fingerprint hash
 * @param {number} data.statusCode - Response status code
 * @param {Object} data.responseBody - Response body to cache
 * @param {Date} data.expiresAt - Expiration timestamp
 */
async function saveIdempotencyKey(data) {
  try {
    await prisma.idempotencyKey.create({ data })
  } catch (err) {
    // P2002 = unique constraint violation (race condition -- another request won)
    if (err.code === 'P2002') {
      return
    }
    creditLogger.error(
      { event: 'idempotency_save_error', key: data.key, error: err.message },
      'Failed to save idempotency key'
    )
    throw err
  }
}

/**
 * Delete expired idempotency keys in bulk.
 * Called on server startup and periodically.
 */
async function cleanupExpiredKeys() {
  const result = await prisma.idempotencyKey.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  })

  if (result.count > 0) {
    creditLogger.info(
      { event: 'idempotency_cleanup', deletedCount: result.count },
      `Cleaned up ${result.count} expired idempotency keys`
    )
  }
}

module.exports = {
  generateFingerprint,
  findIdempotencyKey,
  saveIdempotencyKey,
  cleanupExpiredKeys,
}
