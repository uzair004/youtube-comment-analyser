const express = require('express')
const router = express.Router()
const db = require('../../db')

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
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const video = await db.getVideoById(id)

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
          totalComments: video.totalComments,
          analyzedAt: video.analyzedAt,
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
router.get('/:id/emotions', async (req, res, next) => {
  try {
    const { id } = req.params
    const summary = await db.getEmotionSummary(id)

    res.json({
      success: true,
      data: summary,
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
