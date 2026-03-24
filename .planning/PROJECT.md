# YouTube Comment Analyzer (Name TBD)

## What This Is

A web application that analyzes YouTube video comments using AI-powered sentiment and emotion detection. Users paste a YouTube URL, and the app scrapes comments, classifies each by emotion (joy, anger, sadness, fear, surprise, disgust, love), and presents visual breakdowns with leaderboards, comparisons, and transcript insights. Built for content creators and researchers who want to understand audience sentiment at scale. Features a polished dark-mode UI with WCAG AA compliant emotion colors, persistent navigation, premium content gating, and complete auth flow.

## Core Value

Users can instantly understand the emotional landscape of any YouTube video's comments — the one thing that must always work is: paste a URL, get an accurate emotion breakdown.

## Requirements

### Validated

- ✓ YouTube comment scraping via InnerTube API — existing
- ✓ AI sentiment/emotion analysis via Gemini — existing
- ✓ Video detail pages with emotion score breakdowns — existing
- ✓ Emotion leaderboard (top videos by emotion) — existing
- ✓ Multi-video comparison — existing
- ✓ Blog section for editorial content — existing
- ✓ User authentication (JWT + API keys) — existing
- ✓ Credit system with balance tracking — existing
- ✓ Transcript extraction and insight analysis — existing
- ✓ REST API with rate limiting — existing
- ✓ PostgreSQL persistence with Prisma ORM — existing
- ✓ Dark-mode-only design token system with WCAG AA emotion colors — v1.0
- ✓ Persistent top navigation with mobile drawer and user menu — v1.0
- ✓ Consistent design system (typography, spacing, colors, components) — v1.0
- ✓ Redesigned home page with search hero and leaderboard preview — v1.0
- ✓ Redesigned video detail page with animated emotion charts and filterable comments — v1.0
- ✓ Redesigned explore/leaderboard pages with emotion pill navigation — v1.0
- ✓ Redesigned compare page with synced chart scales — v1.0
- ✓ Redesigned blog section with dark-mode typography — v1.0
- ✓ Redesigned auth pages (login, signup, profile, API keys) — v1.0
- ✓ Mobile responsive layout verified at 360px/768px/1366px+ — v1.0
- ✓ Skeleton loading, empty states, and micro-interactions — v1.0
- ✓ Premium content gating with API-level access control — v1.0
- ✓ Auth flow with email verification, rate limiting, and token refresh — v1.0

- ✓ Atomic credit deductions with optimistic locking and idempotency keys — v1.1
- ✓ Disposable email blocking at signup — v1.1
- ✓ Per-API-key sliding window rate limiting with burst detection — v1.1
- ✓ Zod input validation on all API endpoints — v1.1
- ✓ XSS sanitization on user-content write paths — v1.1
- ✓ Per-type JWT secrets (access/refresh/email) with startup enforcement — v1.1
- ✓ DB-backed refresh token rotation with replay detection — v1.1
- ✓ CSRF double-submit cookie protection on cookie-authenticated mutations — v1.1
- ✓ Structured security logging for auth, credit, and rate limit events — v1.1

- ✓ Deployment infrastructure research with real cost analysis ($0 free-tier target) — v1.2
- ✓ Competitor landscape research (vidIQ, TubeBuddy, Social Blade, RapidAPI, Apify, solo projects) — v1.2
- ✓ API catalog definition — what endpoints to offer, grouped by capability — v1.2
- ✓ Pricing model research — competitor pricing, cost-to-serve, recommended tiers — v1.2
- ✓ Decision documents: deployment recommendation + API offering & pricing plan — v1.2

### Active

<!-- Deferred to post-v1.2 implementation milestone -->
- [ ] API key endpoint scoping and granular permissions
- [ ] Security headers (Helmet CSP, HSTS, X-Frame-Options)
- [ ] Duplicate account detection via server-side fingerprinting

### Out of Scope

- Standalone developer APIs / marketplace listing — future milestone
- Infrastructure migration (Supabase/AWS/Lambda) — future milestone
- Product rename decision — still using placeholder "CommentPulse"
- Persistent search input in navbar (search only on home page) — accepted tech debt from v1.0
- Light mode toggle — dark-mode-only by design
- Redis-backed rate limiting — in-memory sufficient for single-instance deployment

## Context

## Current Milestone: v1.2 Market Research — COMPLETE

**Goal:** Research-backed decisions for deployment infrastructure ($0 free tiers) and API offering/pricing, grounded in comprehensive competitor analysis — no code, only decisions.

