# Phase 15: API Platform Design - Research

**Researched:** 2026-03-17
**Domain:** API platform infrastructure specification (authentication, errors, rate limits, versioning, credits)
**Confidence:** HIGH

## Summary

Phase 15 is a documentation-only phase that specifies the API platform infrastructure wrapping the 6 endpoints defined in Phase 14. The core challenge is designing conventions that work across three deployment channels (Apify Standby, RapidAPI proxy, standalone) without creating conflicts. The user has made extensive locked decisions in CONTEXT.md covering error format, auth flow, rate limit model, and versioning strategy -- leaving discretionary choices around specific auth header format, rate limit numbers, deprecation timeline, credit/usage schemas, and error code catalog.

The research focuses on industry-standard patterns for each domain, identifies where Phase 14's existing envelope needs reconciliation with Phase 15's richer format, and provides concrete recommendations for the discretionary areas. Since this is spec-only (no code), the deliverable is a comprehensive API Platform Design document that developers can use as a reference.

**Primary recommendation:** Produce a single API Platform Design specification document organized by domain (channels, auth, errors, rate limits, versioning, credits) with copy-paste-ready examples for each channel. Use `Authorization: Bearer sk_live_...` for standalone auth (industry standard). Reconcile Phase 14's `success` boolean envelope with Phase 15's richer format by treating Phase 15 as the canonical specification.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Three deployment channels:** Apify (Standby mode), RapidAPI (proxy), standalone (direct)
- Both Apify and RapidAPI handle auth, billing, API keys, and rate limiting for their users
- Standalone channel has our own auth and billing
- **Channel-aware routing:** Detect channel from request headers -- RapidAPI via `X-RapidAPI-Proxy-Secret`, Apify via Actor context, standalone via our `sk_live_`/`sk_test_` keys
- Channel detection is **documented in the spec** (not hidden as internal detail) -- a "Channels" section explains all three paths
- All requests logged identically with a `channel` tag (apify/rapidapi/standalone) -- one log format, filterable
- **Design principle:** Don't overcomplicate the solution such that it's hard to deploy on platforms or use by platform users
- **Flat error structure** with code + message: `{"error": {"type": "...", "code": "...", "message": "...", "status": 429}}`
- **Error codes:** SCREAMING_SNAKE_CASE (e.g., `RATE_LIMIT_EXCEEDED`, `INVALID_API_KEY`, `INSUFFICIENT_CREDITS`)
- **Error types:** Fixed enum of 7 types: `authentication`, `authorization`, `validation`, `rate_limit`, `credits`, `not_found`, `server`
- **Actionable messages** telling developers exactly what went wrong and how to fix it
- **request_id** on every error response, **timestamp** in ISO 8601, **docs_url** per error code
- **param field** for validation errors, **retry_after** on rate limit errors (body AND Retry-After header)
- **Multiple validation errors** via `details` array
- **402 Payment Required** for insufficient credits
- **500-level errors:** Generic message + request_id only -- don't leak internals
- **Same error detail level** for all environments (no dev-mode vs prod-mode)
- **Deprecation warnings** via Sunset and Deprecation HTTP headers (RFC standard) -- not in response body
- **Idempotency-Key header** supported
- Request history viewable in **dashboard only** (not via API endpoint)
- **Standardized response envelope:** Success: `{"data": {...}, "meta": {"request_id": "..."}}`, Error: `{"error": {...}}`
- **Prefixed API keys:** `sk_live_abc123` / `sk_test_abc123`
- **One key per account** -- rotation replaces revocation (instant)
- **Key management:** Dashboard UI only -- no programmatic key management API
- **Test mode (sk_test_):** Sandbox returning mock data, no credits consumed
- **RapidAPI auth:** Users authenticate with `X-RapidAPI-Key`, backend verifies via `X-RapidAPI-Proxy-Secret`
- **Apify auth:** Users authenticate with Apify API tokens within Standby mode context
- **No custom auth layer** on top of platforms
- **Simple 3-tier model** for standalone: Free (low limits), Pro (moderate), Enterprise (high/custom)
- Rate limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) returned **only on 429 errors**
- Both **requests-per-minute** (burst) and **requests-per-day** (quota) documented
- Phase 14 decided: every response includes `{ credits_used, credits_remaining }` in the body
- Credit endpoints only apply to standalone channel
- **URL-based versioning** (e.g., `/v1/analyze`)
- Deprecation communicated via standard HTTP headers (Sunset, Deprecation)

