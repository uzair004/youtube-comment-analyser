# Phase 13: Risk Register and Deployment Decision - Research

**Researched:** 2026-02-23
**Domain:** Technical risk documentation and deployment platform selection for production launch
**Confidence:** HIGH

## Summary

This phase produces two decision documents -- a risk register and a deployment recommendation -- plus a traceability matrix linking them. No code is written. The existing v1.2 research (ARCHITECTURE.md, STACK.md, PITFALLS.md) already identified 13 pitfalls, compared 11 platforms, and recommended a Vercel + Render + Neon split deployment. This phase's job is to distill that raw research into concise, scannable decision documents formatted for a solo dev audience.

The seven risks are well-understood from prior research. Each has a clear severity/likelihood assessment and a mitigation path. The deployment recommendation is also clear: Vercel (frontend), Render (backend), Neon (database) -- the only credible $0 combination for this stack. The cost ceiling analysis requires modeling free-tier breakpoints at 100, 1K, and 10K MAU with infrastructure costs only (Gemini/YouTube API costs deferred to Phase 16).

The key research additions beyond existing materials are: (1) async job queue infrastructure costs (pg-boss on PostgreSQL vs BullMQ on Upstash Redis), (2) updated platform limits verified against February 2026 official docs, (3) bandwidth/egress cost modeling, and (4) the "danger zone" threshold where free tiers break.

