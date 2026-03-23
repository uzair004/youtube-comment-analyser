# Phase 16: Pricing Strategy - Context

**Gathered:** 2026-03-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Create a complete, competitor-benchmarked pricing model that is sustainable from first principles and ready to implement. Deliverable is a single PRICING-STRATEGY.md document with exact dollar amounts, cost-to-serve analysis, competitor comparison (15+ competitors), and tier structure. No code -- decisions only.

</domain>

<decisions>
## Implementation Decisions

### Tier Structure
- **4 tiers:** Free, Starter, Pro, Business
- **Persona mapping:** Free = creators trying it out, Starter = creators/small devs automating, Pro = agencies/tool builders, Business = researchers/companies at scale
- **Business tier is "Contact us"** -- custom pricing, no public dollar amount. Other 3 tiers have fixed public pricing
- **Monthly subscription** with included credit allowance per tier
- **No credit rollover** -- unused credits reset each billing cycle
- **Monthly billing only** -- no annual plans at launch
- **Same base pricing across all channels** (standalone, RapidAPI, Apify) -- platforms add their commissions on top
- **Exact dollar amounts** in the document -- not ranges or methodology-only
- **Pricing table format** -- no wireframes or marketing copy

### Cost-to-Serve Model
- **Gemini-only worst-case baseline** -- price from the most expensive provider (Google Gemini) to ensure sustainability even without cheaper fallback providers (Groq, Cerebras)
- **3-5x cost margin** -- credits priced at 3-5x raw cost-to-serve, covering infrastructure overhead, support time, and platform commissions (20-25%)
- **Simple round credit values** -- 1 credit = clean dollar value (e.g., $0.01 or $0.001). Adjust tier allowances to hit revenue targets
- **InnerTube costs for now** -- price based on current free scraping. Flag YouTube Data API v3 migration as a known risk that will increase costs, with commitment to re-evaluate pricing when migration happens
- **Full cost scope: LLM tokens + infrastructure** -- include Gemini token costs, Vercel/Render compute time, Neon DB queries, and bandwidth. Not just LLM tokens
- **Slightly below market positioning** -- undercut competitors by 10-20% on price while matching or exceeding on analysis depth (12 emotions vs typical 3-5, bundled transcript insights, multi-video comparison)

### Competitor Analysis
- **Research identifies 15+ competitors** -- across RapidAPI, Apify, SaaS tools, and solo projects (per PRICE-03 requirement)
- **Pricing + features comparison** -- not just pricing. Compare what each competitor offers (emotions detected, languages, batch support, etc.) to show where we differentiate on value
- **Categories:** RapidAPI sentiment/YouTube APIs, Apify YouTube scrapers, SaaS tools (vidIQ, TubeBuddy, Social Blade), solo/indie projects

### Free Tier
- **Goal: developer adoption** -- enough credits to build a real integration, test all endpoints, and ship a small project
- **All endpoints accessible** -- free users can try every endpoint (consistent with Phase 14 decision: no tiered response depth)
- **No credit card required** -- email signup only, rate-limited signups (leveraging v1.1 disposable email blocking and rate limiting)
- **Hard stop when credits exhausted** -- 402 error with credits_needed vs 0 remaining + upgrade link. No degraded service, no grace period
- **Daily + monthly credit limits** -- both daily cap (prevents burst abuse) and monthly total
- **Sustainability model at growth tiers** -- model free-tier costs at 100, 500, 1K, 5K free users. Show at what count costs become unsustainable without paid conversions

### Feature Gating & Rate Limits
- **Tiers differ in credits, rate limits, AND concurrency** -- higher tiers get more credits, higher request/min and request/day limits, and more concurrent async jobs
- **No feature gating beyond credits/limits** -- all tiers get identical API features and full response depth (consistent with Phase 14 decision)
- **Test mode (sk_test_ keys) available to all tiers** -- no cost to us (mock data), essential for developer adoption
- **No priority processing, SLA, or dedicated support** differentiating tiers -- keep it simple for a solo project

### Overage & Top-Up
- **Buy top-up credit packs** when monthly allowance exhausted -- no auto-charge overage, no bill shock
- **Fixed pack sizes** (e.g., 100/500/1000 credits) with volume discounts on larger packs
- **Top-up credits never expire** -- persist until used. Users get what they paid for
- **Paid users who exhaust credits + top-ups** get the same hard stop as free users (402 error)

### Billing Lifecycle
- **Immediate prorated upgrades** -- instant access to new tier, prorated charge for remaining days
- **Downgrades take effect next billing cycle** -- keep current tier until renewal
- **Cancellation: access until end of cycle** -- no refund for partial month, standard SaaS pattern
- **No special launch pricing** -- launch at researched price point (already positioning below market)
- **Price change policy:** 30-day notice for increases, existing subscribers grandfathered at current rate for a temporary period, then new pricing applies

### Abuse Prevention
- Document how pricing/credits serve as economic guardrails against API abuse
- Free tier daily caps prevent burst abuse
- Rate-limited signups (no card) + v1.1 disposable email blocking reduce throwaway account abuse
- Hard stop on exhaustion prevents runaway costs from compromised keys
- Per-API-key rate limiting (already implemented in v1.1) complements credit-based limits

