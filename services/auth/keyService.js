/**
 * API Key Service
 *
 * Handles API key creation, management, and validation.
 */

const { prisma } = require('../../db')
const { generateApiKey, hashApiKey } = require('../../api/middleware/auth')

// Default permissions for new keys
const DEFAULT_PERMISSIONS = ['analyze', 'read']

// Maximum keys per user
const MAX_KEYS_PER_USER = 10

// ============ Key Management ============

/**
 * Create a new API key for a user
 * @param {number} userId - User ID
 * @param {Object} options - { name, permissions, expiresAt }
 * @returns {Object} { key (plain), apiKey (record) }
 */
async function createKey(userId, options = {}) {
  const { name, permissions = DEFAULT_PERMISSIONS, expiresAt } = options

  // Check key limit
  const keyCount = await prisma.apiKey.count({
    where: { userId, isActive: true },
  })

  if (keyCount >= MAX_KEYS_PER_USER) {
    throw new KeyError(
      'KEY_LIMIT_EXCEEDED',
      `Maximum ${MAX_KEYS_PER_USER} active API keys allowed`
    )
  }

  // Generate key
  const { key, hash, prefix } = generateApiKey()

  // Create record
  const apiKey = await prisma.apiKey.create({
    data: {
      userId,
      name: name || `API Key ${keyCount + 1}`,
      keyPrefix: prefix,
      keyHash: hash,
      permissions,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  })

  // Return plain key (only shown once) and record
  return {
    key, // Full key - only returned at creation
    apiKey: sanitizeKey(apiKey),
  }
}

/**
 * List all API keys for a user
 * @param {number} userId
 * @returns {Array} List of sanitized keys
 */
async function listKeys(userId) {
  const keys = await prisma.apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })

  return keys.map(sanitizeKey)
}

/**
 * Get a single API key by ID
 * @param {number} userId - User ID (for ownership check)
 * @param {number} keyId - Key ID
 * @returns {Object} Sanitized key
 */
async function getKey(userId, keyId) {
  const key = await prisma.apiKey.findFirst({
    where: { id: keyId, userId },
  })

  if (!key) {
    throw new KeyError('KEY_NOT_FOUND', 'API key not found')
  }

  return sanitizeKey(key)
}

/**
 * Update an API key
 * @param {number} userId
 * @param {number} keyId
 * @param {Object} data - { name, permissions, isActive }
 * @returns {Object} Updated key
 */
async function updateKey(userId, keyId, data) {
  const { name, permissions, isActive } = data

  // Check ownership
  const existing = await prisma.apiKey.findFirst({
    where: { id: keyId, userId },
  })

  if (!existing) {
    throw new KeyError('KEY_NOT_FOUND', 'API key not found')
  }

  const updateData = {}
  if (name !== undefined) updateData.name = name
  if (permissions !== undefined) updateData.permissions = permissions
  if (isActive !== undefined) updateData.isActive = isActive

  const key = await prisma.apiKey.update({
    where: { id: keyId },
    data: updateData,
  })

  return sanitizeKey(key)
}

/**
 * Delete (revoke) an API key
 * @param {number} userId
 * @param {number} keyId
 */
async function deleteKey(userId, keyId) {
  // Check ownership
  const existing = await prisma.apiKey.findFirst({
    where: { id: keyId, userId },
  })

  if (!existing) {
    throw new KeyError('KEY_NOT_FOUND', 'API key not found')
  }

  await prisma.apiKey.delete({
    where: { id: keyId },
  })
}

/**
 * Regenerate an API key (creates new secret, keeps settings)
 * @param {number} userId
 * @param {number} keyId
 * @returns {Object} { key (new plain key), apiKey (updated record) }
 */
async function regenerateKey(userId, keyId) {
  // Check ownership
  const existing = await prisma.apiKey.findFirst({
    where: { id: keyId, userId },
  })

  if (!existing) {
    throw new KeyError('KEY_NOT_FOUND', 'API key not found')
  }

  // Generate new key
  const { key, hash, prefix } = generateApiKey()

  // Update record
  const apiKey = await prisma.apiKey.update({
    where: { id: keyId },
    data: {
      keyHash: hash,
      keyPrefix: prefix,
      lastUsedAt: null, // Reset usage since key changed
    },
  })

  return {
    key, // New full key
    apiKey: sanitizeKey(apiKey),
  }
}

// ============ Validation ============

/**
 * Validate API key and return key info
 * Used by auth middleware
 * @param {string} plainKey - Plain API key
 * @returns {Object} API key with user
 */
async function validateKey(plainKey) {
  const hash = hashApiKey(plainKey)

  const key = await prisma.apiKey.findUnique({
    where: { keyHash: hash },
    include: { user: true },
  })

  if (!key) {
    return null
  }

  if (!key.isActive) {
    return null
  }

  if (key.expiresAt && key.expiresAt < new Date()) {
    return null
  }

  if (!key.user.isActive) {
    return null
  }

  return key
}

// ============ Helpers ============

/**
 * Remove sensitive fields from key object
 * @param {Object} key
 * @returns {Object} Sanitized key
 */
function sanitizeKey(key) {
  const { keyHash, ...sanitized } = key
  return sanitized
}

/**
 * Custom error class for key errors
 */
class KeyError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
    this.name = 'KeyError'
  }
}

module.exports = {
  createKey,
  listKeys,
  getKey,
  updateKey,
  deleteKey,
  regenerateKey,
  validateKey,
  sanitizeKey,
  KeyError,
  MAX_KEYS_PER_USER,
}
