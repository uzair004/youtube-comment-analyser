---
phase: 12-owasp-hardening-token-security
plan: 02
subsystem: auth
tags: [jwt, token-security, secret-separation, owasp]

# Dependency graph
requires:
  - phase: 09-foundation-security-logging
    provides: "validateEnv with critical/non-critical split and startup exit"
provides:
  - "Per-type JWT secrets (access, refresh, email) with startup enforcement"
  - "Type-specific token verification functions (verifyAccessToken, verifyRefreshToken, verifyEmailToken)"
affects: [12-owasp-hardening-token-security]

# Tech tracking
tech-stack:
  added: []
  patterns: ["per-type JWT secret separation for blast radius containment"]

key-files:
  created: []
  modified:
    - api/config/validateEnv.js
    - api/middleware/auth.js
    - services/auth/authService.js
    - services/auth/emailService.js

key-decisions:
  - "Three separate env vars (JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_EMAIL_SECRET) replace single JWT_SECRET"
  - "Type-specific verify functions exported instead of generic verifyToken for compile-time call site safety"

patterns-established:
  - "Per-type secret pattern: each token type has its own signing/verification secret"
  - "Named verify functions: verifyAccessToken, verifyRefreshToken, verifyEmailToken prevent accidental cross-type verification"

requirements-completed: [AUTH-04]

# Metrics
duration: 2min
completed: 2026-02-22
---

# Phase 12 Plan 02: JWT Secret Separation Summary

**Three per-type JWT secrets (access, refresh, email) replacing single JWT_SECRET with startup enforcement and type-specific verify functions**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-22T02:15:52Z
- **Completed:** 2026-02-22T02:18:14Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Replaced single JWT_SECRET with JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, and JWT_EMAIL_SECRET
- Updated validateEnv to require all three secrets at startup (critical exit in all environments)
- Replaced generic verifyToken with verifyAccessToken, verifyRefreshToken, verifyEmailToken
- Updated all call sites in authService and emailService to use per-type verification
- Eliminated all references to old JWT_SECRET and generic verifyToken from source code

## Task Commits

Each task was committed atomically:

1. **Task 1: Update validateEnv and auth middleware with per-type token functions** - `87d99dd` (feat)
2. **Task 2: Update all verifyToken call sites in authService and emailService** - `3091ebd` (feat)

## Files Created/Modified
- `api/config/validateEnv.js` - Requires JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_EMAIL_SECRET in always-required vars
- `api/middleware/auth.js` - Three separate JWT secret constants, per-type generate/verify functions, updated exports
- `services/auth/authService.js` - Uses verifyRefreshToken for refresh flow, verifyEmailToken for email verification
- `services/auth/emailService.js` - Uses JWT_EMAIL_SECRET for signing verification tokens

## Decisions Made
- Three separate env vars replace single JWT_SECRET -- limits blast radius of a single secret compromise
- Type-specific verify functions (verifyAccessToken, verifyRefreshToken, verifyEmailToken) exported instead of generic verifyToken -- prevents accidental cross-type token acceptance at the API level

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required

Environment variables must be updated:
- Remove `JWT_SECRET` from `.env`
- Add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EMAIL_SECRET` with unique values each
- Application will exit at startup if any of the three secrets is missing

## Next Phase Readiness
- Per-type JWT secrets in place, ready for further OWASP hardening in remaining Phase 12 plans
- All token generation and verification uses correct per-type secrets

## Self-Check: PASSED

- All 4 modified files exist on disk
- Commit `87d99dd` found (Task 1)
- Commit `3091ebd` found (Task 2)
- Zero references to old `JWT_SECRET` in api/ and services/
- Zero references to old `verifyToken` in api/ and services/
- All three modules load without errors

---
*Phase: 12-owasp-hardening-token-security*
*Completed: 2026-02-22*
