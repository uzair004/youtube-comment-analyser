const express = require('express')
const router = express.Router()
const db = require('../../db')
const {
  createTranscriptAnalysisService,
} = require('../../services/analysis/transcriptAnalysis')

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
 */
router.post('/:id/transcript-insights/analyze', async (req, res, next) => {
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
})

module.exports = router
