# Feature Landscape: API Catalog & Pricing for YouTube Comment Analyzer

**Domain:** YouTube analytics API monetization -- packaging existing capabilities as paid API offerings
**Researched:** 2026-02-22
**Confidence:** MEDIUM (competitor web-facing pricing verified; some API-specific pricing behind contact-sales walls)

---

## Competitor Landscape & Pricing

### Tier 1: VC-Funded YouTube Analytics Platforms

These are established, well-funded tools primarily selling to content creators via browser extensions and dashboards. They do NOT sell comment-level or emotion analysis APIs.

#### vidIQ (YouTube Certified Partner)

| Plan | Monthly | Annual (per mo) | Key Features |
|------|---------|-----------------|--------------|
| **Free** | $0 | $0 | Basic analytics, limited keyword research, 3 results per search |
| **Pro** | $7.50 | $5.00 | Unlimited keyword research, optimal posting times, competitor tracking |
| **Boost** | $16.58 | $16.58 | SEO score cards, trend alerts, bulk keyword research, best time to post |
| **Coaching** | $99.00 | $99.00 | All Boost + 1-on-1 YouTube coaching, custom growth plan |
| **Enterprise** | Custom | Custom | Multi-channel management, agency features |

**API Access:** None. vidIQ does NOT offer a public developer API. All functionality is delivered through their Chrome extension and web dashboard. They consume the YouTube Data API internally but do not resell access. No comment analysis or sentiment features.

**Relevance to us:** LOW -- vidIQ is SEO/growth focused, not analytics/sentiment. They validate the $5-$17/mo price range for creator-facing tools, but are not direct competitors to an API offering.

