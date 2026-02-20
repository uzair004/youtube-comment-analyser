# Codebase Structure

**Analysis Date:** 2026-02-21

## Directory Layout

```
youtube-comment-analyser/
├── api/                          # Express API server and routes
│   ├── config/                   # Configuration and validation
│   ├── middleware/               # Express middleware chain
│   ├── routes/                   # API endpoint handlers
│   ├── utils/                    # API-specific utilities
│   └── server.js                 # Express app initialization
├── frontend/                     # Next.js web application
│   ├── src/
│   │   ├── app/                  # Next.js app router pages
│   │   ├── components/           # React components
│   │   └── lib/                  # Client-side utilities
│   ├── public/                   # Static assets
│   └── package.json              # Frontend dependencies
├── services/                     # Business logic implementations
│   ├── admin/                    # Admin operations
│   ├── analysis/                 # Analysis-related services
│   ├── auth/                     # Authentication services
│   ├── credits/                  # Credit system services
│   ├── payments/                 # Payment processing (Stripe)
│   ├── scrapers/                 # Comment and video scrapers
│   ├── sentiment_analysers/      # AI-powered sentiment analysis
│   └── usage/                    # Usage tracking services
├── service_managers/             # Facade pattern managers
│   ├── scraper_manager.js        # Pluggable comment scraper selector
│   └── sentiment_manager.js      # Pluggable sentiment analyzer selector
├── db/                           # Database abstraction
│   └── index.js                  # Prisma client and query builders
├── prisma/                       # ORM schema and migrations
│   ├── schema.prisma             # Database schema definition
│   └── migrations/               # Database migration history
├── constants/                    # Global constants
│   ├── errors.js                 # Custom error classes
│   └── [other constants]
├── interfaces/                   # TypeScript interfaces (shared)
├── comment/                      # Comment utilities (legacy?)
├── sample_inputs/                # Test input samples
├── Docs/                         # Documentation directory
├── public/                       # Static assets (root level)
├── index.js                      # CLI entry point (YouTubeCommentAnalyzer)
├── package.json                  # Root dependencies
├── docker-compose.yml            # Database and services
└── [config files]               # ESLint, Prettier, etc.
```

## Directory Purposes