### Per-Channel Revenue
- **Net revenue table per channel** -- show actual earnings after platform commissions: standalone (100%), RapidAPI (~75-80%), Apify (~80%)
- Informs whether each channel is sustainable at each tier price point

### Billing Flow (High-Level)
- Document the user journey: signup -> free tier -> upgrade -> monthly renewal -> overage/top-up -> cancellation
- No implementation details (Stripe integration, webhooks) -- just the lifecycle for the pricing doc

### Account Model
- **Single user per account** -- one account = one user = one API key (per Phase 15 decision)
- Team/multi-user features handled through Business "Contact us" as custom deals, not productized
- **USD only** -- payment processor handles currency conversion at checkout

### Document Format
- **Single document: PRICING-STRATEGY.md** in the phase directory
- Audience: solo dev -- concise, scannable, TL;DR at top (matching Phase 13 pattern)
- Sections: executive summary, competitor analysis, cost-to-serve model, tier pricing table, free tier sustainability, overage/top-up, billing lifecycle, abuse prevention, per-channel margins, price change policy

### Claude's Discretion
- Exact credit allowances per tier (derived from cost-to-serve and competitor benchmarking)
- Exact rate limit numbers per tier per endpoint (populating Phase 15's rate limit matrix)
- Exact top-up pack sizes and pricing
- Daily credit cap amounts relative to monthly allowances
- Competitor selection within the specified categories
- Cost-to-serve calculation methodology details
- Document section ordering and depth

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### API Endpoint Catalog (Phase 14)
- `.planning/phases/14-api-endpoint-specifications/API-ENDPOINT-SPEC.md` -- Defines all 6 endpoints with credit cost formulas (ceil-based scaling), async/sync behavior, and caching rules. Credit prices in Phase 16 must align with these formulas.

### API Platform Design (Phase 15)
- `.planning/phases/15-api-platform-design/API-PLATFORM-DESIGN.md` -- Defines 3-tier rate limit matrix (Free/Pro/Enterprise), multi-channel strategy (standalone/RapidAPI/Apify), authentication model (sk_live_/sk_test_ keys), and credit balance endpoint. Phase 16 extends to 4 tiers and fills in exact rate limit numbers.

### Deployment & Cost Ceilings (Phase 13)
- `.planning/phases/13-risk-register-and-deployment-decision/DEPLOYMENT-RECOMMENDATION.md` -- Infrastructure costs at growth tiers (100/1K/10K MAU), danger zone at ~5K MAU ($30-44/month), Vercel + Render + Neon split deployment.
- `.planning/phases/13-risk-register-and-deployment-decision/RISK-REGISTER.md` -- RISK-02 (InnerTube migration risk), RISK-03 (Gemini quota 250 RPD), RISK-07 (cost ceiling analysis). Pricing must account for these risks.

### Requirements
- `.planning/REQUIREMENTS.md` -- PRICE-01 through PRICE-07 requirements. All must be satisfied by the deliverable.

### Prior Phase Decisions
- `.planning/phases/14-api-endpoint-specifications/14-CONTEXT.md` -- Credit cost model decisions: scaled by input, bundle = sum of parts, cache hits free, no tiered response depth
- `.planning/phases/15-api-platform-design/15-CONTEXT.md` -- Multi-channel strategy, platform commissions (RapidAPI 20-25%, Apify 20%), standalone auth model

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Credit system with optimistic locking already implemented (v1.1) -- CreditBalance model with version field, atomic deductions, idempotency keys
- Per-API-key rate limiting with burst detection already implemented (v1.1) -- in-memory sliding window
- pennyllm router with multi-provider fallback (Google > Groq > Cerebras) -- cost structure visible in pennyllm config

### Established Patterns
- Credit deduction pattern: check balance -> deduct with optimistic lock -> 3 retries on conflict
- Rate limiting: per-API-key sliding window, fail-open on errors, burst detection
- Auth: JWT with per-type secrets, cookie-based for web, Bearer for API

### Integration Points
- Credit cost formulas from Phase 14 spec need exact dollar-to-credit conversion
- Phase 15 rate limit matrix placeholders need exact numbers per tier
- Phase 13 infrastructure cost model feeds into cost-to-serve calculations

</code_context>

<specifics>
## Specific Ideas

- "Simplify the billing -- just check min credits for the task, avoid refund complexity" (carried from Phase 14 context)
- Phase 13 "danger zone" concept: show the user/request threshold where infra costs demand monetization -- extend this to the full pricing model
- Competitor comparison should show our 12-emotion analysis depth vs typical 3-5 emotions as a key differentiator
- InnerTube migration risk flagged but priced on current free scraping -- document the re-evaluation trigger

</specifics>

<deferred>
## Deferred Ideas

None -- discussion stayed within phase scope

</deferred>

---

*Phase: 16-pricing-strategy*
*Context gathered: 2026-03-23*
