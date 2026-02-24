# API Endpoint Specification

**Phase:** 14 - API Endpoint Specifications
**Date:** 2026-02-25
**Version:** v1 (draft -- implementation in v1.3)
**Status:** Specification complete, credit costs are placeholders (finalized Phase 16)

## 1. Overview

This document defines the 6 product API endpoints for the YouTube Comment Analyzer public API. Each endpoint is fully specified with HTTP method, URL path, request/response schemas, credit costs, sync/async classification, caching behavior, and error scenarios.

**Base URL:** `/api/v1/`

**Endpoints:**

| # | Endpoint | Purpose |
|---|----------|---------|
| 1 | Comment Fetch | Retrieve comments for a YouTube video |
| 2 | Emotion Analysis | Classify emotions across video comments |
| 3 | Transcript + Insights | Extract transcript and generate AI insights |
| 4 | Multi-Video Comparison | Compare emotion profiles of two videos |
| 5 | Emotion Leaderboard | Browse analyzed videos ranked by emotion |
| 6 | Full Analysis Bundle | Run all analyses for a video in one call |

**Deployment Context (Phase 13):**
- Frontend on Vercel (60s default / 300s Fluid Compute timeout)
- Backend on Render (persistent Node.js process, no function timeout)
- Database on Neon (PostgreSQL)
- Job queue via pg-boss (on existing Neon instance)

These constraints directly influence the sync/async classification of endpoints. Lightweight read operations are synchronous; heavy AI processing operations use the async job pattern to avoid timeout issues.

---

## 2. Common Conventions

### 2.1 Response Envelope

All endpoints use a consistent response envelope.

**Success response:**

```json
{
  "success": true,
  "data": { },
  "meta": {
    "credits_used": 4,
    "credits_remaining": 96,
    "cached": false
  }
}
```

**Error response:**

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_CREDITS",
    "message": "Not enough credits. Required: 10, available: 3",
    "details": {
      "credits_needed": 10,
      "credits_available": 3
    }
  }
}
```

Source: Existing `api/utils/response.js` pattern.

### 2.2 Field Naming Convention

**Decision:** The public API uses **snake_case** for all JSON field names.

**Rationale:** Industry standard for public APIs. Stripe, GitHub, and Twilio all use snake_case. The API is a developer-facing product consumed by clients in Python, Ruby, Go, and other languages where snake_case is idiomatic.

**Backward compatibility:** Existing internal routes (e.g., `/api/v1/videos`, `/api/v1/leaderboard`) retain their current camelCase field names. A serialization layer at the API boundary transforms field names between the internal camelCase representation and the public snake_case format. New product endpoints defined in this spec use snake_case exclusively.

### 2.3 Video ID Resolution

All endpoints accepting a video reference accept both full YouTube URLs and bare 11-character video IDs. The API parses and normalizes internally.

**Valid formats:**

| Format | Example |
|--------|---------|
| Bare ID | `dQw4w9WgXcQ` |
| youtube.com/watch | `https://www.youtube.com/watch?v=dQw4w9WgXcQ` |
| youtu.be short URL | `https://youtu.be/dQw4w9WgXcQ` |
| youtube.com/embed | `https://www.youtube.com/embed/dQw4w9WgXcQ` |

Source: Existing `extractVideoId()` in `api/routes/analyze.js` and `youtubeIdSchema` in `api/middleware/validate.js`.

### 2.4 Pagination

Comment Fetch uses cursor-based pagination.

- `next_cursor`: Opaque string token for the next page. `null` on the last page.
- `has_more`: Boolean indicating whether more results exist.
- Pass `cursor` in the request body to fetch subsequent pages. Omit or pass `null` for the first page.
- Cursor format is an implementation detail (may be base64-encoded offset or YouTube pageToken wrapper). Clients must treat cursors as opaque strings.

### 2.5 Credit Metadata

Every response includes credit metadata in the `meta` object:

```json
{
  "meta": {
    "credits_used": 4,
    "credits_remaining": 96
  }
}
```

- `credits_used`: Credits consumed by this specific request. `0` for free endpoints and cache hits.
- `credits_remaining`: Remaining credit balance after this request.
- Async endpoints report `credits_used: 0` in the initial 202 submission response. Actual credits are charged on job completion and reflected in the job polling response.

### 2.6 Caching

All endpoints cache results by default.

- Pass `force_refresh: true` in the request to re-analyze fresh data (costs credits).
- Responses include `cached: true` or `cached: false` to indicate whether the result came from cache.
- Responses include a timestamp: `fetched_at` (for Comment Fetch) or `analyzed_at` (for analysis endpoints).
- Cache hits on individual endpoints cost 0 credits (when `force_refresh` is `false` or omitted).
- Async endpoints with cached results return a job that instantly resolves to `completed` status. There is no mixed sync/async behavior -- cached or not, async endpoints always return a job_id.

### 2.7 Error Code Catalog

| Error Code | HTTP Status | Description |
|------------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request parameters (bad format, out of range, missing required fields) |
| `BAD_REQUEST` | 400 | Malformed request body or unsupported content type |
| `VIDEO_NOT_ACCESSIBLE` | 400 | YouTube video is private, deleted, age-restricted, or otherwise inaccessible |
| `VIDEO_NOT_ANALYZED` | 400 | Requested video has not been analyzed yet (used by Compare endpoint) |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |
| `INSUFFICIENT_CREDITS` | 402 | Credit balance too low to process this request |
| `FORBIDDEN` | 403 | API key valid but lacks permission for this operation |
| `NOT_FOUND` | 404 | Requested resource does not exist |
| `JOB_NOT_FOUND` | 404 | Job ID does not exist (never created or already cleaned up) |
| `CONFLICT` | 409 | Resource conflict (e.g., duplicate submission handled via deduplication) |
| `JOB_EXPIRED` | 410 | Job results have expired (past 24-hour TTL) |
| `RATE_LIMITED` | 429 | Too many requests -- general rate limit exceeded |
| `CONCURRENCY_LIMIT` | 429 | Too many active concurrent jobs for this API key (max 3) |
| `INTERNAL_ERROR` | 500 | Unexpected server error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable (e.g., database or upstream API down) |

Error responses always include the `code` and `message` fields. The optional `details` object provides additional context specific to the error type.

---

## 3. Async Job System

### 3.1 Applicability

The async job pattern applies to endpoints that perform heavy AI processing:

- **Emotion Analysis** (`POST /api/v1/emotions/analyze`)
- **Transcript + Insights** (`POST /api/v1/transcripts/analyze`)
- **Full Analysis Bundle** (`POST /api/v1/analyze/full`)

Lightweight endpoints (Comment Fetch, Compare, Leaderboard) are synchronous.

### 3.2 Job Lifecycle

