const express = require('express')
const router = express.Router()
const db = require('../../db')
const {
  createTranscriptAnalysisService,
} = require('../../services/analysis/transcriptAnalysis')
const { optionalAuth, isPremiumUser } = require('../middleware/auth')
const {
  creditDeductionMiddleware,
  skipCreditDeduction,
  CREDIT_COSTS,
} = require('../middleware/credits')
const { idempotencyMiddleware } = require('../middleware/idempotency')
const { setResourceInfo, markAsCached } = require('../middleware/usage')
const { validate, schemas } = require('../middleware/validate')

/**
 * Build full insights response for premium/admin users
 */
function buildFullInsightsData(insights) {
  return {
    keyPoints: insights.keyPoints,
    creatorCTAs: insights.creatorCTAs,
    viewerTakeaways: insights.viewerTakeaways,
    references: insights.references,
    overallTone: insights.overallTone,
    toneSegments: insights.toneSegments,
    topicSegments: insights.topicSegments,
    analyzedAt: insights.analyzedAt,
  }
}

/**
 * Build teaser insights response for free/anonymous users
 * Only includes counts and overall tone -- no full arrays
 */
function buildTeaserInsightsData(insights) {
  return {
    keyPointCount: insights.keyPoints?.length || 0,
    creatorCTACount: insights.creatorCTAs?.length || 0,
    referenceCount: insights.references?.length || 0,
    toneSegmentCount: insights.toneSegments?.length || 0,
    topicSegmentCount: insights.topicSegments?.length || 0,
    overallTone: insights.overallTone,
    hasInsights: true,
  }
}

/**
 * GET /api/videos/:id/transcript-insights
 * Fetch cached transcript insights for a video
 * Premium users get full data; free/anonymous users get teaser (counts only)
 */
router.get('/:id/transcript-insights', validate(schemas.videoIdParam), optionalAuth, async (req, res, next) => {
  try {
    const { id } = req.params

    // Check if video exists
    const video = await db.getVideoById(id)
    if (!video) {
      return res.status(404).json({
        success: false,
        error: 'Video not found',
      })
    }

    // Check if video has transcript
    if (!video.hasTranscript || !video.transcript) {
      return res.status(400).json({
        success: false,
        error: 'No transcript available for this video',
        hasTranscript: false,
      })
    }

    // Get cached insights
    const insights = await db.getTranscriptInsights(parseInt(id))

    if (!insights) {
      return res.json({
        success: true,
        data: null,
        message: 'Transcript not yet analyzed',
        hasTranscript: true,
      })
    }

    const premium = isPremiumUser(req)

    if (premium) {
      // Full data for premium users
      res.json({
        success: true,
        data: buildFullInsightsData(insights),
        premium: true,
      })
    } else {
      // Teaser data for free/anonymous users
      res.json({
        success: true,
        data: buildTeaserInsightsData(insights),
        premium: false,
        teaser: true,
      })
    }
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/videos/:id/transcript-insights/analyze
 * Trigger on-demand transcript analysis
 * Optional auth - anonymous users use IP rate limiting, authenticated users use credits
 */
router.post(
  '/:id/transcript-insights/analyze',
  validate(schemas.videoIdParam),
  optionalAuth,
  idempotencyMiddleware,
  creditDeductionMiddleware('TRANSCRIPT_ANALYSIS', CREDIT_COSTS.TRANSCRIPT_ANALYSIS),
  async (req, res, next) => {
    try {
      const { id } = req.params

      // Check if video exists
      const video = await db.getVideoById(id)
      if (!video) {
        return res.status(404).json({
          success: false,
          error: 'Video not found',
        })
      }

      // Set resource info for usage tracking
      if (video.youtubeId) {
        setResourceInfo(req, 'transcript', video.youtubeId)
      }

      // Check if video has transcript
      if (!video.hasTranscript || !video.transcript) {
        return res.status(400).json({
          success: false,
          error: 'No transcript available for this video',
        })
      }

      const premium = isPremiumUser(req)

      // Check if already analyzed (cached)
      const existingInsights = await db.getTranscriptInsights(parseInt(id))
      if (existingInsights) {
        // Skip credit deduction for cached results
        skipCreditDeduction(req)
        markAsCached(req)

        return res.json({
          success: true,
          message: 'Transcript insights already available',
          cached: true,
          data: premium
            ? buildFullInsightsData(existingInsights)
            : buildTeaserInsightsData(existingInsights),
          premium,
          ...(premium ? {} : { teaser: true }),
        })
      }

      // Perform analysis
      console.log(`Analyzing transcript for video ${id}...`)
      const analysisService = createTranscriptAnalysisService()

      const insights = await analysisService.analyzeTranscript(
        {
          content: video.transcript.content,
          segments: video.transcript.segments,
        },
        video.duration || 0
      )

      // Save to database
      await db.saveTranscriptInsights(parseInt(id), insights)
      console.log(`Transcript insights saved for video ${id}`)

      // Fetch the saved insights (to get analyzedAt timestamp)
      const savedInsights = await db.getTranscriptInsights(parseInt(id))

      res.json({
        success: true,
        message: 'Transcript analysis complete',
        data: premium
          ? buildFullInsightsData(savedInsights)
          : buildTeaserInsightsData(savedInsights),
        premium,
        ...(premium ? {} : { teaser: true }),
      })
    } catch (error) {
      console.error('Transcript analysis failed:', error)
      next(error)
    }
  }
)

module.exports = router
