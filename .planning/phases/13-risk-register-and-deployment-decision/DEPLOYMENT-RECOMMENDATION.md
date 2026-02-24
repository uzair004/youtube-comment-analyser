# Deployment Recommendation: YouTube Comment Analyzer

**Date:** 2026-02-23
**Scope:** Infrastructure costs only. Gemini/YouTube API costs covered in Phase 16.
**Prices as of Feb 2026. Free tier limits change frequently -- verify before implementing.**

## TL;DR

Recommended stack: Vercel (frontend) + Render (backend) + Neon (database) + pg-boss (job queue) + UptimeRobot (keep-alive). Total infrastructure cost: $0/month at launch, $7/month at ~1K MAU, $30-64/month at ~10K MAU. Danger zone is ~5K MAU where paid tiers become mandatory and monetization must already be active.

---

## Platform Selection

### Frontend: Vercel Hobby ($0)

- **Why:** Built by the Next.js team. Zero-config SSR/ISR deployment. 100 GB bandwidth, 150K function invocations, global CDN edge network, 6,000 build minutes/month.
- **Cold starts:** Sub-second (edge network).
- **Timeout:** 60s standard, 300s with Fluid Compute.
- **Git-push deploys:** Yes (auto from GitHub).

**Rejected alternatives:**

| Alternative | Why Not |
|-------------|---------|
| Netlify | 20x fewer build minutes (300 vs 6,000), second-class Next.js SSR support via adapter |
| Cloudflare Pages | Requires OpenNext adapter, 10ms CPU limit on free Workers breaks SSR |
| Render (hosting Next.js) | Loses CDN + edge caching, cold start on 15-min sleep cycle |

### Backend: Render Free ($0)

- **Why:** Only credible free tier for a persistent Node.js process. 750 hrs/month = 24/7 uptime with keep-alive. 512 MB RAM, 0.1 vCPU, 100 GB bandwidth.
- **Cold starts:** 15-min sleep cycle, ~30s cold start (mitigated by UptimeRobot 5-min pings).
- **Git-push deploys:** Yes (auto from GitHub).

**Same-platform preference:** The user prefers the same platform for frontend and backend (simpler ops, one dashboard, one billing). The split is necessary because no single free platform handles both Next.js SSR and Express API well. A Render-only option (Next.js in Docker + Express) is viable for operational simplicity but loses Vercel CDN/edge caching and subjects SSR pages to the 15-min sleep cold start. Recommended approach: split for performance. Acknowledge Render-only as a fallback if managing three platforms becomes burdensome.

**Rejected alternatives:**

| Alternative | Why Not |
|-------------|---------|
| Railway | No free tier ($5/month minimum since 2024) |
| Fly.io | No free tier for new users since Oct 2024 |
| Koyeb | Same cold start issues, smaller community, requires credit card upfront |

### Database: Neon Free ($0)

- **Why:** 0.5 GB storage, 100 CU-hours/month (doubled Oct 2025), never expires. Sub-second cold start from auto-suspend (~0.75s). Built-in pgBouncer connection pooler (serverless-friendly).
- **Auto-suspend:** 5 min idle (wakes in ~0.75s on first query).
- **Connection pooler:** Built-in pgBouncer. Use `?connection_limit=5` to avoid overwhelming free tier.

**Rejected alternatives:**

| Alternative | Why Not |
|-------------|---------|
| Render PostgreSQL | Expires and is deleted after 30 days -- unusable for production |
| Supabase | Pauses after 7 days idle with ~30s resume, not 5 min like Neon; max 2 free projects |
| PlanetScale | MySQL, not PostgreSQL; different ecosystem; removed free tier Mar 2024 |
| CockroachDB | Complex setup, overkill for single-instance project |
| ElephantSQL | Limited free tier (20 MB), shutting down |

### Job Queue: pg-boss ($0, uses existing Neon)

- **Why:** PostgreSQL-based (SKIP LOCKED), zero additional infrastructure cost, ~8K GitHub stars, retry + dead letter queue built-in. Uses the same Neon database already budgeted.
- **Risk:** pg-boss polls Neon. If Neon auto-suspends, each poll wakes it and burns CU-hours. Mitigated: UptimeRobot keeps Express warm, which keeps Neon queries flowing anyway.
- **Backup plan:** BullMQ + Upstash Redis ($0 free tier: 256 MB, 500K commands/month) if pg-boss + Neon auto-suspend causes excessive CU-hour consumption.