**Delivered:**
- Deployment strategy: Vercel + Render + Neon split deployment with danger zone at ~5K MAU
- API catalog: 6 product endpoints with credit cost formulas, async job system, caching
- API platform: Multi-channel (standalone/RapidAPI/Apify), rate limits, errors, versioning, auth
- Pricing strategy: 4-tier model (Free $0/Starter $15/Pro $49/Business custom), $0.01/credit, 22-competitor benchmark, cost-to-serve from first principles
- pennyllm LLM router integration replacing custom Gemini SDK (inserted phase 15.1)

## Context

**Shipped v1.1 Security Hardening.** The app is now hardened for public launch with tamper-proof credits, API rate limiting, input validation, token security, and CSRF protection. 4 phases, 8 plans, 17 tasks across 56 files (+6,581 lines).

**Current state:**
- Frontend: Next.js 15 + React 19 + Tailwind CSS 4 + shadcn/ui components
- Backend: Express.js + Node.js 20 with structured pino logging, Zod validation on all routes
- LLM: pennyllm router with multi-provider fallback (Google > Groq > Cerebras), Vercel AI SDK, Zod-validated structured output
- Database: PostgreSQL + Prisma with RefreshToken model, CreditBalance optimistic locking, IdempotencyKey store
- Auth: Per-type JWT secrets (access/refresh/email), DB-backed refresh token rotation with replay detection, CSRF protection
- Security: XSS sanitization on write paths, per-API-key rate limiting with burst detection, disposable email blocking
- Design: Three-tier CSS token system, 12 WCAG AA emotion colors, semantic spacing/typography tokens
- Premium: Locked preview cards, transcript insights, tone analysis, creator CTAs, topic segments

**Known tech debt:**
- NAV-04: Search only on home page, not in persistent navbar
- Sidebar replaced by top navbar (accepted architectural deviation)
- Orphaned directory: .planning/phases/02-shareable-sentiment-foundation/
- pennyllm GitHub install lacks built dist/ — needs npm publish or prepare script for CI/production

**Codebase map:** See `.planning/codebase/` for detailed architecture.

**Future roadmap:**
1. **Next milestone:** API key scoping, security headers, duplicate account detection
2. **Future:** Standalone developer APIs, infrastructure optimization

## Constraints

- **Frontend framework**: Next.js 15 + React 19 + Tailwind CSS 4 — established
- **Backend changes**: Minimal — only if new features require different data shapes
- **Design direction**: Bold & data-rich, dark-mode-only
- **Accessibility**: WCAG AA compliance required
- **Solo project**: Cost-conscious

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Rename product (name TBD) | Current "CommentPulse" name is taken | — Pending |
| Dark mode only | Simplifies design system, fits aesthetic | ✓ Good — unified look, no theme switching complexity |
| Top navbar over sidebar | Better fit for data dashboard with dropdown menus | ✓ Good — NAV-04 partial but acceptable |
| shadcn/ui + custom Tailwind hybrid | Best of both: shadcn components + custom tokens | ✓ Good — consistent component library |
| WCAG AA emotion colors | Contrast compliance on dark backgrounds | ✓ Good — all 12 colors verified |
| CSS transitions over animation library | GPU-accelerated, no dependency | ✓ Good — smooth performance |
| Cookie-based auth tokens | Enables SSR auth, httpOnly for security | ✓ Good — seamless server/client auth |
| JWT verification tokens | Reuses existing jsonwebtoken, no extra storage | ✓ Good — simple, stateless |
| Premium API-level gating | No client-side-only gating, backend enforces | ✓ Good — secure access control |
| Optimistic locking for credits | Version field prevents race conditions without DB locks | ✓ Good — atomic deductions, 3 retries |
| Fail-open rate limiting | In-memory store errors don't block requests | ✓ Good — availability over strictness |
| Per-type JWT secrets | Compromising one secret doesn't compromise all token types | ✓ Good — blast radius limited |
| DB-backed refresh tokens | Enables rotation, replay detection, session revocation | ✓ Good — revoked reuse kills all sessions |
| CSRF via csrf-csrf | Double Submit Cookie; skips API key requests | ✓ Good — no CSRF risk for API consumers |
| Zod lenient mode | Strips unknowns, coerces types, generic error messages | ✓ Good — 400s instead of 500s |
| Pino structured logging | JSON in prod, pino-pretty in dev; child loggers per domain | ✓ Good — queryable security events |

---
*Last updated: 2026-03-24 after Phase 16 Pricing Strategy completed — v1.2 Market Research milestone complete*
