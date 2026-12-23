/**
 * Authentication Middleware
 *
 * Supports two authentication methods:
 * 1. JWT tokens (for web UI authentication)
 * 2. API keys (for programmatic access)
 */

const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const { prisma } = require('../../db')
const response = require('../utils/response')
const { authLogger } = require('../lib/logger')
const { burstDetector } = require('./burstDetector')
const { apiKeyRateLimiter } = require('./apiKeyRateLimiter')

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET
const JWT_EMAIL_SECRET = process.env.JWT_EMAIL_SECRET
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m'
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d'

// ============ JWT Utilities ============

/**
 * Generate JWT access token
 * @param {Object} user - User object with id, email, role
 * @returns {string} JWT token
 */
function generateAccessToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    },
    JWT_ACCESS_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  )
}

/**
 * Generate JWT refresh token
 * @param {Object} user - User object with id
 * @returns {string} JWT refresh token
 */
function generateRefreshToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      type: 'refresh',
    },
    JWT_REFRESH_SECRET,
    // The ID keeps two tokens issued in the same second from being identical
    { expiresIn: JWT_REFRESH_EXPIRES_IN, jwtid: crypto.randomUUID() }
  )
}

/**
 * Verify JWT access token
 * @param {string} token - JWT access token to verify
 * @returns {Object|null} Decoded token payload or null if invalid
 */
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, JWT_ACCESS_SECRET)
  } catch {
    return null
  }
}

/**
 * Verify JWT refresh token
 * @param {string} token - JWT refresh token to verify
 * @returns {Object|null} Decoded token payload or null if invalid
 */
function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET)
  } catch {
    return null
  }
}

/**
 * Verify JWT email verification token
 * @param {string} token - JWT email verification token to verify
 * @returns {Object|null} Decoded token payload or null if invalid
 */
function verifyEmailToken(token) {
  try {
    return jwt.verify(token, JWT_EMAIL_SECRET)
  } catch {
    return null
  }
}

// ============ API Key Utilities ============

/**
 * Generate a new API key
 * @returns {Object} { key: string, hash: string, prefix: string }
 */
function generateApiKey() {
  const randomBytes = crypto.randomBytes(32).toString('hex')
  const prefix = 'yt_live_'
  const key = prefix + randomBytes

  return {
    key,
    hash: hashApiKey(key),
    prefix: prefix + randomBytes.substring(0, 8),
  }
}

/**
 * Hash an API key for storage
 * @param {string} key - Plain API key
 * @returns {string} SHA-256 hash of the key
 */
function hashApiKey(key) {
  return crypto.createHash('sha256').update(key).digest('hex')
}

// ============ Middleware Functions ============

/**
 * Extract token from request
 * Checks Authorization header (Bearer token) and cookies
 */
function extractToken(req) {
  // Check Authorization header
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  // Check cookies (for web UI)
  if (req.cookies && req.cookies.accessToken) {
    return req.cookies.accessToken
  }

  return null
}

/**
 * Extract API key from request
 */
function extractApiKey(req) {
  return req.headers['x-api-key'] || null
}

/**
 * Authentication middleware - requires valid JWT or API key
 * Populates req.user and req.apiKey if authenticated
 */
