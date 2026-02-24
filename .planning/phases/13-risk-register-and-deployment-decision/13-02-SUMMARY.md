---
phase: 13-risk-register-and-deployment-decision
plan: 02
subsystem: infra
tags: [deployment, vercel, render, neon, pg-boss, cost-ceiling, migration-path, traceability-matrix]

# Dependency graph
requires:
  - phase: 13-01
    provides: Risk register with 7 risk cards (RISK-01 through RISK-07) for traceability cross-referencing
provides:
  - "Deployment platform selection for all 5 components (Vercel, Render, Neon, pg-boss, UptimeRobot)"
  - "Side-by-side comparison matrices for frontend, backend, database, and job queue"
  - "Cost ceiling analysis at 100/1K/10K MAU with danger zone at ~5K MAU"
  - "5-stage migration path from $0 to $100+/month"
  - "Traceability matrix linking all 7 risks to deployment decisions"
  - "Vendor lock-in assessment (low risk across all components)"
affects: [14-api-endpoints, 15-api-platform, 16-pricing]

# Tech tracking
tech-stack:
  added: []
  patterns: [comparison-matrix-format, cost-tier-modeling, traceability-matrix]

key-files:
  created:
    - .planning/phases/13-risk-register-and-deployment-decision/DEPLOYMENT-RECOMMENDATION.md
  modified: []

key-decisions:
  - "Vercel + Render + Neon split deployment recommended over single-platform (no free tier handles all 3 components well)"
  - "pg-boss recommended over BullMQ for job queue ($0 on existing Neon, no additional vendor)"
  - "Same-platform preference acknowledged but split recommended for performance; Render-only noted as fallback"
  - "Danger zone at ~5K MAU where infrastructure costs hit $30-44/month before revenue"
  - "All 7 risks mapped to deployment components via traceability matrix"

patterns-established:
  - "Cost-per-tier modeling: 100/1K/10K MAU with component-level breakdown"
  - "Migration path format: stage/trigger/action/cost for upgrade journey"
  - "Traceability matrix: risks x deployment components with Direct/- impact markers"

requirements-completed: [DEPLOY-01, RISK-01, RISK-02, RISK-03, RISK-04, RISK-05, RISK-06, RISK-07]

# Metrics
duration: 8min
completed: 2026-02-24
---

# Phase 13 Plan 02: Deployment Recommendation Summary

**Deployment platform selection (Vercel + Render + Neon + pg-boss + UptimeRobot) with comparison matrices, $0-$64/month cost ceiling analysis, 5-stage migration path, and risk-deployment traceability matrix mapping all 7 risks to infrastructure decisions**

## Performance

- **Duration:** 8 min
- **Started:** 2026-02-24T17:01:28Z
- **Completed:** 2026-02-24T17:09:34Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- Complete deployment recommendation document with platform selections for all 5 components (frontend, backend, database, job queue, keep-alive) plus CI/CD
- Rejected alternatives with reasons for each component decision, presented in scannable tables
- 4 side-by-side comparison matrices (frontend, backend, database, job queue) with key metrics per platform
- Cost ceiling analysis with requests-per-user model, growth tier table (100/1K/10K MAU), free-tier bottleneck analysis, and explicit danger zone callout at ~5K MAU
- 5-stage migration path from $0 launch to $100+/month at 10K+ MAU
- Vendor lock-in assessment confirming low lock-in across all components
- Traceability matrix cross-referencing all 7 RISK-XX IDs to deployment components with primary impact descriptions
- Next steps linking to Phase 14 (async endpoints), Phase 15 (rate limits), and Phase 16 (pricing floor)

## Task Commits

Each task was committed atomically:

1. **Task 1: Write platform selection and comparison matrices** - `2943857` (feat)
2. **Task 2: Write cost ceiling analysis, migration path, traceability matrix, and next steps** - `cb8db9a` (feat)

## Files Created/Modified
- `.planning/phases/13-risk-register-and-deployment-decision/DEPLOYMENT-RECOMMENDATION.md` - Complete deployment recommendation with platform selections, comparison matrices, cost analysis, migration path, and risk traceability

## Decisions Made
- Recommended Vercel + Render + Neon split over single-platform despite user's same-platform preference -- no single free platform handles all 3 components well; acknowledged Render-only as fallback
- Selected pg-boss over BullMQ for job queue -- $0 on existing Neon database, no additional vendor dependency; BullMQ + Upstash documented as backup
- Weighted deployment constraints: cost ($0 target) first, production-readiness second, simplicity third
- Flagged ~5K MAU as danger zone where $30-44/month infrastructure costs mandate active monetization
- Assessed vendor lock-in as low across all components (standard Next.js SSR, Docker Node.js, standard PostgreSQL)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Deployment recommendation complete with all platform selections, cost breakpoints, and risk traceability
- Phase 14 can use async pattern constraints (RISK-06) and Vercel timeout (60s/300s) to design endpoint specifications
- Phase 15 can use Gemini quota (250 RPD) and cost ceiling for rate limit tier design
- Phase 16 can use $0 -> $7 -> $30-64 infrastructure cost floor for pricing sustainability model
- No blockers for Phase 14

## Self-Check: PASSED

- FOUND: DEPLOYMENT-RECOMMENDATION.md
- FOUND: 13-02-SUMMARY.md
- FOUND: 2943857 (Task 1 commit)
- FOUND: cb8db9a (Task 2 commit)

---
*Phase: 13-risk-register-and-deployment-decision*
*Completed: 2026-02-24*
