# Requirements: YouTube Comment Analyzer

**Defined:** 2026-02-22
**Core Value:** Users can instantly understand the emotional landscape of any YouTube video's comments

## v1.1 Requirements

Requirements for security hardening milestone. Each maps to roadmap phases.

### Auth & Bug Fixes

- [x] **AUTH-01**: cookieParser middleware is registered so cookie-based JWT auth functions correctly
- [x] **AUTH-02**: JWT secret fallback is removed -- app refuses to start without explicit JWT_SECRET env var
- [x] **AUTH-03**: CORS configuration allows X-API-Key header for browser-based API key auth
- [x] **AUTH-04**: Access, refresh, and email verification tokens use separate JWT secrets
- [x] **AUTH-05**: Refresh tokens are rotated on each use and old tokens are revoked

### Credit Integrity

- [x] **CRED-01**: Credit deductions use atomic database transactions (Prisma $transaction) preventing race conditions
- [x] **CRED-02**: Analysis requests include idempotency keys preventing duplicate charges from retries
- [x] **CRED-03**: Signup blocks disposable/throwaway email providers to prevent credit farming

### API Protection

- [x] **API-01**: Per-API-key rate limits are enforced using the existing rateLimit field in the database
- [x] **API-02**: Abuse detection identifies burst patterns and anomalous usage, auto-throttling offenders

### Input Validation & CSRF

- [x] **OWASP-01**: All API endpoints have Zod validation schemas with the zod dependency properly declared
- [x] **OWASP-02**: User-generated content is sanitized against XSS via sanitize-html
- [x] **OWASP-03**: Cookie-authenticated requests are protected by CSRF tokens (csrf-csrf Double Submit Cookie)

### Security Logging

- [x] **LOG-01**: Credit operations (deductions, balance changes) produce audit log entries
- [x] **LOG-02**: Auth events (login, signup, token refresh, failed attempts) are logged with metadata
- [x] **LOG-03**: Rate limit violations and abuse detection triggers are logged for review

## Future Requirements

Deferred to future milestones.

### API Key Scoping

- **SCOPE-01**: API keys can be restricted to specific endpoints/permissions (read-only, analyze, admin)
- **SCOPE-02**: API key permissions are validated per-request against allowed operations

### Security Headers

- **HDR-01**: Helmet CSP directives are tightened beyond defaults
- **HDR-02**: HSTS, X-Content-Type-Options, X-Frame-Options are configured for production

### Duplicate Account Detection

- **DUP-01**: Server-side fingerprinting detects multi-account abuse patterns
- **DUP-02**: Account creation rate limits per IP address

## Out of Scope

| Feature | Reason |
|---------|--------|
| Redis-backed rate limiting | In-memory sufficient for single-instance deployment; add when scaling |
| Client-side fingerprinting (FingerprintJS) | Adds third-party dependency, server-side sufficient for launch |
| WAF / cloud-level protection | Infrastructure concern, not app-level security |
| Penetration testing | Manual activity, not code deliverable |
| csurf package | Deprecated since 2022; using csrf-csrf instead |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 9 | Complete |
| AUTH-02 | Phase 9 | Complete |
| AUTH-03 | Phase 9 | Complete |
| AUTH-04 | Phase 12 | Complete |
| AUTH-05 | Phase 12 | Complete |
| CRED-01 | Phase 10 | Complete |
| CRED-02 | Phase 10 | Complete |
| CRED-03 | Phase 10 | Complete |
| API-01 | Phase 11 | Complete |
| API-02 | Phase 11 | Complete |
| OWASP-01 | Phase 12 | Complete |
| OWASP-02 | Phase 12 | Complete |
| OWASP-03 | Phase 12 | Complete |
| LOG-01 | Phase 9 | Complete |
| LOG-02 | Phase 9 | Complete |
| LOG-03 | Phase 9 | Complete |

**Coverage:**
- v1.1 requirements: 16 total
- Mapped to phases: 16
- Unmapped: 0

---
*Requirements defined: 2026-02-22*
*Last updated: 2026-02-22 after roadmap creation*
