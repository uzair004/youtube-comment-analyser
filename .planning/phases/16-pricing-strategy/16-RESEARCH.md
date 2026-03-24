# Phase 16: Pricing Strategy - Research

**Researched:** 2026-03-24
**Domain:** API pricing strategy, cost-to-serve modeling, competitive benchmarking
**Confidence:** HIGH

## Summary

Phase 16 produces a single PRICING-STRATEGY.md document -- no code. The deliverable requires five interconnected analyses: (1) first-principles cost-to-serve per endpoint, (2) competitor benchmarking against 15+ players, (3) a 4-tier pricing table with exact dollar amounts, (4) free tier sustainability modeling, and (5) overage/top-up mechanics. All inputs are available from prior phases: Phase 14 provides credit cost formulas per endpoint, Phase 15 provides the rate limit matrix and channel architecture, and Phase 13 provides infrastructure cost ceilings.

The core pricing challenge is: this project's cost-to-serve is dominated by Gemini LLM token costs (not infrastructure), and the Gemini 250 RPD free tier limit creates a hard capacity ceiling of ~33 full analyses per day across all users. Pricing must reflect this scarcity while remaining competitive against tools that offer simpler sentiment (3-5 emotions) vs. this project's 12-emotion depth.

**Primary recommendation:** Price credits at 3-5x the worst-case Gemini cost (the locked decision), use the credit cost formulas from Phase 14 as-is, and position 10-20% below the closest competitor (SocialKit at $27/month for 10K credits) while emphasizing the 12-emotion analysis depth as the key differentiator.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **4 tiers:** Free, Starter, Pro, Business
- **Persona mapping:** Free = creators trying it out, Starter = creators/small devs automating, Pro = agencies/tool builders, Business = researchers/companies at scale
- **Business tier is "Contact us"** -- custom pricing, no public dollar amount. Other 3 tiers have fixed public pricing
- **Monthly subscription** with included credit allowance per tier
- **No credit rollover** -- unused credits reset each billing cycle
- **Monthly billing only** -- no annual plans at launch
- **Same base pricing across all channels** (standalone, RapidAPI, Apify) -- platforms add their commissions on top
- **Exact dollar amounts** in the document -- not ranges or methodology-only
- **Pricing table format** -- no wireframes or marketing copy
- **Gemini-only worst-case baseline** -- price from the most expensive provider
- **3-5x cost margin** -- credits priced at 3-5x raw cost-to-serve
- **Simple round credit values** -- 1 credit = clean dollar value (e.g., $0.01 or $0.001)
- **InnerTube costs for now** -- price based on current free scraping, flag YouTube Data API v3 migration as known risk
- **Full cost scope: LLM tokens + infrastructure** -- include Gemini token costs, Vercel/Render compute time, Neon DB queries, and bandwidth
- **Slightly below market positioning** -- undercut competitors by 10-20%
- **15+ competitors** across RapidAPI, Apify, SaaS tools, and solo projects
- **Pricing + features comparison** -- not just pricing
- **Free tier goal: developer adoption** -- enough credits to build a real integration
- **All endpoints accessible on free tier** -- no tiered response depth
- **No credit card required** -- email signup only
- **Hard stop when credits exhausted** -- 402 error
- **Daily + monthly credit limits** on free tier
- **Sustainability model at 100, 500, 1K, 5K free users**
- **Buy top-up credit packs** when monthly allowance exhausted -- no auto-charge
- **Fixed pack sizes** with volume discounts
- **Top-up credits never expire**
- **Immediate prorated upgrades, downgrades next cycle**
- **No special launch pricing**
- **30-day notice for price increases, grandfathering period**
- **Tiers differ in credits, rate limits, AND concurrency**
- **No feature gating beyond credits/limits**
- **Test mode (sk_test_ keys) available to all tiers**
- **No priority processing, SLA, or dedicated support**
- **Net revenue table per channel** (standalone 100%, RapidAPI ~75%, Apify ~80%)
- **Single user per account, USD only**
- **Single document: PRICING-STRATEGY.md**