**Primary recommendation:** Structure the phase as two plans -- Plan 13-01 writes the risk register document, Plan 13-02 writes the deployment recommendation with embedded cost ceiling analysis and traceability matrix.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Claude's discretion on primary constraint (cost vs simplicity vs production-readiness) -- evaluate based on research
- Same-platform preferred for frontend+backend when possible -- simpler ops, one dashboard, one billing
- No region or compliance constraints -- wherever free tier runs
- Cold starts: 1-2 seconds acceptable, 10+ seconds is not -- factor severity into recommendation
- Claude's discretion on vendor lock-in -- balance convenience vs portability
- No monthly budget ceiling set -- show breakpoints and let user decide later
- Long-running jobs expected -- need async processing capability (not just quick HTTP requests)
- Async pattern: job queue + polling (submit job, get ID, poll for results)
- Backend is currently a standalone Express server -- open to restructuring for serverless if it simplifies deployment
- Single instance is fine for foreseeable future -- no horizontal scaling needed
- Include migration path in recommendation: "start here, upgrade to X when Y happens"
- Built-in connection pooler preferred for database (serverless-friendly)
- Claude's discretion on CI/CD -- include if relevant to deployment recommendation
- Free tools only for monitoring/observability -- no paid third-party services
- Model free-tier breakpoints PLUS growth tiers at 100, 1K, 10K monthly active users
- Infrastructure costs only -- Gemini/YouTube API costs handled separately in Phase 16
- Estimate requests per user from realistic product usage (~5-10 analyses per user per month)
- Tables preferred for cost comparisons -- easy to scan
- Include async job queue infrastructure costs (Redis, SQS, etc.) in the model
- Flag explicit "danger zone" threshold -- user/request count where costs become unsustainable without revenue
- Focus on compute and connection costs for database -- storage growth is not material at this stage
- Include bandwidth/egress costs in the model
- Average load modeling only -- no peak/burst scenarios
- Cost analysis is a section within the deployment doc, not a separate document
- Comparison matrix format: all viable platforms side-by-side with costs, limits, tradeoffs
- Pure cost model -- no revenue assumptions (Phase 16 handles pricing)
- Date all prices: "Prices as of Feb 2026" with note that free tier limits change
- Audience: solo dev -- optimize for quick scanning and decision recall, skip formalities
- Risk register format: detailed cards per risk (description, severity, root cause, mitigation plan, affected decisions)
- Deployment doc: include rejected alternatives with reasons for each component decision
- Concise documents: 2-3 pages each -- dense, scannable, decision-focused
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

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| RISK-01 | Cookie auth cross-origin risk documented with recommended fix approach | PITFALLS.md Pitfall 1 provides full analysis: `sameSite: 'strict'` and `__Host-` prefix break on split domains. Fix: Next.js rewrites for same-origin proxy OR cross-origin compatible cookie settings. Verified by Express.js discussions #5423 and #6394 documenting exact Vercel+Render cookie failures. |
| RISK-02 | InnerTube to YouTube Data API v3 migration plan documented | PITFALLS.md Pitfall 2 provides full analysis: datacenter IPs blocked by YouTube. Migration to `commentThreads.list` at 1 unit/call, 10,000 units/day free. Verified by yt-dlp #9890, Invidious #4978, and Multilogin 2026 guide confirming ongoing blocking. |
| RISK-03 | Gemini quota correction plan documented (250 RPD, not 1,500) | PITFALLS.md Pitfall 3 provides full analysis: codebase sets `dailyLimit: 1500` but actual free tier is 250 RPD. Some accounts report 20-50 RPD. Verified against official Gemini rate limits page (Feb 2026). Quotas apply per-project, not per-key. |
| RISK-04 | In-memory state loss mitigation plan documented | PITFALLS.md Pitfall 4 provides full analysis: rate limit Maps, express-rate-limit MemoryStore, setInterval cleanup jobs, and ApiKeyManager.usage all reset on Render cold start. Fix: PostgreSQL-backed counters or accept degraded limiting for launch. |
| RISK-05 | Database provider decision documented (Neon vs alternatives) | STACK.md Section 3 compares 7 PostgreSQL providers. Neon free tier: 0.5 GB storage, 100 CU-hours/month (doubled from 50 in Oct 2025), never expires. Render PG expires after 30 days. Supabase pauses after 7 days. Neon is the clear winner for permanent free PostgreSQL. |
| RISK-06 | Vercel timeout mitigation strategy documented (async job polling) | PITFALLS.md Pitfall 6 provides full analysis: Vercel Hobby has 60s timeout (300s with Fluid Compute). Analysis requests take 15-60s. Fix: async job queue with polling -- client submits job, gets ID, polls for results. Job queue options: pg-boss (PostgreSQL, $0) or BullMQ (Upstash Redis, $0 free tier). |
| RISK-07 | Cost ceiling analysis -- at what usage/user threshold do free tiers break for each platform | STACK.md Sections 4-8 provide raw platform limits. New research needed for: (a) requests-per-MAU modeling at 5-10 analyses/user/month, (b) bandwidth/egress per request estimation, (c) async queue infrastructure costs, (d) "danger zone" threshold calculation. |
| DEPLOY-01 | Deployment platform selection documented with rationale for each component (frontend, backend, database) | ARCHITECTURE.md and STACK.md provide complete analysis. Recommendation: Vercel (frontend), Render (backend), Neon (database). STACK.md compares 11 platforms with rejection reasons. ARCHITECTURE.md details configuration, env vars, and deployment order. |
</phase_requirements>

## Standard Stack

This phase produces documents, not code. The "stack" here is the set of platforms and tools that will be documented in the deployment recommendation.

### Core Platforms (Recommended)

| Platform | Component | Free Tier Key Limits | Why Standard |
|----------|-----------|---------------------|--------------|
| Vercel Hobby | Frontend (Next.js 15) | 100 GB bandwidth, 150K function invocations, 60s timeout (300s Fluid Compute) | Built by Next.js team, zero-config, best SSR/ISR support |
| Render Free | Backend (Express.js) | 750 hrs/month, 512 MB RAM, 100 GB bandwidth, 15-min sleep | Only credible free tier for persistent Node.js process |
| Neon Free | Database (PostgreSQL) | 0.5 GB storage, 100 CU-hrs/month, 5-min idle suspend | Never expires, sub-second cold start, pgBouncer built-in |
| UptimeRobot Free | Keep-alive | 50 monitors, 5-min intervals | Prevents Render sleep, no code, $0 |

### Supporting Infrastructure (for cost model)

