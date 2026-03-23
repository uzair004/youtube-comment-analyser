require('dotenv').config()

// Validate environment variables before anything else
const { validateEnv } = require('./config/validateEnv')
validateEnv()

const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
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
const { requestIdMiddleware, notFoundHandler, errorHandler } = require('./middleware/errorHandler')
const { securityLogger, creditLogger, authLogger } = require('./lib/logger')
const { cleanupExpiredKeys } = require('../services/credits/idempotencyService')
const { cleanupExpiredRefreshTokens } = require('../services/auth/authService')
const { csrfProtection } = require('./middleware/csrf')
const { initRouter, getRouter, closeRouter } = require('../services/llm/router')

// Rate Limiting Configuration
// General API limiter - generous for normal browsing
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,               // 100 requests per window
  standardHeaders: 'draft-8', // RateLimit-* headers (RFC compliant)
  legacyHeaders: false,      // Disable X-RateLimit-* headers
  handler: (req, res) => {
    securityLogger.warn({
      event: 'rate_limit_exceeded',
      limiter: 'api',
      ip: req.ip,
      userId: req.user?.id || null,
      path: req.path,
      method: req.method,
    }, 'Rate limit exceeded on API')
    res.status(429).json({
      success: false,
      error: 'Too many requests. Please try again later.',
      errorCode: 'RATE_LIMITED',
      retryAfter: '15 minutes',
    })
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
  handler: (req, res) => {
    securityLogger.warn({
      event: 'rate_limit_exceeded',
      limiter: 'analyze',
      ip: req.ip,
      userId: req.user?.id || null,
      path: req.path,
      method: req.method,
    }, 'Rate limit exceeded on analyze endpoint')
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

// Strict limiter for auth endpoints (login/register)
// Prevents brute-force and credential stuffing attacks
const authLimiter = rateLimit({
  windowMs: 30 * 1000, // 30 second window
  limit: 5,            // 5 attempts per 30 seconds per IP
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    securityLogger.warn({
      event: 'rate_limit_exceeded',
      limiter: 'auth',
      ip: req.ip,
      userId: req.user?.id || null,
      path: req.path,
      method: req.method,
    }, 'Rate limit exceeded on auth endpoint')
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts. Try again in 30 seconds.',
      },
    })
  },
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
const PORT = process.env.PORT || 3456

// Trust proxy for accurate IP detection behind reverse proxy/load balancer
// Required for rate limiting to work correctly in Docker/production
app.set('trust proxy', 1)

// Security headers (Helmet)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedding for share images
}))

// CORS configuration with whitelist
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:3001', 'http://localhost:3456']

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true)

    if (allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`))
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'x-csrf-token'],
  credentials: true,
  maxAge: 86400, // Cache preflight for 24 hours
}))

// Body parsing with size limits
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// Cookie parsing (must be before auth middleware reads req.cookies)
app.use(cookieParser())

// Request ID for error tracking
app.use(requestIdMiddleware)

// CSRF protection (after cookieParser and requestId, before routes)
// Skips API key requests and non-cookie-authenticated requests
app.use(csrfProtection)

// API Version header
const API_VERSION = '1.0.0'
app.use('/api', (req, res, next) => {
  res.setHeader('X-API-Version', API_VERSION)
  next()
})

// Apply rate limiters (covers both /api and /api/v1)
// Order matters: more specific routes first
app.use('/api/v1/auth/login', authLimiter)
app.use('/api/v1/auth/register', authLimiter)
app.use('/api/v1/analyze', analyzeLimiter)
app.use('/api/v1/videos', readLimiter)
app.use('/api/v1/leaderboard', readLimiter)
app.use('/api/v1/blog', readLimiter)
app.use('/api/analyze', analyzeLimiter)
app.use('/api/videos', readLimiter)
app.use('/api/leaderboard', readLimiter)
app.use('/api/blog', readLimiter)
app.use('/api', apiLimiter) // General fallback for other /api routes

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')))

// API Routes - v1 (explicit version)
app.use('/api/v1/analyze', analyzeRoutes)
app.use('/api/v1/videos', videosRoutes)
app.use('/api/v1/videos', transcriptInsightsRoutes) // Transcript insights nested under videos
app.use('/api/v1/leaderboard', leaderboardRoutes)
app.use('/api/v1/blog', blogRoutes)
app.use('/api/v1/newsletter', newsletterRoutes)

// API Routes - unversioned (alias to v1 for backwards compatibility)
app.use('/api/analyze', analyzeRoutes)
app.use('/api/videos', videosRoutes)
app.use('/api/videos', transcriptInsightsRoutes)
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
      error: process.env.NODE_ENV === 'production' ? 'Connection failed' : error.message,
    }
    status.status = 'degraded'
  }

  // Check LLM router status (replaces geminiKeyManager.getStats())
  try {
    const router = getRouter()
    const chainStatus = router.getStatus()
    status.services.llm = {
      status: chainStatus.availableModels > 0 ? 'ok' : 'degraded',
      totalModels: chainStatus.totalModels,
      availableModels: chainStatus.availableModels,
      depletedProviders: chainStatus.depletedProviders,
    }
    // Expose detailed entries only in non-production
    if (process.env.NODE_ENV !== 'production') {
      status.services.llm.entries = chainStatus.entries
    }
  } catch (err) {
    status.services.llm = { status: 'error', error: 'Router not initialized' }
    status.status = 'degraded'
  }

  // Check transcript insights feature
  status.features = {
    transcriptInsights: true,
    leaderboard: true,
    emotionAnalysis: true,
    multiProvider: true,
  }

  res.json(status)
})

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'))
})

// 404 handler for undefined API routes
app.use('/api', notFoundHandler)

// Centralized error handling (must be last)
app.use(errorHandler)

// Initialize LLM router before accepting requests
initRouter()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
      console.log(`API available at http://localhost:${PORT}/api`)

      // Cleanup expired idempotency keys on startup and every hour
      cleanupExpiredKeys().catch(err =>
        creditLogger.error({ event: 'idempotency_cleanup_error', error: err.message }, 'Failed to cleanup expired idempotency keys')
      )

      // Cleanup expired refresh tokens on startup
      cleanupExpiredRefreshTokens().catch(err =>
        authLogger.error({ event: 'refresh_token_cleanup_error', error: err.message }, 'Failed to cleanup expired refresh tokens')
      )

      const CLEANUP_INTERVAL = 60 * 60 * 1000 // 1 hour
      setInterval(() => {
        cleanupExpiredKeys().catch(err =>
          creditLogger.error({ event: 'idempotency_cleanup_error', error: err.message }, 'Failed to cleanup expired idempotency keys')
        )
        cleanupExpiredRefreshTokens().catch(err =>
          authLogger.error({ event: 'refresh_token_cleanup_error', error: err.message }, 'Failed to cleanup expired refresh tokens')
        )
      }, CLEANUP_INTERVAL)
    })
  })
  .catch((err) => {
    console.error('Failed to initialize LLM router:', err)
    process.exit(1)
  })

// Graceful shutdown -- close router on SIGTERM/SIGINT
const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down gracefully...`)
  await closeRouter()
  process.exit(0)
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

module.exports = app
