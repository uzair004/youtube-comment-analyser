require('dotenv').config()

const express = require('express')
const cors = require('cors')
const path = require('path')

const analyzeRoutes = require('./routes/analyze')
const videosRoutes = require('./routes/videos')
const leaderboardRoutes = require('./routes/leaderboard')
const transcriptInsightsRoutes = require('./routes/transcriptInsights')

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

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'))
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.message)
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
