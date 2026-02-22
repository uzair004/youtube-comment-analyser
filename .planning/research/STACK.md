# Deployment Infrastructure Stack Research: v1.2

> **Research type:** Deployment platform comparison for $0 free-tier hosting
> **Date:** 2026-02-22
> **Scope:** Where to deploy Next.js 15 frontend + Express.js backend + PostgreSQL for $0
> **Baseline:** Existing app with separate frontend (Next.js 15) and backend (Express.js) processes + PostgreSQL
> **Confidence:** HIGH (verified against official docs and multiple sources)

---

## 1. Executive Summary

The app has three deployment units that must be placed independently: a Next.js 15 SSR frontend, a long-running Express.js API server, and a PostgreSQL database. No single free-tier platform hosts all three well. The optimal $0 strategy is a split deployment:

- **Frontend (Next.js 15):** Vercel Hobby plan -- purpose-built for Next.js, zero config, best SSR support
- **Backend (Express.js API):** Render free tier -- only credible free option for a long-running Node.js server (750 hours/month, auto-sleep)
- **Database (PostgreSQL):** Neon free plan -- serverless Postgres, no expiration, 0.5 GB storage, sub-second cold starts

**Why not one platform for everything?** Vercel cannot run a persistent Express.js server (serverless only). Render's free PostgreSQL expires after 30 days. Railway has no free tier. Fly.io removed its free tier for new users. The split approach uses each platform where it excels.

**Total cost: $0/month.** First upgrade trigger: Render cold starts (30-60s) becoming unacceptable for users, which pushes the backend to Render Starter at $7/month.

---

## 2. The Three Deployment Units

Before comparing platforms, understanding what needs deploying:

| Unit | Type | Requirements | Cannot Tolerate |
|------|------|-------------|-----------------|
| **Next.js 15 frontend** | SSR app with static + dynamic pages | Edge/serverless runtime, ISR, API routes for BFF | >10s cold starts, no SSR support |
| **Express.js backend** | Long-running Node.js process | Persistent process, WebSocket-capable, cron jobs, in-memory rate limiting state | Serverless execution (breaks in-memory stores), 10s timeouts |
| **PostgreSQL** | Relational database | Prisma ORM compatibility, 100+ concurrent connections (pooled), persistent storage | 30-day expiration, data loss on restart |

**Critical constraint:** The Express.js backend uses in-memory rate limiting (`rate-limiter-flexible`), in-memory nonce stores, and maintains JWT blacklist state. It CANNOT run as serverless functions -- it needs a persistent process.

---

## 3. Platform-by-Platform Analysis

### 3.1 Vercel (Hobby Plan) -- RECOMMENDED FOR FRONTEND ONLY

**What it is:** The company behind Next.js. Purpose-built for Next.js deployment.

| Limit | Free (Hobby) Value | Sufficient? |
|-------|-------------------|-------------|
| Bandwidth | 100 GB/month | Yes -- a solo project will use <5 GB/month |
| Build minutes | 6,000/month | Yes -- ~200 builds of 30 seconds each |
| Serverless function invocations | 150,000/month | Yes for frontend BFF calls |
| Function duration (Hobby) | 60 seconds (300s with Fluid Compute) | Enough for SSR, NOT enough for long AI analysis |
| Function memory | 1,024 MB max | Sufficient for SSR |
| Cron jobs | 2 total, once per day | Minimal but adequate for health checks |
| Deployments | 100 per day | More than enough |
| Projects | 200 | More than enough |
| Team members | 1 (solo only) | Matches solo project constraint |
| Concurrent builds | 1 (no parallel) | Fine for solo dev |

**Express.js on Vercel?** Technically possible via `vercel.json` rewrite that converts Express to serverless functions. But this BREAKS the app because:
- In-memory rate limiting state is lost between invocations
- Nonce stores and JWT blacklists reset on every cold start
- 60-second timeout kills long-running Gemini AI analysis calls
- No persistent WebSocket connections
- No background processing

**Verdict:** Use for Next.js frontend ONLY. Do NOT attempt to run Express.js backend here.

**Migration path when outgrowing:** Hobby -> Pro ($20/month) gives 1 TB bandwidth, 1,000 GB-hours functions, team support. Straightforward upgrade in dashboard.

