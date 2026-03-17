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
