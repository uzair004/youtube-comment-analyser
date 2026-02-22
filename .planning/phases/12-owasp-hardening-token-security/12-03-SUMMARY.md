---
phase: 12-owasp-hardening-token-security
plan: 03
subsystem: auth
tags: [refresh-token, rotation, replay-detection, csrf, owasp, prisma]

# Dependency graph
requires:
  - phase: 12-owasp-hardening-token-security
    provides: "Per-type JWT secrets (access, refresh, email) with startup enforcement"
provides:
  - "DB-backed refresh token rotation with SHA-256 hashing and replay detection"
  - "CSRF protection middleware using csrf-csrf Double Submit Cookie pattern"
  - "CSRF token endpoint at GET /api/v1/auth/csrf-token for SPA use"
  - "Periodic expired refresh token cleanup (startup + hourly)"
affects: []

# Tech tracking
tech-stack:
  added: [csrf-csrf]
  patterns: ["refresh token family-based rotation with replay detection", "Double Submit Cookie CSRF pattern"]

key-files:
  created:
    - api/middleware/csrf.js
  modified:
    - prisma/schema.prisma
    - services/auth/authService.js
    - api/config/validateEnv.js
    - api/routes/auth.js
    - api/server.js

key-decisions:
  - "Refresh tokens stored as SHA-256 hashes in DB with token family tracking for rotation"
  - "Replay detection revokes ALL user sessions when a revoked token is reused"
  - "CSRF skips API key requests and non-cookie-authenticated requests (not vulnerable)"
  - "CSRF uses __Host-csrf-token cookie with Double Submit Cookie pattern"

patterns-established:
  - "Token family pattern: each login/register starts a new family, refreshes continue the same family"
  - "Replay detection pattern: revoked token reuse triggers full user session revocation"
  - "CSRF bypass pattern: API key and non-cookie requests skip CSRF checks"

requirements-completed: [AUTH-05, OWASP-03]

# Metrics
duration: 4min
completed: 2026-02-22
---

# Phase 12 Plan 03: Refresh Token Rotation & CSRF Protection Summary

**DB-backed refresh token rotation with SHA-256 hashing, family-based replay detection, and csrf-csrf Double Submit Cookie CSRF protection on cookie-authenticated mutations**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-22
- **Completed:** 2026-02-22
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Added RefreshToken Prisma model with tokenHash, userId, family, isRevoked, expiresAt and proper indexes
- Implemented DB-backed refresh token storage on register/login with unique token families
- Rewrote refreshTokens() with replay detection: revoked token reuse revokes ALL user sessions
- Created CSRF middleware using csrf-csrf with Double Submit Cookie pattern (skips API key and non-cookie requests)
- Added GET /api/v1/auth/csrf-token endpoint for SPA frontend token retrieval
- Wired CSRF protection into server.js and added x-csrf-token to CORS allowedHeaders
- Scheduled expired refresh token cleanup on startup and hourly alongside idempotency key cleanup
- Added CSRF_SECRET to required env vars in validateEnv

## Task Commits

Each task was committed atomically:

1. **Task 1: Add RefreshToken model, DB-backed rotation with replay detection, CSRF env var** - `0f1724c` (feat)
2. **Task 2: Create CSRF middleware, CSRF token endpoint, wire into server, schedule cleanup** - `e959bfe` (feat)

## Files Created/Modified
- `prisma/schema.prisma` - Added RefreshToken model with tokenHash (unique), userId, family, isRevoked, expiresAt, proper indexes
- `services/auth/authService.js` - SHA-256 token hashing, DB-backed store/lookup/revoke, replay detection, cleanup export
- `api/config/validateEnv.js` - CSRF_SECRET added to always-required vars
- `api/middleware/csrf.js` - CSRF protection middleware with API key and non-cookie request bypass
- `api/routes/auth.js` - CSRF token endpoint, generateCsrfToken import, TOKEN_REPLAY error handling
- `api/server.js` - CSRF middleware registration, cleanup scheduling, authLogger import, x-csrf-token in CORS

## Decisions Made
- Refresh tokens stored as SHA-256 hashes (never plaintext) with family-based rotation tracking
- Replay detection (revoked token reuse) revokes ALL tokens for the affected user, forcing re-login
- CSRF checks skip API key requests (X-API-Key header is not auto-sent by browsers) and non-cookie requests
- CSRF uses `__Host-` cookie prefix for security (requires HTTPS in production, path /)
- TOKEN_REPLAY mapped to 401 unauthorized response in auth error handler

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added TOKEN_REPLAY error handling in auth routes**
- **Found during:** Task 1 (refresh token rewrite)
- **Issue:** The new TOKEN_REPLAY error code from replay detection had no mapping in handleAuthError, would fall through to generic badRequest
- **Fix:** Added TOKEN_REPLAY to the unauthorized case in the auth error handler switch
- **Files modified:** api/routes/auth.js
- **Verification:** TOKEN_REPLAY case present in switch statement
- **Committed in:** 0f1724c (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Essential for correct HTTP status code on replay detection. No scope creep.

## Issues Encountered
None

## User Setup Required

Environment variables must be updated:
- Add `CSRF_SECRET` to `.env` with a strong random value (required at startup)
- Application will exit at startup if CSRF_SECRET is missing

## Next Phase Readiness
- All OWASP hardening plans for Phase 12 complete
- Refresh token rotation with replay detection operational
- CSRF protection active on cookie-authenticated mutation endpoints
- All security logging in place for auth events

## Self-Check: PASSED

- All 6 modified/created files exist on disk
- Commit `0f1724c` found (Task 1)
- Commit `e959bfe` found (Task 2)
- `model RefreshToken` found in prisma/schema.prisma
- `replay_detected` found in authService.js
- `csrfProtection` found in server.js
- `csrf-token` route found in auth.js
- `cleanupExpiredRefreshTokens` found in server.js
- `x-csrf-token` found in server.js CORS config

---
*Phase: 12-owasp-hardening-token-security*
*Completed: 2026-02-22*
