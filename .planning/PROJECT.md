# YouTube Comment Analyzer (Name TBD)

## What This Is

A web application that analyzes YouTube video comments using AI-powered sentiment and emotion detection. Users paste a YouTube URL, and the app scrapes comments, classifies each by emotion (joy, anger, sadness, fear, surprise, disgust, love), and presents visual breakdowns with leaderboards, comparisons, and transcript insights. Built for content creators and researchers who want to understand audience sentiment at scale.

## Core Value

Users can instantly understand the emotional landscape of any YouTube video's comments — the one thing that must always work is: paste a URL, get an accurate emotion breakdown.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. Inferred from existing codebase. -->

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

### Active

<!-- Current scope: UI/UX/Branding overhaul milestone -->

- [ ] Full product rebrand with new visual identity (name TBD)
- [ ] Dark-mode-only design with bold, data-rich aesthetic
- [ ] WCAG AA compliant emotion color palette for dark backgrounds
- [ ] Persistent sidebar navigation across all pages
- [ ] Consistent design system (typography, spacing, colors, components)
- [ ] Redesigned home page with search and leaderboard preview
- [ ] Redesigned video detail page with improved data visualization
- [ ] Redesigned explore/leaderboard pages
- [ ] Redesigned compare page
- [ ] Redesigned blog section
- [ ] Redesigned auth pages (login, signup, profile, API keys)
- [ ] Mobile responsive layout across all pages
- [ ] Smooth page transitions and loading states

### Out of Scope

<!-- For this milestone -->

- Standalone developer APIs / marketplace listing — deferred to Milestone 2
- Security hardening and abuse prevention — deferred to Milestone 3
- Infrastructure migration (Supabase/AWS/Lambda) — deferred to Milestone 4
- Product rename decision — will use placeholder during development
- Backend feature additions — only minor API tweaks if new UI needs different data shapes
- New analytics features — this milestone is about presentation, not new capabilities

## Context

**Brownfield project.** The app is fully functional with working comment analysis, auth, credits, leaderboards, and blog. The current UI was built rapidly and borrows visual identity from another product (CommentPulse). It needs a ground-up visual overhaul to be production-ready.

**Current pain points:**
- Emotion colors fail WCAG contrast ratios, especially on light/dark mixed backgrounds
- No persistent navigation — users get stuck on video detail pages with no way back
- Inconsistent styling across pages (no design system)
- Branding borrows from existing product (CommentPulse)
- Not mobile responsive

**Tech stack:** Next.js 15 + React 19 + Tailwind CSS 4 (frontend), Express.js + Node.js 20 (backend), PostgreSQL + Prisma (database).

**Codebase map:** See `.planning/codebase/` for detailed architecture, structure, conventions, and concerns.

**Future roadmap (post this milestone):**
1. **Milestone 2:** Standalone APIs for developer integration + marketplace (Apify, etc.)
2. **Milestone 3:** Comprehensive security audit — prevent abuse, credit manipulation, unlimited usage tricks
3. **Milestone 4:** Infrastructure optimization — reduce running costs for solo project (Supabase, AWS Lambda, etc.)

## Constraints

- **Frontend framework**: Next.js 15 + React 19 + Tailwind CSS 4 — already established, no migration
- **Backend changes**: Minimal — only if new UI requires different data shapes from API
- **Design direction**: Bold & data-rich, dark-mode-only, similar to Mixpanel/Amplitude aesthetic
- **Accessibility**: WCAG AA compliance required for all text and interactive elements
- **Solo project**: Cost-conscious, no paid design tools or services assumed

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Rename product (name TBD) | Current "CommentPulse" name is taken by another service | — Pending |
| Dark mode only | Simplifies design system, fits bold data-rich aesthetic | — Pending |
| Persistent sidebar navigation | Users need always-available navigation, especially from detail pages | — Pending |
| Design system approach: best fit for codebase | Let implementation decide (shadcn/ui, custom Tailwind, or hybrid) | — Pending |
| Redesign emotion color palette | Current colors fail contrast ratios on dark backgrounds | — Pending |

---
*Last updated: 2026-02-21 after initialization*
