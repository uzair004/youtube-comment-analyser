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

### Active

- [ ] Credit system tamper-proofing and duplicate account prevention
- [ ] API protection with granular rate limits and key scoping
- [ ] OWASP-style security audit (input validation, CSRF, XSS, security headers)

## Current Milestone: v1.1 Security Hardening

**Goal:** Harden the application for public launch — tamper-proof credits, protect the API, and pass an OWASP-style security audit.

**Target features:**
- Credit system integrity: tamper-proof deductions, duplicate account detection, replay attack prevention
- API protection: granular rate limits per tier, API key scoping, request validation, abuse detection
- OWASP hardening: input validation, CSRF protection, XSS prevention, security headers

### Out of Scope

- Standalone developer APIs / marketplace listing — deferred to Milestone 2
- Security hardening and abuse prevention — deferred to Milestone 3
- Infrastructure migration (Supabase/AWS/Lambda) — deferred to Milestone 4
- Product rename decision — still using placeholder "CommentPulse"
- Persistent search input in navbar (search only on home page) — accepted tech debt from v1.0
- Light mode toggle — dark-mode-only by design

## Context

**Shipped v1.0 UI/UX Overhaul.** The app now has a polished dark-mode-only interface with 12,774 LOC TypeScript frontend. 8 phases, 20 plans executed in a single day. All 51 v1 requirements verified.

**Current state:**
- Frontend: Next.js 15 + React 19 + Tailwind CSS 4 + shadcn/ui components
- Backend: Express.js + Node.js 20 with auth rate limiting, email verification, cookie-based tokens
- Database: PostgreSQL + Prisma with premium tier support
- Design: Three-tier CSS token system, 12 WCAG AA emotion colors, semantic spacing/typography tokens
- Auth: JWT + refresh tokens (httpOnly cookies), email verification, AuthProvider context, silent token refresh
- Premium: Locked preview cards, transcript insights, tone analysis, creator CTAs, topic segments

**Known tech debt (from v1.0 audit):**
- NAV-04: Search only on home page, not in persistent navbar
- Sidebar replaced by top navbar (accepted architectural deviation)
- SUMMARY.md frontmatter missing requirements_completed fields
- Orphaned directory: .planning/phases/02-shareable-sentiment-foundation/

**Codebase map:** See `.planning/codebase/` for detailed architecture.

**Future roadmap:**
1. **Milestone 2:** Standalone APIs for developer integration + marketplace
2. **Milestone 3:** Security audit — abuse prevention, credit manipulation
3. **Milestone 4:** Infrastructure optimization — reduce running costs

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

---
*Last updated: 2026-02-22 after v1.1 milestone start*
