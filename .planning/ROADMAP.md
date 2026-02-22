# Roadmap: YouTube Comment Analyzer

## Completed Milestones

- **v1.0 UI/UX Overhaul** (2026-02-21) -- 8 phases, 20 plans. Dark-mode design system, persistent navigation, page redesigns, premium gating, auth flow. [Details](milestones/v1.0-ROADMAP.md)

## Current Milestone: v1.1 Security Hardening

**Goal:** Harden the application for public launch -- tamper-proof credits, protect the API, and pass an OWASP-style security audit.

## Phases

**Phase Numbering:**
- Integer phases (9, 10, 11, 12): Planned milestone work (continuing from v1.0 phases 1-8)
- Decimal phases (9.1, 9.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 9: Foundation & Security Logging** - Fix critical auth bugs and establish security event logging infrastructure (completed 2026-02-21)
- [x] **Phase 10: Credit System Integrity** - Tamper-proof credit deductions with atomic transactions and idempotency (completed 2026-02-22)
- [x] **Phase 11: API Protection** - Enforce per-key rate limits and detect abuse patterns (completed 2026-02-22)
- [x] **Phase 12: OWASP Hardening & Token Security** - Input validation, XSS/CSRF prevention, and advanced token security (completed 2026-02-22)

## Phase Details

### Phase 9: Foundation & Security Logging
**Goal**: Auth works correctly and every security-relevant event is captured in structured logs
**Depends on**: Nothing (first phase of v1.1; builds on v1.0 shipped codebase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, LOG-01, LOG-02, LOG-03
**Success Criteria** (what must be TRUE):
  1. Cookie-based JWT authentication functions correctly -- user can log in via browser and stay authenticated across page navigations
  2. Application refuses to start when JWT_SECRET environment variable is missing (no silent fallback to insecure default)
  3. Browser-based API key requests with X-API-Key header succeed without CORS errors
  4. Credit balance changes produce audit log entries with amount, reason, and user ID
  5. Auth events (login, signup, failed attempts, token refresh) produce structured log entries with metadata
**Plans**: 2 plans

Plans:
- [ ] 09-01-PLAN.md — Fix auth bugs (cookieParser, JWT_SECRET, CORS) and create pino logger module
- [ ] 09-02-PLAN.md — Wire security event logging into credits, auth, and rate limiters

### Phase 10: Credit System Integrity
**Goal**: Credit deductions are tamper-proof -- no race conditions, no duplicate charges, no disposable email farming
**Depends on**: Phase 9 (logging foundation for credit audit trails)
**Requirements**: CRED-01, CRED-02, CRED-03
**Success Criteria** (what must be TRUE):
  1. Two simultaneous analysis requests against the same account cannot overdraw the credit balance below zero
  2. Retrying a failed analysis request (same idempotency key) does not result in a second credit deduction
  3. Signup with a disposable/throwaway email domain is rejected with a clear error message
**Plans**: 2 plans

Plans:
- [ ] 10-01-PLAN.md — Atomic credit deductions with optimistic locking, schema migration, and disposable email blocking
- [ ] 10-02-PLAN.md — Idempotency key middleware for credit-consuming endpoints with cleanup scheduling

### Phase 11: API Protection
**Goal**: API keys have enforced rate limits and abusive usage patterns are automatically detected and throttled
**Depends on**: Phase 9 (auth fixes, logging for rate limit violations)
**Requirements**: API-01, API-02
**Success Criteria** (what must be TRUE):
  1. An API key with a configured rate limit is blocked after exceeding its allowed requests per window, receiving a 429 response
  2. Burst request patterns (e.g., 50 requests in 1 second) trigger automatic throttling and produce a security log entry
**Plans**: 1 plan

Plans:
- [x] 11-01-PLAN.md — In-memory per-key rate limiting (sliding window), burst detection with progressive throttling, wired into requireAuth

### Phase 12: OWASP Hardening & Token Security
**Goal**: All API inputs are validated, user content is XSS-safe, cookie-authenticated mutations are CSRF-protected, and tokens use separate secrets with rotation
**Depends on**: Phase 9 (cookieParser fix), Phase 10 (stable credit system), Phase 11 (stable API layer)
**Requirements**: OWASP-01, OWASP-02, OWASP-03, AUTH-04, AUTH-05
**Success Criteria** (what must be TRUE):
  1. Sending malformed or unexpected fields to any API endpoint returns a 400 validation error (not a 500 server error)
  2. User-generated content containing script tags or HTML injection is sanitized before storage and display
  3. A cross-origin POST to a cookie-authenticated endpoint without a valid CSRF token is rejected with 403
  4. Access tokens, refresh tokens, and email verification tokens each use a separate JWT secret (compromising one does not compromise others)
  5. Using a refresh token a second time (replay) fails and revokes the associated session
**Plans**: 3 plans

Plans:
- [ ] 12-01-PLAN.md — Input validation (Zod on all endpoints, lenient mode) and XSS sanitization (sanitize-html, strip all HTML on write)
- [ ] 12-02-PLAN.md — Separate JWT secrets per token type (access, refresh, email) with startup enforcement
- [ ] 12-03-PLAN.md — DB-backed refresh token rotation with replay detection, CSRF protection via csrf-csrf

## Progress

**Execution Order:**
Phases execute in numeric order: 9 -> 10 -> 11 -> 12

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 9. Foundation & Security Logging | v1.1 | Complete    | 2026-02-21 | - |
| 10. Credit System Integrity | 2/2 | Complete    | 2026-02-22 | - |
| 11. API Protection | 1/1 | Complete    | 2026-02-22 | - |
| 12. OWASP Hardening & Token Security | 3/3 | Complete   | 2026-02-22 | - |

---
*Roadmap created: 2026-02-22*
*Last updated: 2026-02-22*
