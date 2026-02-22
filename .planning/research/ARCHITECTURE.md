# Architecture Research: Deployment & API Offering

**Domain:** Deploying Next.js + Express + PostgreSQL on free tiers; structuring public API offerings
**Researched:** 2026-02-22
**Confidence:** HIGH

## System Overview: Current vs. Deployed Architecture

### Current Architecture (Local/Docker-Only)

```
Browser (port 3001)
    |
    v
Next.js 15 (standalone SSR)          Express.js (port 3456)
  frontend/ container                    app container
    |                                      |
    +-- NEXT_PUBLIC_API_URL -----> /api/*  (REST endpoints)
    +-- BACKEND_URL (SSR) -------> /api/*  (server-side fetch)
                                           |
                                           v
                                    PostgreSQL 16 (port 5432)
                                    docker: postgres:16-alpine
```

### Target Architecture (Deployed)

```
Internet
    |
    +-----> Vercel (free tier)
    |         Next.js 15 frontend
    |         - SSR via serverless functions
    |         - Static assets via CDN
    |         - NEXT_PUBLIC_API_URL = https://api.yourdomain.com
    |         - No cold start for static pages
    |
    +-----> Render (free tier)
    |         Express.js API server
    |         - Single web service ($0)
    |         - Serves BOTH internal frontend calls AND public API
    |         - 15-min sleep timer (mitigated by keep-alive)
    |         - /api/v1/* for all endpoints
    |         - CORS: allow Vercel domain + API consumers
    |
    +-----> Neon (free tier)
              PostgreSQL (serverless)
              - 0.5 GB storage
              - Scale-to-zero (5-min idle)
              - Connection pooling via PgBouncer
              - Cold start <1s
              - Prisma compatible with pooled + direct URLs
```

## Recommended Deployment Topology

### Decision: Split Deploy (Vercel + Render + Neon)

**Do NOT combine into a monolith.** The current architecture already cleanly separates frontend and backend with different package.json files, different Dockerfiles, and different ports. The split deployment preserves this boundary and maps each component to the platform that serves it best on free tiers.

**Why split:**

| Factor | Combined (one platform) | Split (Vercel + Render + Neon) |
|--------|------------------------|-------------------------------|
| Frontend performance | Cold start on every page load | Vercel CDN, zero cold start for static |
| Backend flexibility | Constrained by frontend platform | Full Node.js runtime, no timeout limits |
| PostgreSQL | Must find platform offering DB + compute | Neon free tier is the best standalone DB offering |
| Cost | $0 only on Render (but Render frontend lacks CDN) | $0 across all three platforms |
| Operational independence | One deploy breaks everything | Frontend and backend deploy independently |
| Existing architecture | Requires rewriting to combine | Zero code changes -- already split |

**Why NOT a monorepo rebuild:** The codebase is NOT a monorepo today (no workspace config, separate package.json, separate Dockerfiles). Converting to Turborepo/pnpm workspaces for deployment gains nothing -- Vercel and Render both deploy from subdirectories of a single repo without monorepo tooling.

### Decision: Same Express Server for Public API

**Do NOT create a separate API gateway or second Express server.** The current Express server already has:
- API versioning (`/api/v1/*` routes + unversioned aliases)
- API key authentication (header-based, CSRF-exempt)
- Per-key rate limiting (sliding window with burst detection)
- Credit deduction middleware
- Usage logging per request
- Structured error responses with request IDs

A separate API gateway would duplicate all of this infrastructure for no benefit at this scale. The public API IS the same Express server -- the only difference is the authentication method (API key vs. cookie/JWT for the web UI).

**What to change:** Route the Next.js frontend calls through the same `/api/v1/*` endpoints that public API consumers use. This is already the case in the codebase. The frontend calls `NEXT_PUBLIC_API_URL` which hits the Express server.

## Component-by-Component Deployment Plan

### 1. Frontend: Vercel (Free Hobby Tier)

**Why Vercel:** It is the platform built by the Next.js team. Zero-config deployment for Next.js 15. The `output: 'standalone'` config already set in `next.config.js` is compatible but not required -- Vercel handles Next.js natively. Free tier provides 100 GB bandwidth, 150K function invocations, 6000 build minutes.

**Configuration required:**

```
# Vercel project settings
Framework: Next.js
Root Directory: frontend/
Build Command: npm run build
Output Directory: .next
Install Command: npm ci

# Environment variables
NEXT_PUBLIC_API_URL=https://your-api.onrender.com/api
BACKEND_URL=https://your-api.onrender.com/api
```