**Sources:** [Vercel Pricing](https://vercel.com/pricing), [Vercel Hobby Plan Docs](https://vercel.com/docs/plans/hobby), [Vercel Limits](https://vercel.com/docs/limits), [Express on Vercel](https://vercel.com/docs/frameworks/backend/express)

---

### 3.2 Render (Free Tier) -- RECOMMENDED FOR BACKEND

**What it is:** Heroku successor with free tier for web services.

| Limit | Free Value | Sufficient? |
|-------|-----------|-------------|
| Instance hours | 750/month (enough for 24/7 single service) | Yes |
| RAM | 512 MB | Tight but workable for Express.js |
| CPU | 0.1 vCPU | Slow but functional |
| Bandwidth | 100 GB egress/month | Yes |
| Build minutes | 500/month | Yes |
| Cold start | 30-60 seconds after 15 min idle | PAINFUL but tolerable for MVP |
| Spin-down | After 15 minutes of inactivity | Major UX issue |
| PostgreSQL | 1 GB storage, EXPIRES AFTER 30 DAYS | DO NOT USE for database |
| Credit card required | No | Good |

**The cold start problem:** After 15 minutes of no requests, Render spins down the free service. The next request takes 30-60 seconds to respond while the container boots. For a solo project with sporadic traffic, this means MOST first requests will hit cold starts.

**Mitigation strategies:**
1. External cron ping every 14 minutes (UptimeRobot, cron-job.org) to keep the service warm -- uses ~3,100 of 750 hours (problem: 750 hours = 31.25 days, so a keep-alive ping works but leaves no room for a second service)
2. Accept cold starts for MVP and upgrade to Starter ($7/month) when it matters
3. Use Render's built-in health check endpoint to reduce perceived downtime

**Why Render over alternatives for backend:**
- Railway: No free tier (trial only, then $5/month minimum)
- Fly.io: Removed free tier for new users (October 2024)
- Koyeb: Free tier has only 0.1 vCPU and 512 MB, plus scale-to-zero means similar cold start issues
- Google Cloud Run: Serverless, same in-memory state problem as Vercel
- Heroku: Removed free tier in 2022

**Migration path:** Free -> Starter ($7/month, 512 MB, 0.5 vCPU, no spin-down) -> Standard ($25/month, 2 GB, 1 vCPU). Clean upgrade in dashboard, no code changes.

**Sources:** [Render Free Docs](https://render.com/docs/free), [Render Blog: Free Tier](https://render.com/blog/free-tier), [Render Pricing](https://render.com/pricing)

---

### 3.3 Neon (Free Plan) -- RECOMMENDED FOR DATABASE

**What it is:** Serverless PostgreSQL by the team that built key Postgres infrastructure (acquired by Databricks in 2025).

| Limit | Free Value | Sufficient? |
|-------|-----------|-------------|
| Compute hours | 100 CU-hours/project/month | Yes -- 0.25 CU runs 400 hours/month |
| Storage | 0.5 GB per branch | Yes for MVP (thousands of analyzed videos) |
| Projects | Up to 100 | More than enough |
| Branches | Unlimited | Excellent for dev/staging |
| Autoscaling | Up to 2 CU | Good for traffic spikes |
| Scale-to-zero timeout | 5 minutes of inactivity | Means cold starts, but fast ones |
| Cold start time | ~0.4-0.75 seconds | Barely noticeable |
| Connection pooling | pgBouncer built-in, up to 10,000 connections | Solves serverless connection exhaustion |
| Data transfer | 5 GB/month | Sufficient |
| Point-in-time recovery | 6 hours | Basic but present |
| Expiration | NEVER (truly free forever) | Critical advantage over Render/Supabase |

**Why Neon over alternatives:**

vs. **Supabase free tier:**
- Supabase: 500 MB storage, 2 projects, pauses after 7 DAYS of inactivity (not minutes). Resume takes minutes.
- Neon: 0.5 GB storage, 100 projects, scale-to-zero after 5 minutes, resumes in <1 second.
- Supabase adds auth/storage/realtime you do not need (the app already has JWT auth, no file storage needs).
- Neon is pure PostgreSQL -- exactly what Prisma needs, no extra abstraction.

vs. **Render free PostgreSQL:**
- Render: 1 GB storage but EXPIRES AFTER 30 DAYS. You must recreate and re-migrate monthly. Unusable for production.
- Neon: Never expires. 0.5 GB is less storage but permanent.

vs. **PlanetScale:**
- Removed free tier entirely in March 2024. MySQL only (not PostgreSQL). Not an option.

vs. **Fly.io Postgres:**
- No free tier for new users. Self-managed Postgres on Fly VMs adds operational burden.

**Prisma + Neon integration:** Neon provides a pooled connection URL (`-pooler` suffix) that works with Prisma out of the box. Use the pooled URL for the app and the direct URL for migrations:

```
# .env
DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require"
DIRECT_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require"
```

**Migration path:** Free -> Launch ($19/month, 10 GB storage, 300 CU-hours) -> Scale ($69/month). Or migrate to self-hosted PostgreSQL on a VPS.

**Sources:** [Neon Plans](https://neon.com/docs/introduction/plans), [Neon Pricing](https://neon.com/pricing), [Neon Free Plan Blog](https://neon.com/blog/how-to-make-the-most-of-neons-free-plan), [Koyeb PostgreSQL Free Tiers Comparison 2026](https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026)

---

### 3.4 Netlify (Free Plan) -- NOT RECOMMENDED

| Limit | Free Value | Notes |
|-------|-----------|-------|
| Bandwidth | 100 GB/month | Same as Vercel |
| Build minutes | 300/month | HALF of Vercel's 6,000 |
| Serverless functions | 125,000 invocations/month | Less than Vercel's 150,000 |
| Edge functions | 1,000,000/month | Generous |

**Why not:** Netlify supports Next.js 15 via OpenNext adapter, but it is a second-class citizen compared to Vercel. SSR pages using edge runtime fall back to Node.js in a single region (not edge). Header/redirect evaluation order differs from Next.js docs. Build minutes are 20x fewer than Vercel. There is no upside to choosing Netlify over Vercel for a Next.js app.

**Cannot host Express.js backend** (same serverless limitation as Vercel).

**Sources:** [Netlify Pricing](https://www.netlify.com/pricing/), [Next.js on Netlify Docs](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)

---

### 3.5 Cloudflare Pages/Workers (Free Plan) -- NOT RECOMMENDED

| Limit | Free Value | Notes |
|-------|-----------|-------|
| Static bandwidth | Unlimited | Incredible for static sites |
| Build minutes | 500/month | Moderate |
| Worker requests | 100,000/day | Per-day limit, not monthly |
| Worker CPU time | 10ms per invocation (free) | Very restrictive |

**Why not:**
1. **Next.js support requires OpenNext adapter** (`@opennextjs/cloudflare`). While it supports Next.js 15, this adds a non-trivial abstraction layer and edge-case incompatibilities. Turbopack builds are not supported.
2. **10ms CPU time per Worker invocation on free tier** is extremely restrictive for SSR pages that do data fetching.
3. **Cannot run Express.js at all.** Workers use a completely different runtime (V8 isolates, not Node.js). The entire Express middleware stack is incompatible.
4. **No native PostgreSQL.** Cloudflare D1 is SQLite-based. Would need external database anyway.

**Good for:** Static sites, simple edge functions, CDN. Not for this stack.

**Sources:** [Cloudflare Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Cloudflare Pages Limits](https://developers.cloudflare.com/pages/platform/limits/), [OpenNext Cloudflare](https://opennext.js.org/cloudflare)

---

### 3.6 Railway -- NOT RECOMMENDED (No Free Tier)

**What it is:** Developer-friendly PaaS with excellent DX.

**Pricing:** 30-day free trial with $5 credit. After trial: Hobby plan at $5/month minimum (includes $5 usage credit). There is NO permanent free tier.

**Would be excellent if not for cost:** Railway can host all three units (Next.js, Express.js, PostgreSQL) in one place with excellent git-push deploys, no cold starts, and clean logging. At $5/month it is the best value PaaS. But it does not meet the $0 requirement.

**Consider for future:** When revenue justifies $5/month, Railway is the simplest single-platform option.

**Sources:** [Railway Pricing](https://railway.com/pricing), [Railway Pricing Docs](https://docs.railway.com/reference/pricing/plans)

---

### 3.7 Fly.io -- NOT RECOMMENDED (No Free Tier for New Users)

**What it is:** Container-based platform with global edge deployment.

**Free tier status:** Fly.io removed its general free tier for new organizations in October 2024. Legacy users who signed up before that date retain free allowances (3 shared VMs, 160 GB bandwidth), but new signups get a trial only.

**Even for legacy users:** Requires credit card. Self-managed Postgres adds operational burden. Networking complexity (WireGuard, internal DNS) is high for a solo project.

**Sources:** [Fly.io Pricing](https://fly.io/pricing/), [Fly.io Resource Pricing](https://fly.io/docs/about/pricing/)

---

### 3.8 Oracle Cloud (Always Free Tier) -- NOT RECOMMENDED

**What it is:** Oracle's cloud with a genuinely generous Always Free tier.

| Resource | Free Value |
|----------|-----------|
| ARM Compute | 4 OCPUs + 24 GB RAM (Ampere A1) |
| x86 Compute | 2 x AMD e2.micro (1 OCPU, 1 GB each) |
| Block Storage | 200 GB total |
| Bandwidth | 10 TB/month |

**On paper, incredible.** 24 GB of RAM for free forever. You could run Next.js, Express.js, PostgreSQL, Redis, and a monitoring stack on this.

**Why NOT recommended:**

1. **Resource reclamation:** Oracle reclaims idle compute instances if CPU utilization is below 20% for 7 consecutive days. A solo project with low traffic WILL trigger reclamation. Your server disappears without warning.
2. **ARM instance availability:** The Always Free ARM instances (Ampere A1) are perpetually "out of capacity" in most regions. Users report weeks of trying to provision instances. Scripts that repeatedly attempt creation are common but not guaranteed.
3. **Operational burden:** You manage everything -- OS updates, security patches, PostgreSQL backups, SSL certificates, process managers (PM2/systemd), firewall rules, log aggregation. This is a full sysadmin role.
4. **No git-push deploys.** You need to set up CI/CD yourself (GitHub Actions -> SSH -> deploy script).
5. **Oracle's reputation:** Community consensus is that Oracle's free tier is a funnel for paid services, and they aggressively upsell. Multiple reports of unexpected charges when free tier limits are ambiguous.

**When it makes sense:** If you are comfortable with Linux administration and want to learn DevOps, Oracle Cloud Free Tier is unbeatable for the raw resources. But for a solo developer shipping a product, the operational overhead is a distraction from building features.

**Sources:** [Oracle Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), [Oracle Cloud Free FAQ](https://www.oracle.com/cloud/free/faq/)

---

### 3.9 Google Cloud (Always Free) -- NOT RECOMMENDED

| Resource | Free Value |
|----------|-----------|
| Compute Engine | 1 x e2-micro (2 vCPU shared, 1 GB RAM) in us-east1/us-west1/us-central1 |
| Cloud Run | 2M requests, 180K vCPU-seconds, 360K GiB-seconds/month |
| Cloud SQL | No free tier |

**Why not:**

1. **e2-micro is too small** for Next.js + Express.js + PostgreSQL. 1 GB RAM shared across 3 processes will OOM.
2. **Cloud Run is serverless** -- same problem as Vercel for Express.js (no persistent state).
3. **No free PostgreSQL.** Cloud SQL starts at ~$7/month. You would need to self-host Postgres on the e2-micro, further straining the 1 GB RAM.
4. **Requires credit card.** Billing mistakes can be expensive.

**Sources:** [Google Cloud Free](https://cloud.google.com/free), [Cloud Run Pricing](https://cloud.google.com/run/pricing)

---

### 3.10 Koyeb (Starter Plan) -- HONORABLE MENTION

| Limit | Free Value |
|-------|-----------|
| Web services | 1 |
| Database services | 1 |
| Custom domains | 5 |
| RAM | 512 MB |
| CPU | 0.1 vCPU |
| Scale-to-zero | Yes (cold starts apply) |

**Interesting but not better than Render:** Same cold start problem, same resource constraints, smaller community, less mature platform. The free database service is a differentiator, but Neon's free PostgreSQL is better. Requires credit card.

**Sources:** [Koyeb Pricing](https://www.koyeb.com/pricing)

---

### 3.11 Coolify (Self-Hosted PaaS) -- FUTURE OPTION

**What it is:** Open-source, self-hosted alternative to Vercel/Heroku/Netlify. Install on any VPS and get git-push deploys, automatic SSL, database provisioning, and monitoring.

**Cost:** The software is free and open source. You pay for the VPS. Oracle Cloud Always Free provides the VPS for $0.

**The appeal:** Coolify on Oracle Cloud = Heroku-like experience for $0 with full control. Supports Next.js, Express.js, PostgreSQL, Redis, and 280+ one-click services.

**Why not now:**
1. Requires provisioning an Oracle Cloud ARM instance (availability issues, see 3.8)
2. Initial setup takes 2-4 hours
3. Ongoing maintenance (Coolify updates, server security)
4. If Oracle reclaims the instance, everything goes down

**When it makes sense:** After validating the product on the managed free tiers, if you want to consolidate onto a single server with more control, Coolify + a cheap VPS ($4-6/month from Hetzner/Contabo) is the best long-term value play.

**Sources:** [Coolify GitHub](https://github.com/coollabsio/coolify), [Coolify Docs](https://coolify.io/docs/)

---

## 4. Recommended Stack (The $0 Architecture)

### Frontend: Vercel Hobby Plan

| Technology | Version/Plan | Purpose | Why |
|------------|-------------|---------|-----|
| Vercel Hobby | Free | Next.js 15 SSR hosting | Built by Next.js creators. Zero config. Best SSR/ISR support. 100 GB bandwidth. |

### Backend: Render Free Tier

| Technology | Version/Plan | Purpose | Why |
|------------|-------------|---------|-----|
| Render Free | 0.1 vCPU, 512 MB | Express.js API server | Only credible free tier for long-running Node.js. 750 hrs/month. No credit card. |

### Database: Neon Free Plan

| Technology | Version/Plan | Purpose | Why |
|------------|-------------|---------|-----|
| Neon Free | 100 CU-hrs, 0.5 GB | PostgreSQL 16 | Never expires. Sub-second cold starts. pgBouncer pooling included. Prisma-compatible. |

### Supporting Infrastructure

| Technology | Purpose | Why |
|------------|---------|-----|
| UptimeRobot (free) | Ping Render every 14 min to prevent cold starts | Free, 50 monitors, 5-minute intervals |
| GitHub Actions (free) | CI/CD for both frontend and backend | 2,000 minutes/month on free tier |
| Vercel Analytics (free tier) | Frontend performance monitoring | Built into Vercel, basic web vitals |

---

## 5. Comparison Matrix

### Frontend Hosting

| Criterion | Vercel | Netlify | Cloudflare Pages | Render |
|-----------|--------|---------|-------------------|--------|
| Next.js 15 SSR | Native, first-class | Via OpenNext adapter | Via OpenNext adapter | Docker-based |
| Bandwidth | 100 GB/mo | 100 GB/mo | Unlimited | 100 GB/mo |
| Build minutes | 6,000/mo | 300/mo | 500/mo | 500/mo |
| Function invocations | 150,000/mo | 125,000/mo | 100,000/day | N/A (not serverless) |
| Cold starts | Minimal (edge) | Moderate | Minimal (edge) | 30-60s if sleeping |
| Git-push deploy | Yes | Yes | Yes | Yes |
| Custom domain | Yes (free) | Yes (free) | Yes (free) | Yes (free) |
| **Recommendation** | **USE THIS** | Skip | Skip | Overkill for frontend |

### Backend Hosting (Long-Running Node.js)

| Criterion | Render Free | Railway | Fly.io | Koyeb | Oracle Cloud |
|-----------|-------------|---------|--------|-------|--------------|
| Free tier | 750 hrs/mo | No (trial only) | No (new users) | 1 service | 4 OCPU ARM |
| RAM | 512 MB | N/A | N/A | 512 MB | 24 GB |
| Cold starts | 30-60s | None | None | Yes | None |
| Spin-down | 15 min idle | N/A | N/A | Yes | Reclaimed if idle 7 days |
| Git-push deploy | Yes | Yes | Dockerfile | Yes | Manual |
| Credit card | No | Yes | Yes | Yes | Yes |
| Operational burden | None | None | Low | None | HIGH |
| **Recommendation** | **USE THIS** | $5/mo upgrade | Dead for new | Backup option | Too risky |

### PostgreSQL Hosting

| Criterion | Neon Free | Supabase Free | Render Free PG | Fly.io PG | Oracle (self-hosted) |
|-----------|-----------|---------------|----------------|-----------|---------------------|
| Storage | 0.5 GB | 500 MB | 1 GB | 3 GB vol | 200 GB |
| Expiration | Never | Pauses after 7 days | **30 DAYS then deleted** | No free tier | Never (but reclaimed) |
| Resume time | <1 second | Minutes | N/A | N/A | N/A |
| Connection pooling | Built-in (pgBouncer) | Built-in (Supavisor) | Standard | Standard | Self-managed |
| Compute | 100 CU-hrs/mo | Always-on (when active) | Shared | N/A | Self-managed |
| Branches | Unlimited | None | None | None | N/A |
| Prisma support | Native | Native | Native | Native | Native |
| Credit card | No | No | No | Yes | Yes |
| **Recommendation** | **USE THIS** | Backup option | DO NOT USE | Dead for new | Too complex |

---

## 6. Gotchas That Hit Solo Projects Specifically

### 6.1 Render Cold Starts Are Real

Every time you demo the app, the first request will take 30-60 seconds if nobody has used it in the last 15 minutes. For a solo project with no consistent traffic, this is MOST requests. Solutions:

1. **UptimeRobot pings** every 5 minutes (free, 50 monitors). Keeps the service warm 24/7 but consumes instance hours. 750 hours/month = 31.25 days. One service running 24/7 = 720-744 hours. Barely fits.
2. **Accept it** for MVP. Cold starts only affect the FIRST request after idle. Subsequent requests are fast.
3. **Upgrade to Render Starter ($7/month)** when cold starts become a revenue problem.

### 6.2 Neon Scale-to-Zero

Neon scales the database to zero after 5 minutes of inactivity. The first query after scale-to-zero adds ~0.4-0.75 seconds latency. This stacks with Render's cold start: if both are cold, the first request could take 30-60s (Render) + 0.75s (Neon) = ~61 seconds total.

**Mitigation:** The UptimeRobot ping that keeps Render warm will also trigger a database query, keeping Neon warm too. Two birds, one ping.

### 6.3 Vercel Hobby is Solo-Only

The Hobby plan allows exactly 1 team member. If you ever want a collaborator (even temporarily), you need Pro ($20/user/month). This is fine for a solo project but limits collaboration.

### 6.4 CORS Configuration Across Domains

With frontend on Vercel (e.g., `app.vercel.app`) and backend on Render (e.g., `api.onrender.com`), CORS must be configured correctly:

```javascript
// Backend CORS config
cors({
  origin: [
    'https://your-app.vercel.app',
    'https://yourdomain.com',  // custom domain later
    'http://localhost:3000',    // local dev
  ],
  credentials: true,  // Required for cookie-based auth
})
```

Cookie-based JWT auth across different domains requires `SameSite=None; Secure` on cookies, which only works over HTTPS. Both Vercel and Render provide HTTPS by default.

### 6.5 Environment Variable Management

Three platforms means three sets of environment variables to manage:
- **Vercel:** `NEXT_PUBLIC_API_URL` pointing to Render backend
- **Render:** `DATABASE_URL` pointing to Neon, all JWT secrets, API keys
- **Neon:** Connection strings (managed in their dashboard)

No centralized secret management on free tiers. Use a `.env.production` template in the repo (with placeholder values) and document the actual values in a private password manager.

### 6.6 Render Free Tier 750-Hour Math

750 hours/month for a 31-day month = 24.2 hours/day. A single service running 24/7 needs 744 hours. This leaves only 6 hours of headroom. Running TWO free services (e.g., backend + worker) is impossible -- they would be suspended mid-month.

**Rule: One free web service only on Render.**

### 6.7 Neon 0.5 GB Storage Feels Small But Is Not

A single analyzed video with 500 comments, emotion scores, and metadata is ~50 KB in PostgreSQL. 0.5 GB = ~10,000 analyzed videos. For a solo project launching an MVP, this is months of usage before hitting the limit.

### 6.8 Vercel Build Minute Consumption

Next.js 15 builds with Tailwind CSS 4 typically take 30-90 seconds on Vercel. With 6,000 minutes/month, that is 67-200 deployments. Pushing to main on every commit is fine. But avoid triggering builds on PR branches unless needed (configure in Vercel dashboard: Settings -> Git -> Ignored Build Step).

---

## 7. What NOT to Use

| Platform | Why Not | Common Mistake |
|----------|---------|---------------|
| **Render free PostgreSQL** | Expires and is DELETED after 30 days | Assuming it is like the old 90-day policy. It is 30 days now. |
| **Supabase for DB only** | Pauses after 7 days idle, slow resume | Using it as "just Postgres" when it wants to be your whole backend |
| **Railway** | No free tier. $5/month minimum. | Assuming the trial is permanent |
| **Fly.io** | No free tier for new users since Oct 2024 | Reading outdated blog posts that mention free VMs |
| **PlanetScale** | Removed free tier March 2024. MySQL only. | It is not even PostgreSQL |
| **Heroku** | Removed free tier November 2022 | Ancient muscle memory from tutorials |
| **Vercel for Express.js** | Converts to serverless, breaks in-memory state | Tutorials showing Express on Vercel for simple APIs (works for stateless, breaks for this app) |
| **Oracle Cloud for production** | Instance reclamation, ARM unavailability, ops burden | Seeing "24 GB RAM free" and ignoring the fine print |
| **Google Cloud e2-micro** | 1 GB RAM total for all services | Trying to fit 3 processes in 1 GB |
| **Cloudflare Workers for backend** | Not Node.js runtime, no Express support | Assuming Workers = Node.js |

---

## 8. Cost When Outgrowing Free Tier

### Scenario 1: First Upgrade -- Eliminate Cold Starts ($7/month)

| Change | Cost |
|--------|------|
| Render: Free -> Starter | +$7/month |
| Vercel: Stay Hobby | $0 |
| Neon: Stay Free | $0 |
| **Total** | **$7/month** |

**Trigger:** User complaints about 30-60s initial load times. Render Starter gives 512 MB RAM, 0.5 vCPU, and no spin-down.

### Scenario 2: Growing Traffic ($27-39/month)

| Change | Cost |
|--------|------|
| Render: Starter -> Standard | $25/month (2 GB RAM, 1 vCPU) |
| Vercel: Stay Hobby or -> Pro | $0-20/month |
| Neon: Stay Free or -> Launch | $0-19/month |
| **Total** | **$25-64/month** |

**Trigger:** 512 MB RAM insufficient, or Neon 0.5 GB storage exceeded, or Vercel 100 GB bandwidth exceeded.

### Scenario 3: Consolidation ($5-20/month)

| Change | Cost |
|--------|------|
| Railway (all-in-one) | $5/month (covers small usage) |
| OR: Coolify on Hetzner VPS | $4-6/month (2 GB RAM, 2 vCPU, 40 GB SSD) |
| **Total** | **$5-20/month** |

**Trigger:** Managing 3 platforms becomes annoying. Revenue justifies simplification. Railway or a VPS with Coolify consolidates everything.

---

## 9. Architecture for Split Deployment

```
[User Browser]
       |
       v
[Vercel CDN / Edge Network]
       |
       v
[Next.js 15 on Vercel]  ----HTTPS----> [Express.js on Render]
  (SSR + Static)                          (API Server)
  (BFF API routes)                           |
       |                                     v
       |                            [Neon PostgreSQL]
       |                            (Serverless Postgres)
       v
[Vercel Edge Cache]
  (ISR pages, static assets)
```

**Data flow:**
1. Browser hits Vercel. Static pages served from edge cache. SSR pages rendered on Vercel's serverless functions.
2. Next.js API routes (BFF pattern) or client-side fetches call Express.js API on Render.
3. Express.js queries Neon PostgreSQL via Prisma with pooled connections.
4. Gemini AI calls go from Express.js to Google's API (external, no hosting cost).

**Environment variables needed:**

Vercel:
```
NEXT_PUBLIC_API_URL=https://your-api.onrender.com
```

Render:
```
DATABASE_URL=postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require
DIRECT_URL=postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
JWT_EMAIL_SECRET=...
CSRF_SECRET=...
GEMINI_API_KEY=...
NODE_ENV=production
```

---

## 10. Alternatives Considered

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| Vercel (frontend) | Netlify | 20x fewer build minutes, second-class Next.js support |
| Vercel (frontend) | Cloudflare Pages | Requires OpenNext adapter, 10ms CPU limit on free Workers |
| Vercel (frontend) | Render | Overkill container for SSR frontend, wastes free instance hours |
| Render (backend) | Railway | No free tier ($5/month minimum) |
| Render (backend) | Fly.io | No free tier for new users since Oct 2024 |
| Render (backend) | Koyeb | Smaller community, same cold start issues, requires credit card |
| Render (backend) | Vercel serverless | Breaks in-memory state, 60s timeout, no persistent process |
| Render (backend) | Oracle Cloud VPS | Instance reclamation, ARM availability, ops burden |
| Neon (database) | Supabase | Pauses after 7 days idle (vs 5 minutes), slower resume |
| Neon (database) | Render free PG | Expires after 30 days, data deleted |
| Neon (database) | Self-hosted on VPS | Operational burden, backup complexity |
| Split deployment | Single platform | No single platform hosts all 3 units well for $0 |

---

## 11. Setup Checklist

### Vercel (Frontend)
```bash
# 1. Connect GitHub repo to Vercel
# 2. Set root directory to frontend folder (if monorepo) or repo root
# 3. Framework preset: Next.js (auto-detected)
# 4. Set environment variables:
#    NEXT_PUBLIC_API_URL=https://your-api.onrender.com
# 5. Deploy
```

### Render (Backend)
```bash
# 1. Create new Web Service from GitHub repo
# 2. Set:
#    - Build command: npm install
#    - Start command: node server.js
#    - Instance type: Free
# 3. Set environment variables (DATABASE_URL, JWT secrets, etc.)
# 4. Deploy
```

### Neon (Database)
```bash
# 1. Create project on neon.tech
# 2. Create database
# 3. Copy connection strings (pooled for app, direct for migrations)
# 4. Run Prisma migration from local machine:
npx prisma migrate deploy
```

### UptimeRobot (Keep-Alive)
```
# 1. Create free account at uptimerobot.com
# 2. Add HTTP monitor:
#    - URL: https://your-api.onrender.com/health
#    - Interval: 5 minutes
# 3. This keeps Render from sleeping and Neon from scaling to zero
```

---

## 12. Sources

### Official Documentation
- [Vercel Pricing](https://vercel.com/pricing) -- Plan comparison and limits
- [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby) -- Hobby plan specifics
- [Vercel Limits](https://vercel.com/docs/limits) -- All platform limits
- [Vercel Functions Limitations](https://vercel.com/docs/functions/limitations) -- Serverless constraints
- [Express on Vercel](https://vercel.com/docs/frameworks/backend/express) -- Express.js deployment guide
- [Render Free Docs](https://render.com/docs/free) -- Free tier specifications
- [Render Postgres Docs](https://render.com/docs/postgresql-refresh) -- PostgreSQL plans
- [Neon Plans](https://neon.com/docs/introduction/plans) -- Free plan details
- [Neon Pricing](https://neon.com/pricing) -- Pricing page
- [Netlify Pricing](https://www.netlify.com/pricing/) -- Free plan limits
- [Cloudflare Pages Limits](https://developers.cloudflare.com/pages/platform/limits/) -- Build and request limits
- [Cloudflare Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/) -- Request and CPU limits
- [Railway Pricing](https://railway.com/pricing) -- No free tier confirmation
- [Fly.io Pricing](https://fly.io/pricing/) -- Legacy free allowance details
- [Oracle Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) -- Free tier specifications
- [Google Cloud Free](https://cloud.google.com/free) -- Always Free products
- [Cloud Run Pricing](https://cloud.google.com/run/pricing) -- Free tier limits
- [Koyeb Pricing](https://www.koyeb.com/pricing) -- Starter plan details
- [Coolify GitHub](https://github.com/coollabsio/coolify) -- Self-hosted PaaS

### Community and Analysis
- [Render vs Vercel 2026 (Northflank)](https://northflank.com/blog/render-vs-vercel) -- Platform comparison
- [Railway vs Render 2026 (Northflank)](https://northflank.com/blog/railway-vs-render) -- Platform comparison
- [Top PostgreSQL Free Tiers 2026 (Koyeb)](https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026) -- Database comparison
- [Neon vs Supabase 2026 (DesignRevision)](https://designrevision.com/blog/supabase-vs-neon) -- Database comparison
- [OpenNext Cloudflare](https://opennext.js.org/cloudflare) -- Next.js on Cloudflare adapter
- [Neon Free Plan Blog](https://neon.com/blog/how-to-make-the-most-of-neons-free-plan) -- Optimization tips

---

*Stack research for: v1.2 Deployment Infrastructure*
*Researched: 2026-02-22*