### Claude's Discretion
- Exact auth header format for standalone (Bearer vs X-API-Key)
- Rate limit numbers per tier per endpoint (the matrix values)
- API versioning deprecation timeline length
- Credit balance/usage endpoint request/response schemas
- Exact error code catalog (which codes map to which situations)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| API-07 | Credit balance and usage endpoints documented | Credit/usage endpoint patterns section; schema recommendations for GET /credits/balance and GET /credits/usage |
| API-08 | Rate limits per tier per endpoint documented | Rate limit matrix design section; 3-tier model with per-endpoint values |
| API-09 | Standardized error response format defined across all endpoints | Error format section; flat structure with type/code/message, 7 error types, full error catalog |
| API-10 | API versioning and deprecation strategy documented | Versioning section; URL-path /v1/, Sunset + Deprecation headers, deprecation timeline |
| API-11 | Developer authentication flow documented (API key lifecycle) | Auth section; multi-channel auth flows, standalone key lifecycle (create/rotate/revoke) |

</phase_requirements>

## Architecture Patterns

### Recommended Document Structure

```
API-PLATFORM-DESIGN.md
  1. Channels (3 deployment paths)
  2. Authentication (per-channel flows + standalone lifecycle)
  3. Response Envelope (standardized success/error)
  4. Error Format (codes, types, examples)
  5. Rate Limits (matrix + headers)
  6. Credits & Usage (balance/usage endpoints)
  7. Versioning & Deprecation (strategy + timeline)
  8. Cross-Cutting Concerns (idempotency, logging, test mode)
```

### Pattern 1: Envelope Reconciliation with Phase 14

**What:** Phase 14 defined a response envelope with `{"success": true, "data": {...}, "meta": {...}}`. Phase 15 CONTEXT specifies `{"data": {...}, "meta": {"request_id": "..."}}` (no `success` field). The Phase 15 error format is also richer than Phase 14's.

**Recommendation:** Phase 15 is the canonical platform spec. The envelope should be:
- Success: `{"data": {...}, "meta": {"request_id": "req_...", "credits_used": N, "credits_remaining": N}}`
- Error: `{"error": {"type": "...", "code": "...", "message": "...", "status": N, "request_id": "req_...", "timestamp": "...", "docs_url": "..."}}`
- Drop the `"success": true/false` field -- the presence of `data` vs `error` key is sufficient (Stripe pattern). Note this as a reconciliation point for the planner to call out explicitly.

### Pattern 2: Multi-Channel Auth Detection

**What:** Request arrives, middleware determines channel before any business logic.

**Detection order (evaluated in sequence):**
1. Check `X-RapidAPI-Proxy-Secret` header -- if present and matches stored secret, channel = `rapidapi`
2. Check Apify Actor context (request metadata from Standby mode) -- if present, channel = `apify`
3. Check `Authorization: Bearer sk_live_...` or `sk_test_...` header -- if present, channel = `standalone`
4. No valid auth detected -- return 401

**Why order matters:** RapidAPI adds its proxy secret header to every request it forwards. Checking it first prevents confusion if a RapidAPI user also sends an Authorization header.

### Pattern 3: Rate Limit Matrix Design

**What:** A 2D matrix: endpoint (rows) x tier (columns) with two values per cell (requests/min, requests/day).

**Recommended matrix structure:**

