const express = require('express')
const router = express.Router()
const db = require('../../db')
const { LEADERBOARD_CATEGORIES, EMOTIONS } = require('../../constants/emotions')

// Pagination limits
const MAX_LIMIT = 100
const DEFAULT_LIMIT = 10
const MAX_OFFSET = 10000

/**
 * Safely parse and validate pagination parameters
 */
function parsePaginationParams(query) {
  let limit = parseInt(query.limit, 10)
  let offset = parseInt(query.offset, 10)

  // Handle NaN and invalid values
  if (isNaN(limit) || limit < 1) limit = DEFAULT_LIMIT
  if (isNaN(offset) || offset < 0) offset = 0

  // Enforce bounds
  limit = Math.min(limit, MAX_LIMIT)
  offset = Math.min(offset, MAX_OFFSET)

  return { limit, offset }
}

/**
 * GET /api/leaderboard
 * Returns all leaderboard categories with top videos for each
 */
router.get('/', async (req, res) => {
  try {
    const { limit } = parsePaginationParams(req.query)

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
  } catch (_error) {
    res.status(500).json({ error: 'Failed to fetch leaderboard' })
  }
})

/**
 * GET /api/leaderboard/recent
 * Returns recently analyzed videos
 */
router.get('/recent', async (req, res) => {
  try {
    const { limit, offset } = parsePaginationParams(req.query)

    const videos = await db.getRecentVideos(limit, offset)

    res.json({
      videos,
      limit,
      offset,
    })
  } catch (_error) {
    res.status(500).json({ error: 'Failed to fetch recent videos' })
  }
})

/**
 * GET /api/leaderboard/popular
 * Returns most requested/analyzed videos
 */
router.get('/popular', async (req, res) => {
  try {
    const { limit, offset } = parsePaginationParams(req.query)

    const videos = await db.getPopularVideos(limit, offset)

    res.json({
      videos,
      limit,
      offset,
    })
  } catch (_error) {
    res.status(500).json({ error: 'Failed to fetch popular videos' })
  }
})

/**
 * GET /api/leaderboard/:emotion
 * Returns top videos for a specific emotion category
 */
router.get('/:emotion', async (req, res) => {
  try {
    const emotion = req.params.emotion.toUpperCase()
    const { limit, offset } = parsePaginationParams(req.query)

    // Validate emotion against allowed list (prevents injection)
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
  } catch (_error) {
    res.status(500).json({ error: 'Failed to fetch emotion leaderboard' })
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
  } catch (_error) {
    res.status(500).json({ error: 'Failed to fetch categories' })
  }
})

module.exports = router
