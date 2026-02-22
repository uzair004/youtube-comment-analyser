/**
 * Email Service
 *
 * Handles verification email generation and sending.
 * In development, logs verification URLs to console.
 * In production, would use SMTP via nodemailer.
 */

const jwt = require('jsonwebtoken')
const { JWT_EMAIL_SECRET } = require('../../api/middleware/auth')

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001'

/**
 * Generate a verification token for a user
 * Uses JWT with short expiry containing userId and purpose
 * @param {number} userId - The user's ID
 * @returns {string} JWT verification token
 */
function generateVerificationToken(userId) {
  return jwt.sign(
    {
      userId,
      purpose: 'email-verification',
    },
    JWT_EMAIL_SECRET,
    { expiresIn: '24h' }
  )
}

/**
 * Send a verification email to the user
 * In dev mode (no SMTP_HOST), logs the verification URL to console.
 * @param {string} email - Recipient email address
 * @param {string} token - Verification token
 */
async function sendVerificationEmail(email, token) {
  const verificationUrl = `${FRONTEND_URL}/auth/verify?token=${token}`

  if (!process.env.SMTP_HOST) {
    console.log(`[DEV] Verification email for ${email}`)
    console.log(`[DEV] Verification URL: ${verificationUrl}`)
    return
  }

  // SMTP sending would go here (nodemailer) when configured
  // For now, log even in production until SMTP is set up
  console.log(`[EMAIL] Verification email queued for ${email}`)
  console.log(`[EMAIL] Verification URL: ${verificationUrl}`)
}

module.exports = {
  generateVerificationToken,
  sendVerificationEmail,
}
