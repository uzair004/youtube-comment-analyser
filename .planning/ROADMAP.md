# Roadmap: YouTube Comment Analyzer

## Milestones

- [x] **v1.0 UI/UX Overhaul** - Phases 1-8 (shipped 2026-02-21)
- [x] **v1.1 Security Hardening** - Phases 9-12 (shipped 2026-02-22)
- [ ] **v1.2 Market Research** - Phases 13-16 (in progress)

## Phases

<details>
<summary>v1.0 UI/UX Overhaul (Phases 1-8) - SHIPPED 2026-02-21</summary>

See milestones/v1.0-ROADMAP.md for full details.

</details>

<details>
<summary>v1.1 Security Hardening (Phases 9-12) - SHIPPED 2026-02-22</summary>

See milestones/v1.1-ROADMAP.md for full details.

</details>

### v1.2 Market Research

Research-backed decision documents for deployment infrastructure, API offering, and pricing strategy. No code -- only decisions ready to implement in v1.3.

- [x] **Phase 13: Risk Register and Deployment Decision** - Document all technical risks and select deployment platforms with rationale
- [x] **Phase 14: API Endpoint Specifications** - Define core product endpoints with schemas and credit costs
- [x] **Phase 15: API Platform Design** - Define API infrastructure: rate limits, errors, versioning, auth flow (completed 2026-03-17)
- [x] **Phase 16: Pricing Strategy** - Competitor-benchmarked pricing tiers with cost-to-serve analysis (completed 2026-03-24)

## Phase Details

### Phase 13: Risk Register and Deployment Decision
**Goal**: Every technical risk that could cause production failure is documented with a mitigation plan, and the deployment platform for each component (frontend, backend, database) is selected with clear rationale
**Depends on**: Nothing (first phase of v1.2)
**Requirements**: RISK-01, RISK-02, RISK-03, RISK-04, RISK-05, RISK-06, RISK-07, DEPLOY-01
**Success Criteria** (what must be TRUE):
  1. A risk register document exists with entries for cookie auth cross-origin, InnerTube migration, Gemini quota correction, in-memory state loss, database provider selection, Vercel timeout mitigation, and cost ceiling analysis -- each with severity, likelihood, and recommended fix approach
  2. A deployment recommendation document exists selecting specific platforms for frontend, backend, and database, with rationale referencing free-tier limits, gotchas, and anti-patterns from research
  3. Every risk entry cross-references which deployment decision it influences (traceability between risk and platform choice)
  4. Cost ceiling analysis exists showing at what user/request threshold each platform's free tier breaks
**Plans**: 2 plans

Plans:
- [x] 13-01-PLAN.md -- Risk register document with 7 risk cards (RISK-01 through RISK-07)
- [x] 13-02-PLAN.md -- Deployment recommendation with platform selection, cost ceiling, and traceability matrix (DEPLOY-01)

### Phase 14: API Endpoint Specifications
**Goal**: Every product endpoint the API will offer is fully defined with request/response schemas and credit costs, ready for implementation
**Depends on**: Phase 13 (deployment constraints inform endpoint design -- e.g., Vercel timeouts affect sync vs async patterns)
**Requirements**: API-01, API-02, API-03, API-04, API-05, API-06
**Success Criteria** (what must be TRUE):
  1. An API specification document exists defining 6 product endpoints (comment fetching, emotion analysis, transcript extraction, transcript insights, multi-video comparison, emotion leaderboard) each with HTTP method, URL path, request parameters, response schema, and example payloads
  2. Each endpoint has a credit cost assigned with justification (referencing cost-to-serve from Gemini tokens, YouTube API units, and compute)
  3. Request/response schemas use consistent field naming conventions and data types across all endpoints
  4. Async vs sync behavior is specified for each endpoint (referencing Vercel timeout constraints from Phase 13)
**Plans**: 1 plan

Plans:
- [x] 14-01-PLAN.md -- Complete API endpoint specification with conventions, async job system, 6 endpoint definitions, credit cost summary, and cross-reference appendices (API-01 through API-06)

