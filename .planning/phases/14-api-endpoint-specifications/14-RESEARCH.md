# Phase 14: API Endpoint Specifications - Research

**Researched:** 2026-02-25
**Domain:** REST API specification design (documentation-only -- no code)
**Confidence:** HIGH

## Summary

This phase produces a specification document defining 6 product API endpoints with complete request/response schemas, credit costs, and sync/async behavior. The output is a decision document, not code. The specification must align with the existing codebase's conventions (camelCase field names, `{ success, data, meta }` response envelope, Zod validation patterns) and the deployment constraints from Phase 13 (Vercel 60s/300s timeouts, pg-boss async queue, Render backend).

The user has made extensive decisions in CONTEXT.md covering all 6 endpoints, the async job pattern, caching behavior, and credit cost model. Research focuses on validating these decisions against the existing codebase, identifying standard API specification patterns, and ensuring the spec document is implementation-ready.

**Primary recommendation:** Write a single API specification document using the existing codebase's response format conventions, with each endpoint fully defined including HTTP method, URL path, request parameters, response schema with example payloads, credit cost with scaling formula, and sync/async classification.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **6 endpoints total:** (1) Comment Fetch, (2) Emotion Analysis, (3) Transcript+Insights, (4) Compare, (5) Leaderboard, (6) Full Analysis Bundle
- **No batching** -- one video per call across all endpoints
- **Video identification:** Accept both full YouTube URLs and bare 11-character video IDs; API handles parsing
- **Comment Fetch:** Returns comments only (no video metadata), configurable limit (default 200, max 200), cursor-based pagination, synchronous
- **Emotion Analysis:** Input is video_id (endpoint handles comment fetching internally), response includes both aggregated scores AND per-comment breakdowns, open-ended emotion enum (10 current + handle unknowns), async (job-based)
- **Transcript+Insights:** Single endpoint returning transcript AND insights, partial response if no transcript (`transcript_available: false`), no credits charged for insights portion when no transcript, async (job-based)
- **Compare:** Requires both videos to be pre-analyzed (no auto-analysis), synchronous
- **Leaderboard:** Single endpoint with query parameters (`?emotion=JOY&sort=recent&limit=10`), synchronous
- **Full Analysis Bundle:** Always runs all analyses, returns one big response, reuses cached sub-results, partial success allowed, async (job-based)
- **Caching:** Cache by default, `force_refresh=true` to re-analyze, responses include `analyzed_at` timestamp and `cached: true/false` flag
- **Async pattern:** POST returns `{ job_id, status: "processing" }`, polling via GET /jobs/{id}, status-only (pending/processing/completed/failed), results embedded in polling response when completed, 24-hour TTL, no cancellation, concurrency limit per API key, job deduplication, quick validation on submit, cached results return instantly-completed job_id, recommended polling interval 2-5 seconds, infrastructure-agnostic spec
- **Credit model:** Scaled by input (comment count or video duration), placeholder costs (finalized Phase 16), free endpoints (Leaderboard, Compare, Job Status), paid endpoints (Comment Fetch, Emotion Analysis, Transcript+Insights, Full Analysis Bundle), bundle costs sum of parts (no discount), bundle always charges full cost regardless of cached sub-parts, cache hits free on individual endpoints, simplified credit check (minimum credits before accepting, charge on completion), insufficient credits returns 402-style error, every response includes `{ credits_used, credits_remaining }`, no tiered response depth, no cost estimation endpoint

### Claude's Discretion
- Compare response format (structured comparison with diffs, or raw side-by-side)
- Job timeout duration (exact duration TBD by research)
- Concurrency limit per API key (exact number TBD)

