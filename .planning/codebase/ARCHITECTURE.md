# Architecture

**Analysis Date:** 2026-02-21

## Pattern Overview

**Overall:** Layered architecture with a monolithic structure combining CLI and HTTP API frontends with shared backend services.

**Key Characteristics:**
- Dual entry points: CLI-first (`index.js`) for batch analysis, Express API (`api/server.js`) for web services
- Service manager pattern with pluggable comment scrapers and sentiment analyzers
- Middleware-based request processing for auth, credits, usage tracking, and error handling
- Prisma ORM for database abstraction with PostgreSQL backend
- Next.js frontend as separate SPA application consuming REST API

## Layers

**Presentation/API Layer:**
- Purpose: Handle HTTP requests, validation, and response formatting
- Location: `api/server.js`, `api/routes/`, `api/middleware/`
- Contains: Express app setup, route handlers, middleware chains
- Depends on: Service layer, database layer, config layer
- Used by: Frontend (Next.js), external API consumers

**Service Manager Layer:**
- Purpose: Orchestrate pluggable service implementations and select appropriate services based on requirements
- Location: `service_managers/scraper_manager.js`, `service_managers/sentiment_manager.js`
- Contains: Service discovery and routing, batch processing logic, resource availability checks
- Depends on: Service implementations
- Used by: CLI analyzer, API routes

**Business Logic Layer:**
- Purpose: Core analysis engine, comment filtering, emotion calculation
- Location: `index.js` (YouTubeCommentAnalyzer class)
- Contains: Video analysis orchestration, comment filtering, emotion scoring, result formatting
- Depends on: Service managers, database, error definitions
- Used by: API routes, can be run standalone as CLI

**Service Implementation Layer:**
- Purpose: Implement specific integrations for comment scraping, video data, sentiment analysis
- Location: `services/scrapers/`, `services/sentiment_analysers/`, `services/auth/`, `services/credits/`, `services/payments/`, `services/admin/`, `services/usage/`
- Contains:
  - Comment scrapers: InnerTube, secondary scraper
  - Sentiment analyzers: Gemini, HuggingFace, Cohere, AWS Comprehend, ChatGPT, Jina AI, Llama
  - Auth service: User and API key management
  - Credits service: Credit balance and transaction management
  - Payments service: Stripe integration
  - Admin service: Administrative operations
  - Usage service: Usage logging and analytics
- Depends on: External APIs, database, utils
- Used by: Service managers, routes

**Data Persistence Layer:**
- Purpose: Database access with ORM abstraction
- Location: `db/index.js`, `prisma/schema.prisma`, `prisma/migrations/`
- Contains: Prisma client initialization, query builders, schema definitions
- Depends on: PostgreSQL database
- Used by: All service layers, routes

**Configuration Layer:**
- Purpose: Environment validation and API key management
- Location: `api/config/validateEnv.js`, `api/config/apiKeys.js`
- Contains: Environment variable validation, Gemini key rotation logic, rate limiting config
- Depends on: Environment variables
- Used by: Server initialization, service managers

**Frontend Layer:**
- Purpose: User-facing web interface for video analysis and result exploration
- Location: `frontend/src/app/`, `frontend/src/components/`
- Contains: Next.js pages, React components, client-side routing
- Depends on: Backend API
- Used by: End users via browser

## Data Flow

**Analysis Request Flow (CLI):**

1. User runs `npm run analyze https://youtube.com/watch?v=VIDEO_ID`
2. `index.js` instantiates `YouTubeCommentAnalyzer`
3. URL validation and video ID extraction
4. Check database for existing analysis (cache hit returns early)
5. Fetch video metadata via `services/scrapers/innertube/video.js`
6. Fetch comments via `CommentServiceManager` → InnerTubeCommentService or ScraperCommentService
7. Filter comments by length via manager
8. Send comments to `SentimentServiceManager` for emotion analysis
9. Manager selects service (Gemini/HuggingFace) based on batch characteristics and capacity
10. Merge comment text with sentiment results
11. Calculate emotion distribution scores
12. Save video, comments, transcript, and insights to database
13. Return formatted result with emotion grouping

**API Request Flow:**

1. Client sends POST `/api/analyze` with YouTube URL
2. Express middleware chain processes request:
   - `optionalAuth`: Authenticate user if token provided
   - Rate limiting: Check IP/user rate limits
   - `creditDeductionMiddleware`: Reserve credits if not cached
   - `requestIdMiddleware`: Add request ID for tracking
3. Route handler extracts video ID and checks cache
4. Cache hit: Skip credit deduction, return cached results
5. Cache miss: Instantiate `YouTubeCommentAnalyzer`, execute full analysis
6. `usageLogger` middleware records endpoint, credits used, response time
7. Response returned to client with emotion summary

**Transcript Insights Flow:**

1. Route: POST `/api/videos/:id/transcript-insights/analyze`
2. Fetch video and transcript from database
3. Send transcript to Gemini API for analysis
4. Parse response into structured insights (key points, CTAs, tone segments, topics)
5. Save insights to `TranscriptInsights` model
6. Return insights to client

**State Management:**

- **Request-level state:** Request ID, user context, credit status via middleware `req` object
- **Service-level state:** ServiceManager tracks current service instance, pagination cursors
- **Database state:** Prisma client maintains connection pool
- **Computed state:** Emotion scores calculated in memory from comment results before persistence

