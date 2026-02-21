# Roadmap: YouTube Comment Analyzer UI/UX Overhaul

## Overview

This milestone transforms the YouTube Comment Analyzer from a functional but visually inconsistent app into a polished, dark-mode-only data dashboard with persistent navigation, accessible emotion colors, and responsive design. The approach is foundation-first: design tokens and layout shell are built before any page redesign, then pages are rebuilt one-by-one in traffic order (home, video detail, secondary pages, auth), each as a deployable checkpoint that never breaks working features.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Design System Foundation** - Dark-mode token system and WCAG AA emotion color palette (completed 2026-02-21)
- [x] **Phase 2: Layout Shell and Navigation** - Sticky top navbar with dropdown menus, mobile sheet drawer, and user avatar menu (completed 2026-02-21)
- [x] **Phase 3: Home Page and Core UX Patterns** - Redesigned home page with skeleton loading, empty states, and micro-interactions (completed 2026-02-21)
- [x] **Phase 4: Video Detail Page** - Redesigned video detail with emotion charts, comment list, and share functionality (completed 2026-02-21)
- [x] **Phase 5: Explore, Compare, and Blog Pages** - Redesigned secondary pages reusing components from earlier phases (completed 2026-02-21)
- [x] **Phase 6: Auth Pages and Responsive Polish** - Auth page redesign and cross-page responsive verification (completed 2026-02-21)
- [x] **Phase 7: Premium Features and Access Gating** - Advanced analysis sections (transcript insights, tone analysis, creator CTAs) locked behind paid tier (completed 2026-02-21)
- [x] **Phase 8: Auth Flow Polish and Verification Cleanup** - Gap closure: auth redirect fix, Phase 2 verification, ROADMAP cleanup (completed 2026-02-21)

## Phase Details

### Phase 1: Design System Foundation
**Goal**: Every component in the app draws colors, typography, and spacing from a single centralized token system, and all emotion colors pass WCAG AA contrast on dark backgrounds
**Depends on**: Nothing (first phase)
**Requirements**: DS-01, DS-02, DS-03, DS-04, DS-05
**Success Criteria** (what must be TRUE):
  1. All 12 emotion colors pass 4.5:1 contrast ratio against the dark surface color (verifiable with any contrast checker)
  2. Changing a single CSS custom property value updates that color everywhere it appears in the app -- no hardcoded hex values in components
  3. Text at every level (heading, body, caption, label) is visually distinct and readable on the dark background
  4. Spacing between elements is consistent across existing pages (no jarring gaps or cramped sections)
  5. The app renders as dark-mode-only with no flash of light content on any page load
**Plans:** 2/2 plans complete

Plans:
- [x] 01-01-PLAN.md -- CSS token system and dark-mode foundation (globals.css, layout.tsx)
- [x] 01-02-PLAN.md -- Emotion TypeScript system and component cleanup (emotions.ts, 20+ component files)

### Phase 2: Layout Shell and Navigation
**Goal**: Users can navigate the entire app from any page using a persistent top navbar with dropdown menus, mobile sheet drawer, and user account access
**Depends on**: Phase 1
**Requirements**: NAV-01, NAV-02, NAV-03, NAV-04, NAV-05, NAV-06, ANIM-03
**Success Criteria** (what must be TRUE):
  1. User can see the top navbar with brand logo and navigation links on every page without exception
  2. Desktop nav uses dropdown menus (Explore, For Creators) for grouped navigation with active route highlighting
  3. On a phone-sized screen (under 768px), a hamburger menu opens a sheet drawer with categorized navigation sections
  4. User can access their profile, API keys, and logout from the avatar dropdown in the top bar
  5. All pages render under TopNavbar via root layout with no legacy Header/Footer components
**Plans:** 2/2 plans complete

Plans:
- [x] 02-01-PLAN.md -- Initialize shadcn/ui, build TopNavbar with dropdowns, mobile sheet, user menu, wire into root layout
- [x] 02-02-PLAN.md -- Legacy Header/Footer cleanup (superseded — completed as part of Plan 01)