### Deferred Ideas (OUT OF SCOPE)
- **Video/Channel Details Endpoint** -- user wants this but not in API-01 through API-06 requirements; add to backlog for a future phase
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| API-01 | Comment fetching endpoint defined with request/response schema and credit cost | Endpoint #1 spec: POST /api/v1/comments with video_id, limit, cursor params; response with comments array, pagination cursor, credit fields; scaled cost by comment count |
| API-02 | Emotion analysis endpoint defined with request/response schema and credit cost | Endpoint #2 spec: POST /api/v1/emotions/analyze (async); response includes aggregated emotion distribution + per-comment breakdowns; scaled cost by comment count |
| API-03 | Transcript extraction endpoint defined with request/response schema and credit cost | Merged with API-04 into Endpoint #3: POST /api/v1/transcripts/analyze (async); returns transcript + insights together; scaled cost by video duration |
| API-04 | Transcript insights endpoint defined with request/response schema and credit cost | Merged with API-03 -- single Transcript+Insights endpoint per user decision |
| API-05 | Multi-video comparison endpoint defined with request/response schema and credit cost | Endpoint #4 spec: GET /api/v1/compare with video_ids param; requires pre-analyzed videos; free endpoint (sync) |
| API-06 | Emotion leaderboard endpoint defined with request/response schema and credit cost | Endpoint #5 spec: GET /api/v1/leaderboard with emotion, sort, limit params; free endpoint (sync) |
</phase_requirements>

## Standard Stack

This is a documentation-only phase. No libraries are installed. The "stack" is the specification format and conventions.

### Core
| Tool | Purpose | Why Standard |
|------|---------|--------------|
| Markdown specification document | Human-readable API spec format | Matches project's documentation-only v1.2 milestone; consumed by implementers in v1.3 |
| Existing response envelope | `{ success, data, meta }` pattern | Already established in `api/utils/response.js`; all existing endpoints follow this |
| Zod schemas (reference) | Validation contract documentation | Existing `api/middleware/validate.js` uses Zod; spec schemas map 1:1 to future Zod implementations |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Markdown spec | OpenAPI 3.1 YAML | OpenAPI is machine-parseable but overkill for a documentation phase; IMPL-07 (future) generates OpenAPI from implementation |
| Inline examples | Postman collection | Postman is interactive but adds tool dependency; markdown examples are sufficient for planning |

## Architecture Patterns

### Pattern 1: Consistent Response Envelope
**What:** Every endpoint wraps responses in `{ success: boolean, data: object, meta?: object }` for success and `{ success: false, error: { code: string, message: string } }` for errors.
**When to use:** All endpoints, always.
**Source:** Existing `api/utils/response.js` -- already established project convention.

```json
// Success response
{
  "success": true,
  "data": { ... },
  "meta": {
    "credits_used": 5,
    "credits_remaining": 95,
    "cached": false,
    "analyzed_at": "2026-02-25T10:30:00Z"
  }
}

// Error response
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_CREDITS",
    "message": "Not enough credits. Required: 10, available: 3",
    "details": {
      "credits_needed": 10,
      "credits_available": 3
    }
  },
  "request_id": "a1b2c3d4e5f6"
}
```

