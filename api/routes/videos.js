const express = require('express')
const router = express.Router()
const db = require('../../db')

/**
 * Validate that ID is a positive integer
 */
function isValidId(id) {
  const parsed = parseInt(id, 10)
  return !isNaN(parsed) && parsed > 0 && String(parsed) === String(id)
}

/**
 * Validate that ID looks like a YouTube video ID
 * YouTube IDs are 11 characters, alphanumeric with dashes and underscores
 */
function isYouTubeId(id) {
  return /^[a-zA-Z0-9_-]{11}$/.test(id)
}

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

    // Try YouTube ID first (11-character alphanumeric)
    if (isYouTubeId(id)) {
      video = await db.prisma.video.findUnique({
        where: { youtubeId: id },
        include: { comments: true },
      })
    }
    // Then try database ID (integer)
    else if (isValidId(id)) {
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
router.get('/:id/emotions', async (req, res, next) => {
  try {
    const { id } = req.params

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid video ID',
      })
    }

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
