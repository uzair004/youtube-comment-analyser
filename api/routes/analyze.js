const express = require('express')
const router = express.Router()
const { YouTubeCommentAnalyzer, isStoredResultEnough } = require('../../index')
const { optionalAuth } = require('../middleware/auth')
const {
  creditDeductionMiddleware,
  skipCreditDeduction,
  CREDIT_COSTS,
} = require('../middleware/credits')
const { idempotencyMiddleware } = require('../middleware/idempotency')
const { setResourceInfo, markAsCached } = require('../middleware/usage')
const { validate, schemas } = require('../middleware/validate')
const db = require('../../db')
const { LLMError, ScrapingError, ERROR_CODES } = require('../../constants/errors')

/**
 * Extract YouTube video ID from URL
 */
function extractVideoId(url) {
  const patterns = [
    /youtube\.com\/watch\?v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
    /youtube\.com\/embed\/([\w-]{11})/,
    /youtube\.com\/v\/([\w-]{11})/,
    /youtube\.com\/shorts\/([\w-]{11})/,
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

// POST /api/analyze - Analyze a YouTube video's comments
// Optional auth - anonymous users use IP rate limiting, authenticated users use credits
router.post(
  '/',
  optionalAuth,
  validate(schemas.analyzeVideo),
  idempotencyMiddleware,
  creditDeductionMiddleware('VIDEO_ANALYSIS', CREDIT_COSTS.VIDEO_ANALYSIS),
  async (req, res, _next) => {
    try {
      const { url, videoId: rawVideoId, maxComments } = req.body

      // Extract video ID for usage tracking and cache check
      const videoId = rawVideoId || (url ? extractVideoId(url) : null)
      if (videoId) {
        setResourceInfo(req, 'video', videoId)

        // Check if already analyzed (cached)
        const existing = await db.getVideoByYoutubeId(videoId)
        if (isStoredResultEnough(existing, maxComments)) {
          // Skip credit deduction for cached results
          skipCreditDeduction(req)
          markAsCached(req)
        }
      }

      const analyzer = new YouTubeCommentAnalyzer({ maxComments })
      const result = await analyzer.analyze(url || rawVideoId)

      res.json({
        success: true,
        data: result,
      })
    } catch (error) {
      // Log error for debugging but don't expose internals to client
      if (error instanceof LLMError || error instanceof ScrapingError) {
        const status = error.code === ERROR_CODES.LLM_NOT_CONFIGURED ? 503 : 502
        return res.status(status).json({
          success: false,
          error: error.message,
          errorCode: error.code,
        })
      }

      const isProduction = process.env.NODE_ENV === 'production'
      res.status(500).json({
        success: false,
        error: isProduction ? 'Analysis failed. Please try again.' : error.message,
      })
    }
  }
)

module.exports = router
