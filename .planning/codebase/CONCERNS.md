# Codebase Concerns

**Analysis Date:** 2026-02-21

## Tech Debt

**Incomplete Stripe Payment Integration:**
- Issue: Payment processing endpoints return "coming soon" placeholder responses. Stripe signature verification is commented out and unimplemented.
- Files: `api/routes/payments.js` (lines 80), `services/payments/paymentService.js` (lines 78, 107)
- Impact: Credit purchase functionality is non-functional. Users cannot buy additional credits beyond free tier, blocking monetization strategy.
- Fix approach: Implement Stripe webhook signature verification, complete `initiatePurchase()` and `handleWebhook()` in paymentService, add stripe-js dependency, test checkout flow end-to-end.

**Multiple YouTube API Client Libraries Loaded:**
- Issue: Package.json includes 4 different YouTube transcript/scraper libraries (youtube-transcript, youtube-transcript-plus, youtube-captions-scraper, youtube-caption-extractor, youtubei.js). Only some are actively used in production code.
- Files: `package.json`, `services/scrapers/` directory
- Impact: Bloated node_modules, maintenance burden, conflicting APIs, unclear which to use for new features
- Fix approach: Audit which library is actually used in production, keep only the primary one, update service_managers to consolidate scrapers.

**Unversioned API Routes (Backwards Compatibility Debt):**
- Issue: Both versioned (/api/v1/) and unversioned (/api/) routes exist pointing to identical handlers, creating duplication and confusion.
- Files: `api/server.js` (lines 154-168)
- Impact: Maintenance burden—changes must be replicated in both, unclear which route is canonical, test coverage must be duplicated
- Fix approach: Deprecate unversioned routes, migrate all clients to v1, remove duplicate route registrations.

**Console Logging Throughout Production Code:**
- Issue: 44+ console.log/console.error statements scattered throughout API and services without structured logging framework
- Files: `api/config/apiKeys.js`, `api/server.js`, `index.js`, various services
- Impact: No log aggregation in production, difficult to search logs, no severity levels, no request tracing across services
- Fix approach: Replace console with structured logger (winston, pino), add request IDs to all logs, configure log rotation.

## Known Bugs

**BUG-02 Context Preservation (Marked but Not Root Cause Fixed):**
- Symptoms: Comment context information (original index, timestamp mentions) may not propagate correctly through analysis pipeline
- Files: `index.js` (line 274 - marked as "Context preservation (BUG-02 fix)")
- Current state: Workaround applied (extractTimestamp function added, context object created), but underlying issue with data flow through mergeResults() not addressed
- Trigger: Analyzing videos with timestamped comments (e.g., "2:34 best part")
- Workaround: extractTimestamp() and context object provide partial solution but doesn't guarantee all metadata survives analysis

**Cache Check Race Condition:**
- Symptoms: Multiple simultaneous requests to analyze the same video may both bypass credit deduction if cache check passes between requests
- Files: `api/routes/analyze.js` (lines 78-84)
- Trigger: Two requests for same video ID within milliseconds before first completes
- Root cause: No locking mechanism between cache check and credit deduction. Non-atomic operation.
- Mitigation: Credit deduction is skipped for cached results, so worst case is lost credit accounting, not duplicate work.

## Security Considerations

**SQL Injection Risk (Mitigated but Questionable Practice):**
- Risk: Using `$queryRawUnsafe()` with string interpolation in emotionScores JSON query, even with validation
- Files: `db/index.js` (lines 280-290)
- Current mitigation: Emotion key is validated against VALID_EMOTIONS whitelist before interpolation, preventing SQL injection
- Recommendation: Use Prisma's `sql` template tag and parameterized approach instead of `$queryRawUnsafe()`, even with validated inputs, to eliminate entire category of risk. Consider using Prisma's computed field or subquery instead.

**JWT Secret in Code:**
- Risk: Default JWT_SECRET is hardcoded fallback in auth middleware: `'dev-secret-change-in-production'`
- Files: `api/middleware/auth.js` (line 14)
- Current mitigation: Expects JWT_SECRET env var override; dev fallback clearly labeled
- Recommendation: Make JWT_SECRET required (error on missing), add validation in validateEnv.js, never allow fallback in production. Add rotation mechanism for tokens.

**API Key Generation Lacks Entropy Diversity:**
- Risk: All API keys use same prefix ('yt_live_') making them easily guessable. Key generation uses crypto.randomBytes(32) which is sufficient, but prefix pattern is uniform.
- Files: `api/middleware/auth.js` (lines 73-76)
- Impact: Low—prefix is just for user identification, actual key is 64 hex chars. But prefix uniformity reduces defense-in-depth.
- Recommendation: Consider randomizing prefix pattern or use service abbreviation + random, e.g., 'yt' + timestamp + random for better uniqueness.