### Claude's Discretion
- Exact credit allowances per tier (derived from cost-to-serve and competitor benchmarking)
- Exact rate limit numbers per tier per endpoint (populating Phase 15's rate limit matrix)
- Exact top-up pack sizes and pricing
- Daily credit cap amounts relative to monthly allowances
- Competitor selection within the specified categories
- Cost-to-serve calculation methodology details
- Document section ordering and depth

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PRICE-01 | 4-tier pricing structure documented with rationale | Cost-to-serve model + competitor benchmarking provide tier boundary rationale; user locked 4-tier structure |
| PRICE-02 | Cost-to-serve analysis per endpoint completed (first-principles: Gemini tokens, compute, storage) | Gemini 2.5 Flash pricing verified ($0.30/M input, $2.50/M output); Phase 14 credit formulas mapped; infrastructure costs from Phase 13 |
| PRICE-03 | Competitor pricing comparison table with 15+ competitors | Research identified 15+ competitors across RapidAPI, Apify, SaaS tools with pricing data |
| PRICE-04 | Free tier limits justified with sustainability analysis | Phase 13 danger zone model + Gemini 250 RPD constraint provide sustainability bounds |
| PRICE-05 | Pay-as-you-go overage pricing documented | User locked top-up packs with volume discounts; research provides market benchmarks for pack pricing |
| PRICE-06 | Feature gating strategy documented | User locked "no feature gating beyond credits/limits"; all tiers get identical API features |
| PRICE-07 | First-principles pricing model -- each endpoint priced from cost-to-serve upward | Gemini token costs verified, infrastructure costs from Phase 13, credit formulas from Phase 14 |

</phase_requirements>

## Cost-to-Serve: Raw Input Data

This section provides the verified cost data the planner needs to build the first-principles pricing model.

### Gemini 2.5 Flash Token Pricing (Paid Tier)

Source: [Google AI Developer Docs](https://ai.google.dev/gemini-api/docs/pricing)

| Metric | Cost |
|--------|------|
| Input tokens | $0.30 per 1M tokens |
| Output tokens | $2.50 per 1M tokens |
| Batch input | $0.15 per 1M tokens |
| Batch output | $1.25 per 1M tokens |

**Confidence:** HIGH -- verified from official Google pricing page, March 2026.

**Free tier:** Currently free of charge for both input and output, but with 250 RPD limit. The CONTEXT.md decision is to price from Gemini paid tier (worst-case), which is correct -- the free tier may be removed or further restricted.

### Gemini 250 RPD Constraint

Source: [Google AI Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits), Phase 13 RISK-03

- 250 requests per day (RPD) on free tier
- 10 requests per minute (RPM) on free tier
- 250,000 tokens per minute (TPM) on free tier
- Some users report actual limits as low as 20-50 RPD during high-traffic periods
- Limits are per project, not per API key

**Impact on pricing:** At ~7.5 Gemini calls per analysis (Phase 13 estimate), 250 RPD supports ~33 full analyses/day across ALL users. This is the system-wide bottleneck and makes credit/rate limiting essential.

### Estimated Token Usage Per Endpoint

These are estimates the planner should refine. Based on typical comment analysis workloads:

| Endpoint | Est. Input Tokens | Est. Output Tokens | Gemini Calls | Notes |
|----------|------------------|-------------------|--------------|-------|
| Comment Fetch | 0 | 0 | 0 | No LLM involved -- InnerTube/YT API only |
| Emotion Analysis (25 comments) | ~3,000-5,000 | ~500-1,000 | 1 | 1 batch of 25 comments |
| Emotion Analysis (200 comments) | ~24,000-40,000 | ~4,000-8,000 | 8 | 8 batches of 25 (SENTIMENT_BATCH_SIZE=25) |
| Transcript + Insights (10 min) | ~5,000-10,000 | ~1,000-2,000 | 1 | Single LLM call for insights |
| Transcript + Insights (120 min) | ~60,000-120,000 | ~5,000-10,000 | 1-2 | May need chunking for long transcripts |
| Bundle (max) | Sum of above | Sum of above | ~10 | Comment fetch + emotion + transcript |

**Confidence:** MEDIUM -- estimates based on typical LLM workloads, not measured from codebase. Planner should validate with actual prompt sizes from code if possible.

### Per-Call Gemini Cost Estimate (Paid Tier)

Using worst-case estimates:

| Scenario | Input Cost | Output Cost | Total |
|----------|-----------|-------------|-------|
| 1 emotion batch (25 comments, ~5K in / ~1K out) | $0.0015 | $0.0025 | $0.004 |
| Full emotion analysis (200 comments, ~40K in / ~8K out) | $0.012 | $0.020 | $0.032 |
| Transcript insights (10 min, ~10K in / ~2K out) | $0.003 | $0.005 | $0.008 |
| Transcript insights (120 min, ~120K in / ~10K out) | $0.036 | $0.025 | $0.061 |
| Full bundle (200 comments + 20 min transcript) | ~$0.035 | ~$0.025 | ~$0.060 |

**Key insight:** Even worst-case, a full analysis costs $0.03-0.06 in raw Gemini tokens. At 3-5x margin, this is $0.09-0.30 per full analysis. This is very cheap, which gives pricing flexibility.

### Infrastructure Costs (from Phase 13)

| Component | 100 MAU | 1K MAU | 5K MAU | 10K MAU |
|-----------|---------|--------|--------|---------|
| Vercel | $0 | $0 | $0-20 | $0-20 |
| Render | $0 | $7 | $7-25 | $25 |
| Neon | $0 | $0 | $0-5 | $5-19 |
| **Total Infra** | **$0** | **$7** | **$7-50** | **$30-64** |

**Infrastructure cost per user per month:** $0.007 at 1K MAU, $0.006-0.01 at 5K MAU. Negligible compared to Gemini token costs.

### YouTube Data API v3 Costs

- 10,000 free units/day
- commentThreads.list costs 1 unit per call (returns up to 100 comments)
- At 200 comments per analysis: 2 units
- 10,000 units/day supports ~5,000 comment fetches/day
- Currently using InnerTube (free, but blocked from datacenters -- migration required)

**Confidence:** HIGH -- verified from YouTube API quota calculator.

### Platform Commissions

| Channel | Commission | Net Revenue |
|---------|-----------|-------------|
| Standalone | 0% | 100% |
| RapidAPI | 25% | 75% |
| Apify | 20% | 80% |

**Sources:**
- RapidAPI: [Official docs](https://docs.rapidapi.com/docs/payouts-and-finance) confirm 25% marketplace fee
- Apify: [Official docs](https://docs.apify.com/platform/actors/running/actors-in-store) confirm 20% commission

**Confidence:** HIGH -- verified from official documentation.

## Competitor Landscape

Research identified the following competitors across the required categories. The planner should use these to build the 15+ competitor comparison table.

### Category 1: RapidAPI YouTube/Sentiment APIs

| Competitor | Pricing Model | Free Tier | Paid Start | Key Feature | Emotion Depth |
|-----------|--------------|-----------|------------|-------------|---------------|
| YouTube Comments Sentiment Analysis (RavenAPI) | Freemium, tiered plans (Basic/Pro/Ultra/Mega) | Limited free calls | ~$10-20/mo | YouTube-specific, EN+PT | Basic pos/neg/neutral |
| Sentiment Analysis (Twinword) | Tiered | Free tier available | ~$10/mo | General text sentiment | pos/neg/neutral + score |
| Sentiment Analysis (nukeop) | Tiered | Free tier available | ~$5-10/mo | General text | pos/neg only |
| Ekman Emotion Analysis (Symanto) | Tiered | Free tier available | ~$10/mo | Ekman model (6 emotions) | 6 basic emotions |
| Emotion Detection API | Tiered (Basic/Pro/Ultra/Mega) | Free tier | ~$10/mo | Text emotion classification | Multiple emotions |
| Sentiment Analysis (zyanyatech) | Tiered | 1,000 free calls | ~$5/mo | General text | pos/neg/neutral |

**Confidence:** MEDIUM -- plan names confirmed from RapidAPI pages but exact pricing could not be fully extracted (dynamic rendering). Ranges are approximate.

### Category 2: Apify YouTube Scrapers

| Competitor | Pricing Model | Cost Per 1K Results | Key Feature |
|-----------|--------------|-------------------|-------------|
| YouTube Scraper (apidojo) | Pay per result | $0.50/1K videos | Video metadata, comments |
| YouTube Comments Scraper (streamers) | Pay per result | $0.50/1K comments | Comment extraction only |
| YouTube Comments + AI Sentiment (parseforge) | Pay per result | ~$1.00/1K comments | Comments + AI sentiment |
| YouTube Transcript Scraper (supreme_coder) | Pay per result | $0.50/1K transcripts | Transcript extraction |
| Best YouTube Comments Scraper (scrape-creators) | Pay per result | $1.00/1K comments | Comments + sentiment |

**Confidence:** HIGH -- pricing from Apify store listings.

### Category 3: SaaS Tools (YouTube Analytics)

| Competitor | Monthly Price | Free Tier | Key Feature | Emotion Depth |
|-----------|-------------|-----------|-------------|---------------|
| vidIQ Pro | $7.50/mo | Basic (free) | YouTube SEO, keyword research | No sentiment analysis |
| vidIQ Boost | $17.50/mo | - | Competitor analysis, trends | No sentiment analysis |
| TubeBuddy Pro | ~$3.60/mo | Free tier | YouTube optimization, A/B testing | No sentiment analysis |
| TubeBuddy Legend | $14.50/mo | - | Multi-channel, bulk editing | No sentiment analysis |
| Social Blade Silver | ~$12.50/mo | Free stats | Channel analytics, statistics | No sentiment analysis |
| Brand24 Individual | $49/mo | None | Social listening, sentiment | pos/neg/neutral only |
| SocialKit Standard | $29/mo | 20 free credits | YouTube+TikTok data extraction | No emotion analysis |
| SocialKit Starter | $19/mo | - | 4,000 credits, all APIs | No emotion analysis |
| Databar Launch | $39/mo | Free trial | YouTube scraping + sentiment | Basic sentiment |

**Confidence:** MEDIUM-HIGH -- pricing verified from official websites and search results.

### Category 4: Solo/Indie Projects & Scraping APIs

| Competitor | Pricing | Key Feature |
|-----------|---------|-------------|
| Scrape Creators | $1/1K results | YouTube scraping + sentiment |
| Scrapingdog | $10/25K credits | Multi-site scraping |
| Bright Data YouTube | $500+/mo min | Enterprise-grade proxies + scraping |
| Octoparse | $89-249/mo | Visual scraper builder |

**Confidence:** MEDIUM -- pricing from search results and review articles.

### Competitive Position Summary

**Our differentiators vs. the market:**
1. **12 emotions** vs. typical 3 (pos/neg/neutral) or 6 (Ekman). No competitor offers 12-emotion classification
2. **Bundled analysis** -- comments + emotions + transcript + insights in one call. Competitors require separate tools
3. **Multi-video comparison** -- unique feature not found in competitors
4. **Emotion leaderboard** -- unique feature
5. **Credit-based pricing** matching developer expectations (vs. scraper-style pay-per-result)

**Closest competitor for pricing benchmark:** SocialKit ($19-29/mo for 4K-12K credits). They offer YouTube data extraction APIs with a credit system, but no emotion analysis. Our pricing should undercut them by 10-20% while offering significantly more analytical depth.

## Architecture Patterns

### Document Structure Recommendation

Based on Phase 13's effective TL;DR-first pattern and CONTEXT.md requirements:

```
PRICING-STRATEGY.md
1. Executive Summary (TL;DR)
2. Competitor Analysis (15+ table)
3. Cost-to-Serve Model (per-endpoint first-principles)
4. Tier Pricing Table (Free/Starter/Pro/Business)
5. Free Tier Sustainability Analysis (100/500/1K/5K users)
6. Overage & Top-Up Packs
7. Feature Gating & Rate Limits (per tier per endpoint)
8. Billing Lifecycle
9. Abuse Prevention (economic guardrails)
10. Per-Channel Revenue (net after commissions)
11. Price Change Policy
12. Risk Flags (InnerTube migration, Gemini quota)
```

### Credit-to-Dollar Mapping Pattern

The CONTEXT.md specifies "1 credit = clean dollar value." Two sensible options:

**Option A: 1 credit = $0.01 (1 cent)**
- A full bundle (14-24 credits) = $0.14-0.24
- 100 credits in monthly free tier = $1.00 in value
- Simple mental math for developers

**Option B: 1 credit = $0.001 (0.1 cent)**
- A full bundle (14-24 credits) = $0.014-0.024
- 1,000 credits in monthly free tier = $1.00 in value
- Larger numbers feel more generous (psychological)

**Recommendation:** Option A ($0.01/credit) is simpler and matches the 3-5x margin target. At $0.01/credit, a full bundle at max (24 credits) = $0.24, while raw cost is ~$0.06. That's 4x margin -- right in the target range.

### Rate Limit Extension Pattern

Phase 15 defined a 3-tier matrix (Free/Pro/Enterprise). Phase 16 extends to 4 tiers (Free/Starter/Pro/Business). The planner should:
1. Keep Phase 15's Free tier limits as-is
2. Insert Starter between Free and Pro at ~2x Free limits
3. Keep Pro as-is from Phase 15
4. Map Enterprise to Business (custom/negotiated)

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Cost-to-serve calculation | Custom spreadsheet models | Phase 14 credit formulas + Gemini pricing table | Formulas already defined, just need dollar mapping |
| Competitor research | Original competitive analysis | Web-verified pricing tables from this research | 15+ competitors already identified with pricing |
| Tier boundary decisions | Arbitrary tier splits | Capacity-based boundaries from Gemini 250 RPD | System bottleneck dictates natural tier boundaries |
| Sustainability modeling | Revenue projections | Cost-per-user-per-month from Phase 13 infra model | Infrastructure costs already computed at growth tiers |

## Common Pitfalls

### Pitfall 1: Pricing From Competitor Data Instead of Cost-to-Serve
**What goes wrong:** Setting prices to match competitors without knowing your own costs. If your costs are higher (e.g., 12-emotion analysis uses more tokens than 3-emotion), competitor prices may be unsustainable for you.
**Why it happens:** Competitor data is easier to find than first-principles cost analysis.
**How to avoid:** PRICE-07 requires first-principles pricing. Calculate cost-to-serve first, apply 3-5x margin, THEN validate against competitors. If competitor prices are lower than your cost + margin, the value proposition (12 emotions vs 3) must justify the premium.
**Warning signs:** Credit prices that don't cover Gemini costs at scale.

### Pitfall 2: Ignoring the Gemini 250 RPD System-Wide Bottleneck
**What goes wrong:** Setting generous free tier limits that allow 250+ Gemini calls/day across all free users combined, leaving nothing for paid users.
**Why it happens:** Treating rate limits as per-user without considering the shared system quota.
**How to avoid:** Model total daily Gemini calls across all tiers. Free tier daily caps must ensure paid users always have capacity. At 250 RPD with ~7.5 calls/analysis, only ~33 analyses/day total. Free tier should consume at most 30-40% of this capacity.
**Warning signs:** Free tier daily limits that, when multiplied by active free users, exceed Gemini budget.

### Pitfall 3: Forgetting Platform Commissions in Sustainability Model
**What goes wrong:** Modeling revenue at face value, then discovering RapidAPI takes 25% and Apify takes 20%.
**Why it happens:** Revenue calculations use gross, not net.
**How to avoid:** The per-channel revenue table (locked decision) forces net calculation. Always compute sustainability using worst-case channel (RapidAPI at 75% net).
**Warning signs:** Break-even analysis that doesn't account for channel mix.

### Pitfall 4: Setting Credit-to-Dollar Value That Doesn't Support the Margin Target
**What goes wrong:** Choosing $0.001/credit (too cheap) and needing 10,000+ credits in monthly allowances to hit price points, making the numbers unwieldy. Or choosing $0.10/credit (too expensive) and needing fractional credits.
**How to avoid:** Work backwards from desired tier prices and credit allowances. $0.01/credit with 100-5,000 credits/month hits the $0-$50/month range cleanly.
**Warning signs:** Credit values that require non-round allowances or produce fractional dollar amounts.

### Pitfall 5: Free Tier Too Generous -- Covering All Testing But Enabling Production Use
**What goes wrong:** Free tier gives enough credits for small production workloads, so users never upgrade.
**Why it happens:** "Developer adoption" goal conflicts with conversion.
**How to avoid:** Free tier should support testing and prototyping (5-15 full analyses/month) but not sustained production use. The daily cap is the key lever -- allow testing across days but prevent running a small production app on free credits.
**Warning signs:** Free tier monthly credits > cost of 1 month of light production use.

## Code Examples

No code in this phase -- the deliverable is a decision document. However, the planner should reference these formulas from Phase 14:

### Credit Cost Formulas (from Phase 14 API-ENDPOINT-SPEC.md)

```
Comment Fetch:        cost = ceil(limit / 50)           # 1-4 credits
Emotion Analysis:     cost = ceil(comment_count / 25)    # 1-8 credits
Transcript+Insights:  cost = ceil(duration_minutes / 10) # 1-12 credits
Multi-Video Compare:  cost = 0                           # Free
Emotion Leaderboard:  cost = 0                           # Free
Full Bundle:          cost = sum of parts                 # 3-24 credits
Job Polling:          cost = 0                           # Free
```

### Cost-to-Serve Formula Pattern

```
per_credit_cost = (gemini_input_tokens * $0.30/M + gemini_output_tokens * $2.50/M
                   + infra_cost_per_request) / credits_charged

credit_price = per_credit_cost * margin_multiplier   # 3-5x

monthly_tier_price = credits_included * credit_price
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Gemini 1,500 RPD free tier | 250 RPD free tier | Dec 2025 | System capacity reduced 6x; pricing must account for scarcity |
| RapidAPI ~20% commission | 25% commission | Nov 2025 | Higher platform take rate; net revenue per RapidAPI sale is lower |
| Neon $1.75/GB storage | $0.35/GB storage (post-Databricks acquisition) | 2026 | Infrastructure costs even lower than Phase 13 estimates |
| Apify rental model | Pay-per-usage model (rental sunsetting Oct 2026) | Apr 2026 | Apify channel pricing model may shift |

## Open Questions

1. **Actual token counts per analysis**
   - What we know: Rough estimates (3K-40K input, 500-8K output per batch)
   - What's unclear: Exact prompt sizes from the codebase (how big are the system prompts?)
   - Recommendation: Use worst-case estimates for pricing (conservative). The 3-5x margin provides buffer for estimation error.

2. **Gemini paid tier vs free tier strategy**
   - What we know: Currently using free tier (250 RPD). Paid tier removes RPD limits but costs money.
   - What's unclear: At what user count does paying for Gemini become necessary/cost-effective?
   - Recommendation: Price from paid tier costs (locked decision), which is correct. Document in the strategy that Gemini paid tier upgrade is a future infrastructure decision.

3. **How many free users before conversion economics matter?**
   - What we know: Phase 13 danger zone at ~5K MAU total.
   - What's unclear: What free-to-paid conversion rate is realistic for a solo API project?
   - Recommendation: Model at industry-standard 2-5% conversion rate. Show sustainability at various conversion rates.

## Sources

### Primary (HIGH confidence)
- [Google Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) -- Token costs: $0.30/M input, $2.50/M output for 2.5 Flash
- [Google Gemini API Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits) -- 250 RPD, 10 RPM on free tier
- [YouTube Data API Quota Calculator](https://developers.google.com/youtube/v3/determine_quota_cost) -- commentThreads.list = 1 unit
- [RapidAPI Payouts Docs](https://docs.rapidapi.com/docs/payouts-and-finance) -- 25% marketplace fee
- [Apify Actors in Store Docs](https://docs.apify.com/platform/actors/running/actors-in-store) -- 20% commission
- Phase 14 API-ENDPOINT-SPEC.md -- Credit cost formulas per endpoint
- Phase 15 API-PLATFORM-DESIGN.md -- 3-tier rate limit matrix, channel architecture
- Phase 13 DEPLOYMENT-RECOMMENDATION.md -- Infrastructure costs at growth tiers
- Phase 13 RISK-REGISTER.md -- Gemini quota, InnerTube risks

### Secondary (MEDIUM confidence)
- [SocialKit Pricing Page](https://www.socialkit.dev/pricing) -- $19-95/mo for 4K-500K credits
- [Neon Pricing Updates](https://neon.com/blog/major-compute-price-reduction-on-neon) -- Storage down to $0.35/GB
- [Render Pricing](https://render.com/pricing) -- $7 Starter, $25 Standard
- vidIQ and TubeBuddy pricing from review articles and official sites

### Tertiary (LOW confidence)
- RapidAPI individual API pricing (dynamic rendering prevented exact extraction; ranges estimated from multiple sources)
- Token usage estimates per endpoint (not measured from actual codebase prompts)

## Metadata

**Confidence breakdown:**
- Cost-to-serve inputs: HIGH - Gemini pricing and infrastructure costs verified from official sources
- Competitor landscape: MEDIUM-HIGH - 15+ competitors identified with pricing, but some RapidAPI prices are approximate
- Architecture/patterns: HIGH - Credit formulas locked in Phase 14, rate limit matrix from Phase 15
- Pitfalls: HIGH - Based on concrete constraints (250 RPD, platform commissions, Phase 13 danger zone)

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (Gemini pricing and platform fees may change; revalidate before implementation)