### Phase 3: Home Page and Core UX Patterns
**Goal**: Users land on a redesigned home page that communicates the product's purpose and provides immediate pathways to analyze videos, explore leaderboards, and review recent analyses -- with polished loading and empty states established as reusable patterns
**Depends on**: Phase 2
**Requirements**: HOME-01, HOME-02, HOME-03, HOME-04, UX-01, UX-02, UX-03, ANIM-02, ANIM-04
**Success Criteria** (what must be TRUE):
  1. User can paste a YouTube URL into the home page search hero and initiate analysis
  2. Home page shows a leaderboard preview with top videos by emotion and a recent analyses section
  3. While data is loading, user sees skeleton placeholders that match the shape of the content they replace (not a blank screen or generic spinner)
  4. When there is no data (no search results, no analyzed videos, empty leaderboard), user sees a helpful empty state with guidance on what to do next
  5. Interactive elements (cards, buttons, badges) respond to hover with visible feedback (lift, scale, or highlight)
**Plans:** 2/2 plans complete

Plans:
- [x] 03-01-PLAN.md -- Extract reusable UX patterns (EmptyState, SkeletonTransition, hover CSS) and decompose page.tsx sub-components
- [x] 03-02-PLAN.md -- Redesign home page sections with gradient treatments, skeletons, empty states, and new Features/Recent sections

### Phase 4: Video Detail Page
**Goal**: Users can view a complete emotion analysis of any video with clear visual hierarchy, animated charts, filterable comments, and working share/download -- the most data-rich page in the app rendered beautifully on dark backgrounds
**Depends on**: Phase 3
**Requirements**: VID-01, VID-02, VID-03, VID-04, VID-05, VID-06, ANIM-01
**Success Criteria** (what must be TRUE):
  1. The dominant emotion is the most visually prominent element on the page (identifiable within 5 seconds)
  2. Emotion breakdown charts use the WCAG AA compliant colors from the design system and animate on load (bars grow, segments expand)
  3. User can filter the comment list by tapping an emotion category and see only comments with that emotion
  4. Video metadata (title, thumbnail, channel, view count, publish date) and transcript insights are displayed with the dark-mode styling
  5. Share and download functionality produces correct output (share image renders with updated colors, download works)
**Plans:** 2/2 plans complete

Plans:
- [x] 04-01-PLAN.md -- Restructure page layout with combined hero, extracted sidebar components, enhanced comment experience, and loading skeleton
- [x] 04-02-PLAN.md -- Chart animation polish (CSS transitions + IntersectionObserver), download format dropdown (PNG/PDF/CSV), and visual verification

### Phase 5: Explore, Compare, and Blog Pages
**Goal**: Users can discover top videos by emotion, compare multiple videos side-by-side, and read blog content -- all with consistent dark-mode styling that reuses patterns established in earlier phases
**Depends on**: Phase 4
**Requirements**: EXP-01, EXP-02, EXP-03, EXP-04, CMP-01, CMP-02, CMP-03, BLOG-01, BLOG-02, BLOG-03
**Success Criteria** (what must be TRUE):
  1. User can navigate emotion categories on the explore page via filter tabs and see a ranked leaderboard of videos for the selected emotion
  2. User can compare two or more videos side-by-side with synchronized chart scales so differences are visually meaningful
  3. On mobile, the compare view switches to a tabbed or swipeable layout instead of side-by-side
  4. Blog listing page shows styled blog cards and the blog detail page has readable typography on the dark background
  5. Blog navigation is accessible from the sidebar
**Plans:** 3/3 plans complete

Plans:
- [x] 05-01-PLAN.md -- Explore page redesign with "All" default view, pill bar, and rich video grid
- [x] 05-02-PLAN.md -- Compare page redesign with synced chart scales and mobile tabbed view
- [x] 05-03-PLAN.md -- Blog listing and detail page restyle with dark-mode typography

### Phase 6: Auth Pages and Responsive Polish
**Goal**: Users can log in, sign up, manage their profile, and view API keys on redesigned dark-mode pages, and every page in the app works correctly at mobile, tablet, and desktop breakpoints
**Depends on**: Phase 5
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, RESP-01, RESP-02, RESP-03
**Success Criteria** (what must be TRUE):
  1. Login, signup, profile, and API key pages are styled with dark-mode design tokens and visually consistent with the rest of the app
  2. Every page in the app renders correctly at 360px (mobile), 768px (tablet), and 1366px+ (desktop) without horizontal overflow or broken layouts
  3. Charts and data visualizations adapt for mobile screens (simplified views or horizontal scroll where the full chart does not fit)
  4. All interactive elements (buttons, links, tabs, cards) have touch targets of at least 44x44px on mobile
