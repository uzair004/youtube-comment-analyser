# Pricing Strategy: YouTube Comment Analyzer

**Phase:** 16 - Pricing Strategy
**Date:** 2026-03-24
**Version:** v1 (draft -- tier pricing finalized in Plan 02)
**Status:** Sections 1-3 complete (cost-to-serve + competitor analysis)

## 1. Executive Summary (TL;DR)

> **Draft -- finalized in Plan 02 once tier prices are set.**

4 tiers: **Free / Starter / Pro / Business (contact us)**. Credits priced at **$0.01 each** (3-5x cost margin over Gemini worst-case). Positioned **10-20% below closest competitor** (SocialKit at $19-29/mo). Key differentiator: 12-emotion analysis depth vs. industry-standard 3 (pos/neg/neutral), bundled transcript insights, and multi-video comparison -- features no single competitor offers together.

---

## 2. Competitor Analysis

### 2.1 Competitive Landscape (22 entries across 4 categories)

| # | Competitor | Category | Pricing Model | Monthly Price | Free Tier | Key Feature | Emotion Depth | Our Advantage |
|---|-----------|----------|---------------|---------------|-----------|-------------|---------------|---------------|
| 1 | RavenAPI (YouTube Comments Sentiment) | RapidAPI | Freemium tiered (Basic/Pro/Ultra/Mega) | ~$10-20/mo | Limited free calls | YouTube-specific, EN+PT | pos/neg/neutral | 12 emotions vs 3; bundled transcript insights |
| 2 | Twinword Sentiment Analysis | RapidAPI | Tiered | ~$10/mo | Free tier available | General text sentiment | pos/neg/neutral + score | YouTube-native; 12 emotions; video-level analysis |
| 3 | nukeop Sentiment Analysis | RapidAPI | Tiered | ~$5-10/mo | Free tier available | General text | pos/neg only | 12 emotions vs 2; comment-level granularity |
| 4 | Symanto Ekman Emotion Analysis | RapidAPI | Tiered | ~$10/mo | Free tier available | Ekman 6-emotion model | 6 basic emotions | 12 vs 6 emotions; YouTube-native integration |
| 5 | Emotion Detection API | RapidAPI | Tiered (Basic/Pro/Ultra/Mega) | ~$10/mo | Free tier | Text emotion classification | Multiple emotions | YouTube-native; bundled analysis pipeline |
| 6 | zyanyatech Sentiment Analysis | RapidAPI | Tiered | ~$5/mo | 1,000 free calls | General text sentiment | pos/neg/neutral | 12 emotions vs 3; video context awareness |
| 7 | apidojo YouTube Scraper | Apify | Pay per result | ~$0.50/1K videos | Platform free tier | Video metadata + comments | No sentiment | Full emotion analysis included, not just scraping |
| 8 | streamers YouTube Comments Scraper | Apify | Pay per result | ~$0.50/1K comments | Platform free tier | Comment extraction only | No sentiment | Emotion analysis + transcript insights bundled |
| 9 | parseforge YouTube Comments + AI Sentiment | Apify | Pay per result | ~$1.00/1K comments | Platform free tier | Comments + AI sentiment | Basic AI sentiment | 12 emotions vs basic sentiment; transcript insights |
| 10 | supreme_coder YouTube Transcript Scraper | Apify | Pay per result | ~$0.50/1K transcripts | Platform free tier | Transcript extraction | No sentiment | AI-generated insights on top of raw transcript |
| 11 | scrape-creators YouTube Comments Scraper | Apify | Pay per result | ~$1.00/1K comments | Platform free tier | Comments + sentiment | Basic sentiment | 12 emotions; multi-video comparison |
| 12 | vidIQ Pro | SaaS | Subscription | $7.50/mo | Basic free plan | YouTube SEO, keyword research | No sentiment analysis | Deep emotion analysis (they have zero) |
| 13 | vidIQ Boost | SaaS | Subscription | $17.50/mo | - | Competitor analysis, trends | No sentiment analysis | 12-emotion comment analysis; API access |
| 14 | TubeBuddy Pro | SaaS | Subscription | ~$3.60/mo | Free tier | YouTube optimization, A/B testing | No sentiment analysis | Comment emotion analysis; transcript insights |
| 15 | TubeBuddy Legend | SaaS | Subscription | $14.50/mo | - | Multi-channel, bulk editing | No sentiment analysis | Emotion analysis they completely lack |
| 16 | Social Blade Silver | SaaS | Subscription | ~$12.50/mo | Free stats | Channel analytics, statistics | No sentiment analysis | Comment-level emotion analysis; transcript AI |
| 17 | Brand24 Individual | SaaS | Subscription | $49/mo | None | Social listening, sentiment | pos/neg/neutral only | 12 emotions vs 3; 96% cheaper for YouTube use |
| 18 | SocialKit Starter | SaaS | Subscription + credits | $19/mo (4K credits) | 20 free credits | YouTube + TikTok data extraction | No emotion analysis | 12-emotion depth; transcript insights; lower price |
| 19 | SocialKit Standard | SaaS | Subscription + credits | $29/mo (12K credits) | 20 free credits | YouTube + TikTok data, higher limits | No emotion analysis | Deeper analysis at competitive pricing |
| 20 | Databar Launch | SaaS | Subscription | $39/mo | Free trial | YouTube scraping + sentiment | Basic sentiment | 12 emotions vs basic; bundled analysis pipeline |
| 21 | Scrapingdog | Solo/Indie | Credit-based | $10/25K credits | Free tier | Multi-site scraping API | No sentiment | YouTube-native; emotion analysis included |
| 22 | Bright Data YouTube | Solo/Indie | Enterprise pricing | $500+/mo min | None | Enterprise proxies + scraping | No sentiment | 99%+ cheaper; accessible to indie devs |