**Webhook Signature Verification Not Implemented:**
- Risk: Payment webhook endpoint accepts any POST without Stripe signature verification
- Files: `api/routes/payments.js` (lines 78-96)
- Current mitigation: Stripe integration itself not live (returns 501), so webhooks not actually processed
- Recommendation: When implementing, immediately add Stripe signature verification using STRIPE_WEBHOOK_SECRET env var.

**Missing Rate Limiting on User-Triggered Operations:**
- Risk: Credit deduction and usage logging happen inside route handlers without additional throttling
- Files: `api/routes/analyze.js`, `api/middleware/credits.js`
- Current mitigation: Express-rate-limit on /analyze endpoint (10 per hour), applied before handler
- Recommendation: Add per-user rate limiting (not just per-IP) for authenticated requests to prevent single user abuse.

## Performance Bottlenecks

**Database Query for Leaderboard Not Paginated:**
- Problem: `getLeaderboard()` fetches ALL videos with emotion scores, then groups and sorts in-memory
- Files: `db/index.js` (lines 329-371)
- Cause: Avoids N separate emotion queries (good), but loads entire dataset into JS memory (bad for large videos table)
- Impact: O(N) memory usage; will become slow when videos table has thousands of records
- Improvement path: Use PostgreSQL window functions or ranked queries to compute leaderboard server-side, return paginated results directly.

**Comment Analysis Batch Processing Hard-Coded:**
- Problem: Sentiment batch size is fixed (25), no tuning for different Gemini key quotas or response times
- Files: `index.js` (line 30 - SENTIMENT_BATCH_SIZE: 25), `service_managers/sentiment_manager.js`
- Cause: Single batch size doesn't adapt to actual API quota or latency
- Impact: May under-utilize API (smaller batches = more round-trips) or hit rate limits (larger batches = fewer tokens available)
- Improvement path: Implement adaptive batch sizing based on API quotas, error rates, and response times.

**Transcript Analysis Fetched but Not Parallelized:**
- Problem: Transcript fetch happens AFTER comment analysis completes (line 193), marked non-blocking but sequential in code flow
- Files: `index.js` (lines 192-208)
- Cause: Video metadata and comments ready before transcript, but transcript fetch is in try-catch after analysis
- Impact: If transcript available, adds latency to video analysis response unnecessarily
- Improvement path: Fetch transcript in parallel with sentiment analysis using Promise.all(), return in background task or separate endpoint.

**Leaderboard Emotion Query Uses String Interpolation:**
- Problem: Even though emotion is validated, using string concatenation in raw query requires full table scan
- Files: `db/index.js` (lines 280-290)
- Cause: JSON query operator requires key to be bound at query time, not data time
- Impact: Index on emotionScores not optimizable; queries slower than necessary
- Improvement path: Normalize emotion scores into separate columns or use jsonb_each_text with derived table.

## Fragile Areas

**Comment Merging Logic (Index-Based Matching):**
- Files: `index.js` (lines 243-254)
- Why fragile: `mergeResults()` assumes sentiment results array index exactly matches comment array index. If filtering happens between fetch and analysis, or if batching reorders results, mapping breaks.
- Safe modification: Add comment ID to sentiment results, match by ID not index. Add assertions to verify array lengths match before merging.
- Test coverage: No unit tests for mergeResults; sentiment batch results not validated for order.

**Environment Variable Validation (Incomplete):**
- Files: `api/config/validateEnv.js` (lines 6-40)
- Why fragile: Database credentials validation only checks format, not connectivity. Missing Gemini keys is warned but doesn't always fail in development.
- Safe modification: Add actual connection test in startup (ping DB, make test API call), fail startup if keys missing in production
- Test coverage: No tests for validation logic; warnings don't appear in CI logs.

**Multiple Gemini Key Rotation (Shared State Without Locking):**
- Files: `api/config/apiKeys.js` (lines 22-35)
- Why fragile: Usage tracking map is in-memory and non-persistent. Server restart resets usage counts. Multiple server instances don't share state.
- Safe modification: Persist usage tracking to DB (per-key usage table with daily reset), implement distributed locking for key rotation across instances.
- Test coverage: No tests for key rotation under load or quota exhaustion.

**Credit Deduction Middleware (Async but Not Fully Captured):**
- Files: `api/middleware/credits.js`
- Why fragile: Credit deduction happens in middleware, but if request fails after deduction, credit isn't refunded. No transaction wrapping.
- Safe modification: Defer credit deduction until route handler completes successfully. Use database transaction to bind analysis + deduction atomically.
- Test coverage: No tests for error scenarios (failed analysis, network timeout).

## Scaling Limits

