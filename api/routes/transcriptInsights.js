const express = require('express')
const router = express.Router()
const db = require('../../db')
const {
  createTranscriptAnalysisService,
} = require('../../services/analysis/transcriptAnalysis')
const { optionalAuth } = require('../middleware/auth')
const {
  creditDeductionMiddleware,
  skipCreditDeduction,
  CREDIT_COSTS,
} = require('../middleware/credits')
const { setResourceInfo, markAsCached } = require('../middleware/usage')

/**
 * GET /api/videos/:id/transcript-insights
 * Fetch cached transcript insights for a video
 */
router.get('/:id/transcript-insights', async (req, res, next) => {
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

    res.json({
      success: true,
      data: {
        keyPoints: insights.keyPoints,
        creatorCTAs: insights.creatorCTAs,
        viewerTakeaways: insights.viewerTakeaways,
        references: insights.references,
        overallTone: insights.overallTone,
        toneSegments: insights.toneSegments,
        topicSegments: insights.topicSegments,
        analyzedAt: insights.analyzedAt,
      },
    })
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
  optionalAuth,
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
          data: {
            keyPoints: existingInsights.keyPoints,
            creatorCTAs: existingInsights.creatorCTAs,
            viewerTakeaways: existingInsights.viewerTakeaways,
            references: existingInsights.references,
            overallTone: existingInsights.overallTone,
            toneSegments: existingInsights.toneSegments,
            topicSegments: existingInsights.topicSegments,
            analyzedAt: existingInsights.analyzedAt,
          },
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
        data: {
          keyPoints: savedInsights.keyPoints,
          creatorCTAs: savedInsights.creatorCTAs,
          viewerTakeaways: savedInsights.viewerTakeaways,
          references: savedInsights.references,
          overallTone: savedInsights.overallTone,
          toneSegments: savedInsights.toneSegments,
          topicSegments: savedInsights.topicSegments,
          analyzedAt: savedInsights.analyzedAt,
        },
      })
    } catch (error) {
      console.error('Transcript analysis failed:', error)
      next(error)
    }
  }
)

module.exports = router
