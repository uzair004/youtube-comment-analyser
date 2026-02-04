require('dotenv').config()

const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const path = require('path')
const rateLimit = require('express-rate-limit')

const analyzeRoutes = require('./routes/analyze')
const authRoutes = require('./routes/auth')
const keysRoutes = require('./routes/keys')
const creditsRoutes = require('./routes/credits')
const usageRoutes = require('./routes/usage')
const adminRoutes = require('./routes/admin')
const paymentsRoutes = require('./routes/payments')
const { usageLogger } = require('./middleware/usage')
const videosRoutes = require('./routes/videos')
const leaderboardRoutes = require('./routes/leaderboard')
const transcriptInsightsRoutes = require('./routes/transcriptInsights')
const blogRoutes = require('./routes/blog')
const newsletterRoutes = require('./routes/newsletter')

// Rate Limiting Configuration
// General API limiter - generous for normal browsing
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,               // 100 requests per window
  standardHeaders: 'draft-8', // RateLimit-* headers (RFC compliant)
  legacyHeaders: false,      // Disable X-RateLimit-* headers
  message: {
    success: false,
    error: 'Too many requests. Please try again later.',
    errorCode: 'RATE_LIMITED',
    retryAfter: '15 minutes',
  },
  // Use default keyGenerator (req.ip) - express handles IPv6 properly
})

// Strict limiter for expensive analyze endpoint
// Gemini has 15 RPM, 1500/day - be conservative
const analyzeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 10,                // 10 analyses per hour per IP
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: 'Analysis limit reached. You can analyze up to 10 videos per hour.',
      errorCode: 'RATE_LIMITED',
      retryAfter: '1 hour',
      hint: 'Previously analyzed videos are cached and don\'t count against your limit.',
    })
  },
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/api/health'
  },
  // Use default keyGenerator (req.ip)
})

// Read-only endpoints can be more generous
const readLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  limit: 60,               // 60 requests per minute
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please slow down.',
    errorCode: 'RATE_LIMITED',
    retryAfter: '1 minute',
  },
  // Use default keyGenerator (req.ip)
})

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(cors())
app.use(express.json())
app.use(cookieParser())
app.use(usageLogger()) // Log all API requests

// Apply rate limiters
// Order matters: more specific routes first
app.use('/api/analyze', analyzeLimiter)
app.use('/api/videos', readLimiter)
app.use('/api/leaderboard', readLimiter)
app.use('/api/blog', readLimiter)
app.use('/api', apiLimiter) // General fallback for other /api routes

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')))

// API Routes
app.use('/api/analyze', analyzeRoutes)
app.use('/api/videos', videosRoutes)
app.use('/api/videos', transcriptInsightsRoutes) // Transcript insights nested under videos
app.use('/api/leaderboard', leaderboardRoutes)
app.use('/api/blog', blogRoutes)
app.use('/api/newsletter', newsletterRoutes)

// v1 API Routes (authenticated)
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/keys', keysRoutes)
app.use('/api/v1/credits', creditsRoutes)
app.use('/api/v1/usage', usageRoutes)
app.use('/api/v1/admin', adminRoutes)
app.use('/api/v1/payments', paymentsRoutes)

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
