---
phase: 13-risk-register-and-deployment-decision
plan: 01
subsystem: infra
tags: [risk-register, deployment, production-risks, cookie-auth, innertube, gemini, neon, async-jobs]

# Dependency graph
requires:
  - phase: none
    provides: first phase of v1.2 milestone
provides:
  - "Risk register with 7 detailed risk cards (RISK-01 through RISK-07)"
  - "Severity/likelihood ratings for all production risks"
  - "Mitigation plans for each risk"
  - "Risk IDs for cross-referencing in deployment recommendation (Plan 13-02)"
affects: [13-02-deployment-recommendation, 14-api-endpoints, 15-api-platform, 16-pricing]

# Tech tracking
tech-stack:
  added: []
  patterns: [risk-card-format, high-med-low-severity-scale]

key-files:
  created:
    - .planning/phases/13-risk-register-and-deployment-decision/RISK-REGISTER.md
  modified: []

key-decisions:
  - "Three risks rated High/High (cookie auth, InnerTube blocking, async pattern) -- these are deploy-blockers"
  - "Gemini quota documented as 250 RPD (not 1500) based on Dec 2025 Google reduction"
  - "Neon identified as only viable free PostgreSQL provider (Render expires, Supabase pauses)"
  - "pg-boss recommended over BullMQ for async job queue ($0 on existing Neon)"
  - "Danger zone identified at ~5K MAU where $25+/month infrastructure costs kick in"

patterns-established:
  - "Risk card format: Severity/Likelihood, Description, Root Cause, Impact, Mitigation Plan, Affected Decisions"
  - "RISK-XX ID convention for cross-referencing between risk register and deployment documents"

requirements-completed: [RISK-01, RISK-02, RISK-03, RISK-04, RISK-05, RISK-06, RISK-07]

# Metrics
duration: 2min
completed: 2026-02-24
---

# Phase 13 Plan 01: Risk Register Summary

**7 production risk cards documenting cookie auth cross-origin failure, InnerTube datacenter blocking, Gemini quota misconfiguration, in-memory state loss, database provider viability, async pattern requirement, and free-tier cost ceiling -- each with severity rating and actionable mitigation plan**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-24T16:52:37Z
- **Completed:** 2026-02-24T16:54:55Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Risk register document with 7 complete risk cards (RISK-01 through RISK-07)
- Each card includes severity/likelihood (High/Med/Low), description, root cause, impact, mitigation plan, and affected deployment decisions
- TL;DR executive summary identifying three deploy-blockers (RISK-01, RISK-02, RISK-06)
- Next Steps section linking risks to Phase 14 (async endpoints), Phase 15 (rate limits), Phase 16 (pricing), and v1.3 (implementation)

## Task Commits

Each task was committed atomically:

1. **Task 1: Write risk register document with 7 risk cards** - `ef58807` (feat)

## Files Created/Modified
- `.planning/phases/13-risk-register-and-deployment-decision/RISK-REGISTER.md` - Risk register with 7 detailed risk cards covering all production deployment risks

## Decisions Made
- Rated RISK-01 (cookie auth), RISK-02 (InnerTube), RISK-06 (async pattern) as High/High -- these are the three deploy-blockers that must be resolved before any production launch
- Documented Gemini quota at 250 RPD (correcting codebase's 1500), aligned with Dec 2025 Google reduction
- Identified Neon as the only viable free PostgreSQL provider; Render expires in 30 days, Supabase pauses after 7 days idle
- Recommended pg-boss as primary async job queue ($0 on existing Neon) with BullMQ + Upstash as backup
- Flagged ~5K MAU as the "danger zone" where infrastructure costs ($25+/month) demand monetization

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Risk register complete with RISK-01 through RISK-07 IDs ready for cross-referencing in Plan 13-02 (Deployment Recommendation)
- All seven risk cards have actionable mitigation plans that become implementation tasks in v1.3
- No blockers for Plan 13-02

---
*Phase: 13-risk-register-and-deployment-decision*
*Completed: 2026-02-24*
