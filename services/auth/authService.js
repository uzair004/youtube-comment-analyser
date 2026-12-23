/**
 * Authentication Service
 *
 * Handles user registration, login, password management, and token operations.
 * Refresh tokens are stored as SHA-256 hashes in the database with family-based
 * rotation and replay detection.
 */

const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const { prisma } = require('../../db')
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  verifyEmailToken,
} = require('../../api/middleware/auth')
const {
  generateVerificationToken,
  sendVerificationEmail,
} = require('./emailService')
const { authLogger } = require('../../api/lib/logger')
const { isDisposableEmailAddress } = require('./emailValidation')

const BCRYPT_ROUNDS = 12

// ============ Refresh Token Helpers ============

/**
 * Hash a refresh token for secure storage
 * @param {string} token - Raw JWT refresh token
 * @returns {string} SHA-256 hex hash
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

/**
 * Store a refresh token hash in the database
 * @param {string} token - Raw JWT refresh token
 * @param {number} userId - User ID
 * @param {string} family - Token family identifier for rotation tracking
 */
async function storeRefreshToken(token, userId, family) {
  const tokenHash = hashToken(token)
  // Parse JWT to get expiry for DB record
  const decoded = jwt.decode(token)
  const expiresAt = new Date(decoded.exp * 1000)
  await prisma.refreshToken.create({
    data: { tokenHash, userId, family, expiresAt },
  })
}

/**
 * Delete expired refresh tokens from the database
 * @returns {number} Count of deleted tokens
 */
async function cleanupExpiredRefreshTokens() {
  const result = await prisma.refreshToken.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  })
  return result.count
}

// ============ User Registration ============

/**
 * Register a new user
 * @param {Object} data - { email, password, name }
 * @returns {Object} { user, accessToken, refreshToken }
 */
async function register({ email, password, name }, context = {}) {
  const { ip, requestId } = context

  // Check disposable email BEFORE any database operations
  if (isDisposableEmailAddress(email)) {
    authLogger.warn({
      event: 'signup_failure',
      email,
      reason: 'disposable_email',
      ip,
      requestId,
    }, 'Signup attempt with disposable email blocked')
    throw new AuthError('DISPOSABLE_EMAIL', 'This email address cannot be used for registration')
  }

  // Check if email already exists
  const existing = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  })

  if (existing) {
    authLogger.warn({ event: 'signup_failure', email, reason: 'duplicate_email', ip, requestId }, 'Signup attempt failed')
    throw new AuthError('EMAIL_EXISTS', 'Email already registered')
  }

  // Validate password strength
  validatePassword(password)

  // Hash password
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  // Create user
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      name,
      // Without a mail server nobody could ever verify, so don't ask them to
      emailVerified: !process.env.SMTP_HOST,
    },
  })

  // Send verification email (non-blocking, don't fail registration if email fails)
  if (!user.emailVerified) {
    try {
      const verificationToken = generateVerificationToken(user.id)
      await sendVerificationEmail(user.email, verificationToken)
    } catch (err) {
      console.error('Failed to send verification email:', err.message)
    }
  }

  // Generate tokens
  const accessToken = generateAccessToken(user)
  const refreshToken = generateRefreshToken(user)

  // Store refresh token in DB with a new token family
  const family = crypto.randomUUID()
  await storeRefreshToken(refreshToken, user.id, family)

  authLogger.info({ event: 'signup', userId: user.id, email: user.email, ip, requestId }, 'New user registered')

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  }
}

// ============ User Login ============

/**
 * Authenticate user with email and password
 * @param {Object} data - { email, password }
 * @returns {Object} { user, accessToken, refreshToken }
 */