```
Client                          API
  |                              |
  |  POST /api/v1/.../analyze    |
  |----------------------------->|
  |                              |  Validate video ID
  |                              |  Check credits (minimum)
  |                              |  Check concurrency limit
  |                              |  Check deduplication
  |  202 Accepted (job_id)       |
  |<-----------------------------|
  |                              |
  |  GET /api/v1/jobs/{job_id}   |
  |----------------------------->|
  |  200 { status: "processing" }|
  |<-----------------------------|
  |                              |
  |  GET /api/v1/jobs/{job_id}   |  (poll again after retry_after)
  |----------------------------->|
  |  200 { status: "completed",  |
  |        result: { ... } }     |
  |<-----------------------------|
```

### 3.3 Job States

| State | Description | Transitions To |
|-------|-------------|----------------|
| `pending` | Job accepted, waiting for worker | `processing` |
| `processing` | Worker actively processing | `completed`, `failed` |
| `completed` | Results available in response | Terminal |
| `failed` | Processing error occurred | Terminal |

### 3.4 Job ID Format

Format: `job_{type}_{random}`

| Endpoint | Type Prefix | Example |
|----------|-------------|---------|
| Emotion Analysis | `emo` | `job_emo_a1b2c3d4e5f6` |
| Transcript + Insights | `trx` | `job_trx_x7y8z9w0v1u2` |
| Full Analysis Bundle | `bnd` | `job_bnd_m3n4o5p6q7r8` |

- `{random}` is 12+ alphanumeric characters, non-guessable.
- Follows Stripe-style prefixed ID pattern (self-describing, non-sequential).
- Exact generation strategy (UUID, nanoid, CUID2) is an implementation detail for v1.3.

### 3.5 Job TTL

- Results are available for **24 hours** after job completion.
- After 24 hours, the job is cleaned up and polling returns `JOB_EXPIRED` (410 Gone).
- Clients should retrieve and store results within the 24-hour window.

### 3.6 Job Deduplication

- If an identical job (same `video_id`, same endpoint, same parameters) is already active (pending or processing), the API returns the **existing job_id** instead of creating a new one.
- No double-charging: the deduplicated request does not consume additional credits.
- Deduplication checks only active jobs (not completed or expired ones).
- A new submission after a previous job has completed or expired creates a fresh job.

### 3.7 Concurrency Limit

- Maximum **3 concurrent active jobs** per API key.
- Active means `pending` or `processing` status.
- Exceeding the limit returns `CONCURRENCY_LIMIT` (429).
- This limit protects the shared Gemini 250 RPD quota from single-user monopolization.
- Adjustable per pricing tier in Phase 16 (e.g., free=1, paid=3, enterprise=10).

### 3.8 Job Timeout

- Jobs auto-fail after **5 minutes** (300 seconds).
- This provides ample buffer for Gemini API retries while preventing zombie jobs from consuming resources indefinitely.
- The backend runs on Render (persistent Node.js process with no function timeout), so the 5-minute window is enforced by application logic, not infrastructure limits.
- Timed-out jobs transition to `failed` with error message indicating timeout.

### 3.9 Quick Validation

- The POST submission endpoint validates the video ID **before** accepting the job:
  - Checks video ID format is valid
  - Checks video is accessible on YouTube (not private/deleted)
  - Checks API key has sufficient minimum credits
  - Checks concurrency limit
- Invalid requests receive an immediate error response (not a 202).
- This catches obvious errors without consuming a job slot.

### 3.10 Cached Results and Async Consistency

- Even when cached data exists, async endpoints return a `job_id` that instantly resolves to `completed` status.
- There is **no mixed sync/async behavior**. Async endpoints always return 202 with a job_id, regardless of cache state.
- This simplifies client implementation: developers write one code path for async endpoints.
- Cached jobs report `credits_used: 0` when `force_refresh` is `false`.

### 3.11 Polling Recommendations

- **Recommended interval:** 3-5 seconds between polls.
- The 202 submission response includes `meta.retry_after_seconds` (typically `3`) as a polling hint.
- Clients should implement exponential backoff if desired, but fixed-interval polling at 3-5 seconds is sufficient for typical job durations (15-60 seconds).

### 3.12 No Cancellation

- Once submitted, a job runs to completion. There is no cancellation endpoint.
- Credits are only charged on successful completion, so failed/timed-out jobs cost nothing.

### 3.13 Job Polling Endpoint

**`GET /api/v1/jobs/{job_id}`**

This is the universal polling endpoint for all async jobs. It is free (0 credits).

**Request:**

| Parameter | Location | Type | Required | Description |
|-----------|----------|------|----------|-------------|
| `job_id` | Path | string | Yes | The job ID returned from a submission endpoint |

**Response -- Pending/Processing:**

```json
{
  "success": true,
  "data": {
    "job_id": "job_emo_a1b2c3d4e5f6",
    "status": "processing",
    "created_at": "2026-02-25T10:30:00Z"
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "retry_after_seconds": 3
  }
}
```

**Response -- Completed:**

```json
{
  "success": true,
  "data": {
    "job_id": "job_emo_a1b2c3d4e5f6",
    "status": "completed",
    "created_at": "2026-02-25T10:30:00Z",
    "completed_at": "2026-02-25T10:30:22Z",
    "expires_at": "2026-02-26T10:30:22Z",
    "result": {
      "...endpoint-specific result object..."
    }
  },
  "meta": {
    "credits_used": 8,
    "credits_remaining": 87,
    "cached": false,
    "analyzed_at": "2026-02-25T10:30:22Z"
  }
}
```

**Response -- Failed:**

```json
{
  "success": true,
  "data": {
    "job_id": "job_emo_a1b2c3d4e5f6",
    "status": "failed",
    "created_at": "2026-02-25T10:30:00Z",
    "failed_at": "2026-02-25T10:35:00Z",
    "error": {
      "code": "INTERNAL_ERROR",
      "message": "Emotion analysis failed: upstream API timeout"
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95
  }
}
```

Note: Failed jobs return `success: true` at the envelope level (the polling request itself succeeded). The job failure is indicated by `status: "failed"` and the nested `error` object.

**Error Scenarios:**

| Error Code | Cause |
|------------|-------|
| `JOB_NOT_FOUND` | Job ID does not exist or was never created |
| `JOB_EXPIRED` | Job completed more than 24 hours ago; results cleaned up |

---

## 4. Endpoint Specifications

### Endpoint 1: Comment Fetch

#### Overview

Retrieve comments for a YouTube video with pagination support. Returns comment data only (no video metadata). This is the foundation endpoint -- other analysis endpoints fetch comments internally, but this endpoint allows direct access to raw comment data.

#### HTTP Method & URL

```
POST /api/v1/comments
```

#### Behavior

**SYNC** -- Returns comments directly in the response.

#### Request

**Body (JSON):**

