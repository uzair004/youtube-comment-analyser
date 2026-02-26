# Phase 15: API Platform Design - Context

**Gathered:** 2026-02-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Specify the API platform infrastructure that wraps the 6 endpoints defined in Phase 14: authentication, error format, rate limits, versioning, and credit/usage visibility. This is a documentation-only phase — no code, only specifications.

**Critical context: Multi-channel deployment.** The API will be deployed on Apify (Standby mode), RapidAPI (proxy), AND as a standalone API. Both platforms handle their own auth, billing, and rate limiting. The spec must account for all three channels without creating conflicts.

</domain>

<decisions>
## Implementation Decisions

### Multi-Channel Strategy
- **Three deployment channels:** Apify (Standby mode), RapidAPI (proxy), standalone (direct)
- Both Apify and RapidAPI handle auth, billing, API keys, and rate limiting for their users
- Standalone channel has our own auth and billing
- **Channel-aware routing:** Detect channel from request headers — RapidAPI via `X-RapidAPI-Proxy-Secret`, Apify via Actor context, standalone via our `sk_live_`/`sk_test_` keys
- Channel detection is **documented in the spec** (not hidden as internal detail) — a "Channels" section explains all three paths
- All requests logged identically with a `channel` tag (apify/rapidapi/standalone) — one log format, filterable
- **Design principle:** Don't overcomplicate the solution such that it's hard to deploy on platforms or use by platform users

### Error Response Format
- **Flat structure** with code + message: `{"error": {"type": "...", "code": "...", "message": "...", "status": 429}}`
- **Error codes:** SCREAMING_SNAKE_CASE (e.g., `RATE_LIMIT_EXCEEDED`, `INVALID_API_KEY`, `INSUFFICIENT_CREDITS`)
- **Error types:** Fixed enum of 7 types: `authentication`, `authorization`, `validation`, `rate_limit`, `credits`, `not_found`, `server`
- **Actionable messages:** Tell developers exactly what went wrong and how to fix it (e.g., "API key expired on 2025-01-15. Rotate at /dashboard/keys")
- **request_id** included on every error response — unique ID for support/debugging
- **timestamp** included on every error — ISO 8601 format
- **docs_url** per error code — links to specific error documentation page
- **param field** for validation errors — identifies the offending parameter
- **retry_after** on rate limit errors — both in error body AND Retry-After HTTP header
- **Multiple validation errors at once** — `details` array within the error object: `{"error": {"type": "validation", "code": "VALIDATION_FAILED", "details": [{"param": "video_id", ...}, ...]}}`
- **402 Payment Required** for insufficient credits
- **500-level errors:** Generic message + request_id only — don't leak internals
- **Same error detail level** for all environments — no dev-mode vs prod-mode distinction
- **Deprecation warnings** via Sunset and Deprecation HTTP headers (RFC standard) — not in response body
- **Idempotency-Key header** supported — duplicate requests return the original response, not an error
- Request history viewable in **dashboard only** (not via API endpoint)

### Standardized Response Envelope
- **Both success and error responses standardized:**
  - Success: `{"data": {...}, "meta": {"request_id": "..."}}`
  - Error: `{"error": {...}}`
- Consistent across all endpoints and channels

### Authentication (Standalone Channel)
- **Prefixed API keys:** `sk_live_abc123` / `sk_test_abc123` — environment visible in key
- **One key per account** — simple, matches platform model (one subscription = one access)
- **Auth method:** Claude's discretion (Bearer header vs custom header) — pick what's conventional
- **Key rotation:** Instant revoke — old key dies immediately when new one is generated
- **No separate revocation** — rotation replaces revocation (rotate to kill a compromised key)
- **Key management:** Dashboard UI only — no programmatic key management API
- **Test mode (sk_test_):** Sandbox returning mock data — no credits consumed, safe for development

### Authentication (Platform Channels)
- **RapidAPI:** Users authenticate with `X-RapidAPI-Key` (managed by RapidAPI). Our backend verifies requests come from RapidAPI via `X-RapidAPI-Proxy-Secret` header.
- **Apify:** Users authenticate with Apify API tokens. Our Actor receives requests within Apify's Standby mode context.
- **No custom auth layer** on top of platforms — platforms handle their users, we handle standalone users

### Rate Limits (Spec Content)
- Phase 15 documents the **rate limit matrix** (endpoint x tier -> limits) as a specification
- **Platforms enforce their own limits** for their channels — our spec defines what standalone tiers look like
- **Simple 3-tier model** for standalone: Free (low limits), Pro (moderate), Enterprise (high/custom)
- Rate limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) returned **only on 429 errors**, not every response
- **Standard header names** (not namespaced) — on platform channels, platform headers take precedence
- Both **requests-per-minute** (burst) and **requests-per-day** (quota) documented per the success criteria

### Credit/Usage Visibility
- Phase 14 already decided: every response includes `{ credits_used, credits_remaining }` in the body
- Phase 15 documents **credit balance and usage endpoints** — how standalone developers check remaining credits and query usage history
- On platform channels, platforms handle billing — credit endpoints only apply to standalone

### API Versioning
- **URL-based versioning** (per success criteria) — e.g., `/v1/analyze`
- Deprecation timeline and backward compatibility guarantees to be specified
- Deprecation communicated via standard HTTP headers (Sunset, Deprecation)

### Claude's Discretion
- Exact auth header format for standalone (Bearer vs X-API-Key)
- Rate limit numbers per tier per endpoint (the matrix values)
- API versioning deprecation timeline length
- Credit balance/usage endpoint request/response schemas
- Exact error code catalog (which codes map to which situations)

</decisions>

<specifics>
## Specific Ideas

- Multi-channel is the core insight: design API conventions that work the same regardless of whether the request comes from Apify, RapidAPI, or standalone
- Competitors already exist on both platforms (Apify: 3+ YouTube comment tools at $0.50-0.70/1k; RapidAPI: at least one sentiment analysis API) — our differentiator is analysis depth, not infrastructure
- Platform commissions: RapidAPI 20-25%, Apify 20% (minus compute costs)
- RapidAPI was acquired by Nokia (late 2024) with a strategic shift toward telecom/5G — monitor for marketplace changes
- Document audience: developers integrating the API — optimize for quick scanning and copy-paste examples

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 15-api-platform-design*
*Context gathered: 2026-02-25*