| Endpoint | Free (rpm/rpd) | Pro (rpm/rpd) | Enterprise (rpm/rpd) |
|----------|---------------|--------------|---------------------|
| Comment Fetch | 5/100 | 30/1000 | 120/10000 |
| Emotion Analysis | 3/50 | 20/500 | 100/5000 |
| Transcript + Insights | 3/50 | 20/500 | 100/5000 |
| Multi-Video Comparison | 2/30 | 10/300 | 60/3000 |
| Emotion Leaderboard | 10/200 | 60/2000 | 200/20000 |
| Full Analysis Bundle | 2/20 | 10/200 | 60/2000 |
| Credit Balance | 10/500 | 30/1000 | 60/5000 |
| Credit Usage History | 5/200 | 20/500 | 60/2000 |

**Rationale:**
- Read-only endpoints (Leaderboard, Credit Balance) get higher limits
- AI-heavy endpoints (Analysis, Bundle, Comparison) get lower limits due to Gemini quota constraints (250 RPD from Phase 13)
- Free tier is intentionally restrictive to encourage upgrade
- Enterprise allows custom/negotiated limits

### Anti-Patterns to Avoid
- **Leaking platform internals:** Don't expose Apify run IDs or RapidAPI subscription details in API responses. Use channel-agnostic fields.
- **Different error formats per channel:** All three channels MUST return identical error payloads. Only the auth mechanism differs.
- **Rate limit headers on every response:** CONTEXT explicitly says only on 429 errors. Don't add them to success responses.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Error format invention | Custom error schema | Stripe-style flat error with type/code pattern | Well-understood by developers, documented by user |
| Rate limit algorithm design | Custom token bucket | Documented matrix + standard headers (RFC draft) | This phase is spec-only; implementation is v1.3 |
| Deprecation signaling | Custom response fields | RFC 8594 Sunset header + Deprecation header | Standards-based, client libraries auto-detect |
| Idempotency semantics | Custom replay logic | Standard Idempotency-Key header pattern (Stripe) | Well-documented pattern, spec only needs to describe behavior |

## Common Pitfalls

### Pitfall 1: Envelope Inconsistency Between Phase 14 and Phase 15

**What goes wrong:** Phase 14 uses `{"success": true/false, ...}` while Phase 15 CONTEXT specifies `{"data": {...}, "meta": {...}}` without `success`. If not reconciled, the spec contradicts itself.
**Why it happens:** Two phases designed the same surface area at different times.
**How to avoid:** Phase 15 spec explicitly states it supersedes Phase 14's envelope definition. Include a "Changes from Phase 14" note.
**Warning signs:** Planner creates tasks that reference both formats without reconciling.

### Pitfall 2: Platform Auth Leaking Into Standalone Spec

**What goes wrong:** Specifying RapidAPI or Apify auth details in standalone documentation confuses developers.
**Why it happens:** Three channels sharing one spec document.
**How to avoid:** Clear channel-specific sections. Each auth flow documented independently. Standalone developers never see RapidAPI headers mentioned in their quickstart.

### Pitfall 3: Rate Limits Conflicting with Gemini Quota

**What goes wrong:** Setting per-tier limits that, in aggregate across all users, exceed the Gemini 250 RPD quota.
**Why it happens:** Rate limits set per-user without considering system-wide capacity.
**How to avoid:** Note in spec that the 250 RPD Gemini constraint means system-wide throughput caps exist. Rate limits are per-user guardrails; actual system capacity requires server-side queuing (documented in Phase 13 pg-boss decision).

### Pitfall 4: Forgetting Test Mode Behavior in Error Spec

**What goes wrong:** Error examples only show live mode. Test mode (`sk_test_`) should also return realistic error responses so developers can test error handling.
**Why it happens:** Test mode is an afterthought.
**How to avoid:** Explicitly state that test mode returns the same error format with realistic codes. Include a test-mode-specific section.

### Pitfall 5: Rate Limit Headers Only on 429 But Clients Need Proactive Info