### Keep-alive: UptimeRobot Free ($0)

- **Why:** 50 monitors, 5-min ping intervals. Prevents Render 15-min sleep. No code, no infrastructure. Keeps both Render warm and Neon active (via Express health check hitting DB).

### CI/CD: GitHub Actions (included)

Both Vercel and Render auto-deploy on git push. GitHub Actions (2,000 free minutes/month) adds value for running tests before deploy. Recommend a simple test-then-deploy workflow. Not a critical component -- git-push deploys work without it.

---

## Comparison Matrices

Prices as of Feb 2026. Free tier limits change frequently.

### Frontend Hosting

| Platform | Free Bandwidth | Build Min/mo | Next.js Support | Cold Start | CDN | Git Deploy |
|----------|---------------|-------------|-----------------|------------|-----|------------|
| **Vercel Hobby** | 100 GB | 6,000 | Native (built by them) | Sub-second | Global edge | Yes |
| Netlify | 100 GB | 300 | Adapter-based | Sub-second | Global CDN | Yes |
| Cloudflare Pages | Unlimited | 500 | OpenNext adapter required | Sub-second | Global edge | Yes |
| Render | 100 GB | N/A (Docker) | Docker-based | ~30s (sleep) | None | Yes |

### Backend Hosting (Long-Running Node.js)

| Platform | Free Compute | RAM | Bandwidth | Sleep | Cold Start | Persistent Process |
|----------|-------------|-----|-----------|-------|------------|-------------------|
| **Render Free** | 750 hrs/mo | 512 MB | 100 GB | 15 min | ~30s | Yes (with keep-alive) |
| Railway | None ($5 min) | 512 MB | 100 GB | None | None | Yes |
| Fly.io | None (new users) | 256 MB | - | Yes | ~5s | Yes |
| Koyeb | 1 nano instance | 256 MB | 100 GB | Yes | ~10s | Yes |

### Database Hosting (PostgreSQL)

| Provider | Free Storage | Compute | Expiry | Auto-Suspend | Pooler | Cold Start |
|----------|-------------|---------|--------|-------------|--------|------------|
| **Neon** | 0.5 GB | 100 CU-hrs | Never | 5 min | pgBouncer built-in | ~0.75s |
| Supabase | 500 MB | Shared | Never* | 7 days | PgBouncer | ~30s |
| Render PG | 1 GB | Shared | **30 days** | None | None | N/A |

*Supabase: pauses after 7 days idle, max 2 free projects.

### Job Queue Infrastructure

| Option | Requires | Free Cost | Capacity | Additional Vendor |
|--------|----------|-----------|----------|-------------------|
| **pg-boss** | PostgreSQL (Neon) | $0 | Scales with Neon CU | No |
| BullMQ + Upstash | Redis (Upstash) | $0 (500K cmd/mo) | ~6,600 users at free tier | Yes |
| BullMQ + self-hosted Redis | VPS | $5+/month | Unlimited | Yes |

---

## Cost Ceiling Analysis

Infrastructure costs only. Gemini/YouTube API costs covered in Phase 16. Prices as of Feb 2026.

### Requests-Per-User Model