| Parameter | Type | Required | Default | Constraints | Description |
|-----------|------|----------|---------|-------------|-------------|
| `video_id` | string | Yes | -- | YouTube URL or bare 11-char ID | The video to fetch comments for |
| `limit` | integer | No | 200 | Min: 1, Max: 200 | Number of comments to return per page |
| `cursor` | string | No | `null` | Opaque pagination token | Cursor from a previous response for next page |
| `force_refresh` | boolean | No | `false` | -- | Re-fetch from YouTube instead of using cache |

#### Response Schema

**Success (200 OK):**

```json
{
  "success": true,
  "data": {
    "video_id": "dQw4w9WgXcQ",
    "comments": [
      {
        "id": "UgzKl2345abc",
        "text": "This video changed my life",
        "author_name": "John Doe",
        "like_count": 42,
        "reply_count": 3,
        "is_pinned": false,
        "is_member": false,
        "author_is_channel_owner": false,
        "published_at": "2025-12-01T08:30:00Z"
      },
      {
        "id": "Ugxyz789def",
        "text": "Been coming back to this for years",
        "author_name": "Jane Smith",
        "like_count": 18,
        "reply_count": 0,
        "is_pinned": false,
        "is_member": true,
        "author_is_channel_owner": false,
        "published_at": "2026-01-15T14:20:00Z"
      }
    ],
    "total_comments": 1500,
    "returned_count": 2,
    "next_cursor": "eyJvZmZzZXQiOjIwMH0",
    "has_more": true
  },
  "meta": {
    "credits_used": 4,
    "credits_remaining": 96,
    "cached": false,
    "fetched_at": "2026-02-25T10:30:00Z"
  }
}
```

**Field descriptions:**

| Field | Type | Description |
|-------|------|-------------|
| `data.video_id` | string | Normalized 11-character video ID |
| `data.comments[]` | array | Array of comment objects |
| `data.comments[].id` | string | YouTube comment ID |
| `data.comments[].text` | string | Comment text content |
| `data.comments[].author_name` | string | Display name of the commenter |
| `data.comments[].like_count` | integer | Number of likes on the comment |
| `data.comments[].reply_count` | integer | Number of replies to the comment |
| `data.comments[].is_pinned` | boolean | Whether the comment is pinned by the channel owner |
| `data.comments[].is_member` | boolean | Whether the author is a channel member |
| `data.comments[].author_is_channel_owner` | boolean | Whether the author is the channel owner |
| `data.comments[].published_at` | string | ISO 8601 timestamp of when the comment was posted |
| `data.total_comments` | integer | Total comment count reported by YouTube |
| `data.returned_count` | integer | Number of comments in this response |
| `data.next_cursor` | string/null | Pagination cursor for next page, `null` if no more pages |
| `data.has_more` | boolean | Whether more comments are available |

#### Error Scenarios

| Error Code | HTTP Status | Cause |
|------------|-------------|-------|
| `VALIDATION_ERROR` | 400 | Invalid `video_id` format, `limit` out of range (< 1 or > 200), invalid `cursor` |
| `VIDEO_NOT_ACCESSIBLE` | 400 | Video is private, deleted, age-restricted, or not found on YouTube |
| `INSUFFICIENT_CREDITS` | 402 | Credit balance below minimum required for this request |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |

#### Credit Cost

```
cost = ceil(limit / 50)
```

| Limit | Credits |
|-------|---------|
| 1-50 | 1 |
| 51-100 | 2 |
| 101-150 | 3 |
| 151-200 | 4 |

- **Floor:** 1 credit (minimum per request)
- **Ceiling:** 4 credits (at max limit of 200)
- **Cache hit:** 0 credits (when `force_refresh` is `false` and cached data exists)
- **Charged:** On response (synchronous)
- **Note:** All credit costs are placeholders -- finalized in Phase 16.

#### Caching Behavior

- Cached by default. Returns cached comments if available.
- `force_refresh: true` re-fetches from YouTube Data API v3 and charges credits.
- Response includes `cached: true/false` and `fetched_at` timestamp.
- Note: Returns comments only, no video metadata. Video/channel details endpoint is deferred to a future phase.

---

### Endpoint 2: Emotion Analysis

#### Overview

Classify emotions across a video's comments using AI. Returns both aggregated emotion distribution (percentages per emotion) and per-comment emotion breakdowns with certainty scores. The endpoint handles comment fetching internally -- the client only provides a video ID.

#### HTTP Method & URL

```
POST /api/v1/emotions/analyze
```

#### Behavior

**ASYNC** (job-based) -- Returns a job_id. Poll `GET /api/v1/jobs/{job_id}` for results. See Section 3 for the full async job lifecycle.

#### Request

**Body (JSON):**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `video_id` | string | Yes | -- | YouTube URL or bare 11-char ID |
| `force_refresh` | boolean | No | `false` | Re-analyze instead of using cached results |

#### Response Schema

**Submission (202 Accepted):**

```json
{
  "success": true,
  "data": {
    "job_id": "job_emo_a1b2c3d4e5f6",
    "status": "processing",
    "created_at": "2026-02-25T10:30:00Z"
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "poll_url": "/api/v1/jobs/job_emo_a1b2c3d4e5f6",
    "retry_after_seconds": 3
  }
}
```

**Completed Result (embedded in job poll response):**

```json
{
  "success": true,
  "data": {
    "job_id": "job_emo_a1b2c3d4e5f6",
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
          "ANGER": 0.03,
          "INSPIRING": 0.02,
          "FEAR": 0.01,
          "QUESTIONS": 0.01,
          "SUGGESTIONS": 0.00,
          "SPAM": 0.00
        }
      },
      "comments": [
        {
          "id": "UgzKl2345abc",
          "text": "This video changed my life",
          "emotion": "JOY",
          "certainty": 0.92
        },
        {
          "id": "Ugxyz789def",
          "text": "I'm crying right now",
          "emotion": "SADNESS",
          "certainty": 0.87
        },
        {
          "id": "Ugabc123ghi",
          "text": "LOL the part at 3:42",
          "emotion": "FUNNY",
          "certainty": 0.95
        }
      ]
    }
  },
  "meta": {
    "credits_used": 8,
    "credits_remaining": 87,
    "cached": false,
    "analyzed_at": "2026-02-25T10:30:22Z"
  }
}
```

**Result field descriptions:**

| Field | Type | Description |
|-------|------|-------------|
| `result.video_id` | string | Normalized 11-character video ID |
| `result.comment_count` | integer | Number of comments analyzed |
| `result.aggregated.dominant_emotion` | string | The emotion with the highest percentage |
| `result.aggregated.distribution` | object | Emotion-to-percentage mapping (values sum to 1.0) |
| `result.comments[]` | array | Per-comment emotion classifications |
| `result.comments[].id` | string | YouTube comment ID |
| `result.comments[].text` | string | Comment text content |
| `result.comments[].emotion` | string | Classified emotion label |
| `result.comments[].certainty` | number | Confidence score (0.0 to 1.0) |

#### Emotion Set