**Single PostgreSQL Database (No Replication/Sharding):**
- Current capacity: Prisma connection pool default (~10 connections), single database instance
- Limit: Under heavy concurrent load (>50 simultaneous analyses), connection pool exhaustion and query queuing
- Scaling path: Add read replicas for leaderboard/read queries, implement connection pooling (PgBouncer), shard by video_id if needed (separate DB per channel).

**API Key Usage Tracking In-Memory:**
- Current capacity: All key usage tracked in memory, resets on server restart
- Limit: Can't track usage across server restarts or multiple instances reliably; no audit trail
- Scaling path: Move usage_logs to database, add indexes on (api_key_id, date), implement TTL for old logs.

**Gemini API 1500 requests/day Limit (Single Key):**
- Current capacity: 1500 requests/day per key, configurable
- Limit: Free tier insufficient for production with multiple concurrent users
- Scaling path: Implement credit-based consumption (comments analyzed = credits used), require paid plan for >100 videos/day, support multiple Gemini API keys (already done with rotation).

**Static File Serving Not Optimized:**
- Current capacity: Express serves public/ files directly without caching headers or compression
- Limit: Large images (thumbnails, share images) sent uncompressed on each request
- Scaling path: Add gzip compression middleware, set cache-control headers, move to CDN (S3 + CloudFront).

## Dependencies at Risk

**Next.js 15 (Latest, Rapid Changes):**
- Risk: Latest major version may introduce breaking changes in minor versions; not widely tested in production yet
- Files: `frontend/package.json` (line 14)
- Impact: React 19 integration, new features may have bugs, fewer community fixes
- Migration plan: Stay on 15 but pin minor version (15.1.0), monitor release notes, test thoroughly before upgrading minors.

**YouTube Data Extraction Libraries (API Terms Risk):**
- Risk: youtube-transcript, youtubei.js scrape YouTube without official API; YouTube could block requests or change DOM
- Files: `package.json` (lines 36-40), `services/scrapers/`
- Impact: Core functionality breaks if YouTube blocks scraping; no guarantee of service availability
- Migration plan: Implement fallback to YouTube Data API with API key (already imported), add graceful degradation when scrapers fail.

**Gemini API Free Tier Quota Constraints:**
- Risk: Relying on free tier (1500 req/day per key) insufficient for scaling
- Files: `api/config/apiKeys.js`, multiple sentiment analysis files
- Impact: Service degrades or rejects requests at quota limit; no built-in fallback to OpenAI API
- Migration plan: Implement OpenAI as fallback sentiment provider, use OpenAI API client (huggingface import exists but unused).

## Missing Critical Features

**No Automated Backup/Recovery Mechanism:**
- Problem: Database backups not configured; no documented recovery procedure
- Impact: Data loss if PostgreSQL instance fails; no point-in-time recovery
- Required for: Production launch

**No Request Validation Schema Enforcement:**
- Problem: Input validation exists for payments but missing for analyze endpoint (just string check for URL)
- Impact: Malformed requests may cause unhandled errors or unexpected behavior
- Example: analyze endpoint checks URL format manually instead of using Zod validation schema like other routes

**No Monitoring/Alerting System:**
- Problem: No integration with error tracking (Sentry), no alerts for API failures, no metrics dashboard
- Impact: Issues in production won't be discovered until customer reports
- Required for: Production launch

## Test Coverage Gaps

**Backend API Routes (0% Coverage):**
- What's not tested: analyze endpoint, payment routes, auth routes, admin routes, all middleware
- Files: `api/routes/*.js`, `api/middleware/*.js`
- Risk: Regression bugs not caught; auth bypass or rate limiting bypass possible
- Priority: High—critical path for user interactions

**Core Analysis Logic (0% Coverage):**
- What's not tested: YouTubeCommentAnalyzer.analyze(), mergeResults(), calculateEmotionScores()
- Files: `index.js`
- Risk: Comment merging, emotion scoring bugs not detected; regression on data corruption
- Priority: High—affects output correctness

**Database Query Correctness (No Tests):**
- What's not tested: Leaderboard queries, emotion filtering, pagination
- Files: `db/index.js`
- Risk: SQL injection (even with validation) or query logic errors in leaderboard
- Priority: High—user-facing feature

**Error Handling Edge Cases (No Tests):**
- What's not tested: Network failures, API quota exhaustion, malformed API responses, database unavailability
- Files: All API route handlers
- Risk: Error responses may leak sensitive info or crash unhandled
- Priority: Medium—production stability

**Credit System (No Tests):**
- What's not tested: Credit deduction correctness, transaction recording, free tier reset, balance accuracy
- Files: `services/credits/creditService.js`, `api/middleware/credits.js`
- Risk: Credits can be lost, duplicated, or misreported; revenue impact
- Priority: High—financial correctness

---

*Concerns audit: 2026-02-21*
