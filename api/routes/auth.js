/**
 * Authentication Routes
 *
 * Handles user registration, login, logout, and token refresh.
 */

const express = require('express')
const router = express.Router()

const response = require('../utils/response')
const { validate, z } = require('../middleware/validate')
const { requireAuth } = require('../middleware/auth')
const authService = require('../../services/auth/authService')
const { prisma } = require('../../db')
const { generateVerificationToken, sendVerificationEmail } = require('../../services/auth/emailService')
const { sanitizeText } = require('../lib/sanitize')
const { generateCsrfToken } = require('../middleware/csrf')

// ============ Validation Schemas ============

const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    name: z.string().min(1).max(100).optional(),
  }),
})

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
})

const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().optional(),
  }),
})

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  }),
})

const verifyEmailSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Verification token is required'),
  }),
})

const resendVerificationSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
  }),
})

// ============ Routes ============

/**
 * GET /api/v1/auth/csrf-token
 * Get a CSRF token for SPA use (Double Submit Cookie pattern)
 */
router.get('/csrf-token', (req, res) => {
  const csrfToken = generateCsrfToken(req, res)
  res.json({ success: true, data: { csrfToken } })
})

/**
 * POST /api/v1/auth/register
 * Register a new user
 */
router.post('/register', validate(registerSchema), async (req, res) => {
  try {
    const { email, password, name } = req.body
    const context = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      requestId: req.requestId,
    }
    const result = await authService.register({ email, password, name: sanitizeText(name) }, context)

    // Set tokens in httpOnly cookies
    setRefreshTokenCookie(res, result.refreshToken)
    setAccessTokenCookie(res, result.accessToken)

    response.created(res, {
      user: result.user,
      accessToken: result.accessToken,
    })
  } catch (err) {
    handleAuthError(res, err)
  }
})

/**
 * POST /api/v1/auth/login
 * Login with email and password
 */
router.post('/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body
    const context = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      requestId: req.requestId,
    }
    const result = await authService.login({ email, password }, context)

    // Set tokens in httpOnly cookies
    setRefreshTokenCookie(res, result.refreshToken)
    setAccessTokenCookie(res, result.accessToken)

    response.success(res, {
      user: result.user,
      accessToken: result.accessToken,
    })
  } catch (err) {
    handleAuthError(res, err)
  }
})

/**
 * POST /api/v1/auth/logout
 * Logout (clear refresh token cookie)
 */
router.post('/logout', (req, res) => {
  // Clear auth cookies
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  })
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  })

  response.success(res, { message: 'Logged out successfully' })
})

/**
 * POST /api/v1/auth/refresh
 * Refresh access token
 */
router.post('/refresh', validate(refreshSchema), async (req, res) => {
  try {
    // Try body first, then cookie
    const refreshToken = req.body.refreshToken || req.cookies?.refreshToken

    if (!refreshToken) {
      return response.unauthorized(res, 'Refresh token required')
    }

    const context = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      requestId: req.requestId,
    }
    const result = await authService.refreshTokens(refreshToken, context)

    // Set new tokens in cookies
    setRefreshTokenCookie(res, result.refreshToken)
    setAccessTokenCookie(res, result.accessToken)

    response.success(res, {
      accessToken: result.accessToken,
    })
  } catch (err) {
    handleAuthError(res, err)
  }
})

/**
 * GET /api/v1/auth/me
 * Get current user profile
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await authService.getProfile(req.user.id)
    response.success(res, { user })
  } catch (err) {
    handleAuthError(res, err)
  }
})

/**
 * POST /api/v1/auth/change-password
 * Change password for authenticated user
 */
router.post(
  '/change-password',
  requireAuth,
  validate(changePasswordSchema),
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body
      await authService.changePassword(req.user.id, currentPassword, newPassword)
      response.success(res, { message: 'Password changed successfully' })
    } catch (err) {
      handleAuthError(res, err)
    }
  }
)

/**
 * POST /api/v1/auth/verify-email
 * Verify user's email address using verification token
 */
router.post('/verify-email', validate(verifyEmailSchema), async (req, res) => {
  try {
    const { token } = req.body
    const user = await authService.verifyEmail(token)

    response.success(res, {
      message: 'Email verified successfully',
      user,
    })
  } catch (err) {
    handleAuthError(res, err)
  }
})

/**
 * POST /api/v1/auth/resend-verification
 * Resend verification email
 */
router.post('/resend-verification', validate(resendVerificationSchema), async (req, res) => {
  try {
    const { email } = req.body
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    // If user exists and is not verified, send a new verification email
    if (user && !user.emailVerified) {
      const token = generateVerificationToken(user.id)
      await sendVerificationEmail(user.email, token)
    }

    // Always return success to avoid revealing whether email exists
    response.success(res, {
      message: 'If your email is registered and unverified, a verification email has been sent.',
    })
  } catch (err) {
    // Don't reveal internal errors for this endpoint
    console.error('Resend verification error:', err)
    response.success(res, {
      message: 'If your email is registered and unverified, a verification email has been sent.',
    })
  }
})

// ============ Helpers ============

/**
 * Set refresh token as httpOnly cookie
 */
function setRefreshTokenCookie(res, token) {
  const maxAge = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds

  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge,
  })
}

/**
 * Set access token as httpOnly cookie
 */
function setAccessTokenCookie(res, token) {
  const maxAge = 15 * 60 * 1000 // 15 minutes in milliseconds (matches JWT_EXPIRES_IN)

  res.cookie('accessToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge,
  })
}

/**
 * Handle AuthError and other errors
 */
function handleAuthError(res, err) {
  if (err.name === 'AuthError') {
    switch (err.code) {
      case 'EMAIL_EXISTS':
        return response.conflict(res, err.message)
      case 'INVALID_CREDENTIALS':
      case 'INVALID_TOKEN':
      case 'INVALID_PASSWORD':
      case 'TOKEN_REPLAY':
        return response.unauthorized(res, err.message)
      case 'EMAIL_NOT_VERIFIED':
        return response.error(res, 'EMAIL_NOT_VERIFIED', err.message, 403)
      case 'ACCOUNT_DISABLED':
        return response.forbidden(res, err.message)
      case 'USER_NOT_FOUND':
        return response.notFound(res, 'User')
      case 'WEAK_PASSWORD':
        return response.badRequest(res, err.message)
      default:
        return response.badRequest(res, err.message)
    }
  }

  // Log unexpected errors
  console.error('Auth error:', err)
  response.error(res, 'AUTH_ERROR', 'Authentication failed', 500)
}

module.exports = router
