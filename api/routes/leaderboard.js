const express = require('express')
const router = express.Router()
const db = require('../../db')
const { LEADERBOARD_CATEGORIES, EMOTIONS } = require('../../constants/emotions')

/**
 * GET /api/leaderboard
 * Returns all leaderboard categories with top videos for each
 */
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10

    const leaderboard = await db.getLeaderboard(limit)

    // Add category metadata to response
    const result = LEADERBOARD_CATEGORIES.map((category) => ({
      ...category,
      emoji: EMOTIONS[category.emotion]?.emoji,
      color: EMOTIONS[category.emotion]?.color,
      videos: leaderboard[category.emotion] || [],
    }))

    res.json({
      categories: result,
      totalVideos: Object.values(leaderboard).flat().length,
    })
  } catch (error) {
    console.error('Leaderboard fetch error:', error)
    res.status(500).json({ error: error.message })
  }
})

/**
 * GET /api/leaderboard/recent
 * Returns recently analyzed videos
 */
router.get('/recent', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10
    const offset = parseInt(req.query.offset) || 0

    const videos = await db.getRecentVideos(limit, offset)

    res.json({
      videos,
      limit,
      offset,
    })
  } catch (error) {
    console.error('Recent videos fetch error:', error)
    res.status(500).json({ error: error.message })
  }
})

/**
 * GET /api/leaderboard/popular
 * Returns most requested/analyzed videos
 */
router.get('/popular', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10
    const offset = parseInt(req.query.offset) || 0

    const videos = await db.getPopularVideos(limit, offset)

    res.json({
      videos,
      limit,
      offset,
    })
  } catch (error) {
    console.error('Popular videos fetch error:', error)
    res.status(500).json({ error: error.message })
  }
})

/**
 * GET /api/leaderboard/:emotion
 * Returns top videos for a specific emotion category
 */
router.get('/:emotion', async (req, res) => {
  try {
    const emotion = req.params.emotion.toUpperCase()
    const limit = parseInt(req.query.limit) || 10
    const offset = parseInt(req.query.offset) || 0

    // Validate emotion
    if (!EMOTIONS[emotion]) {
      return res.status(400).json({
        error: `Invalid emotion: ${emotion}`,
        validEmotions: Object.keys(EMOTIONS),
      })
    }

    const videos = await db.getTopVideosByEmotion(emotion, limit, offset)

    const category = LEADERBOARD_CATEGORIES.find((c) => c.emotion === emotion)

    res.json({
      emotion,
      title: category?.title || EMOTIONS[emotion].leaderboardLabel,
      description:
        category?.description || EMOTIONS[emotion].description,
      emoji: EMOTIONS[emotion].emoji,
      color: EMOTIONS[emotion].color,
      videos,
      limit,
      offset,
    })
  } catch (error) {
    console.error(`Leaderboard ${req.params.emotion} fetch error:`, error)
    res.status(500).json({ error: error.message })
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

    res.json({ categories })
  } catch (error) {
    console.error('Categories list error:', error)
    res.status(500).json({ error: error.message })
  }
})

module.exports = router