### Pattern 2: Async Job Pattern (HTTP 202 Accepted)
**What:** Heavy endpoints return HTTP 202 with a job_id. Client polls GET /api/v1/jobs/{id} for status. Results are embedded in the polling response when completed.
**When to use:** Emotion Analysis, Transcript+Insights, Full Analysis Bundle.
**Source:** [Microsoft Async Request-Reply pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply), [REST API Design for Long-Running Tasks](https://restfulapi.net/rest-api-design-for-long-running-tasks/).

```json
// POST /api/v1/emotions/analyze -> 202 Accepted
{
  "success": true,
  "data": {
    "job_id": "job_abc123def456",
    "status": "processing",
    "created_at": "2026-02-25T10:30:00Z",
    "poll_url": "/api/v1/jobs/job_abc123def456",
    "estimated_wait_seconds": 15
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "retry_after_seconds": 3
  }
}

// GET /api/v1/jobs/{id} -> 200 OK (completed)
{
  "success": true,
  "data": {
    "job_id": "job_abc123def456",
    "status": "completed",
    "created_at": "2026-02-25T10:30:00Z",
    "completed_at": "2026-02-25T10:30:18Z",
    "result": { ... }
  },
  "meta": {
    "credits_used": 10,
    "credits_remaining": 85
  }
}
```

### Pattern 3: camelCase Field Naming
**What:** All JSON response fields use camelCase. URL paths use kebab-case. Query parameters use snake_case.
**When to use:** All endpoints.
**Source:** Existing codebase convention -- every route in `api/routes/` returns camelCase fields (e.g., `youtubeId`, `totalComments`, `analyzedAt`, `dominantEmotion`, `emotionScores`).

**Important note on field naming consistency:** The existing codebase uses camelCase in JSON response bodies, matching JavaScript/Node.js convention. The Prisma schema uses camelCase in the application layer with `@map()` for snake_case database columns. The spec MUST continue this convention for backward compatibility.

However, the CONTEXT.md decisions reference some fields with snake_case (e.g., `force_refresh`, `transcript_available`, `analyzed_at`, `job_id`, `credits_used`, `credits_remaining`). The planner must decide: either convert these to camelCase (`forceRefresh`, `transcriptAvailable`, `analyzedAt`, `jobId`, `creditsUsed`, `creditsRemaining`) to match existing codebase convention, or adopt snake_case for the new public API. **Recommendation:** Use **snake_case** for the new public API specification. Reason: the API is being designed as a developer-facing product consumed by multiple languages (Python, Ruby, Go clients), not just JavaScript. snake_case is the industry standard for public APIs (Stripe, GitHub, Twilio all use snake_case). The existing internal routes can maintain camelCase for backward compatibility, while the new v1 product API uses snake_case. This is a decision point the planner needs to surface.

### Pattern 4: Video ID Resolution
**What:** All endpoints accepting a video reference accept both full YouTube URLs and bare 11-character video IDs. The API parses and normalizes internally.
**When to use:** All video-referencing endpoints.
**Source:** Existing `extractVideoId()` function in `api/routes/analyze.js` and `youtubeIdSchema` in `api/middleware/validate.js`.

```
Valid inputs:
- "dQw4w9WgXcQ" (bare 11-char ID)
- "https://www.youtube.com/watch?v=dQw4w9WgXcQ" (full URL)
- "https://youtu.be/dQw4w9WgXcQ" (short URL)
- "https://www.youtube.com/embed/dQw4w9WgXcQ" (embed URL)
```

### Anti-Patterns to Avoid
- **Mixed sync/async per endpoint:** An endpoint must be always sync or always async. User decision says even cached results for async endpoints return a job_id that instantly resolves. Do NOT return a direct response for cache hits on async endpoints.
- **Flat credit costs:** User decision specifies scaled costs (by comment count or duration). Do NOT use flat per-call costs.
- **Auto-analysis on compare:** Compare endpoint MUST require pre-analyzed videos. Do NOT trigger analysis automatically if a video is missing analysis.
- **Nested resource URLs for jobs:** Use flat `/api/v1/jobs/{id}` not `/api/v1/emotions/analyze/jobs/{id}`. Jobs are a cross-cutting concern, not per-endpoint.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| API specification format | Custom schema format | Markdown tables with JSON examples | Existing project convention; OpenAPI generation deferred to IMPL-07 |
| Credit cost formulas | Ad-hoc numbers | Placeholder formulas with variables | Phase 16 finalizes exact costs; spec documents the formula structure |
| Job ID generation | Sequential integers | Prefixed UUIDs (e.g., `job_abc123`) | Prefixed IDs are self-describing, non-guessable, and standard in modern APIs (Stripe pattern) |
| Error codes | Freeform strings | Enumerated error code table | Existing `ERROR_CODES` in `api/middleware/errorHandler.js` provides the base |

**Key insight:** This is a specification document, not code. The "don't hand-roll" principle here means: don't invent novel patterns when the codebase already has established conventions. Map spec decisions to existing code patterns wherever possible.

## Common Pitfalls

### Pitfall 1: Inconsistent Field Naming Between Spec and Codebase
**What goes wrong:** Spec uses different field names than the existing codebase, causing confusion during implementation.
**Why it happens:** New spec designed in isolation without checking existing response shapes.
**How to avoid:** Cross-reference every field name against `api/routes/videos.js`, `api/routes/leaderboard.js`, `api/routes/transcriptInsights.js`, and `prisma/schema.prisma`. Document any intentional deviations explicitly.
**Warning signs:** Field names appear in spec that don't match any Prisma model field or existing route response.

### Pitfall 2: Ambiguous Async vs Sync Classification
**What goes wrong:** Implementers unsure whether an endpoint is sync or async because the spec doesn't make it crystal clear.
**Why it happens:** Spec describes the behavior narratively instead of with explicit labels.
**How to avoid:** Every endpoint gets a prominent "Behavior: SYNC" or "Behavior: ASYNC (job-based)" label. Async endpoints document the full lifecycle (submit -> poll -> result).
**Warning signs:** Reading the spec for a single endpoint requires jumping to multiple sections to understand its behavior.

### Pitfall 3: Credit Cost Formulas Without Bounds
**What goes wrong:** A video with 10,000 comments could theoretically cost enormous credits, or a 4-hour podcast transcript costs disproportionately.
**Why it happens:** Formula defined without min/max bounds.
**How to avoid:** Every scaling formula must have a documented minimum cost (floor) and maximum cost (ceiling). The user's max 200 comments per fetch naturally bounds comment-based costs. Transcript duration should have an upper bound too.
**Warning signs:** No `max_cost` or `min_cost` fields in credit cost tables.

### Pitfall 4: Missing Error Scenarios Per Endpoint
**What goes wrong:** Spec documents the happy path but omits endpoint-specific error cases (e.g., "video not found", "video has no transcript", "compare requires both videos analyzed").
**Why it happens:** Error handling feels like implementation detail, gets skipped in spec.
**How to avoid:** Each endpoint must list its specific error codes and HTTP status codes. Reference the existing `ERROR_CODES` enum from `api/middleware/errorHandler.js`.
**Warning signs:** Endpoint spec only shows success response examples, no error examples.

### Pitfall 5: Job TTL and Deduplication Edge Cases
**What goes wrong:** Spec says 24-hour TTL and job deduplication but doesn't define behavior at the edges: What happens when a deduplicated job's result expires? What if polling a completed-but-expired job?
**Why it happens:** Happy-path focus in spec writing.
**How to avoid:** Document explicitly: expired job returns 404 or 410 Gone; deduplication checks only active jobs (not expired ones); new submission after expiry creates a fresh job.
**Warning signs:** No mention of job expiry behavior in spec.

### Pitfall 6: Emotion Set Mismatch Between Spec and Codebase
**What goes wrong:** CONTEXT.md lists 10 emotions but codebase has 12 (including SURPRISE, QUESTIONS, SUGGESTIONS, SPAM). Spec documents wrong set.
**Why it happens:** User's CONTEXT.md listed emotions from memory, not from the codebase.
**How to avoid:** Use the canonical set from `constants/emotions.js`: JOY, LOVE, SURPRISE, SADNESS, ANGER, FEAR, FUNNY, EDUCATIONAL, INSPIRING, QUESTIONS, SUGGESTIONS, SPAM (12 total). User decision says "open-ended enum" so additional values are acceptable. Document current set plus the extensibility note.
**Warning signs:** Emotion list in spec doesn't match `EMOTION_ENUMS` in codebase.

## Code Examples

These are not implementation code -- they are specification examples showing the exact JSON shapes the spec document must define.

### Endpoint 1: Comment Fetch (Sync)
```json
// POST /api/v1/comments
// Request
{
  "video_id": "dQw4w9WgXcQ",
  "limit": 50,
  "cursor": null
}

// Response 200
{
  "success": true,
  "data": {
    "video_id": "dQw4w9WgXcQ",
    "comments": [
      {
        "id": "UgzKl2...",
        "text": "This video changed my life",
        "author_name": "John Doe",
        "like_count": 42,
        "reply_count": 3,
        "is_pinned": false,
        "is_member": false,
        "author_is_channel_owner": false,
        "published_at": "2025-12-01T08:30:00Z"
      }
    ],
    "total_comments": 1500,
    "returned_count": 50,
    "next_cursor": "eyJvZmZzZXQiOjUwfQ==",
    "has_more": true
  },
  "meta": {
    "credits_used": 3,
    "credits_remaining": 97,
    "cached": false,
    "fetched_at": "2026-02-25T10:30:00Z"
  }
}
```

### Endpoint 2: Emotion Analysis (Async)
```json
// POST /api/v1/emotions/analyze -> 202 Accepted
// Request
{
  "video_id": "dQw4w9WgXcQ",
  "force_refresh": false
}

// Response 202 (job submitted)
{
  "success": true,
  "data": {
    "job_id": "job_emo_abc123",
    "status": "processing",
    "created_at": "2026-02-25T10:30:00Z"
  },
  "meta": {
    "poll_url": "/api/v1/jobs/job_emo_abc123",
    "retry_after_seconds": 3
  }
}

// GET /api/v1/jobs/job_emo_abc123 -> 200 OK (completed)
{
  "success": true,
  "data": {
    "job_id": "job_emo_abc123",
    "status": "completed",
    "created_at": "2026-02-25T10:30:00Z",
    "completed_at": "2026-02-25T10:30:22Z",
    "expires_at": "2026-02-26T10:30:22Z",
    "result": {
      "video_id": "dQw4w9WgXcQ",
      "comment_count": 200,
      "aggregated": {
        "dominant_emotion": "JOY",
        "distribution": {
          "JOY": 0.35,
          "LOVE": 0.20,
          "FUNNY": 0.15,
          "EDUCATIONAL": 0.10,
          "SURPRISE": 0.08,
          "SADNESS": 0.05,
          "ANGER": 0.04,
          "INSPIRING": 0.02,
          "FEAR": 0.01,
          "QUESTIONS": 0.00,
          "SUGGESTIONS": 0.00,
          "SPAM": 0.00
        }
      },
      "comments": [
        {
          "id": "UgzKl2...",
          "text": "This video changed my life",
          "emotion": "JOY",
          "certainty": 0.92
        }
      ]
    }
  },
  "meta": {
    "credits_used": 10,
    "credits_remaining": 85,
    "cached": false,
    "analyzed_at": "2026-02-25T10:30:22Z"
  }
}
```

### Endpoint 3: Transcript + Insights (Async)
```json
// POST /api/v1/transcripts/analyze -> 202 Accepted
// Request
{
  "video_id": "dQw4w9WgXcQ",
  "force_refresh": false
}

// GET /api/v1/jobs/{id} -> 200 OK (completed, no transcript)
{
  "success": true,
  "data": {
    "job_id": "job_trx_abc123",
    "status": "completed",
    "result": {
      "video_id": "dQw4w9WgXcQ",
      "transcript_available": false,
      "transcript": null,
      "insights": null
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "cached": false
  }
}
```

### Endpoint 4: Compare (Sync)
```json
// GET /api/v1/compare?video_ids=dQw4w9WgXcQ,abc123def45
// Response 200
{
  "success": true,
  "data": {
    "videos": [
      {
        "video_id": "dQw4w9WgXcQ",
        "title": "Video A Title",
        "dominant_emotion": "JOY",
        "emotion_scores": { "JOY": 0.35, "LOVE": 0.20 },
        "comment_count": 200,
        "analyzed_at": "2026-02-25T10:30:00Z"
      },
      {
        "video_id": "abc123def45",
        "title": "Video B Title",
        "dominant_emotion": "ANGER",
        "emotion_scores": { "ANGER": 0.40, "SADNESS": 0.25 },
        "comment_count": 150,
        "analyzed_at": "2026-02-24T14:20:00Z"
      }
    ],
    "comparison": {
      "biggest_differences": [
        {
          "emotion": "JOY",
          "video_a": 0.35,
          "video_b": 0.05,
          "difference": 0.30,
          "higher_in": "video_a"
        }
      ],
      "sentiment_summary": {
        "video_a": { "positive": 0.72, "negative": 0.10, "neutral": 0.18 },
        "video_b": { "positive": 0.20, "negative": 0.68, "neutral": 0.12 }
      }
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95
  }
}
```

## Existing Codebase Conventions (Critical for Spec Alignment)

### Response Format
Source: `api/utils/response.js`
- Success: `{ success: true, data: {...}, meta?: {...} }`
- Error: `{ success: false, error: { code: string, message: string, details?: object } }`
- Paginated: `{ success: true, data: [...], meta: { pagination: { page, limit, total, hasMore } } }`

### Error Codes
Source: `api/middleware/errorHandler.js`
- `VALIDATION_ERROR` (400/422)
- `NOT_FOUND` (404)
- `RATE_LIMITED` (429)
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `INTERNAL_ERROR` (500)
- `SERVICE_UNAVAILABLE` (503)
- `BAD_REQUEST` (400)
- `CONFLICT` (409)

New error codes needed for the spec:
- `INSUFFICIENT_CREDITS` (402) -- credits too low to process request
- `VIDEO_NOT_ANALYZED` (400) -- compare requires pre-analyzed videos
- `JOB_NOT_FOUND` (404) -- job ID does not exist or has expired
- `JOB_EXPIRED` (410) -- job results have been cleaned up after 24h TTL
- `CONCURRENCY_LIMIT` (429) -- too many active jobs for this API key
- `VIDEO_NOT_ACCESSIBLE` (400) -- YouTube video is private, deleted, or inaccessible

### Credit Costs (Existing)
Source: `services/credits/creditService.js`
- VIDEO_ANALYSIS: 10 credits (flat)
- TRANSCRIPT_ANALYSIS: 5 credits (flat)
- CACHED_OPERATION: 0 credits
- READ_OPERATION: 0 credits

The new spec introduces scaled costs. These are placeholders for Phase 16 finalization.

### Emotion Taxonomy (Existing)
Source: `constants/emotions.js`
12 emotions total:
- Core (6): JOY, LOVE, SURPRISE, SADNESS, ANGER, FEAR
- YouTube-specific (6): FUNNY, EDUCATIONAL, INSPIRING, QUESTIONS, SUGGESTIONS, SPAM
- SPAM has `hidden: true` (excluded from leaderboard)

### Existing URL Patterns
Source: `api/server.js`
```
/api/v1/analyze          (POST - analyze video)
/api/v1/videos           (GET - list videos)
/api/v1/videos/:id       (GET - get video with comments)
/api/v1/videos/:id/emotions (GET - emotion summary)
/api/v1/videos/:id/transcript-insights (GET - cached insights)
/api/v1/videos/:id/transcript-insights/analyze (POST - trigger analysis)
/api/v1/leaderboard      (GET - all categories)
/api/v1/leaderboard/:emotion (GET - by emotion)
/api/v1/leaderboard/recent (GET - recent videos)
/api/v1/leaderboard/popular (GET - popular videos)
/api/v1/credits/balance  (GET - credit balance)
/api/v1/credits/costs    (GET - credit cost table)
```

## Research Findings for Discretion Areas

### Compare Response Format (Claude's Discretion)
**Recommendation: Structured comparison with computed diffs**
**Confidence:** HIGH

Rationale: The existing frontend compare page (`frontend/src/app/compare/page.tsx`) already computes differences client-side using `ComparisonDifference` and `Strength` interfaces. The API should do this server-side and return structured comparison data including:
1. Both videos' emotion scores side-by-side
2. Computed `biggest_differences` array sorted by magnitude
3. Sentiment summary (positive/negative/neutral aggregation) per video
4. Each video's dominant emotion and comment count

This is more useful than raw side-by-side data because it saves every API consumer from reimplementing the comparison logic. The frontend already has this pattern, so the API is just codifying it.

### Job Timeout Duration (Claude's Discretion)
**Recommendation: 5 minutes (300 seconds)**
**Confidence:** MEDIUM

Rationale:
- Vercel Hobby timeout is 60s (300s with Fluid Compute), but the backend runs on Render, not Vercel. Render has no function timeout -- it's a persistent Node.js process.
- The analysis pipeline involves: (1) YouTube Data API call to fetch comments (~2-5s), (2) Gemini API calls for emotion classification (~10-30s for 200 comments with batching), (3) Database writes (~1-2s).
- Normal completion: 15-60 seconds based on comment volume.
- Worst case: Gemini rate limiting causes retries. With 250 RPD and ~7.5 Gemini calls per analysis, a queue backlog could cause significant delays.
- 5 minutes (300s) gives ample buffer for retries while preventing zombie jobs from consuming resources indefinitely.
- The auto-fail-after-timeout ensures job queue cleanup even if a worker crashes.

### Concurrency Limit Per API Key (Claude's Discretion)
**Recommendation: 3 concurrent active jobs per API key**
**Confidence:** MEDIUM

Rationale:
- Gemini quota is 250 RPD globally (not per-user). Each analysis uses ~7.5 Gemini calls.
- At 250 RPD, max ~33 analyses/day across ALL users.
- 3 concurrent jobs per key prevents a single user from monopolizing the queue.
- Free tier users are unlikely to need more than 1-2 concurrent jobs.
- This can be adjusted per pricing tier in Phase 16 (e.g., free=1, paid=3, enterprise=10).

## Credit Cost Placeholder Formulas

These are specification placeholders. Phase 16 finalizes exact multipliers based on cost-to-serve analysis.

### Comment Fetch
```
cost = ceil(comment_count / 50) credits
- 1-50 comments: 1 credit
- 51-100 comments: 2 credits
- 101-150 comments: 3 credits
- 151-200 comments: 4 credits
- Floor: 1 credit (minimum)
- Ceiling: 4 credits (max 200 comments)
```
Justification: YouTube Data API costs 1 unit per commentThreads.list call (up to 100 results per page). 200 comments = 2-3 API calls. Server compute is minimal.

### Emotion Analysis
```
cost = ceil(comment_count / 25) credits
- 25 comments: 1 credit
- 50 comments: 2 credits
- 100 comments: 4 credits
- 200 comments: 8 credits
- Floor: 1 credit
- Ceiling: 8 credits (max 200 comments analyzed)
```
Justification: Each Gemini API call processes ~25 comments in a batch. 200 comments = ~8 Gemini calls. Gemini is the expensive resource (250 RPD limit).

### Transcript + Insights
```
cost = ceil(duration_minutes / 10) credits
- 0-10 min video: 1 credit
- 11-20 min video: 2 credits
- 21-30 min video: 3 credits
- 60 min video: 6 credits
- Floor: 1 credit
- Ceiling: 12 credits (cap at 120 min; longer videos same cost)
```
Justification: Transcript extraction is ~free (YouTube provides it). Insights generation via Gemini scales with transcript length -- longer transcripts = more tokens = more Gemini calls.

### Full Analysis Bundle
```
cost = comment_fetch_cost + emotion_analysis_cost + transcript_insights_cost
```
Sum of parts, no discount. Always charges full cost regardless of cached sub-parts (per user decision).

### Free Endpoints
- Leaderboard: 0 credits (read-only, database query)
- Compare: 0 credits (read-only, requires pre-analyzed data)
- Job Status Polling: 0 credits (infrastructure operation)

## Spec Document Structure Recommendation

The single plan (14-01) should produce a spec document with this structure:

```
1. Overview (API base URL, authentication, versioning)
2. Common Conventions
   - Response envelope format
   - Error response format
   - Error code catalog
   - Field naming convention
   - Video ID resolution
   - Pagination pattern
   - Credit system overview
3. Async Job System
   - Job lifecycle diagram
   - Job submission pattern
   - Job polling pattern
   - Job states (pending/processing/completed/failed)
   - Job TTL, deduplication, concurrency limits
   - Polling recommendations
4. Endpoint Specifications (one section per endpoint)
   For each:
   - HTTP method and URL path
   - Behavior: SYNC or ASYNC
   - Request parameters (path, query, body)
   - Response schema (success + error examples)
   - Credit cost formula
   - Caching behavior
   - Endpoint-specific error codes
5. Credit Cost Summary Table
6. Endpoint Summary Matrix
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Flat credit costs (10/5/0) | Scaled by input size | Phase 14 (this phase) | More fair billing; heavy users pay proportionally more |
| Synchronous-only endpoints | Async job pattern for heavy operations | Phase 13 RISK-06 decision | Prevents timeout errors; better UX |
| Comment + metadata bundled | Comments-only endpoint | Phase 14 user decision | Simpler, cheaper calls; metadata endpoint deferred |
| Separate transcript + insights | Merged single endpoint | Phase 14 user decision | One call instead of two; simpler for developers |

## Open Questions

1. **snake_case vs camelCase for new product API**
   - What we know: Existing internal API uses camelCase (JS convention). Major public APIs (Stripe, GitHub, Twilio) use snake_case. CONTEXT.md decisions use snake_case field names.
   - What's unclear: Should the new product API match the existing codebase (camelCase) or adopt industry standard (snake_case)?
   - Recommendation: The planner should note this as a decision point. Either choice is valid. If snake_case is chosen, internal routes stay camelCase and a serialization layer transforms field names. If camelCase is chosen, it's simpler to implement but less conventional for a public API.

2. **Job ID format details**
   - What we know: Job IDs should be prefixed (e.g., `job_emo_`, `job_trx_`, `job_bnd_`) and use unique suffixes.
   - What's unclear: UUID v4, nanoid, or CUID2 for the suffix portion?
   - Recommendation: Specify the format as `job_{type}_{random}` where `{random}` is 12+ alphanumeric characters. Exact generation strategy is an implementation detail for v1.3.

3. **Cursor format for comment pagination**
   - What we know: User decision says cursor-based pagination for comment fetching beyond 200.
   - What's unclear: Opaque cursor (base64-encoded offset) vs YouTube's native pageToken?
   - Recommendation: Spec should define an opaque cursor string. Implementation can use base64-encoded offset internally. YouTube Data API v3's native `pageToken` could be passed through, but an opaque wrapper is cleaner for the public API.

## Sources

### Primary (HIGH confidence)
- Existing codebase: `api/routes/analyze.js`, `api/routes/videos.js`, `api/routes/leaderboard.js`, `api/routes/transcriptInsights.js` -- response shapes, field names, patterns
- Existing codebase: `api/utils/response.js` -- response envelope convention
- Existing codebase: `api/middleware/errorHandler.js` -- error code catalog
- Existing codebase: `api/middleware/validate.js` -- Zod validation schemas, YouTube ID patterns
- Existing codebase: `constants/emotions.js` -- emotion taxonomy (12 emotions)
- Existing codebase: `services/credits/creditService.js` -- current credit costs
- Existing codebase: `prisma/schema.prisma` -- data model, field names, relationships
- Phase 13 DEPLOYMENT-RECOMMENDATION.md -- Vercel timeouts, Render backend, pg-boss queue
- Phase 13 RISK-REGISTER.md -- RISK-06 async pattern, RISK-03 Gemini 250 RPD quota

### Secondary (MEDIUM confidence)
- [Microsoft Async Request-Reply pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply) -- 202 Accepted + polling pattern
- [REST API Design for Long-Running Tasks](https://restfulapi.net/rest-api-design-for-long-running-tasks/) -- status resource pattern
- [API Naming Conventions (api.gov.au)](https://api.gov.au/sections/naming-conventions.html) -- field naming standards
- [YouTube Data API v3 Quota Calculator](https://developers.google.com/youtube/v3/determine_quota_cost) -- API unit costs for credit formula justification

### Tertiary (LOW confidence)
- Credit cost placeholder formulas -- derived from reasoning about Gemini RPD limits and YouTube API units, not validated against actual cost-to-serve data. Phase 16 will finalize with real numbers.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- documentation phase, no library decisions; format follows existing project conventions
- Architecture: HIGH -- async/sync classification, response envelope, error codes all grounded in existing codebase patterns and Phase 13 decisions
- Pitfalls: HIGH -- derived from actual codebase inspection (emotion count mismatch, field naming conventions, existing error patterns)
- Credit costs: LOW -- placeholder formulas based on reasoning, not validated cost data; Phase 16 dependency acknowledged

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable -- documentation patterns don't change rapidly)