- 7.5 analyses/user/month (mid-point of user's 5-10 estimate)
- ~6 HTTP requests per analysis (1 submit + 5 polls)
- ~20 additional read-only requests per user per month
- **Total: ~65 HTTP requests per user per month**
- Bandwidth: ~0.20 MB/user/month (with gzip compression)

### Cost at Growth Tiers

| Component | 100 MAU | 1K MAU | 10K MAU |
|-----------|---------|--------|---------|
| Vercel Hobby | $0 | $0 | $0-20 (Pro if invocations exceeded) |
| Render | $0 (Free) | $7 (Starter: no sleep) | $25 (Standard: 2 GB RAM) |
| Neon | $0 (Free) | $0 (Free) | $5-19 (Launch plan) |
| pg-boss | $0 (uses Neon) | $0 | $0 (scales with Neon) |
| UptimeRobot | $0 | $0 | $0 |
| **Total** | **$0** | **$7** | **$30-64** |

### Free-Tier Bottleneck Analysis

- **Bandwidth:** Not the bottleneck. ~500K users before Render 100 GB limit at 0.20 MB/user.
- **Compute:** Render 512 MB RAM is the practical limit (~500-1K concurrent connections before OOM).
- **Invocations:** Vercel 150K/month limits to ~15K MAU (at ~10 SSR page loads per user).
- **Database:** Neon 100 CU-hrs/month sufficient to ~1K MAU with normal query patterns.
- **Async queue costs:** pg-boss adds $0 (uses Neon). BullMQ + Upstash alternative adds $0 up to ~6,600 users, then ~$0.20/100K commands.
- **Egress:** All platforms offer 100 GB+ free egress. At 0.20 MB/user, egress is not material below 500K MAU.

### Danger Zone

```
DANGER ZONE: ~5K MAU
At ~5,000 monthly active users, Render Free 512 MB RAM becomes insufficient.
Render Starter ($7/month) may also hit limits. Render Standard ($25/month) kicks in.
Combined with Neon Launch ($5-19/month), infrastructure costs hit $30-44/month
BEFORE any API revenue. This is the threshold where monetization must be active.
```

---

## Migration Path

| Stage | When | Action | Monthly Cost |
|-------|------|--------|-------------|
| Launch | 0-500 MAU | Vercel Hobby + Render Free + Neon Free | $0 |
| First upgrade | ~500-1K MAU | Render Free -> Render Starter (eliminate sleep) | $7 |
| Growth | ~1K-5K MAU | Add Neon Launch for compute headroom | $12-26 |
| Scale | ~5K-10K MAU | Render Starter -> Standard, Vercel Pro if needed | $30-64 |
| Beyond | 10K+ MAU | Consider dedicated infra, evaluate Railway or Coolify on VPS | $100+ |

---

## Vendor Lock-in Assessment

- **Vercel:** Low risk for this project. No edge middleware, no Vercel-specific APIs used. Standard Next.js SSR only. Can move to any Node.js host with Docker.
- **Render:** Zero lock-in. Standard Docker/Node.js deployment. Express runs anywhere.
- **Neon:** Zero lock-in. Standard PostgreSQL. `pg_dump` works. Any PostgreSQL host is compatible.
- **Overall:** Stack is highly portable. Only migration cost is DNS/environment reconfiguration.

---

## Risk-Deployment Traceability Matrix

Cross-references each risk from [RISK-REGISTER.md](./RISK-REGISTER.md) to the deployment decisions it influences.

| Risk | Frontend (Vercel) | Backend (Render) | Database (Neon) | Job Queue (pg-boss) | Primary Impact |
|------|-------------------|------------------|-----------------|---------------------|----------------|
| RISK-01: Cookie auth cross-origin | Direct | Direct | - | - | CORS config, cookie SameSite settings between Vercel and Render domains |
| RISK-02: InnerTube datacenter blocking | - | Direct | - | - | Render datacenter IPs trigger YouTube blocking; migration to Data API v3 needed regardless of platform |
| RISK-03: Gemini quota (250 RPD) | - | Direct | - | Direct | Backend must enforce quota; job queue must respect daily limits and retry with backoff |
| RISK-04: In-memory state loss | - | Direct | Direct | - | Render restarts lose state; Neon must store rate limit counters and session data |
| RISK-05: Database provider viability | - | - | Direct | Direct | Neon selected specifically for never-expiring free tier; pg-boss depends on Neon stability |
| RISK-06: Async pattern needed | Direct | Direct | - | Direct | Vercel frontend polls, Render backend processes, pg-boss manages job lifecycle |
| RISK-07: Cost ceiling | Direct | Direct | Direct | Direct | All platforms have free-tier limits; cost ceiling analysis above models breakpoints |

---

## Next Steps

- **Phase 14 (API Endpoint Specifications):** Use async job queue pattern (from RISK-06) to design sync vs async endpoints. Vercel timeout (60s/300s) informs which endpoints can be synchronous.
- **Phase 15 (API Platform Design):** Use Gemini quota limits (RISK-03, 250 RPD) and cost ceiling (RISK-07) to set rate limit tiers. Cookie auth fix (RISK-01) informs developer auth flow.
- **Phase 16 (Pricing Sustainability):** Use cost ceiling analysis ($0 -> $7 -> $30-64 per tier) as input to pricing sustainability model. Infrastructure costs are the floor that pricing must exceed.
- **v1.3 Implementation:** Each risk mitigation becomes an implementation task. Deployment configuration follows platform selections documented here.

---

*Deployment Recommendation for: YouTube Comment Analyzer v1.2*
*Created: 2026-02-23*
*Prices as of Feb 2026. Verify before implementing.*
