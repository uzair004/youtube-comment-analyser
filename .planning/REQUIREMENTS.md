# Requirements: YouTube Comment Analyzer

**Defined:** 2026-02-22
**Core Value:** Users can instantly understand the emotional landscape of any YouTube video's comments

## v1.2 Requirements

Requirements for Market Research milestone. Each maps to roadmap phases. All deliverables are decision documents -- no code.

### Deployment (DEPLOY)

- [x] **DEPLOY-01**: Deployment platform selection documented with rationale for each component (frontend, backend, database)

### API Catalog (API)

- [x] **API-01**: Comment fetching endpoint defined with request/response schema and credit cost
- [x] **API-02**: Emotion analysis endpoint defined with request/response schema and credit cost
- [x] **API-03**: Transcript extraction endpoint defined with request/response schema and credit cost
- [x] **API-04**: Transcript insights endpoint defined with request/response schema and credit cost
- [x] **API-05**: Multi-video comparison endpoint defined with request/response schema and credit cost
- [x] **API-06**: Emotion leaderboard endpoint defined with request/response schema and credit cost
- [x] **API-07**: Credit balance and usage endpoints documented
- [x] **API-08**: Rate limits per tier per endpoint documented
- [x] **API-09**: Standardized error response format defined across all endpoints
- [x] **API-10**: API versioning and deprecation strategy documented
- [x] **API-11**: Developer authentication flow documented (API key lifecycle)

### Pricing Strategy (PRICE)

- [x] **PRICE-01**: 4-tier pricing structure documented with rationale
- [x] **PRICE-02**: Cost-to-serve analysis per endpoint completed (first-principles: Gemini tokens, compute, storage)
- [x] **PRICE-03**: Competitor pricing comparison table with 15+ competitors (RapidAPI, Apify, SaaS tools)
- [x] **PRICE-04**: Free tier limits justified with sustainability analysis
- [x] **PRICE-05**: Pay-as-you-go overage pricing documented
- [x] **PRICE-06**: Feature gating strategy documented (free vs paid-only capabilities)
- [x] **PRICE-07**: First-principles pricing model -- each endpoint priced from cost-to-serve upward, competitor data used for validation only

### Risk Register (RISK)

- [x] **RISK-01**: Cookie auth cross-origin risk documented with recommended fix approach
- [x] **RISK-02**: InnerTube to YouTube Data API v3 migration plan documented
- [x] **RISK-03**: Gemini quota correction plan documented (250 RPD, not 1,500)
- [x] **RISK-04**: In-memory state loss mitigation plan documented
- [x] **RISK-05**: Database provider decision documented (Neon vs alternatives)
- [x] **RISK-06**: Vercel timeout mitigation strategy documented (async job polling)
- [x] **RISK-07**: Cost ceiling analysis -- at what usage/user threshold do free tiers break for each platform

## Future Requirements

Deferred to implementation milestone (v1.3+).

### Implementation

- **IMPL-01**: Deploy to Vercel + Render + Neon
- **IMPL-02**: Migrate InnerTube to YouTube Data API v3
- **IMPL-03**: Fix cookie auth for cross-origin deployment
- **IMPL-04**: Correct Gemini quota configuration
- **IMPL-05**: Implement async job polling system
- **IMPL-06**: Move rate limiting to PostgreSQL
- **IMPL-07**: Generate OpenAPI/Swagger documentation
- **IMPL-08**: Implement pricing tiers and credit costs per endpoint
- **IMPL-09**: API key endpoint scoping and granular permissions
- **IMPL-10**: Security headers (Helmet CSP, HSTS, X-Frame-Options)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Code implementation | v1.2 is decisions-only; implementation deferred to v1.3+ |
| RapidAPI marketplace listing | Distribution channel, not launch-critical |
| Real-time streaming/websockets | Massive infra complexity for solo project |
| Multi-platform support (TikTok, Instagram, X) | Spreading too thin; YouTube-first |
| Custom model training | ML ops nightmare for solo developer |
| White-label/embed widgets | Frontend product, not API product |
| Historical time-series tracking | Unbounded storage costs |
| Full YouTube Data API proxy | Zero differentiation, Google already offers this |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| DEPLOY-01 | Phase 13 | Complete |
| API-01 | Phase 14 | Complete |
| API-02 | Phase 14 | Complete |
| API-03 | Phase 14 | Complete |
| API-04 | Phase 14 | Complete |
| API-05 | Phase 14 | Complete |
| API-06 | Phase 14 | Complete |
| API-07 | Phase 15 | Complete |
| API-08 | Phase 15 | Complete |
| API-09 | Phase 15 | Complete |
| API-10 | Phase 15 | Complete |
| API-11 | Phase 15 | Complete |
| PRICE-01 | Phase 16 | Complete |
| PRICE-02 | Phase 16 | Complete |
| PRICE-03 | Phase 16 | Complete |
| PRICE-04 | Phase 16 | Complete |
| PRICE-05 | Phase 16 | Complete |
| PRICE-06 | Phase 16 | Complete |
| PRICE-07 | Phase 16 | Complete |
| RISK-01 | Phase 13 | Complete |
| RISK-02 | Phase 13 | Complete |
| RISK-03 | Phase 13 | Complete |
| RISK-04 | Phase 13 | Complete |
| RISK-05 | Phase 13 | Complete |
| RISK-06 | Phase 13 | Complete |
| RISK-07 | Phase 13 | Complete |

**Coverage:**
- v1.2 requirements: 26 total
- Mapped to phases: 26
- Unmapped: 0

---
*Requirements defined: 2026-02-22*
*Last updated: 2026-02-23 after roadmap creation*
