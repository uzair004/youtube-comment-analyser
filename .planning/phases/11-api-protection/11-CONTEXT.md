# Phase 11: API Protection - Context

**Gathered:** 2026-02-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Enforce per-key rate limits on all API endpoints and detect/throttle abusive usage patterns. API keys that exceed their allowed requests per window receive 429 responses. Burst request patterns trigger automatic throttling and produce security log entries.

</domain>

<decisions>
## Implementation Decisions

### Rate limit strategy
- Global rate limit per API key (single bucket across all endpoints, not per-endpoint)
- Sliding window algorithm for fair request distribution
- Redis-backed storage for rate limit state (persistent across restarts, supports horizontal scaling)
- Default limit: 60 requests per minute per API key

### Abuse detection
- Gradual throttle on burst detection — progressively slow down responses before hard blocking
- Abuse events logged as structured security log entries (using Phase 9 pino logging infrastructure)
- No database flagging or external notifications — log-only approach, reviewed via log monitoring
- Rate limit headers (X-RateLimit-Remaining, Retry-After) included only on 429 responses, not on every request

### Claude's Discretion
- Escalation model for repeated abuse (auto-suspend after N violations vs throttle-only)
- Exact burst detection thresholds (requests per second that trigger throttling)
- Throttle delay curve (how aggressively delays increase)
- Redis key structure and TTL management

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

*Phase: 11-api-protection*
*Context gathered: 2026-02-22*