**Key considerations:**
- `NEXT_PUBLIC_API_URL` is baked at build time (used by client-side code)
- `BACKEND_URL` is read at runtime (used by SSR server components)
- Both should point to the same Render Express URL
- Vercel automatically handles SSL, CDN, edge caching
- The `output: 'standalone'` in `next.config.js` can remain -- Vercel ignores it and uses its own optimized build

**Free tier limits (sufficient for launch):**

| Resource | Limit | Impact |
|----------|-------|--------|
| Bandwidth | 100 GB/month | ~100K visitors/month |
| Function invocations | 150K/month | SSR pages count as invocations |
| Build minutes | 6,000/month | ~200 deploys at 30min each |
| Function timeout | 60 seconds | Sufficient -- SSR pages are fast, heavy work is on Express |

### 2. Backend: Render (Free Web Service)

**Why Render:** The only free tier that runs a persistent Node.js process (not serverless functions). Express.js with its middleware chain, WebSocket potential, scheduled cleanup jobs, and long-running analysis requests (Gemini API calls can take 10-30s) requires a real server process -- not a 10-second serverless function.

**Configuration required:**

```yaml
# render.yaml (Infrastructure as Code)
services:
  - type: web
    name: youtube-analyzer-api
    runtime: node
    plan: free
    buildCommand: npm ci && npx prisma generate
    startCommand: npm start
    envVars:
      - key: DATABASE_URL
        value: <neon-pooled-connection-string>
      - key: DIRECT_URL
        value: <neon-direct-connection-string>
      - key: NODE_ENV
        value: production
      - key: GEMINI_API_KEYS
        sync: false  # set manually in dashboard
      - key: ALLOWED_ORIGINS
        value: https://your-app.vercel.app
      - key: PORT
        value: 10000  # Render assigns port via PORT env var
```

**Free tier limits and mitigations:**

| Limitation | Impact | Mitigation |
|-----------|--------|------------|
| 15-min sleep timer | First request after sleep takes 30-60s | UptimeRobot free tier: ping /api/health every 14 minutes |
| 512 MB RAM | Sufficient for Express + Prisma + in-memory rate limiters | Monitor memory; Prisma connection pool is the main consumer |
| No persistent disk | Cannot store files locally | Already using PostgreSQL for all data |
| Shared CPU | Slower under load | Acceptable for launch; upgrade to Starter ($7/mo) if needed |
| 100 GB bandwidth | More than enough for API responses | JSON payloads are small |

**Cold start mitigation (UptimeRobot):**

Use [UptimeRobot](https://uptimerobot.com/) free tier (50 monitors, 5-min intervals) to ping `https://your-api.onrender.com/api/health` every 5 minutes. This prevents Render from sleeping the service. The health endpoint already exists in `api/server.js` and is excluded from rate limiting.

**Why NOT Render for PostgreSQL:** Render's free PostgreSQL expires after 30 days. The database is deleted. This is a hard deal-breaker for any application storing real data.

### 3. Database: Neon (Free Tier)

**Why Neon:** Permanent free tier (no 30-day expiry like Render). Serverless PostgreSQL with auto-scaling. Built-in connection pooling via PgBouncer. Native Prisma support with dual connection strings. Cold start under 1 second.

**Configuration required:**

Update `prisma/schema.prisma`:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")      // Pooled connection (PgBouncer)
  directUrl = env("DIRECT_URL")         // Direct connection (for migrations)
}
```

**Prisma connection strings:**

```env
# Pooled connection (for application queries via PgBouncer)
DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require&pgbouncer=true"