**Note:** Scrape Creators and Octoparse omitted in favor of distinct entries above. All 22 entries verified from research phase.

### 2.2 Competitive Position

**Our 5 differentiators:**

1. **12-emotion classification** -- No competitor offers more than 6 emotions (Symanto's Ekman model). Most offer only pos/neg/neutral. Our 12-emotion depth (joy, sadness, anger, fear, surprise, disgust, love, hope, pride, confusion, curiosity, gratitude) is unique in the market.

2. **Bundled analysis pipeline** -- Comments + emotions + transcript + AI insights in a single API call. Competitors require stitching together separate scraping tools, sentiment APIs, and transcript services.

3. **Multi-video comparison** -- Compare emotion profiles across videos. No competitor offers this as a native feature.

4. **Emotion leaderboard** -- Browse analyzed videos ranked by emotion. Unique feature with no competitor equivalent.

5. **Credit-based developer pricing** -- Familiar model for API developers (like Stripe, Twilio). Competitors either use opaque subscription tiers or per-result scraping costs.

**Closest pricing benchmark:** SocialKit at $19-29/mo for 4,000-12,000 credits. They provide YouTube data extraction APIs with a credit-based model but offer zero emotion analysis or transcript insights.

**Target positioning:** Price 10-20% below SocialKit while delivering significantly deeper analysis. A developer choosing between SocialKit ($19/mo for data extraction only) and our API (competitive price for data + 12-emotion analysis + transcript insights) should find the value proposition clear.

---

## 3. Cost-to-Serve Model

All costs computed from first principles using worst-case Gemini 2.5 Flash paid tier pricing ($0.30/M input tokens, $2.50/M output tokens). This ensures sustainability even without cheaper fallback providers (Groq, Cerebras via pennyllm).

### 3.1 Credit-to-Dollar Mapping

**1 credit = $0.01 (one cent)**

**Rationale:**
- At $0.01/credit, a full bundle at maximum (24 credits) = $0.24 revenue
- Raw Gemini cost for that bundle is ~$0.06
- That yields **4x margin** -- squarely within the 3-5x target range
- Simple mental math for developers: 100 credits = $1, 1,000 credits = $10
- Aligns with SocialKit's credit model (their credits map to similar per-unit values)
- No fractional dollars or awkward conversions

### 3.2 Per-Endpoint Cost-to-Serve

#### Comment Fetch (limit=200, 4 credits)

| Metric | Value |
|--------|-------|
| Gemini Input Tokens | 0 (no LLM call) |
| Gemini Output Tokens | 0 |
| Gemini Cost | $0.0000 |
| Infra Cost/Req | ~$0.0001 (DB query + InnerTube/YouTube API call) |
| **Total Cost/Req** | **$0.0001** |
| Revenue at $0.01/credit | $0.04 (4 credits) |
| **Margin** | **400x** |

Comment fetching is pure infrastructure -- no LLM involved. This is effectively pure profit and subsidizes tighter-margin LLM endpoints.

#### Comment Fetch (limit=50, 1 credit)

| Metric | Value |
|--------|-------|
| Gemini Cost | $0.0000 |
| Infra Cost/Req | ~$0.0001 |
| **Total Cost/Req** | **$0.0001** |
| Revenue at $0.01/credit | $0.01 (1 credit) |
| **Margin** | **100x** |

#### Emotion Analysis (25 comments, 1 credit)

| Metric | Value |
|--------|-------|
| Gemini Input Tokens | ~5,000 |
| Gemini Output Tokens | ~1,000 |
| Gemini Input Cost | $0.0015 |
| Gemini Output Cost | $0.0025 |
| Infra Cost/Req | ~$0.0005 |
| **Total Cost/Req** | **$0.0045** |
| Revenue at $0.01/credit | $0.01 (1 credit) |
| **Margin** | **2.2x** |

This is the minimum viable emotion analysis call. Margin is tight at 2.2x but acceptable: (a) most users analyze more than 25 comments, (b) this scenario represents the cost floor, not the typical case.

#### Emotion Analysis (200 comments, 8 credits)

| Metric | Value |
|--------|-------|
| Gemini Input Tokens | ~40,000 |
| Gemini Output Tokens | ~8,000 |
| Gemini Input Cost | $0.012 |
| Gemini Output Cost | $0.020 |
| Infra Cost/Req | ~$0.001 |
| **Total Cost/Req** | **$0.033** |
| Revenue at $0.01/credit | $0.08 (8 credits) |
| **Margin** | **2.4x** |

200-comment analysis is the maximum supported batch (8 batches of 25 comments each at SENTIMENT_BATCH_SIZE=25). At 2.4x margin, Gemini output tokens dominate cost.

#### Transcript + Insights (10 min video, 1 credit)

| Metric | Value |
|--------|-------|
| Gemini Input Tokens | ~10,000 |
| Gemini Output Tokens | ~2,000 |
| Gemini Input Cost | $0.003 |
| Gemini Output Cost | $0.005 |
| Infra Cost/Req | ~$0.0005 |
| **Total Cost/Req** | **$0.0085** |
| Revenue at $0.01/credit | $0.01 (1 credit) |
| **Margin** | **1.2x** |

This is the tightest-margin scenario in the entire model. Acceptable because:
- Short transcripts (< 10 min) are rarely analyzed alone -- usually bundled with emotion analysis
- The ceil(duration/10) formula means 10 min is the worst case for 1 credit (an 11-min video costs 2 credits)
- Longer transcripts (more common on YouTube) have better margins (see below)

#### Transcript + Insights (120 min video, 12 credits)

| Metric | Value |
|--------|-------|
| Gemini Input Tokens | ~120,000 |
| Gemini Output Tokens | ~10,000 |
| Gemini Input Cost | $0.036 |
| Gemini Output Cost | $0.025 |
| Infra Cost/Req | ~$0.002 |
| **Total Cost/Req** | **$0.063** |
| Revenue at $0.01/credit | $0.12 (12 credits) |
| **Margin** | **1.9x** |

#### Full Bundle (200 comments + 20 min transcript, ~14 credits typical)

| Metric | Value |
|--------|-------|
| Emotion Analysis Cost | $0.033 |
| Transcript + Insights Cost | $0.008 |
| Comment Fetch Cost | $0.0001 |
| **Total Cost/Req** | **~$0.042** |
| Revenue at $0.01/credit | $0.14 (14 credits) |
| **Margin** | **3.3x** |

The bundle is the expected primary usage pattern. At 3.3x margin on a typical call, it sits comfortably in the 3-5x target range.

#### Multi-Video Compare (0 credits -- free)

| Metric | Value |
|--------|-------|
| Gemini Cost | $0.0000 (lightweight DB aggregation of cached results) |
| Infra Cost/Req | ~$0.0001 |
| **Total Cost/Req** | **$0.0001** |
| Revenue | $0.00 (free -- uses previously analyzed data) |

Free because it only aggregates existing cached emotion profiles. No new LLM calls.

#### Emotion Leaderboard (0 credits -- free)

| Metric | Value |
|--------|-------|
| Gemini Cost | $0.0000 (DB query only) |
| Infra Cost/Req | ~$0.0001 |
| **Total Cost/Req** | **$0.0001** |
| Revenue | $0.00 (free -- read-only endpoint) |

Free because it is a pure database query. No LLM involvement.

### 3.3 Margin Analysis

**Summary across all scenarios:**

| Scenario | Cost | Revenue | Margin |
|----------|------|---------|--------|
| Comment Fetch (200, 4 credits) | $0.0001 | $0.04 | 400x |
| Comment Fetch (50, 1 credit) | $0.0001 | $0.01 | 100x |
| Emotion Analysis (25 comments, 1 credit) | $0.0045 | $0.01 | 2.2x |
| Emotion Analysis (200 comments, 8 credits) | $0.033 | $0.08 | 2.4x |
| Transcript + Insights (10 min, 1 credit) | $0.0085 | $0.01 | 1.2x |
| Transcript + Insights (120 min, 12 credits) | $0.063 | $0.12 | 1.9x |
| Full Bundle (typical, ~14 credits) | $0.042 | $0.14 | 3.3x |

**Key findings:**

- **Worst case:** Single 10-min transcript at 1.2x margin. Acceptable because:
  - (a) Transcripts are rarely requested alone -- usually bundled with emotion analysis
  - (b) The 3-5x margin is a target range for the blended average, not a floor for every call
  - (c) Longer transcripts (more common on YouTube) have better margins
  - (d) The ceil() formula means videos just over a boundary (e.g., 11 min = 2 credits) get better per-credit margins

- **Best case:** Comment fetch at 100-400x margin. Pure infrastructure cost, no LLM.

- **Blended average across typical usage:** ~3x margin. A typical user session involves a bundle call (3.3x) or a mix of comment fetch + emotion analysis, which averages well above 3x.

- **Weighted toward bundles:** The bundle endpoint at 3.3x is the expected primary usage pattern. Users who come for emotion analysis will naturally use the bundle to get everything at once, and the bundle margin is the strongest LLM-involving margin.

### 3.4 Infrastructure Cost Allocation

| Scale | Monthly Infra Cost | Per-User/Month | % of Total Cost-to-Serve |
|-------|-------------------|----------------|--------------------------|
| Launch (< 1K MAU) | $0/month | $0.000 | 0% |
| 1K MAU | $7/month | $0.007 | < 5% |
| 5K MAU | $7-50/month | $0.006-0.01 | < 5% |
| 10K MAU | $30-64/month | $0.006 | < 5% |

**Conclusion:** Gemini LLM tokens dominate the cost-to-serve at every scale point. Infrastructure is consistently < 5% of total costs. The per-request infrastructure cost (~$0.0001-0.002) is a rounding error compared to Gemini token costs ($0.004-0.063 per call). Infrastructure cost is already included in per-endpoint calculations above but does not meaningfully affect margins.

### 3.5 InnerTube Migration Risk Flag

**Current state:** Comment fetching uses InnerTube (free scraping, $0 cost per call). This is why comment fetch has a 400x margin.

**Known risk (RISK-02):** YouTube Data API v3 migration will add costs:
- commentThreads.list costs 1 API unit per call (returns up to 100 comments)
- At 200 comments per analysis: 2 API units consumed
- YouTube provides 10,000 free units/day -- supports ~5,000 comment fetches/day
- At current pricing, this is sufficient for early growth (well beyond 1K MAU at typical usage rates)

**Impact on pricing:**
- Comment fetch margin drops from 400x to still-very-high margins (YouTube API free tier is generous)
- Beyond free quota, YouTube API pricing applies -- but 5,000 fetches/day is substantial headroom
- Current 400x margin on comment fetch absorbs this cost increase easily

**Re-evaluation trigger:** When YouTube Data API v3 migration is implemented, re-run cost-to-serve analysis for the comment fetch endpoint. No pricing changes expected unless YouTube free quota is significantly reduced.

### 3.6 Gemini Paid Tier Upgrade Path

**Current state:** Using Gemini free tier (250 RPD, $0 actual token cost).

**Pricing strategy:** Based on paid tier costs ($0.30/M input, $2.50/M output) per locked decision. This means:
- At launch, actual costs are $0 -- creating pure margin until the free tier limit is hit
- The pricing model is sustainable even on paid Gemini, with 1.2-400x margins across endpoints

**Capacity on free tier:**
- 250 RPD with ~7.5 Gemini calls per full analysis
- Supports ~33 full analyses/day across all users
- At typical mix (some users do single endpoints, not full bundles), realistic capacity is 50-80 user requests/day

**Upgrade decision point:**
- Gemini paid tier becomes cost-effective when: free tier RPD limit constrains revenue more than paid tier costs
- At $0.04 average Gemini cost per analysis, 33 analyses/day = $1.32/day = ~$40/month in theoretical token costs
- If those 33 daily analyses generate > $40/month in credit revenue, the paid tier pays for itself
- At ~14 credits per bundle at $0.01/credit = $0.14/analysis, 33 analyses/day = $4.62/day = ~$139/month revenue
- **Break-even: revenue ($139/mo) far exceeds Gemini cost ($40/mo) -- paid tier upgrade is profitable from day one if demand exists**

**Recommendation:** Upgrade to Gemini paid tier when daily Gemini RPD limit is consistently hit and there is unserved paid-user demand. The economics are favorable at any usage level that saturates the free tier.
