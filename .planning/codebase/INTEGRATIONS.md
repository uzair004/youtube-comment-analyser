# External Integrations

**Analysis Date:** 2026-02-21

## APIs & External Services

**AI & NLP:**
- Google Gemini AI - Sentiment and emotion analysis of YouTube comments
  - SDK/Client: `@google/generative-ai` 0.21.0
  - Model: `gemini-2.5-flash` with structured JSON output
  - Auth: `GEMINI_API_KEY` or `GEMINI_API_KEYS` (comma-separated for rotation)
  - Rate Limiting: 15 requests/minute, 1500 tokens/day per free tier key (configurable via `GEMINI_DAILY_LIMIT`)
  - Key Rotation: Supports multiple API keys with automatic rotation via `geminiKeyManager`
  - Implementation: `services/sentiment_analysers/gemini/index.js`

**YouTube Data:**
- YouTube Public API (Search, Videos, Comments endpoints)
  - SDK/Client: `youtubei.js` 10.5.0 (unofficial but maintained scraper library)
  - Auth: `YOUTUBE_API_KEY` environment variable
  - Used for: Video metadata, comment counts, channel info
  - Comment Scraping: `youtubei.js` bypasses API quota limits via innertube scraping
  - Implementation: `services/scrapers/innertube/video.js`

- YouTube Transcripts
  - SDKs: `youtube-transcript`, `youtube-transcript-plus`, `youtube-captions-scraper`, `youtube-caption-extractor`
  - Used for: Video transcript extraction and analysis
  - Implementation: `services/scrapers/transcript.js`

**Optional/Planned Integrations:**
- OpenAI GPT - Alternative sentiment analysis
  - Env var: `OPENAI_API_KEY`
  - Status: Optional, not actively used
  - Implementation: `services/sentiment_analysers/chatgpt/index.js` (exists but not enabled)

- HuggingFace - Alternative NLP models
  - Env var: `HUGGING_FACE_API_KEY`
  - Status: Optional, not actively used
  - Implementation: `services/sentiment_analysers/hugging_face/index.js` (exists but not enabled)

## Data Storage

**Databases:**
- PostgreSQL 16 (Alpine image in Docker)
  - Connection: `DATABASE_URL` (postgresql://user:pass@host:port/database)
  - Port: 5433 (local dev), 5432 (Docker internal network)
  - Client: Prisma ORM (`@prisma/client` 5.10.0)
  - Schema: `prisma/schema.prisma`
  - Key Tables: `videos`, `comments`, `transcripts`, `transcript_insights`, `users`, `credit_balances`, `credit_transactions`, `usage_logs`

**File Storage:**
- Local filesystem only (public directory via Docker volumes)
  - No cloud storage integration (S3, GCS, etc.)
  - Location: `./public:/app/public` volume in docker-compose.yml

**Caching:**
- Database caching: Videos and comments cached in PostgreSQL
- No distributed cache (Redis) configured
- Cache strategy: Check existing analyzed videos before fetching from YouTube

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based authentication
  - Implementation: `api/middleware/auth.js`
  - JWT Secret: Inferred from environment (not explicitly set in code)
  - Token Payload: Includes userId, email, role
  - Expiration: Not explicitly set (default may apply)

**API Key Authentication:**
- Custom API key system with prefix and hash storage
  - Implementation: `api/config/apiKeys.js` and `services/auth/keyService.js`
  - Storage: `ApiKey` table in PostgreSQL with SHA-256 hashing
  - Prefix Format: 8-character user-defined prefix for identification
  - Permissions: Array of permissions per key (analyze, read, admin)
  - Rate Limiting: Per-key rate limits (default 60 req/min, configurable)

**User Roles:**
- user (default)
- admin

## Monitoring & Observability

**Error Tracking:**
- Not detected - no Sentry, Rollbar, or similar integration

**Logs:**
- Console logging (console.log, console.error)
- Request ID middleware for request tracing: `api/middleware/errorHandler.js`
- Usage logging to database: `api/middleware/usage.js` and `services/usage/usageService.js`
- Error handler with custom error codes: `constants/errors.js`

**Metrics:**
- Gemini API metrics tracked during analysis (requests, tokens)
- Response time tracking in `UsageLog` table

## CI/CD & Deployment

**Hosting:**
- Docker containers (primary)
- Docker Compose for local and development environments
- Platform-agnostic (can deploy to any Docker-supporting platform)

**CI Pipeline:**
- Not detected - no GitHub Actions, GitLab CI, CircleCI, etc. configured
- Manual deployment via Docker Compose

**Build Process:**
- Backend: Node.js npm install → Prisma schema generation → Application start
- Frontend: Next.js build → Static optimization → Production server
- Docker: Multi-step build for both services

## Environment Configuration

**Required env vars:**
- `DATABASE_URL` - PostgreSQL connection string (production required)
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` - For Docker postgres service
- `GEMINI_API_KEY` or `GEMINI_API_KEYS` - At least one required for sentiment analysis
- `YOUTUBE_API_KEY` - Optional but recommended for better video metadata
- `NODE_ENV` - development or production
- `PORT` - Server port (default 3456)
- `ALLOWED_ORIGINS` - CORS whitelist (comma-separated URLs)

**Optional env vars:**
- `GEMINI_DAILY_LIMIT` - Per-key daily limit (default 1500)
- `OPENAI_API_KEY` - For GPT-based sentiment analysis (not used)
- `HUGGING_FACE_API_KEY` - For HuggingFace models (not used)
- `NEXT_PUBLIC_API_URL` - Frontend API endpoint (browser, build-time)
- `BACKEND_URL` - Backend API endpoint (server-side, runtime)

**Secrets location:**
- `.env` file (development - local machine)
- Environment variables (Docker Compose via `.env` file or runtime injection)
- Docker Compose loads from `.env` at startup

## Webhooks & Callbacks

**Incoming:**
- Payment webhook: `POST /api/v1/payments/webhook` (not implemented)
  - Expected: Stripe webhook events (checkout.session.completed, payment_intent.payment_failed)
  - Status: Placeholder only, TODO in code

**Outgoing:**
- Newsletter subscription: Can subscribe email but no outgoing notification integration
- No webhook notifications to external services

## Rate Limiting & Quotas

**API Rate Limits:**
- General API: 100 requests per 15 minutes
- Analyze endpoint: 10 analyses per hour per IP (expensive operation)
- Read endpoints: 60 requests per minute
- Authenticated users: Can bypass IP-based rate limits via authentication

**Gemini API Quotas:**
- Free tier: 15 requests/minute, 1500 requests/day per API key
- Rate limiting enforced by `geminiKeyManager.getKey()` with daily tracking
- Key rotation enables using multiple keys to exceed single-key limits
- Daily limit configurable via `GEMINI_DAILY_LIMIT` env var

**YouTube API:**
- Unofficial scraper (`youtubei.js`) bypasses YouTube API quota limits
- No official YouTube Data API v3 quota constraints

---

*Integration audit: 2026-02-21*
