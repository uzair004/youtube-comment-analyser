const express = require('express')
const router = express.Router()
const db = require('../../db')
const { LEADERBOARD_CATEGORIES, EMOTIONS } = require('../../constants/emotions')
const response = require('../utils/response')
const { validate, schemas } = require('../middleware/validate')

/**
 * GET /api/leaderboard
 * Returns all leaderboard categories with top videos for each
 */
router.get('/', validate(schemas.leaderboardQuery), async (req, res) => {
  try {
    const { limit } = req.query

    const leaderboard = await db.getLeaderboard(limit)

    // Add category metadata to response
    const categories = LEADERBOARD_CATEGORIES.map((category) => ({
      ...category,
      emoji: EMOTIONS[category.emotion]?.emoji,
      color: EMOTIONS[category.emotion]?.color,
      videos: leaderboard[category.emotion] || [],
    }))

    response.success(res, { categories }, {
      totalVideos: Object.values(leaderboard).flat().length,
    })
  } catch (_error) {
    response.error(res, 'FETCH_ERROR', 'Failed to fetch leaderboard', 500)
  }
})

/**
 * GET /api/leaderboard/recent
 * Returns recently analyzed videos
 */
router.get('/recent', validate(schemas.leaderboardQuery), async (req, res) => {
  try {
    const { limit, offset } = req.query

    const videos = await db.getRecentVideos(limit, offset)

    response.success(res, { videos }, { pagination: { limit, offset } })
  } catch (_error) {
    response.error(res, 'FETCH_ERROR', 'Failed to fetch recent videos', 500)
  }
})

/**
 * GET /api/leaderboard/popular
 * Returns most requested/analyzed videos
 */
router.get('/popular', validate(schemas.leaderboardQuery), async (req, res) => {
  try {
    const { limit, offset } = req.query

    const videos = await db.getPopularVideos(limit, offset)

    response.success(res, { videos }, { pagination: { limit, offset } })
  } catch (_error) {
    response.error(res, 'FETCH_ERROR', 'Failed to fetch popular videos', 500)
  }
})

/**
 * GET /api/leaderboard/:emotion
 * Returns top videos for a specific emotion category
 */
router.get('/:emotion', validate(schemas.emotionParam), validate(schemas.leaderboardQuery), async (req, res) => {
  try {
    const { emotion } = req.params
    const { limit, offset } = req.query

    const videos = await db.getTopVideosByEmotion(emotion, limit, offset)

    const category = LEADERBOARD_CATEGORIES.find((c) => c.emotion === emotion)

    response.success(res, {
      emotion,
      title: category?.title || EMOTIONS[emotion].leaderboardLabel,
      description: category?.description || EMOTIONS[emotion].description,
      emoji: EMOTIONS[emotion].emoji,
      color: EMOTIONS[emotion].color,
      videos,
    }, { pagination: { limit, offset } })
  } catch (_error) {
    response.error(res, 'FETCH_ERROR', 'Failed to fetch emotion leaderboard', 500)
  }
})

/**
 * GET /api/leaderboard/categories/list
 * Returns list of all available leaderboard categories
 */
router.get('/categories/list', async (req, res) => {
  try {
    const categories = LEADERBOARD_CATEGORIES.map((category) => ({
      ...category,
      emoji: EMOTIONS[category.emotion]?.emoji,
      color: EMOTIONS[category.emotion]?.color,
    }))

    response.success(res, { categories })
  } catch (_error) {
    response.error(res, 'FETCH_ERROR', 'Failed to fetch categories', 500)
  }
})

module.exports = router
