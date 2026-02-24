# Risk Register: YouTube Comment Analyzer

**Date:** 2026-02-23
**Scope:** Production deployment risks only. API/pricing risks covered in Phase 16.

## TL;DR

Seven production risks identified. Three are high-severity/high-likelihood and will break the app on day one if not addressed: cookie auth fails on split domains (RISK-01), InnerTube scraping is blocked from datacenter IPs (RISK-02), and long-running analysis needs an async pattern (RISK-06). All seven risks have documented mitigations -- none require architectural changes, just configuration fixes and a YouTube Data API migration.

---

## Risk Cards

### RISK-01: Cookie Auth Cross-Origin Failure

- **Severity:** High | **Likelihood:** High
- **Description:** `sameSite: 'strict'` and `__Host-` prefix on auth/CSRF cookies break silently when frontend (Vercel) and backend (Render) are on different origins. Browsers refuse to send the cookies cross-origin.
- **Root Cause:** Cookie settings were designed for same-origin local development. Split-domain deployment changes the origin model.
- **Impact:** Users cannot log in or maintain sessions. Auth appears broken with no API-side errors.
- **Mitigation Plan:**
  - Use Next.js rewrites to proxy `/api/*` requests to Express backend (same-origin pattern)
  - OR change `sameSite` to `'none'` + `secure: true` + explicit `domain` attribute
  - Drop `__Host-` prefix on CSRF cookie (incompatible with any cross-origin/subdomain setup)
  - Verify cookies are sent in browser DevTools Network tab after deployment
- **Affected Decisions:** Frontend (Vercel) and Backend (Render) deployment, CORS configuration

### RISK-02: InnerTube API Datacenter Blocking

- **Severity:** High | **Likelihood:** High
- **Description:** YouTube blocks datacenter IPs from accessing InnerTube (the private API used for comment scraping). The current codebase relies entirely on InnerTube via `youtubei.js`. Works locally, fails from any hosting provider.
- **Root Cause:** YouTube anti-bot systems fingerprint requests by IP ASN and block non-residential IP ranges. This is not a rate limit -- entire datacenter ranges are blocklisted.
- **Impact:** Comment fetching (the core feature) fails silently or returns empty results after deployment.
- **Mitigation Plan:**
  - Migrate to YouTube Data API v3 `commentThreads.list` (1 unit/call, 10,000 units/day free)
  - Keep InnerTube as local-dev fallback only
  - Cache analyzed videos in PostgreSQL to reduce API calls
  - Budget ~66 full video analyses/day on free quota (50 comments each)
- **Affected Decisions:** Backend deployment (any datacenter platform triggers this), YouTube API quota budgeting

### RISK-03: Gemini Quota Misconfiguration

- **Severity:** Med | **Likelihood:** High
- **Description:** Codebase sets `dailyLimit: 1500` in `ApiKeyManager` but actual Gemini 2.5 Flash free tier is 250 RPD (as of Dec 2025). Some accounts report 20-50 RPD. Key rotation and quota-exhausted warnings never trigger because the configured limit is 6x too high.
- **Root Cause:** Configuration written when Gemini free tier was 1,500 RPD. Google slashed limits in December 2025.
- **Impact:** Emotion analysis fails with raw Gemini 429 errors after ~33 analyses/day (assuming ~7.5 Gemini calls per analysis). No graceful degradation.
- **Mitigation Plan:**
  - Update `GEMINI_DAILY_LIMIT` to 250 (or set via environment variable)
  - Add actual-error-based key exhaustion tracking (mark key exhausted on Gemini 429, regardless of counter)
  - Implement request batching to maximize analyses per RPD
  - Add quota monitoring with graceful "quota exhausted, try tomorrow" messaging
- **Affected Decisions:** Cost ceiling analysis, async job queue design, rate limit configuration

### RISK-04: In-Memory State Loss on Restart

- **Severity:** Med | **Likelihood:** High
- **Description:** Rate limit Maps, `express-rate-limit` MemoryStore, `setInterval` cleanup jobs, and `ApiKeyManager.usage` all live in Node.js process memory. Everything resets on Render cold start (after 15-min idle), deploy, or crash.
- **Root Cause:** In-memory state was acceptable for persistent local dev. Free-tier hosting is a sleeping/restarting instance, not a persistent one.
- **Impact:** Rate limiting resets on every restart, allowing burst abuse. Gemini usage tracking becomes inaccurate. Cleanup jobs for expired tokens never run.
- **Mitigation Plan:**
  - Move rate limit counters to PostgreSQL (Neon) using `rate-limit-postgresql` or a simple counters table
  - Store Gemini key usage in a database column instead of in-memory Map
  - Replace `setInterval` cleanup with on-request probabilistic cleanup or external cron
  - OR accept degraded rate limiting for launch and address in v1.3
