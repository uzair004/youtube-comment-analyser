const express = require('express')
const router = express.Router()
const db = require('../../db')
const { validate, schemas } = require('../middleware/validate')

// GET /api/videos - List all analyzed videos
router.get('/', async (req, res, next) => {
  try {
    const videos = await db.getAllVideos()

    res.json({
      success: true,
      data: videos.map((video) => ({
        id: video.id,
        youtubeId: video.youtubeId,
        title: video.title,
        totalComments: video.totalComments,
        analyzedComments: video._count.comments,
        analyzedAt: video.analyzedAt,
      })),
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/videos/:id - Get video with all comments
// Supports both database ID (integer) and YouTube video ID (11-char string)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params

    let video = null
    const isYouTubeId = /^[a-zA-Z0-9_-]{11}$/.test(id)
    const parsedInt = parseInt(id, 10)
    const isIntegerId = !isNaN(parsedInt) && parsedInt > 0 && String(parsedInt) === String(id)

    // Try YouTube ID first (11-character alphanumeric)
    if (isYouTubeId) {
      video = await db.prisma.video.findUnique({
        where: { youtubeId: id },
        include: { comments: true },
      })
    }
    // Then try database ID (integer)
    else if (isIntegerId) {
      video = await db.getVideoById(id)
    } else {
      return res.status(400).json({
        success: false,
        error: 'Invalid video ID format',
      })
    }

    if (!video) {
      return res.status(404).json({
        success: false,
        error: 'Video not found',
      })
    }

    // Group comments by emotion
    const commentsByEmotion = {}
    for (const comment of video.comments) {
      const emotion = comment.emotion || 'UNKNOWN'
      if (!commentsByEmotion[emotion]) {
        commentsByEmotion[emotion] = []
      }
      commentsByEmotion[emotion].push({
        id: comment.id,
        text: comment.text,
        authorName: comment.authorName,
        likeCount: comment.likeCount,
        emotion: comment.emotion,
        certainty: comment.certainty,
        isPinned: comment.isPinned,
        authorIsChannelOwner: comment.authorIsChannelOwner,
      })
    }

    res.json({
      success: true,
      data: {
        video: {
          id: video.id,
          youtubeId: video.youtubeId,
          title: video.title,
          description: video.description,
          thumbnailUrl: video.thumbnailUrl,
          duration: video.duration,
          viewCount: video.viewCount,
          likeCount: video.likeCount,
          totalComments: video.totalComments,
          category: video.category,
          tags: video.tags,
          channelId: video.channelId,
          channelName: video.channelName,
          channelUrl: video.channelUrl,
          uploadDate: video.uploadDate,
          hasTranscript: video.hasTranscript,
          analyzedAt: video.analyzedAt,
          dominantEmotion: video.dominantEmotion,
          emotionScores: video.emotionScores,
          transcript: video.transcript,
        },
        totalAnalyzed: video.comments.length,
        commentsByEmotion,
      },
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/videos/:id/emotions - Get emotion summary for a video
router.get('/:id/emotions', validate(schemas.videoIdParam), async (req, res, next) => {
  try {
    const { id } = req.params

    const video = await db.findVideo(id)
    if (!video) {
      return res.status(404).json({ success: false, error: 'Video not found' })
    }

    const summary = await db.getEmotionSummary(video.id)

    res.json({
      success: true,
      data: summary,
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/videos/:id/related - Videos whose comment sections feel similar
router.get('/:id/related', validate(schemas.videoIdParam), async (req, res, next) => {
  try {
    const video = await db.findVideo(req.params.id)
    if (!video) {
      return res.status(404).json({ success: false, error: 'Video not found' })
    }

    const related = await db.getSimilarVideos(video, 4)
    res.json(
      related.map((v) => ({
        id: v.youtubeId,
        title: v.title,
        channelTitle: v.channelName,
        thumbnailUrl: v.thumbnailUrl,
        score: v.similarity,
        dominantEmotion: v.dominantEmotion,
        commentCount: v.totalComments,
      }))
    )
  } catch (error) {
    next(error)
  }
})

module.exports = router