async function login({ email, password }, context = {}) {
  const { ip, userAgent, requestId } = context

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  })

  if (!user) {
    authLogger.warn({ event: 'login_failure', email, reason: 'account_not_found', ip, userAgent, requestId }, 'Login attempt failed')
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password')
  }

  if (!user.isActive) {
    authLogger.warn({ event: 'login_failure', email, reason: 'account_disabled', ip, userAgent, requestId }, 'Login attempt failed')
    throw new AuthError('ACCOUNT_DISABLED', 'Account has been disabled')
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash)
  if (!validPassword) {
    authLogger.warn({ event: 'login_failure', email, reason: 'invalid_credentials', ip, userAgent, requestId }, 'Login attempt failed')
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password')
  }

  // Enforce email verification
  if (!user.emailVerified) {
    authLogger.warn({ event: 'login_failure', email, reason: 'email_not_verified', ip, userAgent, requestId }, 'Login attempt failed')
    throw new AuthError('EMAIL_NOT_VERIFIED', 'Please verify your email before logging in. Check your inbox.')
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })

  // Generate tokens
  const accessToken = generateAccessToken(user)
  const refreshToken = generateRefreshToken(user)

  // Store refresh token in DB with a new token family
  const family = crypto.randomUUID()
  await storeRefreshToken(refreshToken, user.id, family)

  authLogger.info({ event: 'login_success', userId: user.id, email: user.email, ip, userAgent, requestId }, 'User logged in')

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  }
}

// ============ Token Refresh ============

/**
 * Refresh access token using refresh token (DB-backed with replay detection)
 *
 * Flow:
 * 1. Verify JWT signature
 * 2. Look up token hash in DB
 * 3. If token is already revoked -> REPLAY DETECTED -> revoke ALL user sessions
 * 4. Revoke current token (mark as rotated)
 * 5. Issue new token pair in the same family
 *
 * @param {string} oldRefreshToken - The current refresh token
 * @param {Object} context - { ip, requestId }
 * @returns {Object} { accessToken, refreshToken }
 */
async function refreshTokens(oldRefreshToken, context = {}) {
  const { ip, requestId } = context

  // 1. Verify JWT signature
  const payload = verifyRefreshToken(oldRefreshToken)
  if (!payload) {
    authLogger.warn({ event: 'token_refresh_failure', reason: 'invalid_or_expired_token', ip, requestId }, 'Token refresh failed')
    throw new AuthError('INVALID_TOKEN', 'Invalid or expired refresh token')
  }
  if (payload.type !== 'refresh') {
    authLogger.warn({ event: 'token_refresh_failure', reason: 'invalid_token_type', ip, requestId }, 'Token refresh failed')
    throw new AuthError('INVALID_TOKEN', 'Invalid token type')
  }

  // 2. Look up token in DB by hash
  const tokenHash = hashToken(oldRefreshToken)
  const storedToken = await prisma.refreshToken.findUnique({ where: { tokenHash } })

  if (!storedToken) {
    authLogger.warn({ event: 'token_refresh_failure', reason: 'token_not_found', ip, requestId }, 'Token refresh failed')
    throw new AuthError('INVALID_TOKEN', 'Refresh token not found')
  }

  // 3. REPLAY DETECTION: token already revoked = reuse attempt
  if (storedToken.isRevoked) {
    // Revoke ALL tokens for this user (assume compromise)
    await prisma.refreshToken.updateMany({
      where: { userId: storedToken.userId },
      data: { isRevoked: true, revokedAt: new Date(), revokedReason: 'replay_detected' },
    })
    authLogger.warn({
      event: 'refresh_token_replay',
      userId: storedToken.userId,
      family: storedToken.family,
      ip,
      requestId,
    }, 'Refresh token replay detected -- all sessions revoked')
    throw new AuthError('TOKEN_REPLAY', 'Security violation detected. Please log in again.')
  }

  // 4. Revoke the current token (mark as rotated)
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { isRevoked: true, revokedAt: new Date(), revokedReason: 'rotated' },
  })

  // 5. Generate new token pair
  const user = await prisma.user.findUnique({ where: { id: payload.userId } })
  if (!user) {
    authLogger.warn({ event: 'token_refresh_failure', reason: 'user_not_found', ip, requestId }, 'Token refresh failed')
    throw new AuthError('USER_NOT_FOUND', 'User not found')
  }
  if (!user.isActive) {
    authLogger.warn({ event: 'token_refresh_failure', reason: 'account_disabled', ip, requestId }, 'Token refresh failed')
    throw new AuthError('ACCOUNT_DISABLED', 'Account has been disabled')
  }

  const newAccessToken = generateAccessToken(user)
  const newRefreshToken = generateRefreshToken(user)

  // Store new refresh token in same family
  await storeRefreshToken(newRefreshToken, user.id, storedToken.family)

  authLogger.info({ event: 'token_refresh', userId: user.id, family: storedToken.family, ip, requestId }, 'Access token refreshed')

  return { accessToken: newAccessToken, refreshToken: newRefreshToken }
}