# Direct connection (for Prisma migrations and introspection)
DIRECT_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require"
```

**Free tier limits:**

| Resource | Limit | Impact |
|----------|-------|--------|
| Storage | 0.5 GB per project | Sufficient for ~50K analyzed videos with comments |
| Compute | 100 CU-hours/month | ~400 hours at 0.25 CU (enough for always-on with low traffic) |
| Scale-to-zero | 5-min idle timeout | Cold start <1s; mitigated by UptimeRobot pinging Express which hits DB |
| Branches | Unlimited (within compute) | Can use for staging/preview deployments |
| Connection pooling | Up to 10,000 concurrent | PgBouncer handles Prisma's connection needs |

**Cold start cascade:** When Render wakes from sleep, it connects to Neon. If Neon has also scaled to zero, there is a compounding cold start: Render wake-up (30-60s) + Neon cold start (<1s) + Prisma connection establishment (~500ms). The UptimeRobot ping mitigates both by keeping Express alive (which keeps the Neon connection active).

**Storage estimation:**

| Model | Estimated row size | At 1K videos | At 10K videos |
|-------|--------------------|-------------|---------------|
| Video | ~2 KB | 2 MB | 20 MB |
| Comment (avg 50/video) | ~500 bytes | 25 MB | 250 MB |
| Transcript | ~5 KB | 5 MB | 50 MB |
| TranscriptInsights | ~2 KB | 2 MB | 20 MB |
| User + Auth models | ~1 KB/user | <1 MB | <5 MB |
| **Total** | | **~35 MB** | **~345 MB** |

At 10K analyzed videos, storage approaches the 0.5 GB limit. This is the first scaling trigger to either clean old data or upgrade to Neon Launch ($19/mo for 10 GB).

## API Versioning Strategy

### Current State (Already Partially Implemented)

The codebase already has API versioning. In `api/server.js`:

```javascript
// API Routes - v1 (explicit version)
app.use('/api/v1/analyze', analyzeRoutes)
app.use('/api/v1/videos', videosRoutes)
// ...

