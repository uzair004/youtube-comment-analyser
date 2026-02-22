# Phase 13: Risk Register and Deployment Decision - Context

**Gathered:** 2026-02-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Document all technical risks that could cause production failure (cookie auth, InnerTube migration, Gemini quota, in-memory state, DB provider, Vercel timeouts, cost ceilings) with severity/likelihood/mitigation for each. Select deployment platforms for frontend, backend, and database with rationale. Cross-reference risks to deployment decisions. No code — decisions only.

</domain>

<decisions>
## Implementation Decisions

### Deployment Priorities
- Claude's discretion on primary constraint (cost vs simplicity vs production-readiness) — evaluate based on research
- Same-platform preferred for frontend+backend when possible — simpler ops, one dashboard, one billing
- No region or compliance constraints — wherever free tier runs
- Cold starts: 1-2 seconds acceptable, 10+ seconds is not — factor severity into recommendation
- Claude's discretion on vendor lock-in — balance convenience vs portability
- No monthly budget ceiling set — show breakpoints and let user decide later
- Long-running jobs expected — need async processing capability (not just quick HTTP requests)
- Async pattern: job queue + polling (submit job, get ID, poll for results)
- Backend is currently a standalone Express server — open to restructuring for serverless if it simplifies deployment
- Single instance is fine for foreseeable future — no horizontal scaling needed
- Include migration path in recommendation: "start here, upgrade to X when Y happens"
- Built-in connection pooler preferred for database (serverless-friendly)
- Claude's discretion on CI/CD — include if relevant to deployment recommendation
- Free tools only for monitoring/observability — no paid third-party services

### Cost Ceiling Modeling
- Model free-tier breakpoints PLUS growth tiers at 100, 1K, 10K monthly active users
- Infrastructure costs only — Gemini/YouTube API costs handled separately in Phase 16
- Estimate requests per user from realistic product usage (~5-10 analyses per user per month)
- Tables preferred for cost comparisons — easy to scan
- Include async job queue infrastructure costs (Redis, SQS, etc.) in the model
- Flag explicit "danger zone" threshold — user/request count where costs become unsustainable without revenue
- Focus on compute and connection costs for database — storage growth is not material at this stage
- Include bandwidth/egress costs in the model
- Average load modeling only — no peak/burst scenarios
- Cost analysis is a section within the deployment doc, not a separate document
- Comparison matrix format: all viable platforms side-by-side with costs, limits, tradeoffs
- Pure cost model — no revenue assumptions (Phase 16 handles pricing)
- Date all prices: "Prices as of Feb 2026" with note that free tier limits change

### Document Format
- Audience: solo dev — optimize for quick scanning and decision recall, skip formalities
- Risk register format: detailed cards per risk (description, severity, root cause, mitigation plan, affected decisions)
- Deployment doc: include rejected alternatives with reasons for each component decision
- Concise documents: 2-3 pages each — dense, scannable, decision-focused
- TL;DR / executive summary at the top of each document
- Traceability: separate matrix mapping risks to deployment decisions (not inline)
- Severity scale: simple High/Med/Low for both severity and likelihood
- Documents live in .planning/phases/13-*/ directory (standard GSD location)
- Include "Next Steps" section at bottom of each doc linking to what Phase 14+ needs

### Claude's Discretion
- Primary deployment constraint weighting (cost vs simplicity vs production-ready)
- Vendor lock-in tolerance
- Whether to include CI/CD pipeline recommendation
- Risk assessment depth per entry (within "detailed card" format)

</decisions>

<specifics>
## Specific Ideas

- Migration path format: "Start with X free tier, move to Y at Z users" — show the upgrade journey
- "Danger zone" callout: explicit threshold where infra costs demand monetization
- Comparison matrix should cover all viable options per component, not just the top pick
- Documents should be reference-grade for a solo dev — scan in 2 minutes, deep-dive when needed

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 13-risk-register-and-deployment-decision*
*Context gathered: 2026-02-23*