12 canonical values from `constants/emotions.js`:

| Category | Emotions |
|----------|----------|
| Core | JOY, LOVE, SURPRISE, SADNESS, ANGER, FEAR |
| YouTube-specific | FUNNY, EDUCATIONAL, INSPIRING, QUESTIONS, SUGGESTIONS, SPAM |

- **Open-ended enum:** New emotions may be added in future versions. Developers should handle unknown emotion values gracefully (e.g., display as-is rather than erroring).
- **SPAM:** Has `hidden: true` in the emotion configuration. SPAM-classified comments are included in Emotion Analysis results but excluded from the Emotion Leaderboard.

#### Error Scenarios

| Error Code | HTTP Status | Cause |
|------------|-------------|-------|
| `VALIDATION_ERROR` | 400 | Invalid `video_id` format |
| `VIDEO_NOT_ACCESSIBLE` | 400 | Video is private, deleted, or inaccessible |
| `INSUFFICIENT_CREDITS` | 402 | Credit balance below minimum required |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |
| `CONCURRENCY_LIMIT` | 429 | 3 or more active jobs already running for this API key |

#### Credit Cost

```
cost = ceil(comment_count / 25)
```

| Comments Analyzed | Credits |
|-------------------|---------|
| 1-25 | 1 |
| 26-50 | 2 |
| 51-75 | 3 |
| 76-100 | 4 |
| 101-125 | 5 |
| 126-150 | 6 |
| 151-175 | 7 |
| 176-200 | 8 |

- **Floor:** 1 credit
- **Ceiling:** 8 credits (at max 200 comments)
- **Cache hit:** 0 credits (when `force_refresh` is `false` and cached analysis exists)
- **Charged:** On job completion (not on submission)
- **Note:** All credit costs are placeholders -- finalized in Phase 16.

#### Caching Behavior

- Cached by default. If a previous analysis exists, returns an instantly-completed job with cached results.
- `force_refresh: true` re-fetches comments and re-runs emotion classification.
- Even cached results go through the async job flow (job_id returned, instantly resolves to `completed`).
- Response includes `cached: true/false` and `analyzed_at` timestamp.

---

### Endpoint 3: Transcript + Insights

#### Overview

Extract a video's transcript and generate AI-powered insights (summary, key points) from the transcript content. This is a single merged endpoint satisfying both transcript extraction (API-03) and transcript insights (API-04) per user decision -- one call returns both.

#### HTTP Method & URL

```
POST /api/v1/transcripts/analyze
```

#### Behavior

**ASYNC** (job-based) -- Returns a job_id. Poll `GET /api/v1/jobs/{job_id}` for results. See Section 3 for the full async job lifecycle.

#### Request

**Body (JSON):**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `video_id` | string | Yes | -- | YouTube URL or bare 11-char ID |
| `force_refresh` | boolean | No | `false` | Re-analyze instead of using cached results |

#### Response Schema

**Submission (202 Accepted):**

```json
{
  "success": true,
  "data": {
    "job_id": "job_trx_x7y8z9w0v1u2",
    "status": "processing",
    "created_at": "2026-02-25T10:30:00Z"
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "poll_url": "/api/v1/jobs/job_trx_x7y8z9w0v1u2",
    "retry_after_seconds": 3
  }
}
```

**Completed Result -- Transcript Available:**

```json
{
  "success": true,
  "data": {
    "job_id": "job_trx_x7y8z9w0v1u2",
    "status": "completed",
    "created_at": "2026-02-25T10:30:00Z",
    "completed_at": "2026-02-25T10:30:35Z",
    "expires_at": "2026-02-26T10:30:35Z",
    "result": {
      "video_id": "dQw4w9WgXcQ",
      "transcript_available": true,
      "transcript": {
        "language": "en",
        "duration_seconds": 1260,
        "segments": [
          {
            "start": 0.0,
            "end": 4.5,
            "text": "We're no strangers to love"
          },
          {
            "start": 4.5,
            "end": 8.2,
            "text": "You know the rules and so do I"
          },
          {
            "start": 8.2,
            "end": 12.8,
            "text": "A full commitment's what I'm thinking of"
          }
        ]
      },
      "insights": {
        "summary": "A music video featuring a well-known pop song about commitment and trust in relationships. The song uses simple, direct language to convey themes of loyalty and romantic dedication.",
        "key_points": [
          "The central theme is unwavering romantic commitment",
          "Uses direct address to build emotional connection with the listener",
          "Simple repetitive structure reinforces the message of reliability"
        ],
        "topics": ["music", "romance", "commitment"],
        "sentiment": "positive"
      }
    }
  },
  "meta": {
    "credits_used": 2,
    "credits_remaining": 93,
    "cached": false,
    "analyzed_at": "2026-02-25T10:30:35Z"
  }
}
```

**Completed Result -- No Transcript Available:**

```json
{
  "success": true,
  "data": {
    "job_id": "job_trx_p3q4r5s6t7u8",
    "status": "completed",
    "created_at": "2026-02-25T10:31:00Z",
    "completed_at": "2026-02-25T10:31:05Z",
    "expires_at": "2026-02-26T10:31:05Z",
    "result": {
      "video_id": "abc123def45",
      "transcript_available": false,
      "transcript": null,
      "insights": null
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "cached": false,
    "analyzed_at": "2026-02-25T10:31:05Z"
  }
}
```

**Result field descriptions:**

| Field | Type | Description |
|-------|------|-------------|
| `result.video_id` | string | Normalized 11-character video ID |
| `result.transcript_available` | boolean | Whether a transcript exists for this video |
| `result.transcript` | object/null | Transcript data, or `null` if unavailable |
| `result.transcript.language` | string | Language code of the transcript |
| `result.transcript.duration_seconds` | integer | Video duration in seconds |
| `result.transcript.segments[]` | array | Timed transcript segments |
| `result.transcript.segments[].start` | number | Segment start time in seconds |
| `result.transcript.segments[].end` | number | Segment end time in seconds |
| `result.transcript.segments[].text` | string | Segment text content |
| `result.insights` | object/null | AI-generated insights, or `null` if no transcript |
| `result.insights.summary` | string | AI-generated summary of the video content |
| `result.insights.key_points` | array | List of key points extracted from the transcript |
| `result.insights.topics` | array | Identified topics/themes |
| `result.insights.sentiment` | string | Overall sentiment of the content |

#### Partial Response Behavior

If a video has no transcript (e.g., music-only content, auto-captions disabled):
- `transcript_available` is `false`
- `transcript` is `null`
- `insights` is `null` (insights require a transcript)
- **0 credits charged** for the insights portion when no transcript is available

#### Error Scenarios

| Error Code | HTTP Status | Cause |
|------------|-------------|-------|
| `VALIDATION_ERROR` | 400 | Invalid `video_id` format |
| `VIDEO_NOT_ACCESSIBLE` | 400 | Video is private, deleted, or inaccessible |
| `INSUFFICIENT_CREDITS` | 402 | Credit balance below minimum required |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |
| `CONCURRENCY_LIMIT` | 429 | 3 or more active jobs already running for this API key |