- **Affected Decisions:** Database (Neon) sizing, backend restart behavior, auth endpoint security

### RISK-05: Database Provider Viability

- **Severity:** Low | **Likelihood:** Low
- **Description:** Wrong database provider choice causes data loss or service interruption. Render PostgreSQL expires and locks out after 30 days. Supabase pauses projects after 7 days idle.
- **Root Cause:** Free PostgreSQL providers have crippling restrictions. Only Neon offers a permanent, never-expiring free tier.
- **Impact:** Complete application failure (Render) or multi-minute resume delays (Supabase) if wrong provider is chosen.
- **Mitigation Plan:**
  - Use Neon free tier: 0.5 GB storage, 100 CU-hrs/month, never expires, sub-second cold start
  - Use Neon's built-in connection pooler (pgBouncer) for serverless-friendly connections
  - Set `?connection_limit=5` in connection string to avoid overwhelming free tier
  - Migration path: Neon Free -> Neon Launch ($5/month) at ~1K MAU
- **Affected Decisions:** Database selection, job queue choice (pg-boss uses same DB), connection pooling strategy

### RISK-06: Long-Running Analysis Needs Async Pattern

- **Severity:** High | **Likelihood:** High
- **Description:** The analysis pipeline (YouTube API + Gemini + DB writes) takes 15-60 seconds. Users should not wait synchronously for this -- it is a UX problem regardless of platform timeout limits. Vercel Hobby has 60s timeout (300s with Fluid Compute), but even 15s of waiting is unacceptable UX.
- **Root Cause:** Multi-step pipeline with external API calls (YouTube, Gemini) is inherently slow. No amount of optimization makes it sub-second.
- **Impact:** Users see a loading spinner for 15-60+ seconds, or get timeout errors. Retries waste Gemini quota. Phantom analyses may complete in background but results are never returned.
- **Mitigation Plan:**
  - Implement async job queue + polling pattern: submit job -> get job ID -> poll for results
  - Use pg-boss ($0, runs on existing Neon PostgreSQL) as primary job queue
  - BullMQ + Upstash Redis ($0 free tier, 500K commands/month) as backup if pg-boss + Neon auto-suspend causes issues
  - Frontend polls status endpoint every 2-3 seconds with progress feedback
- **Affected Decisions:** Backend architecture, job queue infrastructure, frontend polling implementation, cost model

### RISK-07: Free-Tier Cost Ceiling

- **Severity:** Med | **Likelihood:** Med
- **Description:** Free tiers break at different user thresholds per platform. Render 512 MB RAM is the practical bottleneck (~500-1K concurrent connections before OOM). Vercel 150K function invocations limits to ~15K MAU. Neon 100 CU-hrs/month constrains database compute at scale.
- **Root Cause:** Free tiers have hard limits that do not scale. Each vendor's limit triggers at a different usage level.
- **Impact:** Service degrades or becomes unavailable at ~5K MAU without paid tier upgrades costing $25+/month.
- **Mitigation Plan:**
  - Model cost breakpoints at 100, 1K, and 10K MAU
  - Identify "danger zone" at ~5K MAU where Render Standard ($25/month) becomes necessary
  - Document migration path per component: Render Free -> Starter ($7) -> Standard ($25), Neon Free -> Launch ($5-19), Vercel Hobby -> Pro ($20)
  - Defer pricing strategy to Phase 16 (revenue must offset infrastructure costs)
- **Affected Decisions:** All platform selections, pricing strategy (Phase 16), migration planning

---

## Next Steps

- **Phase 14:** RISK-06 async pattern constrains sync vs async endpoint design. Every long-running endpoint must use the job queue + polling pattern, not synchronous responses.
- **Phase 15:** RISK-03 Gemini quota limits directly affect rate limit design. Per-tier rate limits must account for 250 RPD across all users, not per-user.
- **Phase 16:** RISK-07 cost ceiling analysis informs pricing sustainability. Free tier must be limited enough that infrastructure costs stay at $0 until revenue exists.
- **v1.3 Implementation:** Each mitigation plan above becomes an implementation task. RISK-01, RISK-02, and RISK-06 are deploy-blockers that must be resolved before any production launch.

---

*Risk Register for: YouTube Comment Analyzer v1.2*
*Created: 2026-02-23*