**What goes wrong:** Developers can't proactively back off because they only learn about limits when they hit them.
**Why it happens:** User decision to only send headers on 429.
**How to avoid:** This is a locked decision -- document it clearly. Recommend the credit balance endpoint as the proactive mechanism (check balance before making expensive calls).

## Code Examples

### Standalone Auth Header (Recommendation: Bearer)

```
Authorization: Bearer sk_live_abc123def456
```

**Why Bearer over X-API-Key:**
- `Authorization` header is the HTTP standard for carrying credentials (RFC 7235)
- `Bearer` scheme is universally supported by HTTP clients, API testing tools (Postman, curl), and documentation generators (OpenAPI)
- Stripe, GitHub, OpenAI, and most modern APIs use `Authorization: Bearer <token>`
- Libraries and frameworks auto-handle `Authorization` header (e.g., axios interceptors, fetch headers)
- `X-API-Key` is a non-standard custom header that requires extra documentation and client configuration

**Confidence:** HIGH -- this is the clear industry standard for API key auth in 2025-2026.

### Error Response Examples

**Authentication failure (standalone):**
```json
HTTP/1.1 401 Unauthorized

{
  "error": {
    "type": "authentication",
    "code": "INVALID_API_KEY",
    "message": "The API key provided is invalid. Check that your key starts with sk_live_ or sk_test_ and hasn't been rotated.",
    "status": 401,
    "request_id": "req_abc123",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/INVALID_API_KEY"
  }
}
```

**Rate limit exceeded:**
```json
HTTP/1.1 429 Too Many Requests
Retry-After: 45
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1710672645

{
  "error": {
    "type": "rate_limit",
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. You've used 5/5 requests per minute on the Free tier. Upgrade to Pro for higher limits.",
    "status": 429,
    "request_id": "req_def456",
    "timestamp": "2026-03-17T10:30:00Z",
    "retry_after": 45,
    "docs_url": "https://docs.example.com/errors/RATE_LIMIT_EXCEEDED"
  }
}
```

**Insufficient credits:**
```json
HTTP/1.1 402 Payment Required

{
  "error": {
    "type": "credits",
    "code": "INSUFFICIENT_CREDITS",
    "message": "Not enough credits. This request requires 4 credits but you have 2 remaining. Add credits at /dashboard/billing.",
    "status": 402,
    "request_id": "req_ghi789",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/INSUFFICIENT_CREDITS"
  }
}
```

**Validation error (multiple):**
```json
HTTP/1.1 400 Bad Request

{
  "error": {
    "type": "validation",
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed. See details for specific issues.",
    "status": 400,
    "request_id": "req_jkl012",
    "timestamp": "2026-03-17T10:30:00Z",
    "details": [
      {"param": "video_id", "code": "INVALID_FORMAT", "message": "video_id must be an 11-character YouTube ID or valid YouTube URL"},
      {"param": "limit", "code": "OUT_OF_RANGE", "message": "limit must be between 1 and 500"}
    ],
    "docs_url": "https://docs.example.com/errors/VALIDATION_FAILED"
  }
}
```

**Server error (sanitized):**
```json
HTTP/1.1 500 Internal Server Error

{
  "error": {
    "type": "server",
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred. Please try again or contact support with request_id req_mno345.",
    "status": 500,
    "request_id": "req_mno345",
    "timestamp": "2026-03-17T10:30:00Z",
    "docs_url": "https://docs.example.com/errors/INTERNAL_ERROR"
  }
}
```

### Error Code Catalog (Recommended)