| Tool | Purpose | Free Tier Limit | Cost When Exceeded |
|------|---------|----------------|-------------------|
| pg-boss | PostgreSQL-based job queue | Uses existing Neon DB, $0 | No additional cost -- scales with Neon compute |
| Upstash Redis | Alternative job queue (BullMQ) | 256 MB, 500K commands/month | Pay-as-you-go, ~$0.20/100K commands |
| GitHub Actions | CI/CD | 2,000 minutes/month | $0.008/minute |

### Alternatives Considered (for comparison matrix)

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Vercel (frontend) | Netlify | 20x fewer build minutes, second-class Next.js support |
| Vercel (frontend) | Cloudflare Pages | Requires OpenNext adapter, 10ms CPU limit on free Workers |
| Render (backend) | Railway | No free tier ($5/month minimum) |
| Render (backend) | Fly.io | No free tier for new users since Oct 2024 |
| Render (backend) | Koyeb | Same cold start issues, smaller community, requires credit card |
| Neon (database) | Supabase | Pauses after 7 days idle (not 5 min), slow resume |
| Neon (database) | Render PostgreSQL | Expires and is deleted after 30 days |
| pg-boss (job queue) | BullMQ + Upstash Redis | Adds another vendor dependency; Upstash free tier is 500K commands |

## Architecture Patterns

### Pattern 1: Risk Register Document Structure

**What:** A scannable document with risk cards, each containing description, severity/likelihood matrix, root cause, mitigation plan, and affected deployment decisions.
**When to use:** Phase 13 Plan 01 -- risk register document.

Structure:
```
# Risk Register

## TL;DR
[2-3 sentence executive summary]

## Risk Cards

### RISK-01: Cookie Auth Cross-Origin Failure
- **Severity:** High | **Likelihood:** High
- **Description:** [What breaks]
- **Root Cause:** [Why it breaks]
- **Impact:** [What users experience]
- **Mitigation Plan:** [Step-by-step fix]
- **Affected Decisions:** [Which deployment choices this influences]

[Repeat for RISK-02 through RISK-07]

## Next Steps
[What Phase 14+ needs from this document]
```

### Pattern 2: Deployment Recommendation Document Structure

**What:** A decision document selecting platforms for each component with comparison matrices, rejected alternatives, cost ceiling analysis, and migration paths.
**When to use:** Phase 13 Plan 02 -- deployment recommendation document.

Structure:
```
# Deployment Recommendation

## TL;DR
[2-3 sentence executive summary]

## Platform Selection
### Frontend: [Platform]
### Backend: [Platform]
### Database: [Platform]
### Job Queue: [Approach]
### Keep-alive: [Tool]

## Comparison Matrices
[Side-by-side tables for each component]

## Cost Ceiling Analysis
[Tables at 100, 1K, 10K MAU with per-platform costs]

## Migration Path
[Start here -> upgrade to X at Y users]

## Risk-Deployment Traceability Matrix
[Matrix mapping each risk to deployment decisions it influences]

## Next Steps
[What Phase 14+ needs from this document]
```

### Pattern 3: Traceability Matrix Format