// ============ Email Verification ============

/**
 * Verify a user's email using a verification token
 * @param {string} token - JWT verification token
 * @returns {Object} Sanitized user object
 */
async function verifyEmail(token) {
  const payload = verifyEmailToken(token)

  if (!payload) {
    throw new AuthError('INVALID_TOKEN', 'Invalid or expired verification token')
  }

  if (payload.purpose !== 'email-verification') {
    throw new AuthError('INVALID_TOKEN', 'Invalid token purpose')
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  })

  if (!user) {
    throw new AuthError('USER_NOT_FOUND', 'User not found')
  }

  if (user.emailVerified) {
    // Already verified, return gracefully
    return sanitizeUser(user)
  }

  // Mark email as verified
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: true },
  })

  return sanitizeUser(updatedUser)
}

// ============ Password Management ============

/**
 * Change user password
 * @param {number} userId
 * @param {string} currentPassword
 * @param {string} newPassword
 */
async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user) {
    throw new AuthError('USER_NOT_FOUND', 'User not found')
  }

  const validPassword = await bcrypt.compare(currentPassword, user.passwordHash)
  if (!validPassword) {
    throw new AuthError('INVALID_PASSWORD', 'Current password is incorrect')
  }

  validatePassword(newPassword)

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  })
}

/**
 * Validate password meets requirements
 * @param {string} password
 * @throws {AuthError} if password doesn't meet requirements
 */
function validatePassword(password) {
  if (!password || password.length < 8) {
    throw new AuthError(
      'WEAK_PASSWORD',
      'Password must be at least 8 characters'
    )
  }

  // Check for at least one letter and one number
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    throw new AuthError(
      'WEAK_PASSWORD',
      'Password must contain at least one letter and one number'
    )
  }
}

// ============ User Profile ============

/**
 * Get user profile by ID
 * @param {number} userId
 * @returns {Object} Sanitized user object
 */
async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user) {
    throw new AuthError('USER_NOT_FOUND', 'User not found')
  }

  return sanitizeUser(user)
}

/**
 * Update user profile
 * @param {number} userId
 * @param {Object} data - { name }
 * @returns {Object} Updated user
 */
async function updateProfile(userId, data) {
  const { name } = data

  const user = await prisma.user.update({
    where: { id: userId },
    data: { name },
  })

  return sanitizeUser(user)
}

// ============ Helpers ============

/**
 * Remove sensitive fields from user object
 * @param {Object} user
 * @returns {Object} Sanitized user
 */
function sanitizeUser(user) {
  const { passwordHash, ...sanitized } = user
  return sanitized
}

/**
 * Custom error class for auth errors
 */
class AuthError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
    this.name = 'AuthError'
  }
}

module.exports = {
  register,
  login,
  refreshTokens,
  verifyEmail,
  changePassword,
  getProfile,
  updateProfile,
  validatePassword,
  sanitizeUser,
  cleanupExpiredRefreshTokens,
  AuthError,
}