### Phase 15: API Platform Design
**Goal**: The API platform infrastructure is fully specified -- developers know how to authenticate, what errors look like, how rate limits work, and how the API evolves over time
**Depends on**: Phase 14 (rate limits and versioning apply to the endpoints defined there)
**Requirements**: API-07, API-08, API-09, API-10, API-11
**Success Criteria** (what must be TRUE):
  1. Credit balance and usage endpoints are documented with request/response schemas showing how developers check remaining credits and query usage history
  2. Rate limits per tier per endpoint are documented in a matrix (endpoint x tier -> requests/minute and requests/day)
  3. A standardized error response format is defined with error codes, HTTP status mapping, and example error payloads for common failure modes (auth failure, rate limit exceeded, insufficient credits, invalid input, not found)
  4. API versioning strategy is documented specifying URL-based versioning scheme, deprecation timeline, and backward compatibility guarantees
  5. Developer authentication flow is documented covering API key creation, rotation, revocation, and per-request authentication mechanism
**Plans**: 1 plan

Plans:
- [ ] 15-01-PLAN.md -- API platform design specification (channels, auth, errors, rate limits, credits, versioning)

### Phase 15.1: pennyllm LLM Router Integration (INSERTED)

**Goal:** Replace custom Gemini SDK integration and ApiKeyManager with pennyllm router + Vercel AI SDK, enabling multi-provider fallback (Google, Groq, Cerebras) with automatic key rotation, health scoring, and structured output via Zod schemas
**Requirements**: None (inserted phase, no mapped requirements)
**Depends on:** Phase 15
**Plans:** 4/4 plans complete

Plans:
- [ ] 15.1-01-PLAN.md -- Foundation: install packages, create router singleton, Zod schemas, update errors and logger
- [ ] 15.1-02-PLAN.md -- Service migration: rewrite sentiment and transcript services with pennyllm + AI SDK
- [ ] 15.1-03-PLAN.md -- Integration: wire server lifecycle, health endpoint, env validation, transcript route
- [ ] 15.1-04-PLAN.md -- Cleanup: remove old Gemini services, placeholder dirs, ApiKeyManager

### Phase 16: Pricing Strategy
**Goal**: A complete, competitor-benchmarked pricing model exists that is sustainable from first principles and ready to implement
**Depends on**: Phase 14 (need endpoint catalog to price per-endpoint), Phase 15 (need tier structure for rate limit matrix), Phase 13 (need cost ceiling analysis for sustainability)
**Requirements**: PRICE-01, PRICE-02, PRICE-03, PRICE-04, PRICE-05, PRICE-06, PRICE-07
**Success Criteria** (what must be TRUE):
  1. A pricing document exists with a 4-tier structure (e.g., Free/Starter/Pro/Business) where each tier specifies credit allowance, rate limits, and feature access -- with rationale for tier boundaries
  2. A cost-to-serve analysis exists computing per-endpoint costs from first principles (Gemini token cost, YouTube API unit cost, compute time, storage) and deriving minimum viable credit prices
  3. A competitor pricing comparison table exists with 15+ competitors across RapidAPI, Apify, and SaaS tools, showing their pricing models, tier structures, and feature sets
  4. Free tier limits are justified with a sustainability analysis showing monthly cost at expected free-tier usage and the threshold where upgrade becomes necessary
  5. Pay-as-you-go overage pricing and feature gating strategy are documented, specifying which capabilities are free-only vs paid-only and how overage credits are purchased

**Plans**: 2 plans

Plans:
- [ ] 16-01-PLAN.md -- Cost-to-serve analysis from first principles and competitor benchmarking (15+ competitors)
- [ ] 16-02-PLAN.md -- Tier pricing table, free tier sustainability, overage/top-up packs, feature gating, billing lifecycle, abuse prevention, per-channel revenue, risk flags

## Progress

**Execution Order:** Phase 13 -> Phase 14 -> Phase 15 -> Phase 16

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 13. Risk Register and Deployment Decision | 2/2 | Complete    | 2026-02-24 |
| 14. API Endpoint Specifications | v1.2 | Complete    | 2026-02-24 | 2026-02-25 |
| 15. API Platform Design | 1/1 | Complete    | 2026-03-17 | - |
| 15.1 pennyllm LLM Router Integration | 4/4 | Complete    | 2026-03-23 | - |
| 16. Pricing Strategy | 2/2 | Complete    | 2026-03-24 | - |