// API Routes - unversioned (alias to v1 for backwards compatibility)
app.use('/api/analyze', analyzeRoutes)
app.use('/api/videos', videosRoutes)
```

### Recommendation: Formalize URI Path Versioning

**Keep the current URI-based versioning (`/api/v1/*`).** This is the most widely used pattern (Facebook, Twitter, Stripe, GitHub) and is already in place.

**Changes needed:**

1. **Deprecate unversioned routes.** The `/api/analyze` aliases should be removed before public launch. They create ambiguity about which version a consumer is using. Migrate the Next.js frontend to use `/api/v1/*` exclusively.

2. **Add version response header.** Already exists: `X-API-Version: 1.0.0` is set in server.js. Keep this.

3. **Version bump strategy:**
   - **PATCH (1.0.x):** Bug fixes, no API changes. No new routes needed.
   - **MINOR (1.x.0):** New endpoints added (e.g., `/api/v1/compare`). No breaking changes. Same router.
   - **MAJOR (v2):** Breaking changes. Create new router files and mount at `/api/v2/*`. Keep `/api/v1/*` running for deprecation period (6 months minimum).

4. **Implementation pattern for future v2:**

```javascript
// api/routes/v2/analyze.js (future, only when breaking changes needed)
const v2Router = require('express').Router()
// ... v2 route handlers with breaking changes ...

// api/server.js
app.use('/api/v1/analyze', v1AnalyzeRoutes)  // existing
app.use('/api/v2/analyze', v2AnalyzeRoutes)  // new (only when needed)
```

**Do NOT version yet.** v1 is the first and only version. Versioning infrastructure is in place. Only create v2 when a breaking change is genuinely required.

## Public API Architecture

### Decision: Single Express Server, Two Auth Paths

```
                    Express.js Server (Render)
                            |
         +------------------+------------------+
         |                                     |
   Web UI Path                          Public API Path
   (Cookie/JWT Auth)                    (API Key Auth)
         |                                     |
   +-- cookieParser                      +-- X-API-Key header
   +-- CSRF protection                  +-- CSRF exempt
   +-- Session-based rate limit          +-- Per-key rate limit
   +-- req.user from JWT                +-- req.user from API key lookup
         |                                     |
         +------------------+------------------+
                            |
                    Shared Middleware
                            |
                   +-- creditDeduction
                   +-- usageLogger
                   +-- requestId
                   +-- Zod validation
                   +-- errorHandler
                            |
                            v
                    Route Handlers
                            |
                            v
                    Services --> Prisma --> Neon PostgreSQL
```

**What already exists and works for public API:**
- API key authentication with hash-based storage
- Per-key rate limiting (configurable per key via `rateLimit` field)
- Per-key permissions array (`["analyze", "read"]`)
- Credit deduction per request
- Usage logging with API key tracking
- Structured error responses with request IDs

**What needs to change for public launch:**
1. Remove unversioned route aliases (migrate frontend to `/api/v1/*`)
2. Add API documentation endpoint or static docs page
3. Add API key scoping (restrict which endpoints each key can access based on permissions)
4. Add response envelope standardization (ensure ALL responses follow `{ success, data, error, meta }` format)
5. Add pagination headers for list endpoints (`X-Total-Count`, `Link` headers)

### Public API Endpoint Groups

Based on the existing routes in `api/routes/`, here is how they map to public API offerings:

| Endpoint Group | Routes | Auth Required | Credits | Public API |
|----------------|--------|---------------|---------|------------|
| Analysis | POST /api/v1/analyze | Yes (API key) | Yes (5-10 credits) | Yes - core offering |
| Videos | GET /api/v1/videos, GET /api/v1/videos/:id | Optional | No (read) | Yes - data access |
| Transcript Insights | POST /api/v1/videos/:id/transcript-insights/analyze | Yes | Yes (3-5 credits) | Yes - premium |
| Leaderboard | GET /api/v1/leaderboard | No | No | Yes - discovery |
| Auth | POST /api/v1/auth/* | N/A | N/A | No - web UI only |
| Keys | /api/v1/keys/* | JWT only | N/A | No - web UI only |
| Credits | /api/v1/credits/* | JWT only | N/A | Partial - balance check only |
| Usage | /api/v1/usage/* | JWT only | N/A | Partial - own usage only |
| Admin | /api/v1/admin/* | Admin JWT | N/A | No - internal only |
| Blog | /api/v1/blog/* | No | No | No - web content only |

## Data Flow for API Requests

### Public API Consumer Flow

```
1. Consumer registers on web UI -> gets account
2. Consumer creates API key via web UI -> gets key like "yt_live_abc123..."
3. Consumer makes API request:

   POST https://api.yourdomain.com/api/v1/analyze
   Headers:
     X-API-Key: yt_live_abc123...
     Content-Type: application/json
   Body:
     { "url": "https://youtube.com/watch?v=VIDEO_ID" }

4. Request processing:
   a. Express receives request
   b. requestIdMiddleware assigns tracking ID
   c. Rate limiter checks per-key counter (sliding window)
   d. Auth middleware: detects X-API-Key, looks up key hash, loads user
   e. CSRF middleware: SKIPPED (API key request)
   f. Zod validation: validates request body
   g. creditDeduction: reserves credits atomically
   h. Route handler:
      - Check DB cache for existing analysis
      - Cache HIT: return cached, refund credits
      - Cache MISS: scrape comments via InnerTube, analyze via Gemini
   i. usageLogger: record endpoint, credits, response time
   j. Response:
      {
        "success": true,
        "data": { "video": {...}, "emotions": {...}, "comments": [...] },
        "meta": { "cached": false, "creditsUsed": 5, "requestId": "..." }
      }
```

### SSR (Server-Side Rendering) Flow

```
1. User visits https://yourapp.vercel.app/video/abc123
2. Vercel serverless function executes Next.js SSR
3. Server component fetches:
   GET https://api.yourdomain.com/api/v1/videos/abc123
   (using BACKEND_URL env var, no auth needed for public read)
4. Express returns video data
5. Next.js renders HTML with data
6. Vercel returns fully rendered page to browser
7. Browser hydrates React, subsequent API calls use NEXT_PUBLIC_API_URL
```

## Integration Points: New vs. Modified Components

### Files to MODIFY

| File | Change | Why |
|------|--------|-----|
| `prisma/schema.prisma` | Add `directUrl` to datasource block | Neon requires separate pooled and direct connection strings |
| `api/server.js` | Remove unversioned route aliases (`/api/analyze` etc.) | Clean up before public launch; frontend migrates to `/api/v1/*` |
| `frontend/src/lib/*.ts` | Update API base URL references if any use `/api/` instead of `/api/v1/` | Ensure all frontend calls use versioned routes |
| `docker-compose.yml` | Add `DIRECT_URL` env var for local Neon-compatible dev setup | Prisma needs both URLs |
| `.env.example` | Add `DIRECT_URL`, update `DATABASE_URL` format notes | Developer onboarding |

### Files to CREATE

| File | Purpose |
|------|---------|
| `render.yaml` | Render Infrastructure-as-Code deployment config |
| `frontend/vercel.json` (optional) | Vercel configuration overrides if defaults are insufficient |

### Files UNCHANGED

| File | Why |
|------|-----|
| `api/routes/*` | All route handlers work as-is for both web UI and public API |
| `api/middleware/*` | Auth, credits, rate limiting all work for API key consumers already |
| `services/*` | Business logic is auth-agnostic |
| `service_managers/*` | Orchestration is deployment-agnostic |
| `frontend/Dockerfile` | Not used -- Vercel builds from source |
| `Dockerfile` (root) | Not used -- Render builds from source (or keep for local Docker dev) |

## Anti-Patterns to Avoid

### Anti-Pattern 1: Combining Next.js and Express into One Server

**What people do:** Use Next.js custom server feature to run Express inside Next.js, deploying as a single process.
**Why it's wrong for this project:** Vercel does not support custom servers. Render would need to run the combined server, losing the CDN and edge caching benefits for static frontend assets. The codebases are already cleanly separated with different dependency trees. Combining them creates a single point of failure and prevents independent scaling.
**Do this instead:** Deploy separately. Vercel for frontend, Render for backend. Already architected for this.

### Anti-Pattern 2: Using Render Free PostgreSQL for Production

**What people do:** Use Render's free PostgreSQL because it is the same platform as their web service.
**Why it's wrong:** Render free PostgreSQL expires after 30 days. Your data is deleted. There is no warning migration path -- you just lose access. Every 30 days you would need to recreate the database and re-run migrations.
**Do this instead:** Use Neon. Permanent free tier. No expiry. Serverless scaling. Better Prisma integration.

### Anti-Pattern 3: Building a Separate API Gateway at This Scale

**What people do:** Create a dedicated API gateway service (Kong, Express Gateway, or custom reverse proxy) to sit between consumers and the actual API.
**Why it's wrong for this project:** You have ONE backend service, not a microservices fleet. An API gateway adds operational complexity, another free-tier service to manage, and another cold-start hop. All the gateway features (auth, rate limiting, request routing) already exist in the Express middleware chain.
**Do this instead:** Use the existing Express server. Add an `/api/v1/docs` endpoint for API documentation when needed. Consider a gateway only when you have 3+ backend services.

### Anti-Pattern 4: Over-Engineering the Keep-Alive

**What people do:** Build a custom cron service, set up AWS Lambda to ping, or write a self-pinging mechanism inside the Express server.
**Why it's wrong:** UptimeRobot free tier solves this in 30 seconds of configuration. No code. No infrastructure. 5-minute ping intervals with 50 free monitors.
**Do this instead:** Sign up for UptimeRobot, add one HTTP monitor pointing to `https://your-api.onrender.com/api/health`. Done.

### Anti-Pattern 5: Deploying Express to Vercel as Serverless Functions

**What people do:** Wrap the Express app in a Vercel serverless function adapter using `@vercel/node`.
**Why it's wrong for this project:** Express on Vercel loses all stateful features: in-memory rate limit counters reset on every cold start, `setInterval` cleanup jobs do not run, connection pooling is inefficient (new connection per invocation), and the 60-second timeout on free tier is too short for video analysis (Gemini calls + comment scraping can take 30s+). The app uses `setInterval` for idempotency key and refresh token cleanup -- these require a persistent process.
**Do this instead:** Deploy Express on Render where it runs as a persistent process.

## Scalability Considerations

| Concern | At launch (10 users) | At 1K users | At 10K users |
|---------|---------------------|-------------|-------------|
| Frontend CDN | Vercel free tier, no issues | Vercel free tier still fine | Monitor bandwidth (100 GB limit) |
| Backend cold start | UptimeRobot keeps alive | Consistent traffic prevents sleep | Upgrade Render to Starter ($7/mo) for no-sleep guarantee |
| Database storage | ~5 MB | ~35 MB | ~345 MB (approaching 0.5 GB Neon limit) |
| Database compute | <10 CU-hours | ~30 CU-hours | ~80 CU-hours (within 100 CU-hour limit) |
| Gemini API | 1 key, 1500/day | 2-3 rotated keys | 5+ keys or upgrade to paid Gemini |
| Rate limiting | In-memory (MemoryStore) | In-memory still fine (single instance) | Still fine -- only need Redis if multi-instance |
| API response time | 50-200ms (cached), 10-30s (analysis) | Same | Same (bottleneck is Gemini, not infra) |

**First upgrade trigger:** Neon storage hitting 0.5 GB (~10K videos). Options:
1. Implement data retention policy (delete analyses older than 6 months)
2. Upgrade to Neon Launch ($19/mo, 10 GB storage)

**Second upgrade trigger:** Render sleep affecting user experience despite UptimeRobot. Options:
1. Upgrade to Render Starter ($7/mo) -- no sleep, dedicated resources
2. Move to Railway Hobby ($5/mo) -- no sleep, usage-based

## Build Order for Deployment

The following order respects dependencies and minimizes risk.

**Step 1: Database Migration (Neon)**
1. Create Neon project and database
2. Update `prisma/schema.prisma` to add `directUrl` field
3. Set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) locally
4. Run `npx prisma migrate deploy` against Neon
5. Verify data access works locally against Neon

**Step 2: Backend Deployment (Render)**
1. Create `render.yaml` in project root
2. Configure Render web service pointing to root directory
3. Set environment variables (DATABASE_URL, DIRECT_URL, GEMINI_API_KEYS, etc.)
4. Set `ALLOWED_ORIGINS` to include future Vercel domain
5. Deploy and verify `/api/health` endpoint
6. Set up UptimeRobot monitor on health endpoint

**Step 3: Frontend Migration (Vercel)**
1. Update any `/api/` references in frontend to `/api/v1/`
2. Connect Vercel to GitHub repo, set root directory to `frontend/`
3. Set `NEXT_PUBLIC_API_URL` to Render URL
4. Set `BACKEND_URL` to Render URL
5. Deploy and verify end-to-end flow

**Step 4: Cleanup**
1. Remove unversioned route aliases from `api/server.js`
2. Update `.env.example` with new variable documentation
3. Update `docker-compose.yml` for local dev parity with production
4. Test the full flow: signup -> API key creation -> API call -> analysis -> results

## Competitor API Architecture Reference

### How YouTube Data APIs Are Typically Structured

| Provider | Architecture | Auth | Pricing Model |
|----------|-------------|------|---------------|
| vidIQ | Browser extension + SaaS API | OAuth + API keys | Tiered subscription ($7.50-$415/mo) |
| TubeBuddy | Browser extension + REST API | OAuth + API keys | Tiered subscription (free-$49/mo) |
| Social Blade | Web scraper + REST API | API keys | Tiered by request volume |
| RapidAPI YouTube APIs | API marketplace wrapper | RapidAPI keys | Per-request (freemium + paid tiers) |
| Apify YouTube scrapers | Actor-based (serverless jobs) | Apify tokens | Per-compute-unit ($49/mo for 100 actors) |

**Key takeaway:** None of these competitors separate their API into a different server from their main application at the scale this project operates. They all run a single backend that serves both their web product and their API. The differentiation is in authentication method (API key vs. session) and rate limiting tiers, not in infrastructure topology.

**The simplest architecture that works:** One Express server with two auth paths (cookies for web UI, API keys for developers). This is exactly what the codebase already implements.

## Sources

- [Vercel Free Tier Limits](https://vercel.com/docs/limits) - HIGH confidence
- [Vercel Express.js Deployment Guide](https://vercel.com/docs/frameworks/backend/express) - HIGH confidence
- [Render Free Tier Documentation](https://render.com/docs/free) - HIGH confidence
- [Render PostgreSQL 30-Day Expiry Changelog](https://render.com/changelog/free-postgresql-instances-now-expire-after-30-days-previously-90) - HIGH confidence
- [Neon PostgreSQL Plans and Limits](https://neon.com/docs/introduction/plans) - HIGH confidence
- [Neon Prisma Connection Guide](https://neon.com/docs/guides/prisma) - HIGH confidence
- [Neon Connection Pooling (PgBouncer)](https://neon.com/docs/connect/connection-pooling) - HIGH confidence
- [Prisma Neon Serverless Driver](https://www.prisma.io/docs/orm/overview/databases/neon) - HIGH confidence
- [Next.js Standalone Output Documentation](https://nextjs.org/docs/pages/api-reference/config/next-config-js/output) - HIGH confidence
- [Koyeb PostgreSQL Free Tiers Comparison (2026)](https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026) - MEDIUM confidence
- [Railway Pricing and Plans](https://railway.com/pricing) - MEDIUM confidence
- [Northflank Render vs Vercel Comparison](https://northflank.com/blog/render-vs-vercel) - MEDIUM confidence
- [Express.js API Versioning Discussion](https://github.com/expressjs/express/discussions/5893) - MEDIUM confidence
- [Render Keep-Alive with UptimeRobot](https://medium.com/@prajju.18gryphon/keep-your-render-free-apps-alive-24-7-41aa85d71256) - MEDIUM confidence
- [Coolify Self-Hosted PaaS](https://coolify.io/) - LOW confidence (future option, not recommended for initial launch)

---
*Architecture research for: Deployment & API Offering (v1.2) -- YouTube Comment Analyzer*
*Researched: 2026-02-22*
