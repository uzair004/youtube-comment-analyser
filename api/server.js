require('dotenv').config()

const express = require('express')
const cors = require('cors')
const path = require('path')

const analyzeRoutes = require('./routes/analyze')
const videosRoutes = require('./routes/videos')
const leaderboardRoutes = require('./routes/leaderboard')
const transcriptInsightsRoutes = require('./routes/transcriptInsights')
const blogRoutes = require('./routes/blog')
const newsletterRoutes = require('./routes/newsletter')

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(cors())
app.use(express.json())

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')))

// API Routes
app.use('/api/analyze', analyzeRoutes)
app.use('/api/videos', videosRoutes)
app.use('/api/videos', transcriptInsightsRoutes) // Transcript insights nested under videos
app.use('/api/leaderboard', leaderboardRoutes)
app.use('/api/blog', blogRoutes)
app.use('/api/newsletter', newsletterRoutes)

// Health check - basic
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Health check - detailed (for testing)
app.get('/api/health/detailed', async (req, res) => {
  const status = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {},
  }

  // Check database connectivity
  try {
    const db = require('../db')
    const videoCount = await db.prisma.video.count()
    status.services.database = {
      status: 'ok',
      videoCount,
    }
  } catch (error) {
    status.services.database = {
      status: 'error',
      error: error.message,
    }
    status.status = 'degraded'
  }

  // Check Gemini API key presence
  status.services.gemini = {
    status: process.env.GEMINI_API_KEY ? 'configured' : 'missing',
  }

  // Check transcript insights feature
  status.features = {
    transcriptInsights: true,
    leaderboard: true,
    emotionAnalysis: true,
  }

  res.json(status)
})

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'))
})

// Error handling middleware
// Note: Express error middleware requires 4 params (err, req, res, next)
app.use((err, _req, res, _next) => {
  res.status(500).json({
    error: err.message || 'Internal server error',
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`API available at http://localhost:${PORT}/api`)
})

module.exports = app