## Key Abstractions

**CommentServiceManager:**
- Purpose: Abstraction over different comment scraping strategies
- Location: `service_managers/scraper_manager.js`
- Pattern: Strategy pattern with facade interface
- Services: InnerTubeCommentService, ScraperCommentService
- Methods: `getComments()`, `getNextComments()`, `filterComments()`, `hasMoreComments()`

**SentimentServiceManager:**
- Purpose: Orchestrate sentiment analysis across multiple AI providers
- Location: `service_managers/sentiment_manager.js`
- Pattern: Service selector based on batch characteristics (length, complexity), availability (rate limits)
- Services: GeminiService, HuggingFaceService (others defined but less active)
- Methods: `analyzeComments()`, `selectServiceForBatch()`, `isServiceAvailableForBatch()`

**YouTubeCommentAnalyzer:**
- Purpose: Main orchestration class for end-to-end video analysis
- Location: `index.js`
- Pattern: Facade pattern coordinating multiple managers and database operations
- Public interface: `analyze(videoUrl)`, `extractVideoId(url)`

**Middleware Chain:**
- Purpose: Composable request processing
- Location: `api/middleware/`
- Pattern: Express middleware pattern
- Key middlewares:
  - `auth.js`: JWT validation, user context injection
  - `credits.js`: Pre-flight credit reservation, post-request logging
  - `usage.js`: Request/response lifecycle tracking
  - `errorHandler.js`: Centralized error handling and formatting
  - `validate.js`: Input validation

**Database Models:**
- **Video:** Represents analyzed YouTube video with aggregated emotion scores
- **Comment:** Individual comment with emotion label and certainty
- **Transcript:** Video transcript segments for transcript insights
- **TranscriptInsights:** Structured analysis of transcript (key points, tone, topics)
- **User:** Authentication identity with role-based access
- **ApiKey:** Long-lived credentials for programmatic API access
- **CreditBalance:** User's current and lifetime credit usage
- **CreditTransaction:** Audit trail of credit movements
- **UsageLog:** Detailed request-level analytics
- **BlogPost:** Editorial content for leaderboard context
- **NewsletterSubscriber:** Email subscription tracking

## Entry Points

**CLI Entry Point:**
- Location: `index.js`
- Triggers: `npm run analyze [url]` or `node index.js`
- Responsibilities:
  - Direct video analysis without HTTP layer
  - Uses default configuration
  - Connects to database
  - Exits process after completion

**API Server Entry Point:**
- Location: `api/server.js`
- Triggers: `npm start` or `npm run dev`
- Responsibilities:
  - Initialize Express app with middleware and routes
  - Setup CORS, security headers (Helmet), rate limiting
  - Mount route handlers for all API endpoints
  - Listen on configured port
  - Health check endpoints

**Frontend Entry Point:**
- Location: `frontend/src/app/page.tsx` (Next.js app router)
- Triggers: Browser navigation to `http://localhost:3001`
- Responsibilities:
  - Render home page with search form
  - Client-side routing to video details, leaderboards, blog
  - Manage form state and API communication

**Database Entry Point:**
- Location: `db/index.js`
- Triggers: Imported by any module needing database access
- Responsibilities:
  - Singleton Prisma client instance
  - Export query builder functions for common operations

## Error Handling

**Strategy:** Layered error handling with custom error classes and centralized middleware

**Patterns:**
- **Custom error classes:** `ScrapingError`, `GeminiError` in `constants/errors.js` with `code` and `retryable` properties
- **Try-catch blocks:** Specific error type checking in CLI analyzer to decide on retry vs fail
- **Middleware error handler:** `api/middleware/errorHandler.js` catches all thrown errors, formats response, logs with request ID
- **HTTP status codes:**
  - 400: Invalid URL format, missing required fields
  - 401: Missing/invalid JWT token
  - 402: Insufficient credits
  - 429: Rate limit exceeded
  - 500: Analysis failed, server error
- **Error response format:** `{ success: false, error: message, errorCode: code, requestId: id }`

## Cross-Cutting Concerns

**Logging:**
- Console logging in CLI analyzer for progress (fetching, analyzing, saving)
- Request ID middleware adds `x-request-id` header to all responses
- Error middleware logs errors with context (endpoint, user, status code)
- Usage middleware logs detailed request telemetry

**Validation:**
- URL format validation in route and analyzer (multiple regex patterns)
- Environment variable validation on server startup
- Credit balance validation before deduction
- Emotion whitelist validation in leaderboard queries

**Authentication:**
- JWT in Authorization header
- `optionalAuth` middleware allows anonymous requests (IP rate limiting)
- Authenticated requests track user context
- API keys use SHA-256 hash storage with salting

**Rate Limiting:**
- IP-based: 100 req/15min general, 10 analyses/hour per IP
- User-based: Applied via ApiKey rateLimit field (default 60 req/min)
- Express-rate-limit with configurable handlers per limiter type
- Skip logic for health checks

**Credit System:**
- Pre-request: Reserve credits before expensive operations
- Post-request: Log actual usage in middleware
- Cache check: Skip credits for cached video results
- Debit on cache miss, skip on cache hit

**Caching:**
- Application-level: Check database for existing video/comments before re-analysis
- HTTP: No explicit HTTP caching headers (analysis results expire naturally)
- Query optimization: Single leaderboard query with in-memory grouping vs N queries per emotion