| Code | Type | HTTP Status | When |
|------|------|-------------|------|
| INVALID_API_KEY | authentication | 401 | Key doesn't exist, wrong prefix, malformed |
| EXPIRED_API_KEY | authentication | 401 | Key was rotated (old key used) |
| MISSING_API_KEY | authentication | 401 | No Authorization header provided |
| RATE_LIMIT_EXCEEDED | rate_limit | 429 | Per-minute or per-day limit hit |
| DAILY_QUOTA_EXCEEDED | rate_limit | 429 | Daily request quota exhausted |
| INSUFFICIENT_CREDITS | credits | 402 | Not enough credits for this operation |
| VALIDATION_FAILED | validation | 400 | Request body/params failed validation |
| INVALID_VIDEO_ID | validation | 400 | Video ID format unrecognizable |
| VIDEO_NOT_FOUND | not_found | 404 | Video doesn't exist on YouTube |
| JOB_NOT_FOUND | not_found | 404 | Async job ID not found |
| ENDPOINT_NOT_FOUND | not_found | 404 | URL path doesn't match any endpoint |
| FORBIDDEN_TEST_MODE | authorization | 403 | Test key used on live-only resource |
| CONCURRENCY_LIMIT | rate_limit | 429 | Max concurrent jobs (3) reached |
| INTERNAL_ERROR | server | 500 | Unhandled server error |
| SERVICE_UNAVAILABLE | server | 503 | Dependency down (Gemini, YouTube API) |

