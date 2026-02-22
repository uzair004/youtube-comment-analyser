const express = require('express')
const router = express.Router()
const { YouTubeCommentAnalyzer } = require('../../index')
const { optionalAuth } = require('../middleware/auth')
const {
  creditDeductionMiddleware,
  skipCreditDeduction,
  CREDIT_COSTS,
} = require('../middleware/credits')
const { idempotencyMiddleware } = require('../middleware/idempotency')
const { setResourceInfo, markAsCached } = require('../middleware/usage')
const db = require('../../db')

/**
 * Validate YouTube URL format
 * Accepts various YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 */
function isValidYouTubeUrl(url) {
  if (!url || typeof url !== 'string') return false

  const patterns = [
    /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]{11}/,
    /^https?:\/\/youtu\.be\/[\w-]{11}/,
    /^https?:\/\/(www\.)?youtube\.com\/embed\/[\w-]{11}/,
    /^https?:\/\/(www\.)?youtube\.com\/v\/[\w-]{11}/,
  ]

  return patterns.some((pattern) => pattern.test(url))
}

/**
 * Extract YouTube video ID from URL
 */
function extractVideoId(url) {
  const patterns = [
    /youtube\.com\/watch\?v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
    /youtube\.com\/embed\/([\w-]{11})/,
    /youtube\.com\/v\/([\w-]{11})/,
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
  idempotencyMiddleware,
  creditDeductionMiddleware('VIDEO_ANALYSIS', CREDIT_COSTS.VIDEO_ANALYSIS),
  async (req, res, _next) => {
    try {
      const { url } = req.body

      if (!url) {
        return res.status(400).json({ error: 'YouTube URL is required' })
      }

      if (!isValidYouTubeUrl(url)) {
        return res.status(400).json({
          error: 'Invalid YouTube URL format',
          hint: 'Please provide a valid YouTube video URL (e.g., https://www.youtube.com/watch?v=VIDEO_ID)',
        })
      }

      // Extract video ID for usage tracking and cache check
      const videoId = extractVideoId(url)
      if (videoId) {
        setResourceInfo(req, 'video', videoId)

        // Check if already analyzed (cached)
        const existing = await db.getVideoByYoutubeId(videoId)
        if (existing && existing.comments?.length > 0) {
          // Skip credit deduction for cached results
          skipCreditDeduction(req)
          markAsCached(req)
        }
      }

      const analyzer = new YouTubeCommentAnalyzer()
      const result = await analyzer.analyze(url)

      res.json({
        success: true,
        data: result,
      })
    } catch (error) {
      // Log error for debugging but don't expose internals to client
      const isProduction = process.env.NODE_ENV === 'production'
      res.status(500).json({
        success: false,
        error: isProduction ? 'Analysis failed. Please try again.' : error.message,
      })
    }
  }
)

module.exports = router
