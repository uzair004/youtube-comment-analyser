---
phase: 14-api-endpoint-specifications
plan: 01
subsystem: api
tags: [rest-api, endpoint-spec, async-jobs, credit-costs, snake-case, pagination, caching]

# Dependency graph
requires:
  - phase: 13-02
    provides: Deployment platform selection (Vercel/Render/Neon/pg-boss) with timeout constraints and cost ceiling
provides:
  - "Complete API endpoint specification for 6 product endpoints (Comment Fetch, Emotion Analysis, Transcript+Insights, Compare, Leaderboard, Full Bundle)"
  - "Async job system specification (lifecycle, TTL, deduplication, concurrency, timeout, polling)"
  - "Credit cost formulas with floor/ceiling bounds for all paid endpoints"
  - "Common API conventions (snake_case, response envelope, error catalog, video ID resolution, caching)"
  - "Endpoint summary matrix and credit cost summary table"
  - "10 design decisions with rationale for implementers"
  - "Phase 13 risk-to-spec traceability (RISK-01/02/03/06, DEPLOY-01)"
affects: [15-api-platform-design, 16-pricing-strategy]

# Tech tracking
tech-stack:
  added: []
  patterns: [response-envelope, async-job-pattern, snake-case-public-api, cursor-pagination, credit-scaling, stripe-style-ids]

key-files:
  created:
    - .planning/phases/14-api-endpoint-specifications/API-ENDPOINT-SPEC.md
  modified: []

key-decisions:
  - "snake_case for public API field naming (industry standard; internal routes keep camelCase with serialization layer)"
  - "Merged Transcript+Insights as single endpoint (user decision; simpler for developers)"
  - "Consistent async pattern even for cached results (no mixed sync/async per endpoint)"
  - "Bundle always charges full cost regardless of cached sub-parts (simpler billing)"
  - "Compare requires pre-analyzed videos (no auto-analysis on GET)"
  - "12 canonical emotions from codebase, open-ended enum for extensibility"
  - "Job timeout 5 min based on Render backend with no function timeout"
  - "Concurrency limit 3 per API key to protect Gemini 250 RPD quota"
  - "Job ID format job_{type}_{random} (Stripe-style prefixed IDs)"
  - "Cursor format: opaque string (implementation detail hidden from clients)"

patterns-established:
  - "Response envelope: { success, data, meta } for all endpoints"
  - "Async endpoints: POST -> 202 Accepted with job_id -> poll GET /jobs/{id} -> embedded result"
  - "Credit metadata: every response includes credits_used and credits_remaining in meta"
  - "Caching: force_refresh flag, cached boolean, analyzed_at/fetched_at timestamps"
  - "Error codes: enumerated catalog with HTTP status mapping"
  - "Endpoint spec format: overview, method/URL, behavior label, request params, response schema, errors, credit cost, caching"

requirements-completed: [API-01, API-02, API-03, API-04, API-05, API-06]

# Metrics
duration: 6min
completed: 2026-02-25
---

# Phase 14 Plan 01: API Endpoint Specification Summary

**Complete REST API specification defining 6 product endpoints with snake_case conventions, async job system (lifecycle/TTL/deduplication/concurrency), per-endpoint credit cost formulas with bounds, and Phase 13 risk traceability**

## Performance

- **Duration:** 6 min
- **Started:** 2026-02-24T19:53:35Z
- **Completed:** 2026-02-24T19:59:19Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- Complete API endpoint specification document (1,568 lines) defining all 6 product endpoints with full request/response schemas, JSON examples, error scenarios, and credit costs
- Async job system fully specified: 13 subsections covering lifecycle, states, ID format, TTL (24h), deduplication, concurrency (3 per key), timeout (5 min), cached consistency, polling recommendations, and the universal job polling endpoint
- Common conventions documented: response envelope, snake_case field naming with rationale, video ID resolution (4 URL formats), cursor pagination, credit metadata, caching behavior, and error code catalog (16 codes)
- Credit cost summary table and endpoint summary matrix for quick reference
- 10 design decisions with rationale documented for implementers
- Phase 13 cross-references linking 5 risk/deployment decisions to their influence on the spec
- Deferred items and next steps explicitly scoped

## Task Commits

Each task was committed atomically:

1. **Task 1: Write API spec with conventions, async system, and 6 endpoints** - `897af72` (feat)
2. **Task 2: Add credit cost summary, endpoint matrix, design decisions, cross-references** - `2bf76b3` (feat)

## Files Created/Modified
- `.planning/phases/14-api-endpoint-specifications/API-ENDPOINT-SPEC.md` - Complete API endpoint specification with 10 sections: overview, conventions, async job system, 6 endpoint definitions, credit cost summary, endpoint matrix, design decisions, Phase 13 cross-references, deferred items, next steps

## Decisions Made
- snake_case for public API (industry standard; serialization layer transforms from internal camelCase)
- 12 canonical emotions from `constants/emotions.js`, open-ended enum for future extensibility
- Sentiment aggregation categories for Compare: positive (JOY, LOVE, FUNNY, INSPIRING), negative (SADNESS, ANGER, FEAR), neutral (SURPRISE, EDUCATIONAL, QUESTIONS, SUGGESTIONS), SPAM excluded
- Transcript insights structure: summary + key_points + topics + sentiment (derived from existing transcript insights patterns in codebase)
- Leaderboard excludes SPAM as filter option (hidden: true in emotion config)
- Bundle partial success: job-level "completed" even if individual sub-analyses fail; credits only charged for successful sub-analyses

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- API endpoint specification complete with all 6 endpoints implementation-ready
- Phase 15 can build rate limits per tier per endpoint using the endpoint matrix
- Phase 15 can design error standardization using the error code catalog
- Phase 16 can finalize credit costs using the placeholder formulas and floor/ceiling bounds
- Phase 16 can use concurrency limit as a per-tier variable (free=1, paid=3, enterprise=10)
- No blockers for Phase 15

## Self-Check: PASSED

- FOUND: API-ENDPOINT-SPEC.md
- FOUND: 14-01-SUMMARY.md
- FOUND: 897af72 (Task 1 commit)
- FOUND: 2bf76b3 (Task 2 commit)

---
*Phase: 14-api-endpoint-specifications*
*Completed: 2026-02-25*