### Credit Balance Endpoint (Recommended Schema)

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
    "request_id": "req_xyz789"
  }
}
```

### Credit Usage History Endpoint (Recommended Schema)

```
GET /api/v1/credits/usage?start_date=2026-03-01&end_date=2026-03-17&page=1&per_page=50
Authorization: Bearer sk_live_abc123
```

**Response:**
```json
{
  "data": {
    "usage": [
      {
        "id": "use_abc123",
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
    "request_id": "req_abc456"
  }
}
```

### Versioning and Deprecation Headers

```
HTTP/1.1 200 OK
Deprecation: Sat, 01 Mar 2027 00:00:00 GMT
Sunset: Sun, 01 Jun 2027 00:00:00 GMT
Link: <https://docs.example.com/migration/v1-to-v2>; rel="deprecation"
```

## Domain-Specific Findings

### Auth Header: Bearer Recommended (Claude's Discretion)

**Decision: Use `Authorization: Bearer sk_live_...`**

Evidence:
- Stripe, GitHub, OpenAI all use `Authorization: Bearer <token>` for API key auth
- The `Authorization` header is the HTTP standard (RFC 7235) for carrying credentials
- Bearer scheme is natively supported by OpenAPI/Swagger documentation generators
- `X-API-Key` is a non-standard custom header that requires extra documentation
- The `sk_live_`/`sk_test_` prefix is already Stripe-like, making Bearer natural

**Confidence:** HIGH

### Deprecation Timeline: 12 Months Recommended (Claude's Discretion)

**Decision: 12-month deprecation timeline (6 months deprecated + 6 months sunset)**

Rationale:
- Industry standard is 6-12 months announcement before sunset (Zalando guidelines, RFC 8594 best practices)
- For a small API with likely few consumers initially, 12 months is generous and builds trust
- Timeline: Deprecation announced (day 0) -> Deprecation header added (day 0) -> Sunset header with date (month 6) -> Version removed (month 12)
- Backward compatibility guarantee: no breaking changes within a major version; additive changes only (new fields, new endpoints)

**Confidence:** MEDIUM -- timeline is a judgment call; 12 months is conservative but appropriate for building developer trust.

### Apify Standby Mode Auth Details

**Finding:** Apify Standby mode receives HTTP requests like a web server. Authentication is via:
- `Authorization: Bearer <apify_token>` header (recommended by Apify docs)
- Or `?token=<apify_token>` query parameter

For our API, when deployed on Apify, the Actor receives requests that have already been authenticated by Apify's infrastructure. The channel detection would check if the request is coming through Apify's Standby context (runtime environment variables or request metadata).

**Confidence:** MEDIUM -- Apify Standby is relatively new; exact context detection mechanism needs implementation-time validation.

### RapidAPI Proxy Secret Verification

**Finding:** RapidAPI appends `X-RapidAPI-Proxy-Secret` header on every proxied request. This is a unique secret per API, visible in the RapidAPI Provider Dashboard under Security tab. The backend must:
1. Check for the header's presence
2. Compare against the stored secret (environment variable)
3. If mismatch or missing, treat request as non-RapidAPI

**Confidence:** HIGH -- verified from official RapidAPI documentation.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Custom error formats per API | RFC 9457 Problem Details OR Stripe-style flat errors | 2023-2024 | Standardized error handling across APIs |
| Rate limit headers on every response | Configurable -- some APIs only on 429 | 2024-2025 | Reduces response overhead |
| API key in query string | API key in Authorization header | 2020+ | Security (not logged in server access logs) |
| Custom deprecation fields in body | RFC 8594 Sunset + Deprecation headers | 2019+ | Machine-readable, standard HTTP |
| Single API key type | Prefixed keys (sk_live/sk_test) | 2020+ (Stripe popularized) | Environment visible in key itself |

## Open Questions

1. **Apify Standby channel detection mechanism**
   - What we know: Apify Standby mode serves HTTP requests like a web server. Auth is via Apify tokens.
   - What's unclear: Exact runtime detection of "am I running in Apify Standby mode" vs receiving a standalone request. Likely via environment variables or Actor context.
   - Recommendation: Spec should document the conceptual detection (check Actor runtime context) and note that exact implementation is deferred to v1.3.

2. **Credit reset cycle**
   - What we know: Credits need a reset period (monthly implied by tier model).
   - What's unclear: Whether credits are monthly-reset, rolling-window, or one-time purchase.
   - Recommendation: Spec should define monthly reset aligned with billing cycle. This ties to Phase 16 pricing decisions.

3. **Idempotency-Key scope**
   - What we know: User wants Idempotency-Key header supported.
   - What's unclear: Which endpoints support it (all? only write operations? only async?).
   - Recommendation: Only async submission endpoints (POST) should support Idempotency-Key. GET endpoints are inherently idempotent. Specify a 24-hour idempotency window.

## Sources

### Primary (HIGH confidence)
- RapidAPI official docs (docs.rapidapi.com) -- X-RapidAPI-Proxy-Secret verification mechanism
- Apify official docs (docs.apify.com/platform/actors/running/standby) -- Standby mode auth
- RFC 8594 (datatracker.ietf.org/doc/html/rfc8594) -- Sunset header specification
- RFC 9457 (rfc-editor.org/rfc/rfc9457.html) -- Problem Details for HTTP APIs
- Phase 14 API-ENDPOINT-SPEC.md -- existing envelope and endpoint definitions

### Secondary (MEDIUM confidence)
- Stripe API error format (docs.stripe.com/api/errors) -- industry-standard error pattern
- Zalando RESTful API guidelines (github.com/zalando/restful-api-guidelines) -- deprecation practices
- Zuplo rate limiting guide (zuplo.com) -- tiered rate limit patterns
- Multiple API design best practice guides (Postman, Swagger, Hakia) -- 2025-2026 conventions

### Tertiary (LOW confidence)
- Rate limit numbers in the matrix -- these are reasonable estimates based on similar APIs but ultimately arbitrary; the planner should note they are adjustable

## Metadata

**Confidence breakdown:**
- Standard stack: N/A (documentation-only phase, no libraries)
- Architecture: HIGH -- multi-channel pattern well-understood, error format locked by user
- Error format: HIGH -- user made extensive decisions, industry patterns well-documented
- Rate limits: MEDIUM -- matrix structure is clear but specific numbers are estimates
- Auth flow: HIGH -- Bearer token standard, platform auth well-documented
- Versioning: HIGH -- URL-path versioning is simple and well-understood
- Credit endpoints: MEDIUM -- schemas are reasonable but not yet validated against Phase 16 pricing

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (30 days -- stable domain, no fast-moving dependencies)