async function requireAuth(req, res, next) {
  // Try API key first
  const apiKeyHeader = extractApiKey(req)
  if (apiKeyHeader) {
    try {
      const keyHash = hashApiKey(apiKeyHeader)
      const apiKey = await prisma.apiKey.findUnique({
        where: { keyHash },
        include: { user: true },
      })

      if (!apiKey) {
        authLogger.warn({ event: 'auth_rejected', reason: 'invalid_api_key', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
        return response.unauthorized(res, 'Invalid API key')
      }

      if (!apiKey.isActive) {
        authLogger.warn({ event: 'auth_rejected', reason: 'revoked_api_key', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
        return response.unauthorized(res, 'API key has been revoked')
      }

      if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
        authLogger.warn({ event: 'auth_rejected', reason: 'expired_api_key', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
        return response.unauthorized(res, 'API key has expired')
      }

      if (!apiKey.user.isActive) {
        authLogger.warn({ event: 'auth_rejected', reason: 'account_disabled', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
        return response.forbidden(res, 'Account has been disabled')
      }

      // Update last used timestamp (non-blocking)
      prisma.apiKey.update({
        where: { id: apiKey.id },
        data: { lastUsedAt: new Date() },
      }).catch(() => {}) // Ignore errors

      req.user = apiKey.user
      req.apiKey = apiKey
      req.authMethod = 'apiKey'

      // Chain per-key burst detection -> rate limiting -> next()
      return burstDetector(req, res, (err) => {
        if (err) return next(err)
        apiKeyRateLimiter(req, res, next)
      })
    } catch (_err) {
      return response.error(res, 'AUTH_ERROR', 'Authentication failed', 500)
    }
  }

  // Try JWT token
  const token = extractToken(req)
  if (token) {
    const payload = verifyAccessToken(token)

    if (!payload) {
      authLogger.warn({ event: 'auth_rejected', reason: 'invalid_or_expired_token', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
      return response.unauthorized(res, 'Invalid or expired token')
    }

    if (payload.type !== 'access') {
      authLogger.warn({ event: 'auth_rejected', reason: 'invalid_token_type', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
      return response.unauthorized(res, 'Invalid token type')
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
      })

      if (!user) {
        authLogger.warn({ event: 'auth_rejected', reason: 'user_not_found', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
        return response.unauthorized(res, 'User not found')
      }

      if (!user.isActive) {
        authLogger.warn({ event: 'auth_rejected', reason: 'account_disabled', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
        return response.forbidden(res, 'Account has been disabled')
      }

      req.user = user
      req.authMethod = 'jwt'
      return next()
    } catch (_err) {
      return response.error(res, 'AUTH_ERROR', 'Authentication failed', 500)
    }
  }

  authLogger.warn({ event: 'auth_rejected', reason: 'missing_token', ip: req.ip, userAgent: req.headers['user-agent'], path: req.path, method: req.method }, 'Authentication rejected')
  return response.unauthorized(res, 'Authentication required')
}

/**
 * Optional authentication - sets req.user if authenticated, but allows anonymous
 */
async function optionalAuth(req, res, next) {
  const apiKeyHeader = extractApiKey(req)
  const token = extractToken(req)

  if (!apiKeyHeader && !token) {
    // No auth provided, continue as anonymous
    return next()
  }

  // If auth is provided, validate it
  return requireAuth(req, res, next)
}

/**
 * Require specific role(s)
 * @param {...string} roles - Allowed roles
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return response.unauthorized(res, 'Authentication required')
    }

    if (!roles.includes(req.user.role)) {
      return response.forbidden(res, 'Insufficient permissions')
    }

    next()
  }
}

/**
 * Require specific API key permission(s)
 * @param {...string} permissions - Required permissions
 */
function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) {
      return response.unauthorized(res, 'Authentication required')
    }

    // JWT users (admins) have all permissions
    if (req.authMethod === 'jwt' && req.user.role === 'admin') {
      return next()
    }

    // For API key auth, check permissions
    if (req.apiKey) {
      const hasPermission = permissions.every((p) =>
        req.apiKey.permissions.includes(p)
      )

      if (!hasPermission) {
        return response.forbidden(
          res,
          `API key missing required permission(s): ${permissions.join(', ')}`
        )
      }
    }

    next()
  }
}

/**
 * Check if request user has premium access
 * Premium access is granted to users with plan "premium" or role "admin"
 * @param {Object} req - Express request object
 * @returns {boolean}
 */
function isPremiumUser(req) {
  // Everything is unlocked unless whoever hosts this opts in to paid tiers
  if (process.env.PREMIUM_GATING !== 'true') return true
  return req.user && (req.user.plan === 'premium' || req.user.role === 'admin')
}

/**
 * Middleware that blocks non-premium users
 * Returns 403 with upgrade hint for free-tier users
 */
function requirePremium(req, res, next) {
  if (!req.user) {
    return response.unauthorized(res, 'Authentication required for premium features')
  }
  if (req.user.plan !== 'premium' && req.user.role !== 'admin') {
    return response.error(res, 'PREMIUM_REQUIRED', 'Premium subscription required', 403, {
      upgrade: true,
    })
  }
  next()
}

module.exports = {
  // JWT utilities
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyEmailToken,
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  JWT_EMAIL_SECRET,
  JWT_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN,

  // API key utilities
  generateApiKey,
  hashApiKey,

  // Middleware
  requireAuth,
  optionalAuth,
  requireRole,
  requirePermission,
  requirePremium,

  // Premium helpers
  isPremiumUser,

  // Helpers
  extractToken,
  extractApiKey,
}
