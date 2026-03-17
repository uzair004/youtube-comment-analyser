# API Platform Design Specification

**Version:** 1.0
**Date:** 2026-03-17
**Phase:** 15 -- API Platform Design
**Depends on:** Phase 14 (API Endpoint Specifications)

This document specifies the cross-cutting API platform infrastructure that wraps the 6 product endpoints defined in Phase 14. It covers multi-channel deployment, authentication flows, standardized response format, error handling, rate limits, credit/usage visibility, versioning strategy, and cross-cutting concerns.

**Audience:** Developers integrating the YouTube Comment Analyzer API.

---

## Table of Contents

1. [Channels](#1-channels)
2. [Authentication](#2-authentication)
3. [Response Envelope](#3-response-envelope)
4. [Error Format](#4-error-format)
5. [Rate Limits](#5-rate-limits)
6. [Credits and Usage](#6-credits-and-usage)
7. [Versioning and Deprecation](#7-versioning-and-deprecation)
8. [Cross-Cutting Concerns](#8-cross-cutting-concerns)
9. [Phase 14 Reconciliation Notes](#9-phase-14-reconciliation-notes)
10. [Appendix -- Requirement Traceability](#10-appendix----requirement-traceability)

---

## 1. Channels

The API is deployed across three channels. Each channel handles authentication, billing, and rate limiting differently, but all channels return identical response payloads and error formats.

**Design principle:** Don't overcomplicate the solution such that it's hard to deploy on platforms or use by platform users.

### 1.1 Channel Overview

| Channel | Auth Method | Billing | Rate Limiting | Who Manages |
|---------|------------|---------|---------------|-------------|
| `standalone` | Bearer token (`sk_live_` / `sk_test_`) | Our billing | Our limits | Us |
| `rapidapi` | `X-RapidAPI-Key` | RapidAPI billing | RapidAPI limits | RapidAPI |
| `apify` | Apify API token | Apify billing | Apify limits | Apify |

### 1.2 Channel Detection Order

When a request arrives, the middleware determines the channel before any business logic executes. Detection is evaluated **in sequence** -- the first match wins:

1. **Check `X-RapidAPI-Proxy-Secret` header** -- If present and matches the stored secret (environment variable), channel = `rapidapi`.
2. **Check Apify Actor runtime context** -- If Apify Standby mode environment variables are present, channel = `apify`.
3. **Check `Authorization: Bearer sk_live_...` or `sk_test_...` header** -- If present and valid prefix, channel = `standalone`.
4. **No valid auth detected** -- Return `401 Unauthorized`.

**Why order matters:** RapidAPI appends the `X-RapidAPI-Proxy-Secret` header to every request it forwards to our backend. Checking it first prevents confusion if a RapidAPI user also sends an `Authorization` header. Similarly, Apify Standby context is checked before standalone keys to avoid misrouting platform requests.

### 1.3 Unified Logging

All requests are logged identically regardless of channel. Every log entry includes a `channel` tag (`apify`, `rapidapi`, or `standalone`) enabling filtering by deployment path. One log format, one log pipeline, three channels.

See [Section 8.3: Unified Logging](#83-unified-logging) for the full log field specification.

---

## 2. Authentication

Each channel has its own authentication flow. The API does **not** layer custom auth on top of platform channels -- platforms handle their own users; we handle standalone users.

### 2.1 Standalone Authentication

Standalone users authenticate with prefixed API keys via the `Authorization` header using the `Bearer` scheme.

**Auth header format:**

```
Authorization: Bearer sk_live_abc123def456
```

**Why Bearer:** The `Authorization: Bearer` pattern is the HTTP standard for carrying credentials (RFC 7235). Stripe, GitHub, OpenAI, and most modern APIs use this pattern. It is natively supported by OpenAPI documentation generators, HTTP client libraries, and API testing tools.

**Key format:**

| Prefix | Environment | Behavior |
|--------|------------|----------|
| `sk_live_` | Production | Full access, credits consumed, real data |
| `sk_test_` | Sandbox | Mock data returned, no credits consumed |

**One key per account.** Each subscription generates one API key. There is no multi-key management.

**Key lifecycle:**

1. **Create** -- Generate a key from the dashboard UI.
2. **Use** -- Include in `Authorization: Bearer <key>` header on every request.
3. **Rotate** -- Generate a new key from the dashboard UI. The old key is **instantly revoked** -- there is no grace period.

Rotation replaces revocation. To kill a compromised key, rotate to a new one; the old key dies immediately.

**Key management:** Dashboard UI only. There is no programmatic key management API.

**Test mode (`sk_test_`):**

- Returns mock data with realistic structure -- safe for development and integration testing.
- No credits are consumed.
- Same error format and error codes as live mode (developers can test error handling paths).
- Same rate limits apply (prevents abuse of test mode infrastructure).
- Test mode requests are logged with `mode: test` tag alongside the `channel` tag.

**curl example (standalone):**

```bash
curl -X POST https://api.example.com/api/v1/analyze/emotions \
  -H "Authorization: Bearer sk_live_abc123def456" \
  -H "Content-Type: application/json" \
  -d '{"video_id": "dQw4w9WgXcQ", "limit": 100}'
```

### 2.2 RapidAPI Authentication

Users on RapidAPI authenticate with their `X-RapidAPI-Key` header, which is managed entirely by RapidAPI. Our backend does **not** validate this key directly.

**How it works:**

1. The user sends a request to the RapidAPI proxy with their `X-RapidAPI-Key`.
2. RapidAPI validates the key, checks the user's subscription, and forwards the request to our backend.
3. RapidAPI appends an `X-RapidAPI-Proxy-Secret` header -- a unique secret per API, visible in the RapidAPI Provider Dashboard under the Security tab.
4. Our backend verifies the request came from RapidAPI by comparing `X-RapidAPI-Proxy-Secret` against the stored secret (environment variable).

**Verification steps:**

1. Check `X-RapidAPI-Proxy-Secret` header presence.
2. Compare value against stored secret.
3. If match -- channel = `rapidapi`, proceed.
4. If mismatch or missing -- treat as non-RapidAPI request (fall through to next detection step).

No custom auth layer is added on top of RapidAPI. RapidAPI handles user authentication, subscription management, and billing.

**curl example (RapidAPI):**

```bash
curl -X POST https://youtube-comment-analyzer.p.rapidapi.com/api/v1/analyze/emotions \
  -H "X-RapidAPI-Key: your_rapidapi_key_here" \
  -H "X-RapidAPI-Host: youtube-comment-analyzer.p.rapidapi.com" \
  -H "Content-Type: application/json" \
  -d '{"video_id": "dQw4w9WgXcQ", "limit": 100}'
```

### 2.3 Apify Authentication

Users on Apify authenticate with Apify API tokens, either via the `Authorization` header or the `?token=` query parameter (both supported by Apify).

**How it works:**

1. The Actor is deployed in Apify Standby mode, receiving HTTP requests like a web server.
2. Apify's infrastructure authenticates the user before forwarding the request to the Actor.
3. Our backend detects the Apify channel by checking Actor runtime context (environment variables indicating Standby mode execution).

No custom auth layer is added on top of Apify. Apify handles user authentication and billing.

**Note:** The exact Standby mode detection mechanism (specific environment variables or request metadata) is deferred to implementation (v1.3). The conceptual detection is: if the Actor runtime context indicates Standby mode execution, channel = `apify`.

---

## 3. Response Envelope

All endpoints across all channels return responses in a standardized envelope format.

> **Changes from Phase 14:** This specification supersedes Phase 14's response envelope. Phase 14 defined `{"success": true, "data": {...}, "meta": {...}}`. Phase 15 drops the `success` boolean -- the presence of `data` vs `error` as the top-level key is sufficient to distinguish success from failure, following the Stripe pattern. This is simpler and avoids the redundancy of a success field alongside an error object.

### 3.1 Success Response

```json
{
  "data": {
    "video_id": "dQw4w9WgXcQ",
    "emotions": [ ... ]
  },
  "meta": {
    "request_id": "req_abc123def456",
    "credits_used": 4,
    "credits_remaining": 843
  }
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `data` | object | The response payload, specific to each endpoint |
| `meta.request_id` | string | Unique request identifier (`req_` prefix + alphanumeric) |
| `meta.credits_used` | integer | Credits consumed by this request |
| `meta.credits_remaining` | integer | Credits remaining after this request |

### 3.2 Error Response

```json
{
  "error": {
    "type": "rate_limit",
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. You've used 5/5 requests per minute on the Free tier. Upgrade to Pro for higher limits.",
    "status": 429,
    "request_id": "req_def456ghi789",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/RATE_LIMIT_EXCEEDED"
  }
}
```

Error responses never contain a `data` key. Success responses never contain an `error` key. The top-level key is the discriminator.

### 3.3 Credit Metadata on Platform Channels

On platform channels (`rapidapi`, `apify`), the `credits_used` and `credits_remaining` fields in `meta` may be omitted since platforms handle billing independently. The `request_id` is always present regardless of channel.

### 3.4 Consistency Guarantee

The response envelope is identical across all endpoints and all channels. Developers can write a single response parser that works everywhere.

---

## 4. Error Format

### 4.1 Error Structure

All errors use a flat structure under the `error` key:

```json
{
  "error": {
    "type": "...",
    "code": "...",
    "message": "...",
    "status": 429,
    "request_id": "req_...",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/..."
  }
}
```

**Core error fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | Error category (fixed enum, see below) |
| `code` | string | Yes | Machine-readable error code in SCREAMING_SNAKE_CASE |
| `message` | string | Yes | Human-readable, actionable description |
| `status` | integer | Yes | HTTP status code (mirrors the response status) |
| `request_id` | string | Yes | Unique request identifier for support/debugging |
| `timestamp` | string | Yes | ISO 8601 timestamp of when the error occurred |
| `docs_url` | string | Yes | Link to documentation for this specific error code |

**Conditional error fields:**

| Field | Type | When Present | Description |
|-------|------|-------------|-------------|
| `param` | string | Validation errors | The specific parameter that failed validation |
| `retry_after` | integer | Rate limit errors | Seconds until the client should retry (also in `Retry-After` HTTP header) |
| `details` | array | Multiple validation errors | Array of individual validation failures |

### 4.2 Error Types

Error types are a fixed enum of 7 values. Every error code maps to exactly one type:

| Type | Description | Typical HTTP Status |
|------|-------------|-------------------|
| `authentication` | Invalid, expired, or missing credentials | 401 |
| `authorization` | Valid credentials but insufficient permissions | 403 |
| `validation` | Request parameters or body failed validation | 400 |
| `rate_limit` | Request rate or quota exceeded | 429 |
| `credits` | Insufficient credits for the operation | 402 |
| `not_found` | Requested resource does not exist | 404 |
| `server` | Internal server error or dependency failure | 500, 503 |

### 4.3 Error Code Catalog

The complete catalog of 15 error codes:

| Code | Type | HTTP Status | When |
|------|------|-------------|------|
| `INVALID_API_KEY` | `authentication` | 401 | Key doesn't exist, wrong prefix, malformed |
| `EXPIRED_API_KEY` | `authentication` | 401 | Key was rotated (old key used after rotation) |
| `MISSING_API_KEY` | `authentication` | 401 | No Authorization header provided (standalone only) |
| `RATE_LIMIT_EXCEEDED` | `rate_limit` | 429 | Per-minute request limit hit |
| `DAILY_QUOTA_EXCEEDED` | `rate_limit` | 429 | Daily request quota exhausted |
| `INSUFFICIENT_CREDITS` | `credits` | 402 | Not enough credits for this operation |
| `VALIDATION_FAILED` | `validation` | 400 | Request body/params failed validation |
| `INVALID_VIDEO_ID` | `validation` | 400 | Video ID format unrecognizable |
| `VIDEO_NOT_FOUND` | `not_found` | 404 | Video doesn't exist on YouTube |
| `JOB_NOT_FOUND` | `not_found` | 404 | Async job ID not found or expired |
| `ENDPOINT_NOT_FOUND` | `not_found` | 404 | URL path doesn't match any endpoint |
| `FORBIDDEN_TEST_MODE` | `authorization` | 403 | Test key (`sk_test_`) used on a live-only resource |
| `CONCURRENCY_LIMIT` | `rate_limit` | 429 | Maximum concurrent jobs reached (3 per API key) |
| `INTERNAL_ERROR` | `server` | 500 | Unhandled server error |
| `SERVICE_UNAVAILABLE` | `server` | 503 | Dependency down (Gemini API, YouTube Data API) |

### 4.4 Error Response Examples

**Example 1: Authentication failure (401)**

```
HTTP/1.1 401 Unauthorized
Content-Type: application/json
```

```json
{
  "error": {
    "type": "authentication",
    "code": "INVALID_API_KEY",
    "message": "The API key provided is invalid. Check that your key starts with sk_live_ or sk_test_ and hasn't been rotated.",
    "status": 401,
    "request_id": "req_abc123def456",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/INVALID_API_KEY"
  }
}
```

**Example 2: Rate limit exceeded (429)**

```
HTTP/1.1 429 Too Many Requests
Content-Type: application/json
Retry-After: 45
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1774195845
```

```json
{
  "error": {
    "type": "rate_limit",
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. You've used 5/5 requests per minute on the Free tier. Upgrade to Pro for higher limits.",
    "status": 429,
    "request_id": "req_def456ghi789",
    "timestamp": "2026-03-17T10:30:00Z",
    "retry_after": 45,
    "docs_url": "https://docs.example.com/errors/RATE_LIMIT_EXCEEDED"
  }
}
```

**Example 3: Insufficient credits (402)**

```
HTTP/1.1 402 Payment Required
Content-Type: application/json
```

```json
{
  "error": {
    "type": "credits",
    "code": "INSUFFICIENT_CREDITS",
    "message": "Not enough credits. This request requires 4 credits but you have 2 remaining. Add credits at /dashboard/billing.",
    "status": 402,
    "request_id": "req_ghi789jkl012",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/INSUFFICIENT_CREDITS"
  }
}
```

**Example 4: Validation error with multiple details (400)**

```
HTTP/1.1 400 Bad Request
Content-Type: application/json
```

```json
{
  "error": {
    "type": "validation",
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed. See details for specific issues.",
    "status": 400,
    "request_id": "req_jkl012mno345",
    "timestamp": "2026-03-17T10:30:00Z",
    "details": [
      {
        "param": "video_id",
        "code": "INVALID_FORMAT",
        "message": "video_id must be an 11-character YouTube ID or valid YouTube URL"
      },
      {
        "param": "limit",
        "code": "OUT_OF_RANGE",
        "message": "limit must be between 1 and 500"
      }
    ],
    "docs_url": "https://docs.example.com/errors/VALIDATION_FAILED"
  }
}
```

**Example 5: Server error with sanitized message (500)**

```
HTTP/1.1 500 Internal Server Error
Content-Type: application/json
```

```json
{
  "error": {
    "type": "server",
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred. Please try again or contact support with request_id req_mno345pqr678.",
    "status": 500,
    "request_id": "req_mno345pqr678",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/INTERNAL_ERROR"
  }
}
```

Note: 500-level errors return a generic message with the `request_id` only. Internal details (stack traces, database errors, third-party error messages) are never leaked to the client.

### 4.5 Multiple Validation Errors

When a request has multiple validation failures, the API returns all of them at once in the `details` array rather than failing on the first one:

```json
{
  "error": {
    "type": "validation",
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed. See details for specific issues.",
    "status": 400,
    "request_id": "req_...",
    "timestamp": "...",
    "details": [
      {"param": "video_id", "code": "INVALID_FORMAT", "message": "..."},
      {"param": "limit", "code": "OUT_OF_RANGE", "message": "..."}
    ],
    "docs_url": "https://docs.example.com/errors/VALIDATION_FAILED"
  }
}
```

Each entry in `details` contains:
- `param` -- the parameter name that failed
- `code` -- a specific validation error code
- `message` -- human-readable description of what's wrong

### 4.6 Error Behavior Notes

- **Deprecation warnings** are communicated via `Sunset` and `Deprecation` HTTP headers (RFC 8594) -- they are **never** included in the response body. See [Section 7: Versioning and Deprecation](#7-versioning-and-deprecation).
- **Test mode** (`sk_test_` keys) returns the same error format with realistic error codes and messages. Developers can fully test error handling paths in sandbox mode.
- **Same error detail level** for all environments. There is no dev-mode vs prod-mode distinction in error responses.
- **402 Payment Required** is used for insufficient credits (not 403), clearly distinguishing "can't afford" from "not allowed."

---

## 5. Rate Limits

### 5.1 Rate Limit Model

Rate limits apply to the **standalone channel only**. Platform channels (RapidAPI, Apify) enforce their own rate limits -- the matrix below does not apply to platform users.

Standalone uses a simple 3-tier model:

| Tier | Description |
|------|-------------|
| **Free** | Low limits, intentionally restrictive to encourage upgrade |
| **Pro** | Moderate limits for production use |
| **Enterprise** | High limits, custom/negotiated on request |

Each cell in the matrix specifies two dimensions:
- **Requests per minute (rpm)** -- burst protection against short spikes
- **Requests per day (rpd)** -- quota protection against sustained usage

### 5.2 Rate Limit Matrix

| Endpoint | Free (rpm/rpd) | Pro (rpm/rpd) | Enterprise (rpm/rpd) |
|----------|---------------|--------------|---------------------|
| `POST /api/v1/comments/fetch` | 5 / 100 | 30 / 1,000 | 120 / 10,000 |
| `POST /api/v1/analyze/emotions` | 3 / 50 | 20 / 500 | 100 / 5,000 |
| `POST /api/v1/transcript` | 3 / 50 | 20 / 500 | 100 / 5,000 |
| `POST /api/v1/compare` | 2 / 30 | 10 / 300 | 60 / 3,000 |
| `GET /api/v1/leaderboard` | 10 / 200 | 60 / 2,000 | 200 / 20,000 |
| `POST /api/v1/bundle` | 2 / 20 | 10 / 200 | 60 / 2,000 |
| `GET /api/v1/credits/balance` | 10 / 500 | 30 / 1,000 | 60 / 5,000 |
| `GET /api/v1/credits/usage` | 5 / 200 | 20 / 500 | 60 / 2,000 |

### 5.3 Matrix Rationale

- **Read-only endpoints** (Leaderboard, Credit Balance) get higher limits because they are lightweight database reads with no external API calls.
- **AI-heavy endpoints** (Emotions, Transcript, Bundle, Compare) get lower limits because each request triggers Gemini API calls, which are constrained by a system-wide 250 RPD quota (Phase 13, RISK-03).
- **Free tier** is intentionally restrictive to encourage upgrade to Pro.
- **Enterprise tier** allows custom/negotiated limits for high-volume customers.
- **System-wide throughput** is capped by the Gemini quota. Rate limits are per-user guardrails; actual system capacity is managed via the pg-boss job queue (Phase 13 decision). If many users hit their per-user limits simultaneously, the queue serializes requests to stay within the Gemini budget.

### 5.4 Rate Limit Headers

Rate limit headers are returned **only on 429 errors**, not on every response.

**Headers on 429 responses:**

| Header | Type | Description |
|--------|------|-------------|
| `X-RateLimit-Limit` | integer | Maximum requests allowed in the current window |
| `X-RateLimit-Remaining` | integer | Requests remaining in the current window (always `0` on 429) |
| `X-RateLimit-Reset` | integer | Unix timestamp (seconds) when the current window resets |
| `Retry-After` | integer | Seconds until the client should retry |

Standard header names are used (not namespaced). On platform channels, platform-specific rate limit headers take precedence over ours.

**Proactive capacity checking:** Since rate limit headers are not included on success responses, developers should use the credit balance endpoint (`GET /api/v1/credits/balance`) as a proactive mechanism to check capacity before making expensive calls.

---

## 6. Credits and Usage

### 6.1 Applicability

Credit balance and usage endpoints apply to the **standalone channel only**. On platform channels (`rapidapi`, `apify`), platforms handle billing -- credit endpoints are not available and will return `ENDPOINT_NOT_FOUND`.

Every response across **all channels** includes `credits_used` and `credits_remaining` in the `meta` object (Phase 14 decision). On platform channels where credits don't apply, these fields may be omitted.

### 6.2 Credit Balance Endpoint

Check current credit balance, allocation, and reset date.

**Request:**

```
GET /api/v1/credits/balance
Authorization: Bearer sk_live_abc123
```

**Response:**

```json
{
  "data": {
    "credits_remaining": 847,
    "credits_total": 1000,
    "credits_used": 153,
    "tier": "pro",
    "resets_at": "2026-04-01T00:00:00Z"
  },
  "meta": {
    "request_id": "req_xyz789abc012"
  }
}
```

**Response fields:**

| Field | Type | Description |
|-------|------|-------------|
| `credits_remaining` | integer | Credits available for use |
| `credits_total` | integer | Total credits allocated for the current billing period |
| `credits_used` | integer | Credits consumed in the current billing period |
| `tier` | string | Current subscription tier (`free`, `pro`, `enterprise`) |
| `resets_at` | string | ISO 8601 timestamp for next monthly credit reset (aligned with billing cycle) |

Credits reset monthly. Exact pricing and credit allocations per tier are defined in Phase 16.

### 6.3 Credit Usage History Endpoint

Query credit usage records for a date range with pagination.

**Request:**

```
GET /api/v1/credits/usage?start_date=2026-03-01&end_date=2026-03-17&page=1&per_page=50
Authorization: Bearer sk_live_abc123
```

**Request parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `start_date` | string | Yes | -- | ISO 8601 date, beginning of query range |
| `end_date` | string | Yes | -- | ISO 8601 date, end of query range |
| `page` | integer | No | 1 | Page number |
| `per_page` | integer | No | 50 | Results per page (max 100) |

**Response:**

```json
{
  "data": {
    "usage": [
      {
        "id": "use_abc123def456",
        "endpoint": "/api/v1/analyze/emotions",
        "credits_used": 4,
        "video_id": "dQw4w9WgXcQ",
        "created_at": "2026-03-17T10:30:00Z",
        "cached": false
      }
    ],
    "summary": {
      "total_credits_used": 153,
      "total_requests": 42,
      "period_start": "2026-03-01T00:00:00Z",
      "period_end": "2026-03-17T00:00:00Z"
    },
    "pagination": {
      "page": 1,
      "per_page": 50,
      "total": 42,
      "has_more": false
    }
  },
  "meta": {
    "request_id": "req_abc456def789"
  }
}
```

**Usage record fields:**

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique usage record identifier (`use_` prefix) |
| `endpoint` | string | The API endpoint that consumed credits |
| `credits_used` | integer | Credits consumed by this request |
| `video_id` | string | The YouTube video ID (if applicable) |
| `created_at` | string | ISO 8601 timestamp of the request |
| `cached` | boolean | Whether the request used cached data (credits are still charged per Phase 14 bundle decision) |

**Notes:**
- This endpoint returns credit usage records only, not full request logs. Request history (with request/response details) is viewable in the dashboard only, not via API.
- The `cached` field indicates whether cached data was served. Credits are still charged for cached responses (Phase 14 bundle pricing decision -- simpler billing model).

---

## 7. Versioning and Deprecation

### 7.1 URL-Based Versioning

All endpoints are prefixed with the major version in the URL path:

```
/api/v1/analyze/emotions
/api/v1/comments/fetch
/api/v1/credits/balance
```

The version is in the URL path -- not in headers or query parameters. Only major versions appear in the URL; minor and patch changes are backward-compatible and do not change the URL.

### 7.2 Backward Compatibility Guarantees

Within a major version, the following changes are **safe (non-breaking)**:

- Adding new endpoints
- Adding new optional request parameters
- Adding new fields to response objects
- Adding new error codes
- Adding new enum values

The following changes are **breaking (require a new major version)**:

- Removing or renaming existing fields
- Changing field types
- Removing endpoints
- Changing required parameters
- Changing error code semantics

### 7.3 Deprecation Timeline

The API follows a 12-month deprecation timeline:

| Milestone | Timing | Action |
|-----------|--------|--------|
| Deprecation announced | Month 0 | `Deprecation` header added to all responses on the deprecated version |
| Sunset date published | Month 6 | `Sunset` header added with exact removal date |
| Version removed | Month 12 | Deprecated version returns `410 Gone` for all requests |

**Deprecation headers follow RFC 8594:**

```
HTTP/1.1 200 OK
Deprecation: Sat, 01 Mar 2027 00:00:00 GMT
Sunset: Sun, 01 Sep 2027 00:00:00 GMT
Link: <https://docs.example.com/migration/v1-to-v2>; rel="deprecation"
```

- `Deprecation` -- the date when the version was officially deprecated
- `Sunset` -- the date when the version will be removed
- `Link` with `rel="deprecation"` -- URL to the migration guide

Deprecation is communicated **only via HTTP headers**, never in the response body. This keeps the response payload clean and lets HTTP-aware clients and monitoring tools detect deprecation automatically.

---

## 8. Cross-Cutting Concerns

### 8.1 Idempotency

The `Idempotency-Key` header is supported on all `POST` endpoints (async job submission). `GET` endpoints are inherently idempotent and do not need an idempotency key.

**Behavior:**

- The client generates a unique key (UUID or string, max 255 characters) and sends it in the `Idempotency-Key` header.
- If a duplicate request arrives within the **24-hour idempotency window**, the API returns the original response without re-processing.
- After 24 hours, the key expires and a new request with the same key is processed normally.

**Example:**

```bash
curl -X POST https://api.example.com/api/v1/analyze/emotions \
  -H "Authorization: Bearer sk_live_abc123def456" \
  -H "Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{"video_id": "dQw4w9WgXcQ", "limit": 100}'
```

### 8.2 Test Mode

Keys with the `sk_test_` prefix activate sandbox mode:

- **Mock data** with realistic structure is returned -- no external API calls are made.
- **No credits** are consumed.
- **Same error format** and error codes as live mode -- developers can test error handling paths without consuming real resources.
- **Same rate limits** apply as live mode -- prevents abuse of test infrastructure.
- **Logged with `mode: test`** alongside the `channel` tag for filtering.

Test mode is designed so developers can build and test their integration end-to-end before switching to `sk_live_` keys for production.

### 8.3 Unified Logging

All requests are logged identically regardless of channel or mode. Every log entry includes the following fields:

| Field | Type | Description |
|-------|------|-------------|
| `channel` | string | `apify`, `rapidapi`, or `standalone` |
| `mode` | string | `live` or `test` |
| `request_id` | string | Unique request identifier (`req_` prefix) |
| `endpoint` | string | The API endpoint path (e.g., `/api/v1/analyze/emotions`) |
| `status_code` | integer | HTTP response status code |
| `credits_used` | integer | Credits consumed (0 for test mode and platform channels) |
| `latency_ms` | integer | Request processing time in milliseconds |
| `timestamp` | string | ISO 8601 timestamp |

One log format, one log pipeline, filterable by any field. Request history (including full request/response details) is viewable in the dashboard only -- not via API.

### 8.4 Request IDs

Every request is assigned a unique identifier:

- **Format:** `req_` prefix + random alphanumeric string (e.g., `req_abc123def456ghi789`)
- **Included in every response** -- in `meta.request_id` for success responses and `error.request_id` for error responses.
- **Unique per request** -- no two requests share a request ID.
- **Purpose:** Support and debugging. Users can reference the request ID when contacting support. Internal teams can trace logs by request ID.

---

## 9. Phase 14 Reconciliation Notes

Phase 15 is the canonical API platform specification. The following changes reconcile Phase 14's endpoint-level conventions with the platform-wide design:

### 9.1 Response Envelope

**Phase 14:** `{"success": true, "data": {...}, "meta": {...}}`
**Phase 15 (canonical):** `{"data": {...}, "meta": {"request_id": "...", "credits_used": N, "credits_remaining": N}}`

The `success` boolean has been dropped. The presence of `data` vs `error` as the top-level key is the discriminator (Stripe pattern). This is simpler and avoids redundancy.

### 9.2 Error Format

**Phase 14:** Basic error catalog with 16 codes and HTTP status mappings.
**Phase 15 (canonical):** Richer error specification with 15 codes, 7 typed categories, conditional fields (`param`, `retry_after`, `details`), and full JSON examples. Phase 15 is now the authoritative error specification.

### 9.3 Credit Metadata

**Unchanged.** Both phases agree: `credits_used` and `credits_remaining` are included in the `meta` object on every response (standalone channel). This was a Phase 14 decision that Phase 15 preserves.

### 9.4 Endpoint Schemas

**Unchanged.** All Phase 14 endpoint request/response schemas remain valid. Only the outer envelope wrapper changes (removal of `success` field). The `data` payload for each endpoint is exactly as Phase 14 defined.

---

## 10. Appendix -- Requirement Traceability

| Requirement | Description | Section(s) | Status |
|-------------|-------------|-----------|--------|
| API-07 | Credit balance and usage endpoints documented | [Section 6: Credits and Usage](#6-credits-and-usage) | Specified |
| API-08 | Rate limits per tier per endpoint documented | [Section 5: Rate Limits](#5-rate-limits) | Specified |
| API-09 | Standardized error response format defined across all endpoints | [Section 3: Response Envelope](#3-response-envelope), [Section 4: Error Format](#4-error-format) | Specified |
| API-10 | API versioning and deprecation strategy documented | [Section 7: Versioning and Deprecation](#7-versioning-and-deprecation) | Specified |
| API-11 | Developer authentication flow documented (API key lifecycle) | [Section 1: Channels](#1-channels), [Section 2: Authentication](#2-authentication) | Specified |

---

*Phase: 15-api-platform-design*
*Version: 1.0*
*Date: 2026-03-17*