#### Credit Cost

```
cost = ceil(duration_minutes / 10)
```

| Video Duration | Credits |
|---------------|---------|
| 0-10 min | 1 |
| 11-20 min | 2 |
| 21-30 min | 3 |
| 31-60 min | 6 |
| 61-90 min | 9 |
| 91-120 min | 12 |
| 120+ min | 12 (capped) |

- **Floor:** 1 credit
- **Ceiling:** 12 credits (capped at 120 minutes; longer videos pay the same)
- **No transcript:** 0 credits (no charge when transcript is unavailable)
- **Cache hit:** 0 credits (when `force_refresh` is `false` and cached data exists)
- **Charged:** On job completion (not on submission)
- **Note:** This is a single endpoint satisfying both API-03 (transcript extraction) and API-04 (transcript insights). All credit costs are placeholders -- finalized in Phase 16.

#### Caching Behavior

- Cached by default. Returns instantly-completed job with cached transcript and insights.
- `force_refresh: true` re-extracts transcript and re-generates insights.
- Even cached results go through the async job flow.
- Response includes `cached: true/false` and `analyzed_at` timestamp.

---

### Endpoint 4: Multi-Video Comparison

#### Overview

Compare the emotion profiles of two previously analyzed videos. Returns side-by-side emotion scores, computed differences sorted by magnitude, and sentiment summaries. Both videos must have been analyzed through the Emotion Analysis endpoint before comparison is possible.

#### HTTP Method & URL

```
GET /api/v1/compare?video_ids={id1},{id2}
```

#### Behavior

**SYNC** -- Returns comparison directly in the response. This is a read-only operation against existing analysis data.

#### Request

**Query Parameters:**

| Parameter | Type | Required | Default | Constraints | Description |
|-----------|------|----------|---------|-------------|-------------|
| `video_ids` | string | Yes | -- | Comma-separated, exactly 2 video IDs or URLs | The two videos to compare |

**Example:**
```
GET /api/v1/compare?video_ids=dQw4w9WgXcQ,abc123def45
GET /api/v1/compare?video_ids=https://youtu.be/dQw4w9WgXcQ,abc123def45
```

#### Response Schema

**Success (200 OK):**

```json
{
  "success": true,
  "data": {
    "videos": [
      {
        "video_id": "dQw4w9WgXcQ",
        "dominant_emotion": "JOY",
        "emotion_scores": {
          "JOY": 0.35,
          "LOVE": 0.20,
          "FUNNY": 0.15,
          "EDUCATIONAL": 0.10,
          "SURPRISE": 0.08,
          "SADNESS": 0.05,
          "ANGER": 0.03,
          "INSPIRING": 0.02,
          "FEAR": 0.01,
          "QUESTIONS": 0.01,
          "SUGGESTIONS": 0.00,
          "SPAM": 0.00
        },
        "comment_count": 200,
        "analyzed_at": "2026-02-25T10:30:22Z"
      },
      {
        "video_id": "abc123def45",
        "dominant_emotion": "ANGER",
        "emotion_scores": {
          "ANGER": 0.40,
          "SADNESS": 0.25,
          "FEAR": 0.10,
          "SURPRISE": 0.08,
          "JOY": 0.05,
          "QUESTIONS": 0.04,
          "SUGGESTIONS": 0.03,
          "LOVE": 0.02,
          "FUNNY": 0.01,
          "EDUCATIONAL": 0.01,
          "INSPIRING": 0.01,
          "SPAM": 0.00
        },
        "comment_count": 150,
        "analyzed_at": "2026-02-24T14:20:00Z"
      }
    ],
    "comparison": {
      "biggest_differences": [
        {
          "emotion": "ANGER",
          "video_a": 0.03,
          "video_b": 0.40,
          "difference": 0.37,
          "higher_in": "video_b"
        },
        {
          "emotion": "JOY",
          "video_a": 0.35,
          "video_b": 0.05,
          "difference": 0.30,
          "higher_in": "video_a"
        },
        {
          "emotion": "SADNESS",
          "video_a": 0.05,
          "video_b": 0.25,
          "difference": 0.20,
          "higher_in": "video_b"
        },
        {
          "emotion": "LOVE",
          "video_a": 0.20,
          "video_b": 0.02,
          "difference": 0.18,
          "higher_in": "video_a"
        },
        {
          "emotion": "FUNNY",
          "video_a": 0.15,
          "video_b": 0.01,
          "difference": 0.14,
          "higher_in": "video_a"
        }
      ],
      "sentiment_summary": {
        "video_a": {
          "positive": 0.72,
          "negative": 0.09,
          "neutral": 0.19
        },
        "video_b": {
          "positive": 0.09,
          "negative": 0.75,
          "neutral": 0.16
        }
      }
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95
  }
}
```

**Field descriptions:**

| Field | Type | Description |
|-------|------|-------------|
| `data.videos[]` | array | Array of exactly 2 video emotion profiles |
| `data.videos[].video_id` | string | Normalized 11-character video ID |
| `data.videos[].dominant_emotion` | string | Emotion with highest score |
| `data.videos[].emotion_scores` | object | Emotion-to-percentage mapping |
| `data.videos[].comment_count` | integer | Number of comments that were analyzed |
| `data.videos[].analyzed_at` | string | ISO 8601 timestamp of when analysis was performed |
| `data.comparison.biggest_differences[]` | array | Emotions sorted by absolute difference (descending) |
| `data.comparison.biggest_differences[].emotion` | string | Emotion name |
| `data.comparison.biggest_differences[].video_a` | number | Score for first video |
| `data.comparison.biggest_differences[].video_b` | number | Score for second video |
| `data.comparison.biggest_differences[].difference` | number | Absolute difference between scores |
| `data.comparison.biggest_differences[].higher_in` | string | `"video_a"` or `"video_b"` |
| `data.comparison.sentiment_summary` | object | Aggregated positive/negative/neutral per video |
| `data.comparison.sentiment_summary.video_a` | object | Sentiment breakdown for first video |
| `data.comparison.sentiment_summary.video_b` | object | Sentiment breakdown for second video |

**Sentiment aggregation:** Positive includes JOY, LOVE, FUNNY, INSPIRING. Negative includes SADNESS, ANGER, FEAR. Neutral includes SURPRISE, EDUCATIONAL, QUESTIONS, SUGGESTIONS. SPAM is excluded from sentiment aggregation.

#### Error Scenarios

| Error Code | HTTP Status | Cause |
|------------|-------------|-------|
| `VALIDATION_ERROR` | 400 | Not exactly 2 video IDs, invalid video ID format |
| `VIDEO_NOT_ANALYZED` | 400 | One or both videos have not been analyzed through Emotion Analysis yet |
| `VIDEO_NOT_ACCESSIBLE` | 400 | One or both videos are private, deleted, or inaccessible |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |

