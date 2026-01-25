const express = require('express')
const router = express.Router()
const db = require('../../db')

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
function isValidEmail(email) {
  if (!email || typeof email !== 'string') {
    return false
  }
  // RFC 5322 compliant email regex (simplified version)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email.trim()) && email.length <= 254
}

/**
 * POST /api/newsletter/subscribe
 * Subscribe email to newsletter
 */
router.post('/subscribe', async (req, res, next) => {
  try {
    const { email, source } = req.body

    // Validate email
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format',
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    // Check if already subscribed
    const existing = await db.prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    })

    if (existing) {
      // If already subscribed and active, return success (idempotent)
      if (existing.isActive) {
        return res.json({
          success: true,
          message: 'Already subscribed',
        })
      }

      // If previously unsubscribed, reactivate
      await db.prisma.newsletterSubscriber.update({
        where: { email: normalizedEmail },
        data: {
          isActive: true,
          subscribedAt: new Date(),
          source: source || existing.source,
        },
      })

      return res.json({
        success: true,
        message: 'Successfully resubscribed',
      })
    }

    // Create new subscriber
    await db.prisma.newsletterSubscriber.create({
      data: {
        email: normalizedEmail,
        source: source || null,
      },
    })

    res.status(201).json({
      success: true,
      message: 'Successfully subscribed',
    })
  } catch (error) {
    // Handle unique constraint violation (race condition)
    if (error.code === 'P2002') {
      return res.json({
        success: true,
        message: 'Already subscribed',
      })
    }
    next(error)
  }
})

module.exports = router