**What:** A cross-reference matrix showing which risks are influenced by which deployment decisions, maintained as a separate section (not inline per the user's preference).
**When to use:** Embedded in the deployment recommendation document.

```
| Risk | Frontend (Vercel) | Backend (Render) | Database (Neon) | Job Queue | Affects |
|------|-------------------|------------------|-----------------|-----------|---------|
| RISK-01: Cookie auth | Direct | Direct | - | - | CORS, cookie settings |
| RISK-02: InnerTube | - | Direct | - | - | IP reputation |
| ...  | ...               | ...              | ...             | ...       | ...     |
```

### Anti-Patterns to Avoid

- **Over-documenting rejected platforms:** The user wants concise 2-3 page documents. Include rejection reasons as single-line entries in comparison tables, not multi-paragraph analyses. The detailed platform research already exists in STACK.md.
- **Mixing infrastructure and API costs:** Phase 16 handles Gemini/YouTube API pricing. This phase's cost model covers compute, bandwidth, storage, and queue infrastructure only.
- **Treating documents as specs:** These are decision documents for a solo dev, not enterprise architecture reviews. Skip formalities, use tables heavily, optimize for 2-minute scanning.
- **Inlining traceability per risk card:** User explicitly wants a separate traceability matrix, not inline cross-references per risk entry.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Job queue for async polling | Custom setInterval-based job processor | pg-boss (PostgreSQL) or BullMQ (Redis) | SKIP LOCKED, retry logic, dead letter queues, monitoring -- all solved problems |
| Cost modeling spreadsheet | Complex custom calculator | Simple tables with per-tier rows | Solo dev audience wants scannable tables, not interactive tools |
| Risk scoring methodology | Weighted multi-factor risk scores | Simple High/Med/Low for severity and likelihood | User explicitly chose this scale; anything more is overengineering for a solo project |
| Platform comparison framework | Custom evaluation rubric | Side-by-side comparison tables per component | Tables are the format the user requested; matrices are easy to scan |

**Key insight:** This phase produces decision documents, not code or configurations. The value is in clear, actionable writing, not in tooling or frameworks.

## Common Pitfalls

### Pitfall 1: Conflating Vercel Function Timeout with Analysis Timeout
**What goes wrong:** Writing the risk as "Vercel has a 60s timeout" when the real issue is that the analysis pipeline (InnerTube/YouTube API + Gemini + DB writes) takes 15-60s. Vercel's Fluid Compute extends the timeout to 300s on Hobby, but that does not fix the real problem -- the user should not wait 60s for a synchronous response.
**Why it happens:** Focus on the platform constraint rather than the user experience problem.
**How to avoid:** Frame RISK-06 as "long-running analysis needs async pattern" not "Vercel timeout is too short." The async job queue + polling pattern is the right fix regardless of platform timeout limits.
**Warning signs:** If the mitigation plan only says "enable Fluid Compute" without mentioning async polling.

### Pitfall 2: Ignoring Async Queue Infrastructure in Cost Model
**What goes wrong:** The cost ceiling analysis models compute, storage, and bandwidth but forgets that the async job queue needs infrastructure too. pg-boss uses PostgreSQL (already budgeted), but BullMQ needs Redis (Upstash or self-hosted).
**Why it happens:** Job queue is treated as a code pattern rather than an infrastructure component.
**How to avoid:** The user explicitly requested "Include async job queue infrastructure costs (Redis, SQS, etc.) in the model." Either show pg-boss at $0 (uses existing Neon) or Upstash Redis at $0 free tier with overflow costs.

### Pitfall 3: Using Stale Platform Pricing
**What goes wrong:** Using the numbers from STACK.md (researched 2026-02-22) without verifying they are still current for the document. Free tier limits change frequently -- Gemini cut limits in Dec 2025, Neon doubled CU-hours in Oct 2025, Render changed PostgreSQL from 90 to 30 day expiry.
**Why it happens:** Trusting cached research data without date-checking.
**How to avoid:** The user explicitly requested "Date all prices: 'Prices as of Feb 2026' with note that free tier limits change." Add a datestamp and caveat to all cost tables.

### Pitfall 4: Writing Enterprise-Grade Risk Documents for a Solo Dev
**What goes wrong:** Creating a 10-page risk register with probability distributions, Monte Carlo simulations, and risk heat maps. The user said "2-3 pages each -- dense, scannable, decision-focused" and "audience: solo dev."
**Why it happens:** Default risk documentation training data is enterprise-oriented.
**How to avoid:** Each risk card should be 5-8 lines max. Use the simple High/Med/Low severity scale. Skip risk IDs like "R-2026-001" -- use the requirement IDs (RISK-01 through RISK-07).

### Pitfall 5: Missing the Same-Platform Preference
**What goes wrong:** Recommending Vercel + Render + Neon without addressing the user's stated preference: "Same-platform preferred for frontend+backend when possible -- simpler ops, one dashboard, one billing." The split deployment should acknowledge this preference and explain why it cannot be honored (no single free platform supports all three components).
**Why it happens:** Jumping to the recommendation without addressing the constraint.
**How to avoid:** The deployment doc must explicitly address this preference. Either (a) explain why split is necessary despite the preference, or (b) present an alternative where Render hosts both frontend and backend (losing Vercel CDN but gaining single-vendor ops).

## Code Examples

Not applicable -- this phase produces decision documents, not code. However, the following data points are needed for the cost ceiling analysis and should be referenced in the documents.

### Requests-Per-User Modeling

```
User assumption: 5-10 analyses per user per month (from CONTEXT.md)
Mid-point: 7.5 analyses/user/month

Per analysis request flow:
1. POST /api/v1/analyze (submit job) -- 1 API request
2. GET /api/v1/jobs/:id (poll, avg 5 polls) -- 5 API requests
3. Total: ~6 HTTP requests per analysis

Per user per month: 7.5 analyses x 6 requests = 45 HTTP requests
Per user per month (read-only browsing): ~20 additional GET requests
Total per user per month: ~65 HTTP requests (conservative)
```

### Bandwidth-Per-Request Estimation

```
Typical response sizes:
- POST /api/v1/analyze response: ~200 bytes (job ID + status)
- GET /api/v1/jobs/:id (polling): ~300 bytes (status + progress)
- GET /api/v1/jobs/:id (complete): ~50 KB (full analysis result)
- GET /api/v1/videos/:id: ~20 KB (video metadata + emotion scores)
- GET /api/v1/leaderboard: ~10 KB (top videos list)

Per analysis: 200 + (300 x 4) + 50,000 = ~51.4 KB outbound
Per user per month: 7.5 analyses x 51.4 KB + 20 reads x 15 KB = ~686 KB
Per user per month: ~0.67 MB (conservative, uncompressed)

With gzip compression (~70% reduction): ~0.20 MB per user per month
```

### Free-Tier Breakpoint Calculation

```
Render bandwidth limit: 100 GB/month
At 0.20 MB/user: 100 GB / 0.20 MB = 500,000 users (bandwidth not the bottleneck)

Render compute: 750 hrs/month (24/7 uptime with keep-alive)
Express can handle ~100 req/s on 0.1 vCPU = 8.6M requests/month
At 65 requests/user: 8.6M / 65 = ~132,000 users (compute not the bottleneck at free tier)

Neon compute: 100 CU-hours/month at 0.25 CU = 400 hours active
At 65 requests/user with ~3 DB queries each = 195 queries/user
Neon wakes on first query, stays warm for 5 min
BOTTLENECK: At ~1,000+ concurrent users, CU-hour burn rate accelerates

Vercel function invocations: 150K/month
At ~10 SSR page loads per user: 150K / 10 = 15,000 users

Practical bottleneck: Render 512 MB RAM with Express + Prisma + in-memory stores
Estimated limit: ~500-1,000 concurrent connections before OOM
```

### Cost Growth Tiers

```
Prices as of Feb 2026 (subject to change):

At 100 MAU (free tier):
- Vercel Hobby: $0
- Render Free: $0
- Neon Free: $0
- Total: $0/month

At 1K MAU (first upgrade - eliminate cold starts):
- Vercel Hobby: $0 (still within limits)
- Render Starter: $7/month (no sleep, 512 MB, 0.5 vCPU)
- Neon Free: $0 (still within limits)
- Total: $7/month

At 10K MAU (growth tier):
- Vercel Hobby or Pro: $0-20/month
- Render Standard: $25/month (2 GB RAM, 1 vCPU)
- Neon Launch: $5-19/month (10 GB storage, 300 CU-hrs)
- Upstash Redis (if using BullMQ): $0-5/month
- Total: $30-69/month

Danger zone: ~5K MAU where Render free tier RAM is insufficient
but $7/month Starter might also be insufficient.
Render Standard ($25/month) kicks in, meaning $25+/month in infra
before any revenue. At 5K MAU with 7.5 analyses each,
that's 37,500 analyses/month needing backend capacity.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Render free PG 90-day expiry | 30-day expiry | 2024 | Cannot use Render for production database at all |
| Neon 50 CU-hours/month | 100 CU-hours/month (doubled) | Oct 2025 | More headroom before hitting compute limits |
| Neon $1.75/GB-month storage | $0.35/GB-month | 2025 (post-Databricks acquisition) | 5x cheaper storage on paid tiers |
| Gemini free 1,500 RPD | 250 RPD (83% reduction) | Dec 2025 | Must correct codebase config; far fewer analyses per day |
| Fly.io free tier for all | No free tier for new users | Oct 2024 | Eliminated as backend option |
| Railway free tier | $5/month minimum (trial only) | 2024 | Eliminated as $0 backend option |
| Vercel 10s Hobby timeout | 60s standard, 300s Fluid Compute | 2025 | Less urgent but async polling still recommended |
| Upstash Redis 10K commands/day | 500K commands/month | 2025 (new pricing) | More viable as free job queue infrastructure |

**Deprecated/outdated to watch for:**
- STACK.md references "10-second hard timeout" on Vercel Hobby -- this is outdated. Vercel Hobby standard timeout is 60 seconds, extendable to 300s with Fluid Compute. Risk register should use current numbers.
- PITFALLS.md Pitfall 6 title says "10-Second Function Timeout" -- should be documented as 60s (or 300s Fluid Compute) in the risk register.

## Open Questions

1. **Same-platform backend+frontend on Render?**
   - What we know: User prefers same-platform. Render can host Next.js via Docker. Loses Vercel CDN and edge caching. Gains single dashboard.
   - What's unclear: Performance impact of running Next.js on Render Free (512 MB) vs Vercel Hobby. Cold start for SSR pages on Render.
   - Recommendation: Document as an alternative in the deployment recommendation. The split (Vercel+Render) is the stronger option for performance, but the Render-only option should be acknowledged as viable for operational simplicity. Let the planner decide how much detail to give the alternative.

2. **pg-boss vs BullMQ + Upstash for job queue?**
   - What we know: pg-boss uses existing PostgreSQL ($0 additional cost), supports SKIP LOCKED for exactly-once delivery, well-maintained (8K GitHub stars). BullMQ is more battle-tested (17K stars) but requires Redis (Upstash free: 500K commands/month).
   - What's unclear: Whether Neon's auto-suspend (5-min idle) causes issues with pg-boss polling. pg-boss polls PostgreSQL; if Neon is suspended, each poll wakes Neon and burns CU-hours.
   - Recommendation: Recommend pg-boss as primary (zero additional infrastructure cost), note BullMQ + Upstash as backup if pg-boss + Neon auto-suspend causes issues. Document both costs in the model.

3. **CI/CD recommendation scope**
   - What we know: User said "Claude's discretion on CI/CD -- include if relevant." GitHub Actions free tier (2,000 min/month) covers deployment automation. Vercel and Render both auto-deploy on git push.
   - What's unclear: Whether CI/CD adds meaningful value beyond platform auto-deploy for a solo project.
   - Recommendation: Include a brief CI/CD note in the deployment doc recommending GitHub Actions for test-before-deploy, but do not make it a major section. Both Vercel and Render have built-in git-push deploys.

4. **Vendor lock-in assessment**
   - What we know: User said "Claude's discretion on vendor lock-in." Next.js has mild Vercel lock-in (serverless-specific features). Express.js has zero lock-in (runs anywhere). Neon PostgreSQL has zero lock-in (standard PostgreSQL, pg_dump works).
   - What's unclear: Whether the user cares about Next.js-specific Vercel features (middleware, edge runtime) that are hard to port.
   - Recommendation: Note Vercel lock-in as low-risk for this project (no edge middleware used, standard SSR only). Express and Neon are fully portable. Include this as a brief section in the deployment doc.

## Async Job Queue Research

This section provides research specifically for the job queue infrastructure decision (needed for cost model and RISK-06 mitigation).

### Option A: pg-boss (PostgreSQL-based, $0)

| Attribute | Value |
|-----------|-------|
| GitHub stars | ~8,300 |
| Requires | PostgreSQL (already have Neon) |
| Additional cost | $0 |
| Mechanism | SKIP LOCKED for exactly-once delivery |
| Node.js support | Native, well-documented |
| Prisma compatible | Yes (uses same PostgreSQL connection) |
| Cold start behavior | Reconnects to Neon on wake; first job poll may trigger Neon wake (~0.75s) |
| Monitoring | Built-in `getQueueSize()`, event callbacks |
| Retry support | Yes, with exponential backoff |
| Dead letter queue | Yes |

**Risk with Neon:** pg-boss polls the database. If Neon auto-suspends (5-min idle), each poll wakes Neon. With UptimeRobot pinging Express every 5 min, Neon stays warm anyway, so this may not be an issue in practice.

**Source:** [pg-boss GitHub](https://github.com/timgit/pg-boss), [Neon pg-boss guide](https://neon.com/guides/nodejs-queue-system) -- HIGH confidence

### Option B: BullMQ + Upstash Redis ($0 free tier)

| Attribute | Value |
|-----------|-------|
| GitHub stars | ~17,300 |
| Requires | Redis (Upstash free: 256 MB, 500K commands/month) |
| Additional cost | $0 on free tier; ~$0.20/100K commands after |
| Mechanism | Redis streams, blocking pop |
| Node.js support | Native TypeScript, extensive docs |
| Cold start behavior | Upstash Redis is always-on (no auto-suspend on free tier) |
| Monitoring | BullBoard UI (free, self-hosted) |
| Retry support | Yes, with configurable backoff |
| Dead letter queue | Yes |

**Risk with Upstash:** 500K commands/month. Each job lifecycle (create, process, complete, cleanup) uses ~10 Redis commands. At 7.5 analyses/user/month, 500K commands supports ~6,600 users. Well beyond free-tier traffic.

**Source:** [BullMQ GitHub](https://github.com/taskforcesh/bullmq), [Upstash Redis pricing](https://upstash.com/docs/redis/overall/pricing) -- HIGH confidence

### Recommendation

Use pg-boss for Phase 13 cost model. It adds $0 to infrastructure costs and uses the already-budgeted Neon database. Document BullMQ + Upstash as upgrade path if pg-boss polling causes excessive Neon CU-hour consumption.

## Deployment Constraint Weighting (Claude's Discretion)

Based on the research evidence, the recommended constraint weighting is:

**1. Cost ($0 target) -- highest priority.** The user has not set a budget ceiling but wants $0 free tiers. All platform choices must have a viable $0 path.

**2. Production-readiness -- second priority.** The 7 risks identified are real production failure modes. The deployment recommendation must address each one. A $0 deployment that breaks on day one is worse than a $7/month deployment that works.

**3. Simplicity -- third priority.** The user prefers same-platform but this conflicts with $0 cost (no single free platform hosts all three components well). Simplicity is honored by minimizing vendor count (3 platforms + UptimeRobot) and recommending platforms with git-push deploys.

**Rationale:** The user said "no monthly budget ceiling set -- show breakpoints" which implies $0 is the starting target, not an absolute constraint. The "migration path" request confirms they expect to eventually pay. Cost is first priority for launch, but the documents should clearly show when and why to upgrade.

## Sources

### Primary (HIGH confidence)
- [Vercel Pricing](https://vercel.com/pricing) -- Hobby plan limits: 100 GB bandwidth, 150K invocations, 60s timeout
- [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby) -- Solo-only, function timeout details
- [Vercel Functions Limitations](https://vercel.com/docs/functions/limitations) -- 60s standard, 300s Fluid Compute on Hobby
- [Render Free Docs](https://render.com/docs/free) -- 750 hrs/month, 15-min sleep, 512 MB RAM, 100 GB bandwidth
- [Neon Plans](https://neon.com/docs/introduction/plans) -- 0.5 GB storage, 100 CU-hours/month (doubled Oct 2025), never expires
- [Neon Pricing](https://neon.com/pricing) -- Launch plan $5/month minimum, $0.14/CU-hour, $0.35/GB-month storage
- [Gemini Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits) -- 250 RPD, 10 RPM, 250K TPM for Flash free tier
- [YouTube Data API Quota Calculator](https://developers.google.com/youtube/v3/determine_quota_cost) -- commentThreads.list = 1 unit
- [pg-boss GitHub](https://github.com/timgit/pg-boss) -- PostgreSQL job queue, SKIP LOCKED
- [Upstash Redis Pricing](https://upstash.com/docs/redis/overall/pricing) -- 256 MB, 500K commands/month free
- Existing project research: `.planning/research/ARCHITECTURE.md`, `STACK.md`, `PITFALLS.md`, `SUMMARY.md`

### Secondary (MEDIUM confidence)
- [Express.js Discussion #5423](https://github.com/expressjs/express/discussions/5423) -- Cookie failures on Vercel+Render split deployment
- [Express.js Discussion #6394](https://github.com/expressjs/express/discussions/6394) -- JWT cookie not persisting between Render and Vercel
- [Northflank: Render vs Vercel 2026](https://northflank.com/blog/render-vs-vercel) -- Platform comparison
- [Northflank: Railway vs Render 2026](https://northflank.com/blog/railway-vs-render) -- Railway $5/month confirmation
- [Neon Serverless Postgres Pricing 2026 (Vela/Simplyblock)](https://vela.simplyblock.io/articles/neon-serverless-postgres-pricing-2026/) -- Post-Databricks pricing details
- [BullMQ GitHub](https://github.com/taskforcesh/bullmq) -- Redis-based job queue comparison
- [yt-dlp Issue #9890](https://github.com/yt-dlp/yt-dlp/issues/9890) -- YouTube datacenter IP blocking
- [Invidious Issue #4978](https://github.com/iv-org/invidious/issues/4978) -- YouTube VPN/datacenter blocking
- [Multilogin: YouTube IP Ban 2026](https://multilogin.com/blog/youtube-ip-ban/) -- Ongoing blocking confirmation
- [Medium: Cross-Domain Cookies](https://medium.com/@inder231/how-to-use-cookies-in-cross-domain-hosted-applications-5a623dd25417) -- SameSite None + Secure requirements

### Tertiary (LOW confidence)
- [AI Free API: Gemini Rate Limits Guide](https://www.aifreeapi.com/en/posts/gemini-api-free-tier-rate-limits) -- Reports of 20-50 RPD for some accounts (unverified variability claim)
- [Neon pg-boss Guide](https://neon.com/guides/nodejs-queue-system) -- pg-boss + Neon integration (official guide, but not tested against Neon auto-suspend behavior)

## Metadata

**Confidence breakdown:**
- Risk identification: HIGH -- All 7 risks are well-documented in existing PITFALLS.md with codebase audit evidence and multiple external sources
- Deployment platform selection: HIGH -- 11 platforms compared against official docs; recommendation (Vercel+Render+Neon) is consensus across multiple comparison sources
- Cost ceiling analysis: MEDIUM -- Free tier limits are verified, but per-user request modeling uses estimates (5-10 analyses/user/month); actual usage will vary
- Job queue infrastructure: MEDIUM -- pg-boss is well-documented for PostgreSQL, but interaction with Neon auto-suspend is untested
- Vercel timeout details: HIGH -- Corrected from PITFALLS.md (was 10s, actually 60s standard / 300s Fluid Compute on Hobby)

**Research date:** 2026-02-23
**Valid until:** 2026-03-23 (free tier limits change frequently; Gemini limits changed Dec 2025, Neon limits changed Oct 2025)