#### Credit Cost

**Free** -- 0 credits. This is a read-only comparison of existing analysis data.

#### Caching Behavior

- Comparison is computed on-the-fly from existing analysis data. No separate caching layer.
- Results reflect the most recent analysis for each video.
- The `analyzed_at` field on each video indicates when its emotion analysis was performed.
- To refresh the comparison, re-analyze one or both videos via the Emotion Analysis endpoint first.

---

### Endpoint 5: Emotion Leaderboard

#### Overview

Browse analyzed videos ranked by emotion scores. Supports filtering by specific emotion, sorting by recency or popularity, and configurable result limits. Returns a ranked list of previously analyzed videos.

#### HTTP Method & URL

```
GET /api/v1/leaderboard
```

#### Behavior

**SYNC** -- Returns leaderboard entries directly in the response. This is a read-only database query.

#### Request

**Query Parameters:**

| Parameter | Type | Required | Default | Constraints | Description |
|-----------|------|----------|---------|-------------|-------------|
| `emotion` | string | No | -- | One of the 12 emotion values (e.g., `JOY`, `ANGER`). Not case-sensitive. | Filter by specific emotion |
| `sort` | string | No | `recent` | `recent` or `popular` | Sort order: by analysis date or by comment count |
| `limit` | integer | No | 10 | Min: 1, Max: 50 | Number of entries to return |

**Examples:**
```
GET /api/v1/leaderboard
GET /api/v1/leaderboard?emotion=JOY&sort=popular&limit=20
GET /api/v1/leaderboard?sort=recent&limit=5
```

#### Response Schema

**Success (200 OK):**

```json
{
  "success": true,
  "data": {
    "entries": [
      {
        "video_id": "dQw4w9WgXcQ",
        "title": "Rick Astley - Never Gonna Give You Up",
        "dominant_emotion": "JOY",
        "emotion_score": 0.35,
        "comment_count": 200,
        "analyzed_at": "2026-02-25T10:30:22Z"
      },
      {
        "video_id": "abc123def45",
        "title": "Top 10 Funniest Cat Videos",
        "dominant_emotion": "FUNNY",
        "emotion_score": 0.62,
        "comment_count": 500,
        "analyzed_at": "2026-02-24T18:15:00Z"
      }
    ],
    "total_entries": 42,
    "filters_applied": {
      "emotion": null,
      "sort": "recent",
      "limit": 10
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95
  }
}
```

**With emotion filter:**

```json
{
  "success": true,
  "data": {
    "entries": [
      {
        "video_id": "xyz987uvw65",
        "title": "Why I Quit My Job",
        "dominant_emotion": "INSPIRING",
        "emotion_score": 0.48,
        "comment_count": 320,
        "analyzed_at": "2026-02-23T09:00:00Z"
      }
    ],
    "total_entries": 15,
    "filters_applied": {
      "emotion": "INSPIRING",
      "sort": "popular",
      "limit": 10
    }
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95
  }
}
```

**Field descriptions:**

| Field | Type | Description |
|-------|------|-------------|
| `data.entries[]` | array | Array of leaderboard entries |
| `data.entries[].video_id` | string | Normalized 11-character video ID |
| `data.entries[].title` | string | Video title from YouTube |
| `data.entries[].dominant_emotion` | string | The emotion with the highest score for this video |
| `data.entries[].emotion_score` | number | Score for the filtered emotion (if filter applied) or dominant emotion score (if no filter) |
| `data.entries[].comment_count` | integer | Number of comments that were analyzed |
| `data.entries[].analyzed_at` | string | ISO 8601 timestamp of when analysis was performed |
| `data.total_entries` | integer | Total number of entries matching the filter (not just this page) |
| `data.filters_applied` | object | Echo of the applied filters for debugging |

- **SPAM excluded:** Videos where SPAM is the dominant emotion, and SPAM as a filter option, are excluded from leaderboard results (`hidden: true` in emotion config).

#### Error Scenarios

| Error Code | HTTP Status | Cause |
|------------|-------------|-------|
| `VALIDATION_ERROR` | 400 | Invalid `emotion` value (not one of the 12 emotions or is SPAM), `limit` out of range (< 1 or > 50), invalid `sort` value |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |

#### Credit Cost

**Free** -- 0 credits. This is a read-only database query against previously analyzed data.

#### Caching Behavior

- Results are live from the database (no separate cache layer).
- New analyses automatically appear in the leaderboard.
- Sorting by `recent` returns videos ordered by `analyzed_at` descending.
- Sorting by `popular` returns videos ordered by `comment_count` descending.

---

### Endpoint 6: Full Analysis Bundle

#### Overview

Run all available analyses for a video in one call: comment fetching, emotion analysis, and transcript + insights. Returns a single comprehensive response when all sub-analyses complete. Reuses cached sub-results where available to avoid redundant processing. Supports partial success -- individual sub-analyses can fail independently.

#### HTTP Method & URL

```
POST /api/v1/analyze/full
```

#### Behavior

**ASYNC** (job-based) -- Returns a job_id. Poll `GET /api/v1/jobs/{job_id}` for results. See Section 3 for the full async job lifecycle.

#### Request

**Body (JSON):**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `video_id` | string | Yes | -- | YouTube URL or bare 11-char ID |
| `force_refresh` | boolean | No | `false` | Re-run all analyses instead of using cached results |

There are no pick-and-choose flags. The bundle always runs all analyses.

#### Response Schema

**Submission (202 Accepted):**

```json
{
  "success": true,
  "data": {
    "job_id": "job_bnd_m3n4o5p6q7r8",
    "status": "processing",
    "created_at": "2026-02-25T10:30:00Z"
  },
  "meta": {
    "credits_used": 0,
    "credits_remaining": 95,
    "poll_url": "/api/v1/jobs/job_bnd_m3n4o5p6q7r8",
    "retry_after_seconds": 5
  }
}
```

**Completed Result -- Full Success:**