**api/**
- Purpose: Express.js HTTP API server and request handling
- Contains: Server initialization, middleware, route handlers, configuration
- Key files: `server.js` (main app), `routes/*.js` (endpoint handlers), `middleware/*.js` (processing chain)

**api/config/**
- Purpose: Configuration validation and API key management
- Contains: Environment variable validation, Gemini API key rotation
- Key files: `validateEnv.js`, `apiKeys.js` (geminiKeyManager singleton)

**api/middleware/**
- Purpose: Express middleware for cross-cutting concerns
- Contains: Auth validation, credit deduction, usage logging, error handling
- Key files:
  - `auth.js`: JWT token validation, optional auth
  - `credits.js`: Credit reservation and deduction
  - `usage.js`: Request lifecycle tracking
  - `errorHandler.js`: Centralized error formatting
  - `validate.js`: Input validation rules

**api/routes/**
- Purpose: HTTP endpoint handlers
- Contains: Route definitions and request handlers
- Key files:
  - `analyze.js`: POST /api/analyze - video analysis
  - `videos.js`: GET /api/videos - list/fetch videos
  - `auth.js`: POST /api/auth - user authentication
  - `keys.js`: API key management
  - `credits.js`: Credit balance and transactions
  - `usage.js`: Usage statistics
  - `admin.js`: Admin operations
  - `leaderboard.js`: Emotion leaderboards
  - `transcriptInsights.js`: POST /api/videos/:id/transcript-insights/analyze
  - `blog.js`: Blog post endpoints
  - `payments.js`: Payment processing (Stripe)
  - `newsletter.js`: Newsletter subscription

**api/utils/**
- Purpose: API-specific utility functions
- Contains: Helper functions for routes and middleware

**services/**
- Purpose: Business logic implementations
- Contains: Pluggable services for scrapers, sentiment analysis, auth, credits, payments
- Structure: Each service has its own directory with `index.js` as entry point

**services/scrapers/**
- Purpose: Comment and video extraction from YouTube
- Contains:
  - `innertube/`: InnerTube API integration (main approach)
  - `scrapper_2/`: Alternative scraper (fallback)
  - `transcript.js`: Video transcript extraction

**services/sentiment_analysers/**
- Purpose: Emotion and sentiment analysis
- Contains: Multiple AI provider implementations
  - `gemini/`: Google's Generative AI API (primary)
  - `hugging_face/`: Hugging Face inference API
  - `chatgpt/`: OpenAI ChatGPT
  - `cohere/`: Cohere API
  - `aws_comprehend/`: AWS Comprehend
  - `jina_ai/`: Jina AI
  - `llama/`: Llama models

**services/auth/**
- Purpose: User authentication and API key management
- Contains: Registration, login, JWT token generation, API key CRUD

**services/credits/**
- Purpose: Credit balance management and deduction logic
- Contains: Balance queries, transaction recording, free tier allocation

**services/payments/**
- Purpose: Stripe integration
- Contains: Webhook handling, payment processing, subscription management

**services/admin/**
- Purpose: Administrative operations
- Contains: User management, system stats, key rotation

**services/usage/**
- Purpose: Usage analytics and logging
- Contains: Query builders for usage reports, analytics functions

**service_managers/**
- Purpose: Orchestrate pluggable service selection
- Contains:
  - `scraper_manager.js`: CommentServiceManager class - selects comment scraper
  - `sentiment_manager.js`: SentimentServiceManager class - selects sentiment analyzer based on batch characteristics

**db/**
- Purpose: Database abstraction layer
- Contains: Prisma client singleton, query builder functions
- Key file: `index.js` - exports functions like `createVideo()`, `saveComments()`, `getVideoByYoutubeId()`, `getLeaderboard()`, etc.

**prisma/**
- Purpose: ORM schema and migrations
- Contains:
  - `schema.prisma`: Database model definitions (Video, Comment, Transcript, User, ApiKey, CreditBalance, etc.)
  - `migrations/`: Historical schema changes
- Key models: Video, Comment, Transcript, TranscriptInsights, User, ApiKey, CreditBalance, CreditTransaction, UsageLog, BlogPost, NewsletterSubscriber

**constants/**
- Purpose: Global constants and enums
- Contains: Error classes, configuration constants
- Key files: `errors.js` (ScrapingError, GeminiError)

**interfaces/**
- Purpose: Shared TypeScript/JSDoc type definitions
- Contains: Type definitions used across services

**frontend/**
- Purpose: Next.js web application
- Contains: React components, pages, client-side utilities, styling
- Tech: Next.js 15, React 19, TypeScript, Tailwind CSS

**frontend/src/app/**
- Purpose: Next.js app router pages
- Contains:
  - `page.tsx`: Home page with search form and leaderboard preview
  - `video/[id]/`: Video detail page with emotion breakdown
  - `explore/[emotion]/`: Emotion leaderboard pages
  - `blog/`: Blog post listing and detail pages
  - `compare/`: Multi-video comparison page
  - `layout.tsx`: App-wide layout wrapper

**frontend/src/components/**
- Purpose: Reusable React components
- Contains:
  - `layout/`: Header, Footer, Navigation
  - `ui/`: Button, Card, Badge, Modal, Skeleton (design system)
  - `emotion/`: Emotion display components
  - `video/`: Video card and detail components
  - `share/`: Social sharing and image generation components
  - `blog/`: Blog post components

**frontend/src/lib/**
- Purpose: Client-side utilities
- Contains: API client functions, emotion helpers, formatting utilities, hooks

## Key File Locations

**Entry Points:**
- `index.js`: CLI analysis entry point (YouTube comment analyzer)
- `api/server.js`: HTTP API server entry point
- `frontend/src/app/page.tsx`: Web frontend entry point

**Configuration:**
- `package.json`: Root dependencies and scripts
- `frontend/package.json`: Frontend dependencies
- `prisma/schema.prisma`: Database schema
- `.env.example`: Environment variable template
- `eslint.config.js`: Linting rules
- `.prettierrc`: Code formatting config

**Core Logic:**
- `index.js`: YouTubeCommentAnalyzer class - main analysis orchestration
- `service_managers/scraper_manager.js`: CommentServiceManager - scraper selection
- `service_managers/sentiment_manager.js`: SentimentServiceManager - analyzer selection
- `db/index.js`: Database query builders and Prisma client

**Testing:**
- `service_managers/*.test.js`: Jest test files for service managers
- `api/config/validateEnv.js`: Environment validation tests

## Naming Conventions

**Files:**
- Camel case with extensions: `YouTubeAnalyzer.js`, `sentimentManager.js`
- Directories: lowercase with underscores for multi-word: `service_managers/`, `sentiment_analysers/`
- Components: PascalCase: `VideoCard.tsx`, `EmotionBadge.tsx`
- Pages: lowercase with brackets for params: `[id]/page.tsx`
- Tests: suffix with `.test.js` or `.spec.js`

**Directories:**
- Plural for collections: `services/`, `routes/`, `components/`, `migrations/`
- Snake_case for long names: `sentiment_analysers/`, `service_managers/`
- Lowercase single word: `api/`, `db/`, `constants/`

**Functions:**
- Camel case: `extractVideoId()`, `analyzeComments()`, `getVideoByYoutubeId()`
- Async functions: camelCase like sync (no prefix): `async getVideoById()`
- Middleware: camelCase with suffix: `creditDeductionMiddleware`, `requestIdMiddleware`

**Classes:**
- PascalCase: `YouTubeCommentAnalyzer`, `CommentServiceManager`, `SentimentServiceManager`
- Service implementations: PascalCase with Service suffix: `GeminiService`, `HuggingFaceService`

**Variables:**
- Constants: UPPER_SNAKE_CASE: `MAX_COMMENTS_LIMIT`, `VALID_EMOTIONS`
- Regular: camelCase: `videoId`, `commentTexts`, `emotionScores`
- Objects/models: PascalCase: `Video`, `Comment`, `User`

**Database/Models:**
- Model names: PascalCase: `Video`, `Comment`, `User`, `ApiKey`
- Field names: camelCase in code, snake_case in DB: `youtubeId` → `youtube_id`
- Enums: UPPER_SNAKE_CASE: `JOY`, `ANGER`, `FEAR`

## Where to Add New Code

**New API Endpoint:**
1. Create route handler in `api/routes/[feature].js`
2. Define route with Express router: `router.post('/path', middleware, handler)`
3. Add middleware if needed: `api/middleware/[concern].js`
4. Mount in `api/server.js`: `app.use('/api/[feature]', routes)`
5. Add database queries in `db/index.js` if needed
6. Add unit tests in same directory as route

**New Sentiment Analyzer Provider:**
1. Create `services/sentiment_analysers/[provider]/index.js`
2. Implement class extending SentimentAnalyzer base with `analyzeComments(batch)` method
3. Export from `services/sentiment_analysers/index.js`
4. Register in `SentimentServiceManager` services dictionary
5. Update selection logic in `selectServiceForBatch()` if needed

**New Comment Scraper:**
1. Create `services/scrapers/[scraper_name]/comments.js`
2. Implement class with interface: `getComments()`, `getNextComments()`, `hasMoreComments()`, `filterComments()`
3. Manage state for pagination and batch limits
4. Register in `CommentServiceManager` services dictionary
5. Add fallback logic if needed

**New React Component:**
1. Create `frontend/src/components/[category]/ComponentName.tsx`
2. Use functional component with TypeScript types
3. Use Tailwind CSS for styling
4. Export default from file
5. Import and use in pages or other components

**New Frontend Page:**
1. Create `frontend/src/app/[route]/page.tsx` following Next.js app router
2. Use 'use client' if interactive (client component)
3. Implement async server components for data fetching when possible
4. Use components from `frontend/src/components/`
5. Layout automatically wrapped by `layout.tsx`

**New Database Model:**
1. Add model definition in `prisma/schema.prisma`
2. Define fields with appropriate types and relations
3. Run `npm run db:migrate` to create migration
4. Add query builder functions in `db/index.js`
5. Export functions as part of db module

**New Service:**
1. Create `services/[feature]/index.js`
2. Export class with public methods
3. Use database functions from `db/index.js`
4. Import in routes or service managers
5. Add error handling with custom error classes

## Special Directories

**node_modules/**
- Purpose: Installed npm dependencies
- Generated: Yes
- Committed: No

**frontend/node_modules/**
- Purpose: Frontend-specific npm dependencies
- Generated: Yes
- Committed: No

**frontend/.next/**
- Purpose: Next.js build output and cache
- Generated: Yes
- Committed: No

**prisma/migrations/**
- Purpose: Database schema version history
- Generated: Yes (by Prisma CLI)
- Committed: Yes (tracks evolution)

**.env files**
- `.env`: Production environment variables (DO NOT COMMIT)
- `.env.example`: Template with required variable names (committed)
- `.env.sample`: Sample values for development (may be committed)

**public/**
- Purpose: Static files served at root level
- Contains: `index.html`, `app.js` (legacy), favicons
- Generated: No
- Committed: Yes

**Docs/**
- Purpose: Documentation and guides
- Generated: No
- Committed: Yes

**.planning/**
- Purpose: GSD planning and analysis documents
- Contains: `codebase/` (ARCHITECTURE.md, STRUCTURE.md, etc.), `phases/` (implementation plans)
- Generated: Yes (by Claude)
- Committed: Yes

**sample_inputs/**
- Purpose: Test data for development
- Contains: Sample YouTube URLs, test videos
- Generated: No
- Committed: No or Yes (depends on size)

## Import Paths and Module Resolution

**Absolute imports in frontend:**
- `@/` prefix maps to `frontend/src/`
- Examples: `@/components/ui/Button`, `@/lib/emotions`
- Configured in `tsconfig.json` or `next.config.js`

**Relative imports in backend:**
- Used for local modules: `require('./db')`, `require('../services/...')`
- Node.js CommonJS format

**Module exports:**
- Backend: CommonJS `module.exports = { ... }`
- Frontend: ES6 `export default Component` or named exports
