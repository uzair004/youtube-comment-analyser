const express = require('express')
const router = express.Router()
const db = require('../../db')
const { validate, schemas } = require('../middleware/validate')
const { sanitizeText } = require('../lib/sanitize')

/**
 * POST /api/newsletter/subscribe
 * Subscribe email to newsletter
 */
router.post('/subscribe', validate(schemas.newsletterSubscribe), async (req, res, next) => {
  try {
    const { email, source } = req.body
    const sanitizedSource = source ? sanitizeText(source) : null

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
          source: sanitizedSource || existing.source,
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
        source: sanitizedSource,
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
