const express = require('express')
const router = express.Router()
const { YouTubeCommentAnalyzer } = require('../../index')

// POST /api/analyze - Analyze a YouTube video's comments
router.post('/', async (req, res, next) => {
  try {
    const { url } = req.body

    if (!url) {
      return res.status(400).json({ error: 'YouTube URL is required' })
    }

    console.log(`Received analysis request for: ${url}`)

    const analyzer = new YouTubeCommentAnalyzer()
    const result = await analyzer.analyze(url)

    res.json({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error('Analysis error:', error)
    res.status(500).json({
      success: false,
      error: error.message,
    })
  }
})

module.exports = router
