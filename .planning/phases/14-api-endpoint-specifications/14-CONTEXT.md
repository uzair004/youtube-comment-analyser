# Phase 14: API Endpoint Specifications - Context

**Gathered:** 2026-02-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Define the 6 product endpoints the API will offer, each with HTTP method, URL path, request/response schemas, credit costs, and async/sync behavior. This is a documentation-only phase — no code, only specifications ready to implement in a future milestone.

The 6 endpoints are:
1. Comment Fetch
2. Emotion Analysis
3. Transcript + Insights (merged)
4. Multi-Video Compare
5. Emotion Leaderboard
6. Full Analysis Bundle

</domain>

<decisions>
## Implementation Decisions

### Endpoint Lineup & Granularity
- **6 endpoints total:** Both individual endpoints AND a convenience full-analysis bundle
- Transcript extraction and transcript insights are **merged into one endpoint** (not separate)
- The lineup: (1) Comment Fetch, (2) Emotion Analysis, (3) Transcript+Insights, (4) Compare, (5) Leaderboard, (6) Full Analysis Bundle
- **No batching** — one video per call across all endpoints
- **Video identification:** Accept both full YouTube URLs and bare 11-character video IDs; API handles parsing

### Comment Fetch Endpoint
- Returns **comments only** (no video metadata — that's a deferred separate endpoint)
- Supports **configurable limit** parameter (e.g., ?limit=50, default 200, max 200)
- Supports **cursor-based pagination** for fetching beyond 200 comments
- Synchronous endpoint

### Emotion Analysis Endpoint
- Input is **video_id** (not raw comment array) — endpoint handles comment fetching internally
- Response includes **both** aggregated emotion scores (distribution percentages + dominant emotion) AND per-comment breakdowns (emotion + certainty per comment)
- Emotion set is an **open-ended enum** — current 10 emotions (JOY, SADNESS, ANGER, FEAR, LOVE, FUNNY, INSPIRING, EDUCATIONAL, INFORMATIVE, NEUTRAL) documented, but spec notes new emotions may be added; developers should handle unknown values gracefully
- Async endpoint (job-based)

### Transcript + Insights Endpoint
- Single endpoint that returns transcript AND AI-generated insights together
- If video has **no transcript available**: return partial response with `transcript_available: false`, `transcript: null` — no credits charged for the insights portion
- Async endpoint (job-based)

### Compare Endpoint
- **Requires both videos to be pre-analyzed** — returns error if either isn't analyzed yet (no auto-analysis)
- Compare response format: **Claude's discretion** (structured comparison with diffs, or raw side-by-side)
- Synchronous endpoint

### Leaderboard Endpoint
- **Single endpoint with query parameters** (not multiple sub-endpoints) — e.g., `?emotion=JOY&sort=recent&limit=10`
- Synchronous endpoint

### Full Analysis Bundle Endpoint
- **Always runs all analyses** — no pick-and-choose flags
- Returns **one big response** when complete (not streaming/partial)
- **Reuses cached sub-results** — if comments were already fetched, skips re-fetching and only runs missing analyses
- Bundle reports per-sub-analysis success/failure: **partial success allowed** (e.g., comments succeeded but transcript failed)
- Async endpoint (job-based)

### Caching Behavior (all endpoints)
- **Cache by default** — return cached result if available (free, instant)
- Developer can pass `force_refresh=true` to re-analyze fresh (costs credits)
- Cached responses include **`analyzed_at` timestamp and `cached: true/false` flag** so developers know data freshness and whether credits were charged

### Async Job Pattern
- **Heavy endpoints are async** (emotion analysis, transcript+insights, full analysis): POST returns `{ job_id, status: "processing" }`
- **Light endpoints are sync** (comment fetch, leaderboard, compare): direct response
- **Job polling:** GET /jobs/{id} — status-only (pending/processing/completed/failed), no progress percentage or step descriptions
- **Job results embedded** directly in the polling response when completed (not a separate URL)
- **Job TTL:** Results available for **24 hours** after completion
- **No cancellation** — once submitted, job runs to completion
- **Concurrency limit** — max concurrent active jobs per API key (exact number TBD)
- **Job deduplication** — if identical job is already running, return existing job_id (no double-charging)
- **Job timeout** — auto-fail after max execution time (exact duration TBD by research)
- **Quick validation on submit** — POST validates video ID exists and is accessible before accepting job; catches obvious errors immediately
- **Consistent async pattern for cached results** — even if cached, return job_id that instantly resolves to "completed" (no mixed sync/async behavior)
- **Recommended polling interval** documented in spec (e.g., 2-5 seconds)
- **Spec is infrastructure-agnostic** — no references to pg-boss or internal queue implementation

### Credit Cost Model
- **Scaled by input** — not flat per call
  - Comment-based endpoints: scaled by comment count
  - Transcript endpoints: scaled by video duration (minutes)
- **Placeholder credit costs** included in spec with scaling formulas; exact numbers finalized in Phase 16
- **Free endpoints:** Leaderboard, Compare, Job Status Polling
- **Paid endpoints:** Comment Fetch (scaled by comment count), Emotion Analysis (scaled by comment count), Transcript+Insights (scaled by duration), Full Analysis Bundle
- **Full analysis bundle costs sum of parts** — no bundle discount
- **Bundle always charges full cost** regardless of cached sub-parts (simpler billing)
- **Cache hits are free** on individual endpoints (when `force_refresh=false`)
- **Credit balance check:** simplified model — check minimum credits required before accepting job, charge actual cost on completion; no reservation/refund complexity; prevent abuse by rejecting if balance too low
- **Insufficient credits:** reject with clear error (402-style) showing credits_needed vs credits_available — no negative balances, no overage
- **Credit visibility:** every response body includes `{ credits_used, credits_remaining }`
- **No tiered response depth** — every paid call returns the full response; tiers only affect credit allowance, not content
- **No cost estimation endpoint** — developers calculate from documented formulas

</decisions>

<specifics>
## Specific Ideas

- User wants a separate video/channel details endpoint (deferred — see below)
- "Simplify the advanced reserved upfront payment. Just add some check for min creds for the tasks that is requested. Avoid this refund complexity. Also make sure user can't abuse." — billing should be simple, not over-engineered
- Comment fetch should cost credits despite not using AI (scraping still uses server resources)

</specifics>

<deferred>
## Deferred Ideas

- **Video/Channel Details Endpoint** — user wants a separate endpoint for video metadata (title, channel, thumbnail, view count) instead of bundling with comment fetch. Not in API-01 through API-06 requirements; add to backlog for a future phase.

</deferred>

---

*Phase: 14-api-endpoint-specifications*
*Context gathered: 2026-02-24*