**Plans:** 3/3 plans complete

Plans:
- [x] 06-01-PLAN.md -- Install shadcn deps (Tabs, Dialog, AlertDialog, Sonner, Label), build /auth page with split-screen layout, tabbed login/signup, on-blur validation, password toggle, conditional TopNavbar
- [x] 06-02-PLAN.md -- Build /profile page with user info display and password change form, /api-keys page with key table, create dialog, and revoke confirmation
- [x] 06-03-PLAN.md -- Cross-page responsive audit and fixes (horizontal scroll for charts/tables, touch targets, overflow fixes), Playwright screenshot tests at 3 breakpoints

### Phase 7: Premium Features and Access Gating
**Goal**: Power users and creators can access advanced analysis features — transcript insights, tone analysis, creator CTAs, references, and topic segments — displayed as locked preview cards on the video detail page that unlock with a paid subscription
**Depends on**: Phase 6
**Requirements**: PREM-01, PREM-02, PREM-03, PREM-04, PREM-05, PREM-06
**Success Criteria** (what must be TRUE):
  1. Free users see locked preview cards for premium sections on the video detail page with a clear upgrade CTA
  2. Paid users see fully unlocked transcript insights (key points, viewer takeaways, references) on the video detail page
  3. Tone analysis section shows overall tone and tone segments over time for paid users
  4. Creator CTAs section surfaces calls-to-action extracted from the transcript for paid users
  5. Topic segments / auto-chapters section shows logical video sections with timestamps for paid users
  6. Access control correctly gates premium content — no data leaks to free users via API
**Plans:** 2/2 plans complete

Plans:
- [x] 07-01-PLAN.md -- Backend premium gating: User plan field, requirePremium middleware, conditional transcript-insights API response (teaser vs full)
- [x] 07-02-PLAN.md -- Frontend premium UI: LockedPreviewCard, TranscriptKeyPoints, ToneAnalysis, CreatorCTAs, TopicSegments components, video detail page integration with SSR auth

### Phase 8: Auth Flow Polish and Verification Cleanup
**Goal**: Close audit gaps — login/signup redirects users after success, Phase 2 navigation has formal verification, and ROADMAP/planning artifacts are clean
**Depends on**: Phase 6
**Requirements**: (none — gap closure phase addressing integration/flow/verification gaps)
**Gap Closure:** Closes gaps from v1.0 milestone audit
**Success Criteria** (what must be TRUE):
  1. After successful login, user is redirected to home page (not stuck on /auth)
  2. After successful signup, user is switched to login tab or redirected appropriately
  3. Phase 2 (Layout Shell and Navigation) has a VERIFICATION.md confirming NAV-01–06 and ANIM-03
  4. ROADMAP progress table accurately reflects all phase completion states
**Plans:** 4 plans

Plans:
- [x] 08-01-PLAN.md -- Backend auth hardening (rate limiting, access token cookies, email verification)
- [x] 08-02-PLAN.md -- Frontend auth flow polish (returnTo redirect, controlled tabs, password strength, rate limit UI)
- [x] 08-03-PLAN.md -- Auth context, nav auth state, and silent token refresh
- [x] 08-04-PLAN.md -- Phase 2 VERIFICATION.md and ROADMAP progress cleanup

## Progress

**Execution Order:**
Phases execute in numeric order: 1 --> 2 --> 3 --> 4 --> 5 --> 6 --> 7 --> 8

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Design System Foundation | 2/2 | Complete    | 2026-02-21 |
| 2. Layout Shell and Navigation | 2/2 | Complete    | 2026-02-21 |
| 3. Home Page and Core UX Patterns | 2/2 | Complete    | 2026-02-21 |
| 4. Video Detail Page | 2/2 | Complete    | 2026-02-21 |
| 5. Explore, Compare, and Blog Pages | 3/3 | Complete    | 2026-02-21 |
| 6. Auth Pages and Responsive Polish | 3/3 | Complete    | 2026-02-21 |
| 7. Premium Features and Access Gating | 2/2 | Complete    | 2026-02-21 |
| 8. Auth Flow Polish and Verification Cleanup | 4/4 | Complete | 2026-02-21 |