```json
{
  "success": true,
  "data": {
    "job_id": "job_bnd_m3n4o5p6q7r8",
    "status": "completed",
    "created_at": "2026-02-25T10:30:00Z",
    "completed_at": "2026-02-25T10:31:15Z",
    "expires_at": "2026-02-26T10:31:15Z",
    "result": {
      "video_id": "dQw4w9WgXcQ",
      "sub_results": {
        "comments": {
          "status": "completed",
          "data": {
            "video_id": "dQw4w9WgXcQ",
            "comments": [
              {
                "id": "UgzKl2345abc",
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
            "returned_count": 200,
            "next_cursor": null,
            "has_more": true
          }
        },
        "emotions": {
          "status": "completed",
          "data": {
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
                "ANGER": 0.03,
                "INSPIRING": 0.02,
                "FEAR": 0.01,
                "QUESTIONS": 0.01,
                "SUGGESTIONS": 0.00,
                "SPAM": 0.00
              }
            },
            "comments": [
              {
                "id": "UgzKl2345abc",
                "text": "This video changed my life",
                "emotion": "JOY",
                "certainty": 0.92
              }
            ]
          }
        },
        "transcript": {
          "status": "completed",
          "data": {
            "video_id": "dQw4w9WgXcQ",
            "transcript_available": true,
            "transcript": {
              "language": "en",
              "duration_seconds": 1260,
              "segments": [
                {
                  "start": 0.0,
                  "end": 4.5,
                  "text": "We're no strangers to love"
                }
              ]
            },
            "insights": {
              "summary": "A music video featuring a well-known pop song about commitment and trust.",
              "key_points": [
                "Central theme is romantic commitment",
                "Uses direct address for emotional connection"
              ],
              "topics": ["music", "romance"],
              "sentiment": "positive"
            }
          }
        }
      }
    }
  },
  "meta": {
    "credits_used": 14,
    "credits_remaining": 81,
    "cached": false,
    "analyzed_at": "2026-02-25T10:31:15Z"
  }
}
```

**Completed Result -- Partial Success (transcript failed):**

```json
{
  "success": true,
  "data": {
    "job_id": "job_bnd_k9l0m1n2o3p4",
    "status": "completed",
    "created_at": "2026-02-25T10:32:00Z",
    "completed_at": "2026-02-25T10:33:10Z",
    "expires_at": "2026-02-26T10:33:10Z",
    "result": {
      "video_id": "xyz987uvw65",
      "sub_results": {
        "comments": {
          "status": "completed",
          "data": {
            "video_id": "xyz987uvw65",
            "comments": [],
            "total_comments": 50,
            "returned_count": 50,
            "next_cursor": null,
            "has_more": false
          }
        },
        "emotions": {
          "status": "completed",
          "data": {
            "video_id": "xyz987uvw65",
            "comment_count": 50,
            "aggregated": {
              "dominant_emotion": "EDUCATIONAL",
              "distribution": {
                "EDUCATIONAL": 0.45,
                "QUESTIONS": 0.20,
                "JOY": 0.15,
                "INSPIRING": 0.10,
                "LOVE": 0.05,
                "SURPRISE": 0.03,
                "SUGGESTIONS": 0.02,
                "SADNESS": 0.00,
                "ANGER": 0.00,
                "FEAR": 0.00,
                "FUNNY": 0.00,
                "SPAM": 0.00
              }
            },
            "comments": []
          }
        },
        "transcript": {
          "status": "failed",
          "error": {
            "code": "INTERNAL_ERROR",
            "message": "Transcript extraction failed: upstream service timeout"
          }
        }
      }
    }
  },
  "meta": {
    "credits_used": 6,
    "credits_remaining": 89,
    "cached": false,
    "analyzed_at": "2026-02-25T10:33:10Z"
  }
}
```

**Result field descriptions:**

| Field | Type | Description |
|-------|------|-------------|
| `result.video_id` | string | Normalized 11-character video ID |
| `result.sub_results` | object | Container for individual analysis results |
| `result.sub_results.comments` | object | Comment fetch result |
| `result.sub_results.emotions` | object | Emotion analysis result |
| `result.sub_results.transcript` | object | Transcript + insights result |
| `result.sub_results.{key}.status` | string | `"completed"` or `"failed"` for each sub-analysis |
| `result.sub_results.{key}.data` | object | Sub-result data (same shape as individual endpoint results) |
| `result.sub_results.{key}.error` | object | Error details if sub-analysis failed (only present when `status: "failed"`) |

**Partial success:** The bundle job reports `status: "completed"` at the job level even if individual sub-analyses fail. Each `sub_results` entry has its own `status` field. The bundle succeeds as long as at least one sub-analysis completes. Credits are charged only for successfully completed sub-analyses.

**Cached sub-results:** If comments were already fetched or emotions already analyzed, the bundle reuses cached data and only runs missing analyses. However, the bundle always charges full cost regardless of which sub-parts were cached (per user decision -- simpler billing).

#### Error Scenarios

| Error Code | HTTP Status | Cause |
|------------|-------------|-------|
| `VALIDATION_ERROR` | 400 | Invalid `video_id` format |
| `VIDEO_NOT_ACCESSIBLE` | 400 | Video is private, deleted, or inaccessible |
| `INSUFFICIENT_CREDITS` | 402 | Credit balance below minimum required for full bundle |
| `UNAUTHORIZED` | 401 | Missing or invalid API key |
| `CONCURRENCY_LIMIT` | 429 | 3 or more active jobs already running for this API key |

#### Credit Cost

```
cost = comment_fetch_cost + emotion_analysis_cost + transcript_insights_cost
```

Sum of individual endpoint costs. No bundle discount.

**Example for a 20-minute video with 200 comments:**
- Comment Fetch: `ceil(200 / 50)` = 4 credits
- Emotion Analysis: `ceil(200 / 25)` = 8 credits
- Transcript + Insights: `ceil(20 / 10)` = 2 credits
- **Total: 14 credits**

- **Floor:** 3 credits (minimum 1 per sub-analysis)
- **Ceiling:** 24 credits (4 + 8 + 12 at maximum inputs)
- **Cache behavior:** Always charges full cost regardless of cached sub-parts (per user decision)
- **Charged:** On job completion (not on submission)
- **Note:** All credit costs are placeholders -- finalized in Phase 16.

#### Caching Behavior

- The bundle reuses cached sub-results internally (e.g., if comments were already fetched, skips re-fetching).
- `force_refresh: true` re-runs all analyses from scratch.
- Even with cached sub-results, the async job flow is followed (job_id returned, poll for results).
- Each sub-result's data reflects whether it was freshly computed or from cache, but the bundle always charges full cost regardless.

---

## 5. Credit Cost Summary Table

All credit costs are **placeholders** -- exact values finalized in Phase 16 with cost-to-serve analysis.

| Endpoint | Credit Cost Formula | Floor | Ceiling | Free/Paid | When Charged |
|----------|-------------------|-------|---------|-----------|--------------|
| Comment Fetch | `ceil(limit / 50)` | 1 | 4 | Paid | On response (sync) |
| Emotion Analysis | `ceil(comment_count / 25)` | 1 | 8 | Paid | On job completion (async) |
| Transcript + Insights | `ceil(duration_minutes / 10)` | 1 | 12 | Paid | On job completion (async) |
| Multi-Video Comparison | 0 (flat) | 0 | 0 | Free | N/A |
| Emotion Leaderboard | 0 (flat) | 0 | 0 | Free | N/A |
| Full Analysis Bundle | Sum of parts (no discount) | 3 | 24 | Paid | On job completion (async) |
| Job Polling | 0 (flat) | 0 | 0 | Free | N/A |