*Source: [vidIQ Plans](https://vidiq.com/plans/), [vidIQ Help Center](https://support.vidiq.com/en/articles/9472425-vidiq-plans-explained), [Wyzowl Review](https://wyzowl.com/vidiq-review/)*

#### TubeBuddy

| Plan | Monthly | Annual (per mo) | Key Features |
|------|---------|-----------------|--------------|
| **Free** | $0 | $0 | Limited features, basic analytics |
| **Pro** | $3.50 | $2.80 | Video SEO, channel analytics, keyword research |
| **Star** | $11.50 | $9.20 | Bulk processing, advanced analytics, A/B testing |
| **Legend** | $26.50 | $21.20 | All features, priority support, early access |
| **Enterprise** | Custom | Custom | Multi-channel, team management |

**API Access:** None. TubeBuddy does not have an API. It is a Chrome extension / browser tool only.

**Relevance to us:** LOW -- Similar to vidIQ, validates the $3-$27/mo range for YouTube creator tools. No overlap with our API offering.

*Source: [TubeBuddy Pricing](https://www.tubebuddy.com/pricing), [Capterra 2026](https://www.capterra.com/p/172520/TubeBuddy/pricing/)*

#### NoxInfluencer

| Plan | Cost | Key Features |
|------|------|--------------|
| **Free** | $0 | Basic channel analytics, money calculator |
| **Paid** | ~$239/mo OR $1,499/quarter | AI analytics, influencer search, campaign management |
| **Enterprise** | Custom | Full API access, custom integrations |

**API Access:** Yes, NoxInfluencer has a public API. However, it is gated behind enterprise pricing ($239+/mo). The API provides influencer discovery and channel analytics, NOT comment-level sentiment analysis.

**Relevance to us:** LOW -- Enterprise pricing model, influencer marketing focus. Validates that YouTube analytics API access commands premium pricing.

*Source: [GetApp NoxInfluencer](https://www.getapp.com/marketing-software/a/noxinfluencer/), [Capterra 2026](https://www.capterra.com/p/187786/NoxInfluencer/)*

#### Social Blade

| Plan | Monthly | Annual (per mo) | Key Features |
|------|---------|-----------------|--------------|
| **Free** | $0 | $0 | Basic stats, limited history |
| **Bronze** | $3.99 | $3.34 | Extended stats, some premium features |
| **Silver** | $9.99 | $8.34 | More data access, bonus API credits |
| **Gold** | $39.99 | $33.34 | Full premium data, more API credits |
| **Platinum** | $99.99 | $83.34 | Maximum data access, most API credits |

**API Access:** Yes -- credit-based Business API.
- Credits must be pre-purchased (volume discounts apply)
- Every API call costs credits (exact per-credit pricing not publicly listed -- contact sales)
- User profile lookups: 1 credit per profile, valid for 30 days (re-lookup within 30 days is free)
- Top lists: 20 credits per page of 100 results, 48-hour cache window
- Premium subscribers get bonus monthly credits (amount varies by tier, does not roll over)
- Testing: Social Blade's own accounts cost 0 credits (free for testing)

**Relevance to us:** MEDIUM -- Social Blade's credit-based API model is the closest analogy to our planned approach. They sell channel-level stats, not comment analysis. Their credit system validates credit-based API pricing for YouTube data.

*Source: [Social Blade Developers](https://socialblade.com/developers), [Social Blade API Docs](https://socialblade.com/developers/docs), [Social Blade Premium](https://socialblade.com/products/subscription/personal)*

---

### Tier 2: RapidAPI Marketplace (YouTube Data APIs)

These are developer-facing APIs sold through RapidAPI's marketplace. Most relevant to our planned API offering.

#### YouTube Data Scraper (by markush-ct on RapidAPI)

| Plan | Monthly Cost | Requests/Month | Per-Extra-Request |
|------|-------------|----------------|-------------------|
| **Basic** | $0 | 500 | N/A |
| **Pro** | ~$20 | ~10,000 | ~$0.002 |
| **Ultra** | ~$100 | ~50,000 | ~$0.002 |

**What it does:** Scrapes video metadata, comments, channel info. Raw data extraction only -- no analysis, no sentiment, no emotion detection.

**Confidence:** LOW -- exact paid tier prices are behind RapidAPI login wall. Free tier of 500 req/mo is confirmed.

*Source: [RapidAPI YouTube Data Scraper](https://rapidapi.com/markush-ct/api/youtube-data-scraper/pricing), [YouTube Scraper API](https://www.youtube-scraper.com/pricing)*

#### YouTube Comments Sentiment Analysis (by ravenapi on RapidAPI)

**What it does:** Accepts a YouTube video link, returns sentiment analysis on comments. Supports English and Portuguese. Max 2,000 comments per video.

**Pricing:** Behind RapidAPI login wall. Standard RapidAPI pattern is:
- Basic: Free, 500 requests/month
- Pro: $10-$20/month, 5,000-10,000 requests
- Ultra: $50-$100/month, 25,000-50,000 requests

**Limitations:** Only 2 languages, 2,000 comment cap, sentiment only (not emotion detection). No 7-emotion model.

**Relevance to us:** HIGH -- this is the closest direct competitor on RapidAPI. Our offering is strictly superior: 7 emotions vs positive/negative, no language restriction via Gemini, no comment cap (credit-based), plus transcript insights.

*Source: [RapidAPI YouTube Comments Sentiment Analysis](https://rapidapi.com/ravenapi/api/youtube-comments-sentiment-analysis)*

#### Twinword Sentiment/Emotion Analysis API (on RapidAPI)

| Plan | Monthly Cost | Requests/Month | Per-Extra-Request |
|------|-------------|----------------|-------------------|
| **Basic** | $0 | 9,000 | $0.001 |
| **Pro** | $19 | 125,000 | $0.001 |
| **Ultra** | $99 | 750,000 | $0.001 |
| **Mega** | $250 | 2,000,000 | $0.001 |

**What it does:** General-purpose text sentiment and emotion detection (6 emotions: disgust, sadness, anger, joy, surprise, fear). NOT YouTube-specific -- you pass in text, get back scores. Caller must handle YouTube comment extraction separately.

**Relevance to us:** MEDIUM -- Twinword is a building block, not a complete solution. Our API bundles the entire pipeline: comment extraction + emotion analysis + aggregation + transcript insights. Users would need to combine Twinword with a YouTube scraper API to replicate what we offer in one call.

*Source: [RapidAPI Twinword Sentiment Analysis Pricing](https://rapidapi.com/twinword/api/sentiment-analysis/pricing)*

---

### Tier 3: Scraping Platforms (Apify, Bright Data, Scrapingdog)

These sell raw YouTube data extraction. No analysis, no sentiment, no AI processing.

#### Apify (YouTube Comments Scraper Actors)

| Plan | Monthly Cost | Included | Key Details |
|------|-------------|----------|-------------|
| **Free** | $0 | $5 platform credit | ~10 Actor runs |
| **Starter** | $39 | Included credits | 32GB Actor memory, $0.30/compute unit |
| **Scale** | $199 | 100 shared proxies | 128GB Actor RAM, $0.25/compute unit |
| **Business** | $999 | Priority support | Higher limits |

**YouTube Comment Scraper specific:** $0.50 per 1,000 comments extracted. 100-200 comments/second extraction speed.

**Relevance to us:** LOW as a direct competitor. Apify sells raw scraping infrastructure. However, Apify's $0.50/1K comments benchmark is useful for understanding raw extraction costs. Our value-add is the analysis layer on top of extraction.

*Source: [Apify YouTube Comments Scraper](https://apify.com/streamers/youtube-comments-scraper), [Apify Pricing](https://apify.com/pricing)*

#### Bright Data (YouTube Scraper)

| Model | Cost | Details |
|-------|------|---------|
| **Per-record** | $0.001/record | YouTube-specific scraping |
| **Web Scraper API** | $1.50-$2.50/1K requests | Standard/premium domains |
| **Subscription** | From $499/mo | Enterprise volume |
| **Pay-as-you-go** | From $1/1K results | No commitment |

**Relevance to us:** LOW -- enterprise scraping infrastructure. Useful for understanding the cost floor of raw data extraction.

*Source: [Bright Data YouTube Scraper](https://brightdata.com/products/web-scraper/youtube), [Bright Data Pricing](https://brightdata.com/pricing/web-scraper)*

#### Scrapingdog

| Plan | Monthly Cost | Credits | Details |
|------|-------------|---------|---------|
| **Free trial** | $0 | 1,000 | Testing only |
| **Lite** | $30 | ~200,000 | 1 credit per standard request |
| **Standard** | $90 | ~1,000,000 | JS rendering = 2-10 credits |
| **Pro** | $200 | ~3,000,000 | Premium proxy access |
| **Pay-as-you-go** | $10/25K credits | As needed | No monthly commitment |

**Relevance to us:** LOW -- general web scraping, not YouTube-specific analysis.

*Source: [Scrapingdog Pricing](https://www.scrapingdog.com/prices/), [Scrapingdog Blog](https://www.scrapingdog.com/blog/introducing-pay-as-you-go-pricing-model/)*

---

### Tier 4: Sentiment Analysis APIs (General Purpose)

These sell text analysis capabilities that could be applied to YouTube comments, but require the caller to handle comment extraction separately.

#### IBM Watson Natural Language Understanding

| Tier | Monthly Volume | Cost per Item |
|------|---------------|---------------|
| **Free** | 30,000 NLUs | $0 |
| **Tier 1** | Up to 250K | $0.003 |
| **Tier 2** | 250K-5M | $0.001 |
| **Tier 3** | 5M+ | $0.0002 |

**Emotions detected:** Joy, anger, sadness, fear, disgust (5 emotions). No "love" or "surprise" in default model.

*Source: [IBM Watson NLU Pricing](https://cloud.ibm.com/docs/natural-language-understanding?topic=natural-language-understanding-pricing)*

#### Google Cloud Natural Language API

| Tier | Monthly Volume | Cost per Unit (1K chars) |
|------|---------------|--------------------------|
| **Free** | 5,000 units | $0 |
| **Tier 1** | 5K-1M | $0.0005-$0.002 |
| **Volume** | 1M+ | Decreasing |

**Note:** Sentiment only (positive/negative/neutral), not multi-emotion. 100+ languages.

*Source: [Google Cloud NL Pricing](https://cloud.google.com/natural-language/pricing)*

#### MonkeyLearn

| Plan | Monthly Cost | Queries/Month | Per-Extra-Query |
|------|-------------|---------------|-----------------|
| **Free** | $0 | 300 | N/A |
| **Team** | $299 | 10,000 | $0.01 |
| **Enterprise** | Custom | Custom | Volume discounts |

**Relevance to us:** LOW as competitor, HIGH as pricing benchmark. MonkeyLearn's $0.01/query at their paid tier validates premium pricing for AI analysis APIs.

*Source: [MonkeyLearn Pricing via Capterra](https://www.capterra.com/p/166580/MonkeyLearn/), [SoftwareAdvice](https://www.softwareadvice.com/artificial-intelligence/monkeylearn-profile/)*

#### Komprehend (by ParallelDots)

| Plan | Daily API Hits | Monthly Cost |
|------|---------------|--------------|
| **Free** | 1,000 | $0 |
| **Starter** | ~5,000 | ~$79 |
| **Enterprise** | Unlimited | Custom |

**Emotions detected:** Based on Ekman model (similar to our 7-emotion approach).

*Source: [Komprehend Pricing](https://komprehend.io/pricing), [Komprehend Emotion Analysis](https://komprehend.io/emotion-analysis)*

---

### Tier 5: YouTube Transcript Extraction Services

Relevant because our API includes transcript insights.

#### Supadata

| Plan | Monthly Cost | Credits | Details |
|------|-------------|---------|---------|
| **Free** | $0 | 100 | No card required |
| **Starter** | $5 | ~1,000 | Lowest paid tier |
| **Growth** | Up to $297 | Scaling | Volume discounts |

**What it does:** YouTube transcript extraction + social media data (title, author, engagement). Multi-platform (YouTube, TikTok, Instagram, Facebook, X).

*Source: [Supadata Pricing](https://supadata.ai/pricing), [Supadata Blog](https://supadata.ai/blog/best-youtube-transcript-api)*

#### TranscriptAPI

| Feature | Detail |
|---------|--------|
| **Free credits** | 100 |
| **Pricing model** | Credit-based, 1 credit per endpoint call |
| **Volume** | 15M+ transcripts/month at scale |

*Source: [TranscriptAPI](https://transcriptapi.com/)*

#### YouTube-transcript.io

| Feature | Detail |
|---------|--------|
| **Free** | 25 tokens/month |
| **Paid** | Tiered (exact prices behind paywall) |
| **Model** | Token-based |

*Source: [YouTube-transcript.io Pricing](https://www.youtube-transcript.io/pricing)*

---

### Tier 6: Social Listening / Brand Monitoring (Enterprise)

These tools include YouTube comment analysis as part of broader social monitoring. They are NOT direct API competitors but set the high end of pricing.

| Tool | Starting Price | YouTube Coverage | API Access |
|------|---------------|------------------|------------|
| **Brand24** | $79-$99/mo | Yes, social mentions | Yes (enterprise) |
| **Mentionlytics** | $59-$99/mo | Yes, social monitoring | Yes |
| **Awario** | $29/mo (annual) | Yes, keyword monitoring | Limited |

**Relevance to us:** LOW as direct competitors, but useful for understanding that enterprise social listening starts at $29-$99/mo and goes up to $300+/mo. Our API is far more specialized and targeted.

*Source: [Awario Blog](https://awario.com/blog/best-social-listening-tools/), [Brand24 Blog](https://brand24.com/blog/social-listening-tools/)*

---

## Cost-to-Serve Analysis

Understanding our marginal cost per API call is essential for setting sustainable prices.

### Our Cost Stack Per Analysis Request

| Component | Cost | Notes |
|-----------|------|-------|
| **YouTube Comment Extraction** | ~$0 | InnerTube API (no official API quota consumed) |
| **Gemini API (emotion analysis)** | ~$0.0001-$0.001 per video | Gemini 2.5 Flash-Lite: $0.10/1M input tokens. ~500 comments at ~50 tokens each = 25K tokens = $0.0025. Free tier: 1,000 req/day |
| **Transcript Extraction** | ~$0 | youtube-transcript-api (open source, no cost) |
| **Gemini API (transcript insights)** | ~$0.001-$0.005 per video | Transcript text is longer, ~5K-50K tokens per video |
| **Compute (server)** | ~$0 at free tier | Targeting $0 hosting (Vercel/Railway free tier) |
| **Database** | ~$0 at free tier | Supabase/Neon free PostgreSQL |

**Total marginal cost per full analysis:** ~$0.003-$0.01 per video (dominated by Gemini API costs)

**Key insight:** At Gemini free tier (1,000 req/day), we can serve approximately 30,000 analyses per month at $0 marginal cost. This means a generous free tier is sustainable.

*Source: [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing), Confidence: HIGH*

---

## Table Stakes

Features API consumers expect. Missing any of these makes the API feel incomplete or untrustworthy.

| Feature | Why Expected | Complexity | Dependencies |
|---------|--------------|------------|--------------|
| **Comment emotion analysis endpoint** | Core product -- paste URL, get emotion breakdown | LOW (exists) | Existing `/api/v1/analyze` |
| **API key authentication** | Standard for any developer API | LOW (exists) | Existing API key system |
| **Rate limiting with clear headers** | All APIs expose `X-RateLimit-Remaining`, `Retry-After` | LOW (exists) | Existing rate limiting |
| **JSON response format** | Universal API standard | LOW (exists) | Already JSON |
| **Error codes and messages** | Developers need structured error responses | LOW (exists) | Existing error handler |
| **OpenAPI/Swagger documentation** | Developers expect machine-readable API docs | MEDIUM (new) | New swagger spec |
| **Free tier with meaningful limits** | Lets developers test before committing. 60%+ higher adoption with free tiers. | LOW (exists) | Existing credit system |
| **Credit balance endpoint** | Developers must check remaining balance programmatically | LOW (exists) | Existing `/api/v1/credits` |
| **Usage tracking endpoint** | Show API consumers their usage history | LOW (mostly exists) | Existing UsageLog |
| **Webhook or polling for async results** | Video analysis takes time; callers need notification when done | MEDIUM (new) | New webhook system or poll-status endpoint |

---

## Differentiators

Features that set our API apart from competitors. Not expected, but valued. These justify premium pricing.

| Feature | Value Proposition | Complexity | Dependencies |
|---------|-------------------|------------|--------------|
| **7-emotion model (joy, anger, sadness, fear, surprise, disgust, love)** | Competitors offer 2-5 emotions max. We detect 7 distinct emotions per comment. No one else does this for YouTube comments specifically. | LOW (exists) | Existing Gemini analysis |
| **Bundled pipeline (scrape + analyze in one call)** | Competitors sell scraping and analysis separately. User must combine 2+ APIs. We do it all in one request. | LOW (exists) | Existing architecture |
| **Transcript-based insight analysis** | Unique -- extract transcript, analyze key themes, tone, topics. No YouTube API competitor offers this. | LOW (exists) | Existing transcript feature |
| **Multi-video comparison endpoint** | Compare emotion profiles across multiple videos in one call. Useful for brand monitoring, competitor analysis. | LOW (exists) | Existing comparison feature |
| **Emotion leaderboard data** | Pre-aggregated "most joyful/angry videos" rankings. Unique dataset. | LOW (exists) | Existing leaderboard |
| **Per-comment emotion scores** | Return emotion scores for every individual comment, not just aggregates. Enables downstream filtering/analysis. | LOW (exists) | Existing per-comment data |
| **No language restriction** | Gemini handles 100+ languages natively. Competitors like ravenapi only support 2 languages. | LOW (exists) | Gemini model capability |

---

## Anti-Features

Features to explicitly NOT build. Either technically problematic, outside scope, or bad for a solo project.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Real-time streaming/websocket API** | Massive infrastructure complexity for a solo project. YouTube comments are not real-time data -- they are fetched in batches. WebSocket adds server state management, reconnection logic, scaling headaches. | Offer polling-based status endpoint for async jobs. Client polls `/api/v1/jobs/{id}` until complete. |
| **Full YouTube Data API proxy** | Replicating the entire YouTube Data API (channels, playlists, search) adds huge scope with zero differentiation. Google already provides this for free. | Focus exclusively on what Google does NOT offer: emotion analysis, transcript insights, comparison. |
| **User management / OAuth for end-users** | Our API consumers are developers. Adding OAuth flows for their end-users is a platform play that requires auth-as-a-service infrastructure. | API keys only. Developers handle their own user auth. |
| **Historical tracking / time-series data** | Storing emotion trends over time for videos requires persistent storage per video per time period. Storage costs grow unbounded. | Return point-in-time analysis only. Developers can store historical data in their own systems. |
| **Multi-platform support (TikTok, Instagram, X)** | Each platform has different scraping challenges, different rate limits, different TOS. Spreading thin across platforms dilutes the YouTube-specific value. | YouTube only. Do one platform exceptionally well. |
| **Custom model training** | Offering fine-tuned models per customer is an ML ops nightmare for a solo project. | Use Gemini's general model. It is good enough for 7-emotion classification across languages. |
| **White-label / embed widgets** | Building embeddable UI components is a frontend product, not an API product. Adds support burden and maintenance. | API-only. Let developers build their own UIs. |

---

## Feature Dependencies

```
Comment Emotion Analysis Endpoint (core)
    |
    +-- Multi-Video Comparison Endpoint (requires analysis to exist)
    |
    +-- Emotion Leaderboard Endpoint (requires aggregated analysis data)
    |
    +-- Per-Comment Scores (subset of analysis response)

Transcript Insights Endpoint (independent)
    +-- Does NOT depend on comment analysis
    +-- Can be offered as separate, cheaper endpoint

OpenAPI/Swagger Documentation
    +-- Must be created AFTER all endpoints are finalized
    +-- Blocks: public API launch (developers need docs)

Async Job System (poll-based)
    +-- Required by: Comment Analysis (long-running)
    +-- Required by: Multi-Video Comparison (even longer)
    +-- NOT required by: Transcript Insights (fast), Leaderboard (cached)

Credit System Pricing Tiers
    +-- Requires: cost-to-serve analysis (completed above)
    +-- Requires: endpoint catalog (this document)
    +-- Blocks: public pricing page
```

---

## Recommended Pricing Model

### Why Credit-Based Hybrid (Not Pure Subscription or Pure Per-Request)

**Evidence for credit-based approach:**
1. Social Blade uses credit-based API pricing successfully for YouTube data
2. Apify uses credit/compute-unit pricing for scraping actors
3. 2026 SaaS trend: "Credits dominated 2025, but 2026 swings toward hybrid: base subscription + usage allowances" (Growth Unhinged)
4. Our cost-to-serve varies significantly by endpoint (transcript insights cost 5-10x more Gemini tokens than a simple comment fetch)
5. Credit-based lets us price different endpoints differently without complex per-endpoint billing
6. Free tier conversion rate benchmark: 2-5% for freemium SaaS, with 60% higher adoption when free tier exists

**Recommendation:** Hybrid model -- monthly subscription that includes a credit allowance, with pay-as-you-go credits for overages.

*Sources: [Growth Unhinged SaaS Pricing 2025-2026](https://www.growthunhinged.com/p/2025-state-of-saas-pricing-changes), [SaaS Credits System Guide](https://colorwhistle.com/saas-credits-system-guide/), [Flexprice SaaS Pricing Models](https://flexprice.io/blog/saas-pricing-models)*

### Recommended Pricing Tiers

#### Credit Costs Per Endpoint

| Endpoint | Credits | Rationale |
|----------|---------|-----------|
| **Analyze video (up to 500 comments)** | 5 credits | Core product, highest Gemini cost |
| **Analyze video (up to 2,000 comments)** | 15 credits | 4x more comments, ~3x cost (diminishing per-comment cost) |
| **Transcript insights** | 3 credits | Moderate Gemini usage, high perceived value |
| **Multi-video comparison (up to 5 videos)** | 20 credits | Essentially 5 analyses + comparison logic |
| **Leaderboard data** | 1 credit | Pre-cached, low compute cost |
| **Video emotion summary (cached)** | 1 credit | Returns cached analysis if available, avoids re-analysis |
| **Credit balance check** | 0 credits | Never charge for account management |
| **Usage history** | 0 credits | Never charge for account management |

#### Subscription Tiers

| Tier | Monthly Price | Credits/Month | Rate Limit | Target User | Justification |
|------|-------------|---------------|------------|-------------|---------------|
| **Free** | $0 | 50 credits | 10 req/min | Hobbyists, evaluators | ~10 video analyses/month. Enough to test thoroughly. Lower than Twinword's 9K/mo because our calls do more work. Sustainable within Gemini free tier. |
| **Starter** | $9/mo | 500 credits | 30 req/min | Indie developers, side projects | ~100 video analyses/month. Priced below vidIQ Pro ($7.50). Positioned as "a cup of coffee per week." |
| **Pro** | $29/mo | 2,000 credits | 60 req/min | Serious developers, small apps | ~400 video analyses/month. Aligned with Awario's starting price. Sweet spot for micro-SaaS builders. |
| **Business** | $79/mo | 10,000 credits | 120 req/min | Agencies, production apps | ~2,000 video analyses/month. Aligned with Brand24/Komprehend. Enough for production traffic. |
| **Pay-as-you-go add-on** | $5/250 credits | As needed | Same as tier | Anyone exceeding allowance | $0.02 per credit. No commitment. Covers burst usage. |

#### Pricing Rationale

**Why these specific prices:**

1. **$0 free tier (50 credits):** Our marginal cost per analysis is ~$0.003-$0.01. 50 credits at the most expensive endpoint (5 credits/analysis) = 10 analyses = ~$0.03-$0.10 cost to us. Negligible. But it lets developers fully evaluate the API. Benchmark: Twinword gives 9K free requests for text-only sentiment. Our 50 credits seem low by comparison, but each credit does dramatically more work (full pipeline vs single text analysis).

2. **$9 Starter:** Below the psychological $10 threshold. Undercuts vidIQ Pro ($7.50) while offering a developer API (which vidIQ does not). 500 credits at $0.018/credit. Our margin at this tier: ~85-90% (cost-to-serve ~$0.50-$1.00/mo for 100 analyses).

3. **$29 Pro:** Matches Awario's entry price. 2,000 credits at $0.0145/credit. This is where most solo-developer customers will land. Enough for a production side project.

4. **$79 Business:** Matches Brand24/Komprehend pricing band. 10,000 credits at $0.0079/credit. Volume discount incentivizes upgrading. Our Gemini costs at this volume: ~$2-$10/mo depending on usage pattern. Strong margins.

5. **$0.02/credit pay-as-you-go:** More expensive than monthly credits ($0.0079-$0.018 at subscription tiers) to incentivize subscriptions, but cheap enough that overages do not feel punitive.

---

## What to Offer Free vs Paid

### Free (No Authentication Required)

| Feature | Rationale |
|---------|-----------|
| **API documentation (OpenAPI/Swagger)** | Developers must evaluate the API before signing up |
| **API status/health endpoint** | Standard practice |
| **Pricing page with calculator** | Transparency drives conversion |

### Free Tier (API Key Required, 50 credits/month)

| Feature | Rationale |
|---------|-----------|
| **All endpoints accessible** | Let free users try everything. Gating features on free tier reduces conversion because developers cannot evaluate what they would pay for. |
| **Lower rate limits (10 req/min)** | Prevents abuse while allowing testing |
| **Watermark in response (optional)** | `"powered_by": "CommentPulse"` field in free tier responses. Removable on paid plans. Controversial but effective for brand awareness. |

### Paid Only

| Feature | Minimum Tier | Rationale |
|---------|-------------|-----------|
| **Webhook notifications** | Pro ($29) | Webhook infrastructure has a cost (delivery retries). Reserve for paying customers. |
| **Bulk analysis (submit batch of URLs)** | Pro ($29) | High compute cost, high credit consumption |
| **Priority queue** | Business ($79) | Paid users get faster processing when queue is busy |
| **SLA guarantee** | Business ($79) | Cannot offer SLA on free infrastructure |
| **Dedicated support** | Business ($79) | Solo developer cannot support free users |

---

## Competitor Gap Analysis: Our Unique Position

| Capability | vidIQ | TubeBuddy | Social Blade | RapidAPI Scrapers | Twinword | IBM Watson | **Our API** |
|------------|-------|-----------|-------------|-------------------|----------|------------|-------------|
| Public developer API | No | No | Yes (credit) | Yes | Yes | Yes | **Yes** |
| YouTube comment extraction | No | No | No | Yes (raw only) | No | No | **Yes (bundled)** |
| Emotion analysis (7 emotions) | No | No | No | No | 6 emotions (text only) | 5 emotions (text only) | **7 emotions** |
| YouTube-specific pipeline | N/A | N/A | Channel stats only | Scraping only | No | No | **Full pipeline** |
| Transcript insights | No | No | No | No | No | No | **Yes (unique)** |
| Multi-video comparison | No (dashboard) | No | No | No | No | No | **Yes (unique)** |
| Emotion leaderboards | No | No | No | No | No | No | **Yes (unique)** |
| Multi-language | N/A | N/A | N/A | Limited | Limited | Yes | **Yes (100+ via Gemini)** |
| Price for comparable use | $5-$17/mo (no API) | $3-$27/mo (no API) | Credits (opaque) | ~$20-100/mo (raw data) | $0-$250/mo (text only) | $0-volume | **$0-$79/mo (full pipeline)** |

**Our moat:** No competitor offers the complete pipeline of YouTube comment extraction + 7-emotion AI analysis + transcript insights + multi-video comparison as a single API. Developers currently need 2-3 separate services (scraper + sentiment API + transcript API) to replicate what we offer in one call.

---

## Solo Project vs VC-Funded Pricing Lessons

| Principle | VC-Funded Approach | Solo Project Approach | Our Decision |
|-----------|-------------------|----------------------|--------------|
| **Free tier generosity** | Massive free tiers (subsidized by VC) to capture market share | Conservative free tier -- every free user costs real money | 50 credits/month: enough to evaluate, not enough to build a product on |
| **Pricing floor** | Can go to $0 and burn cash for years | Must cover costs from day one | $9/mo minimum paid tier -- covers Gemini costs with 85%+ margin |
| **Support model** | Dedicated support teams at all tiers | Self-serve documentation only until revenue justifies time | Docs + community (GitHub issues). Direct support only at $79+ |
| **Feature gating** | Gate features aggressively to force upgrades | All features available at all tiers (credit-limited) | All endpoints on all tiers. Differentiate on volume/rate limits, not features |
| **Growth metric** | User count (even if free) | Revenue per user (MRR) | Optimize for paid conversion, not free signups |
| **Pricing updates** | A/B test continuously with data science team | Set-and-adjust quarterly based on usage data | Start with these tiers, adjust after 3 months of usage data |

*Source: [Freemius Micro-SaaS Pricing Strategies](https://freemius.com/blog/micro-saas-pricing-strategies/), [Superframeworks Indie Hackers](https://superframeworks.com/articles/best-micro-saas-ideas-solopreneurs)*

---

## MVP Recommendation

### Launch API With (Phase 1)

1. **Comment emotion analysis endpoint** -- core product, already exists
2. **Transcript insights endpoint** -- already exists, unique differentiator
3. **Credit balance + usage endpoints** -- already exist, table stakes for developers
4. **API key authentication** -- already exists
5. **OpenAPI/Swagger documentation** -- MUST build, blocks developer adoption
6. **4-tier pricing** -- Free/Starter/Pro/Business as described above

### Add After Launch (Phase 2)

- **Multi-video comparison endpoint** -- exists internally, needs API packaging
- **Emotion leaderboard endpoint** -- exists internally, needs API packaging
- **Async job system with polling** -- needed for large video analysis
- **Webhook notifications** -- Pro tier and above

### Defer (Phase 3+)

- **Bulk batch analysis** -- wait for demand signal
- **RapidAPI marketplace listing** -- additional distribution channel, not launch-critical
- **Priority queue system** -- only matters when traffic is high enough for queuing

---

## Sources

### Competitor Pricing (Verified via Web Search)
- [vidIQ Plans](https://vidiq.com/plans/) -- MEDIUM confidence (prices confirmed across multiple sources)
- [TubeBuddy Pricing](https://www.tubebuddy.com/pricing) -- MEDIUM confidence
- [Social Blade Developers](https://socialblade.com/developers) -- LOW confidence (credit pricing not public)
- [Social Blade Premium](https://socialblade.com/products/subscription/personal) -- HIGH confidence (tier prices confirmed)
- [NoxInfluencer GetApp](https://www.getapp.com/marketing-software/a/noxinfluencer/) -- LOW confidence ($239/mo from single source)

### RapidAPI / Developer APIs
- [RapidAPI YouTube Comments Sentiment Analysis](https://rapidapi.com/ravenapi/api/youtube-comments-sentiment-analysis) -- LOW confidence (exact pricing behind login)
- [RapidAPI Twinword Sentiment Pricing](https://rapidapi.com/twinword/api/sentiment-analysis/pricing) -- HIGH confidence (exact prices found)
- [YouTube Scraper API Pricing](https://www.youtube-scraper.com/pricing) -- MEDIUM confidence

### Scraping Platforms
- [Apify YouTube Comments Scraper](https://apify.com/streamers/youtube-comments-scraper) -- HIGH confidence ($0.50/1K comments)
- [Apify Pricing](https://apify.com/pricing) -- HIGH confidence (plan prices confirmed)
- [Bright Data YouTube Scraper](https://brightdata.com/products/web-scraper/youtube) -- MEDIUM confidence
- [Scrapingdog Pricing](https://www.scrapingdog.com/prices/) -- MEDIUM confidence

### Sentiment/Emotion Analysis APIs
- [IBM Watson NLU Pricing](https://cloud.ibm.com/docs/natural-language-understanding?topic=natural-language-understanding-pricing) -- HIGH confidence (official docs)
- [Google Cloud NL Pricing](https://cloud.google.com/natural-language/pricing) -- HIGH confidence (official docs)
- [MonkeyLearn Capterra](https://www.capterra.com/p/166580/MonkeyLearn/) -- MEDIUM confidence
- [Komprehend Pricing](https://komprehend.io/pricing) -- LOW confidence ($79/mo from single source)

### Transcript APIs
- [Supadata Pricing](https://supadata.ai/pricing) -- MEDIUM confidence
- [TranscriptAPI](https://transcriptapi.com/) -- LOW confidence (credit-based, exact prices not found)

### Cost Analysis
- [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) -- HIGH confidence (official docs)
- [Gemini API 2026 Guide](https://www.aifreeapi.com/en/posts/gemini-api-pricing-2026) -- MEDIUM confidence

### Pricing Strategy
- [Growth Unhinged SaaS Pricing](https://www.growthunhinged.com/p/2025-state-of-saas-pricing-changes) -- HIGH confidence
- [SaaS Credits System Guide](https://colorwhistle.com/saas-credits-system-guide/) -- MEDIUM confidence
- [Flexprice SaaS Pricing Models](https://flexprice.io/blog/saas-pricing-models) -- MEDIUM confidence
- [Freemius Micro-SaaS Pricing](https://freemius.com/blog/micro-saas-pricing-strategies/) -- MEDIUM confidence
- [Moesif API Pricing](https://www.moesif.com/blog/api-monetization/api-strategy/What-You-Need-to-Know-About-API-Pricing/) -- MEDIUM confidence

---
*Feature research for: v1.2 API Catalog & Pricing*
*Researched: 2026-02-22*
