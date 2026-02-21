# Phase 9: Foundation & Security Logging - Context

**Gathered:** 2026-02-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Fix critical auth bugs (cookieParser middleware, JWT secret fallback removal, CORS X-API-Key header) and establish structured security event logging for credit operations, auth events, and rate limit violations. Credit integrity, API rate limiting, and OWASP hardening are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Audit log granularity — Credit operations
- Full context per log entry: user ID, amount deducted, old balance, new balance, which analysis triggered it, video URL, request ID, timestamp
- Rich enough to reconstruct exactly what happened without querying other tables

### Audit log granularity — Auth events
- Identity + context: user ID/email, event type, success/fail, IP address, user agent, failure reason (e.g. "expired token", "wrong password"), timestamp
- Captures enough to detect patterns (repeated failures from same IP, unusual user agents)

### Log storage
- Structured JSON to stdout only — no database table for logs
- Keeps the app simple; logs can be piped to any external aggregator (CloudWatch, Datadog, etc.) when needed

### Log severity levels
- Leveled logging with distinct severities:
  - INFO for normal events (successful login, credit deduction)
  - WARN for suspicious activity (failed auth attempts, unusual patterns)
  - ERROR for critical issues (missing JWT_SECRET, startup failures)

### Claude's Discretion
- Auth error response messages (generic vs specific)
- Startup validation behavior beyond JWT_SECRET
- Log output format details (exact JSON field names, structure)
- Choice of logging library or approach (console, winston, pino, etc.)
- Error handling patterns for the auth bug fixes

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 09-foundation-security-logging*
*Context gathered: 2026-02-22*