**Notes:**
- Cache hits cost 0 credits on individual endpoints (when `force_refresh` is `false`).
- The Full Analysis Bundle always charges full cost regardless of which sub-parts were cached.
- Async endpoints charge on job completion, not on submission. Failed/timed-out jobs are not charged.
- The Transcript + Insights endpoint charges 0 credits when no transcript is available.

---

## 6. Endpoint Summary Matrix

Quick-reference table for all API endpoints.

| Endpoint | Method | URL Path | Behavior | Auth Required | Credit Cost | Cacheable |
|----------|--------|----------|----------|---------------|-------------|-----------|
| Comment Fetch | POST | `/api/v1/comments` | SYNC | Yes | 1-4 credits | Yes |
| Emotion Analysis | POST | `/api/v1/emotions/analyze` | ASYNC | Yes | 1-8 credits | Yes |
| Transcript + Insights | POST | `/api/v1/transcripts/analyze` | ASYNC | Yes | 0-12 credits | Yes |
| Multi-Video Comparison | GET | `/api/v1/compare` | SYNC | Yes | Free | No (live query) |
| Emotion Leaderboard | GET | `/api/v1/leaderboard` | SYNC | Yes | Free | No (live query) |
| Full Analysis Bundle | POST | `/api/v1/analyze/full` | ASYNC | Yes | 3-24 credits | Yes |
| Job Polling | GET | `/api/v1/jobs/{job_id}` | SYNC | Yes | Free | No |

---

## 7. Design Decisions & Rationale

| # | Decision | Rationale |
|---|----------|-----------|
| 1 | **snake_case field naming** for public API | Industry standard for public APIs (Stripe, GitHub, Twilio). Existing internal routes keep camelCase. A serialization layer transforms field names at the API boundary. |
| 2 | **Merged Transcript + Insights** into single endpoint | User decision. Simpler for developers: one call returns both transcript and AI insights. Avoids forcing two calls for tightly coupled data. |
| 3 | **Compare requires pre-analyzed videos** (no auto-analysis) | Keeps the endpoint fast and predictable. Auto-triggering analysis would make a GET endpoint behave like a long-running POST with credit charges -- confusing. |
| 4 | **Bundle always charges full cost** regardless of cached sub-parts | Simpler billing model. Avoids complex partial-charge calculations. Developers can use individual endpoints to benefit from per-endpoint caching savings. |
| 5 | **Consistent async pattern** even for cached results | No mixed sync/async behavior per endpoint. Async endpoints always return a job_id, even when serving from cache (job instantly resolves). Simplifies client implementation to one code path. |
| 6 | **Emotion set: 12 canonical values**, open-ended enum | Sourced from `constants/emotions.js` in the codebase (JOY, LOVE, SURPRISE, SADNESS, ANGER, FEAR, FUNNY, EDUCATIONAL, INSPIRING, QUESTIONS, SUGGESTIONS, SPAM). Open-ended to allow future additions without breaking clients. |
| 7 | **Job timeout: 5 minutes (300 seconds)** | Backend runs on Render (persistent Node.js, no function timeout). Normal analysis completes in 15-60s. 5 minutes provides ample buffer for Gemini API retries while preventing zombie jobs. |
| 8 | **Concurrency limit: 3 per API key** | Protects shared Gemini 250 RPD quota from single-user monopolization. At ~7.5 Gemini calls per analysis with 250 RPD, max ~33 analyses/day across all users. Adjustable per pricing tier in Phase 16. |
| 9 | **Cursor format: opaque string** | Implementation detail hidden from clients. Could be base64-encoded offset or YouTube pageToken wrapper. Clients must treat cursors as opaque strings, enabling internal format changes without breaking the API contract. |
| 10 | **Job ID format: `job_{type}_{random}`** | Self-describing (type prefix indicates which endpoint created it), non-guessable (random suffix), follows Stripe-style prefixed ID convention. More informative than bare UUIDs while remaining unique. |

---

## 8. Phase 13 Cross-References

This specification was directly influenced by Phase 13 risk assessment and deployment decisions.

| Phase 13 Reference | How It Influenced This Spec |
|--------------------|-----------------------------|
| **RISK-01** (Cookie auth cross-origin) | API key authentication assumed for the public API, not cookie-based. API keys avoid cross-origin complexities entirely. |
| **RISK-02** (InnerTube migration risk) | YouTube Data API v3 assumed for comment fetching (stable, documented, quota-tracked). InnerTube scraping rejected as unreliable. |
| **RISK-03** (Gemini 250 RPD quota) | Concurrency limit (3 per API key) and credit scaling protect the shared quota. Emotion analysis costs scale with comment count to reflect Gemini call consumption. |
| **RISK-06** (Vercel 60s timeout) | Async job pattern adopted for heavy endpoints (Emotion Analysis, Transcript+Insights, Full Bundle). Sync reserved for lightweight read operations (Comment Fetch, Compare, Leaderboard). |
| **DEPLOY-01** (Split deployment: Vercel + Render + Neon) | Backend on Render has no function timeout, justifying the 5-minute job timeout. pg-boss on Neon provides the async job queue infrastructure at $0 cost. |

---

## 9. Deferred Items

The following items are explicitly **out of scope** for this specification:

| Item | Reason Deferred |
|------|----------------|
| **Video/Channel Details Endpoint** | Not in API-01 through API-06 requirements. User requested it but agreed to defer to a future phase. |
| **Batching (multiple videos per call)** | One video per call for simplicity. Batching adds complexity to error handling, credit charging, and response format. |
| **Cost estimation endpoint** | Developers calculate costs from the documented formulas above. A dedicated endpoint adds maintenance burden for marginal value. |
| **Exact credit cost values** | Finalized in Phase 16 with first-principles cost-to-serve analysis. This spec documents the formulas and scaling patterns. |
| **Webhook delivery for job completion** | Polling is sufficient for v1. Webhooks add infrastructure complexity (delivery guarantees, retry logic, endpoint validation). |
| **Streaming/partial responses** | Full Analysis Bundle returns one complete response. Streaming partial results adds protocol complexity. |

---

## 10. Next Steps

### Phase 15 (API Platform Design) will define:
- Rate limits per tier per endpoint (requests/minute, requests/day matrix)
- Error response standardization and error handling patterns
- API versioning strategy (URL-based versioning, deprecation timeline, backward compatibility)
- Developer authentication flow (API key lifecycle: creation, rotation, revocation, per-request mechanism)
- Credit balance and usage endpoints (check remaining credits, query usage history)

### Phase 16 (Pricing Strategy) will finalize:
- Exact credit costs from first-principles cost-to-serve analysis (Gemini token cost, YouTube API units, compute time, storage)
- Pricing tiers (Free/Starter/Pro/Business) with credit allowances
- Free tier sustainability analysis
- Concurrency limit adjustments per pricing tier
- Pay-as-you-go overage pricing
