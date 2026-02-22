# Phase 12: OWASP Hardening & Token Security - Context

**Gathered:** 2026-02-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Validate all API inputs, sanitize user content against XSS, protect cookie-authenticated mutations with CSRF tokens, and separate JWT secrets per token type with refresh token replay detection. This is the final security hardening phase before public launch.

</domain>

<decisions>
## Implementation Decisions

### Input validation
- Lenient mode — strip unknown fields silently (no error for extra fields, just discard them)
- Single error message per validation failure (e.g., `{"error": "Invalid request body"}`) — not field-level error arrays
- Validate both request bodies AND query parameters
- Coerce types when safe (string "60" → number 60, "true" → boolean true) — forgiving for API consumers

### XSS & content safety
- Sanitize on write (store clean) — data in the database is always safe
- Strip all HTML entirely — plain text only, no safe subset
- Full security response headers via helmet or similar (CSP, X-Frame-Options, X-Content-Type-Options, etc.)
- Claude audits codebase to find all user-content fields that need sanitization

### CSRF strategy
- Not discussed — Claude's discretion on whether/how to implement based on the cookie auth patterns and RapidAPI/Apify deployment context

### Token separation
- Separate environment variables: JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_EMAIL_SECRET — each independently configured
- App must fail to start if any of the three JWT secrets are missing (no fallbacks)
- Refresh token replay detection: revoke ALL sessions for the user (assume compromise, force re-login everywhere)
- DB-stored refresh tokens for revocation tracking — can revoke by deleting rows, easy to query active sessions

### Deployment context
- APIs will be published on RapidAPI / Apify or similar platforms
- Those platforms handle payments, API key management, and some usage tracking
- Simplify where the platform already provides capabilities

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 12-owasp-hardening-token-security*
*Context gathered: 2026-02-22*
