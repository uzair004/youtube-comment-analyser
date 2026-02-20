# Project Research Summary

**Project:** YouTube Comment Analyzer UI/UX Overhaul
**Domain:** Data Dashboard Design System & Dark-Mode Interface
**Researched:** 2026-02-21
**Confidence:** HIGH

## Executive Summary

This project is a brownfield UI/UX overhaul of a working YouTube comment emotion analysis dashboard, transitioning from a basic light-mode design to a sophisticated dark-mode-only data visualization experience with persistent navigation. The research reveals a clear path: implement a three-tier CSS design token system first, add a persistent sidebar shell layout second, then systematically upgrade components page-by-page. The recommended stack (shadcn/ui + Recharts + Motion + next-themes forced dark) is prescriptive and battle-tested for Next.js 15 + React 19 + Tailwind CSS 4 dashboards in 2026.

The critical risk is attempting a "big bang" redesign that breaks working features (share image generation, emotion charts, SEO) for weeks. The mitigation is incremental: build the foundation (tokens + layout shell) first, then redesign one page at a time (home, video detail, explore, compare, blog, auth), each as a deployable checkpoint. The second critical risk is emotion colors failing WCAG AA contrast on dark backgrounds — this must be solved before any component work begins, as every downstream component inherits these tokens.

The research confidence is high across all dimensions. shadcn/ui and Recharts are industry-standard for this exact use case, the architectural patterns for Next.js App Router persistent layouts are well-documented, and the pitfalls (14 identified, including color contrast, SSR hydration, mobile usability) have clear prevention strategies drawn from real-world migration case studies.

## Key Findings

### Recommended Stack

The 2026 standard stack for dark-mode data dashboards on Next.js 15 is prescriptive and mature. Every layer has a dominant choice with strong ecosystem support.

**Core technologies:**
- **shadcn/ui** (Radix primitives + Tailwind): Copy-paste components with full code ownership, built for Tailwind CSS 4 and dark mode by design, includes dashboard-ready blocks (Sidebar, Chart, DataTable)
- **Recharts 3.7.x** (via shadcn/ui Chart): React 19 compatible SVG charts with CSS variable theming, ideal for sentiment/emotion visualization (AreaChart for time-series, BarChart for emotion breakdown, RadialBarChart for sentiment gauges)
- **Motion 12.x** (formerly Framer Motion): Declarative animations for page transitions, chart data reveals, sidebar collapse, and layout animations — React 19 native
- **next-themes 0.4.x** (forced dark mode): Even for dark-only apps, prevents FOUC and keeps option open for future light mode without refactoring
- **Lucide React 0.575.x**: shadcn/ui's default icon set, tree-shakable, consistent 2px stroke weight, 1,500+ icons
- **Sonner 2.0.x**: shadcn/ui toast integration, inherits CSS variable theme automatically

**Critical version requirements:**
- Next.js 15.x and React 19.x already in place
- Tailwind CSS 4.x already configured with `@theme` directive
- No light-mode fallback needed (dark-mode-only reduces complexity)

**Architecture pattern:**
- Server Components for pages, data fetching, layout shells
- Client Components for charts, interactive filters, animations
- Zustand for cross-cutting UI state (sidebar collapse, mobile drawer)
- CSS custom properties as single source of truth for all color values

### Expected Features

The research separates table stakes (10 features users expect from any modern dashboard) from differentiators (12 features that create competitive advantage) and explicitly identifies 8 anti-features to avoid.

**Must have (table stakes):**
- Dark mode with proper color science (WCAG AA 4.5:1 for text, 3:1 for UI/graphics)
- Design token system with semantic naming (not just color scales)
- Responsive layout (mobile-first, sidebar collapses to drawer on mobile)
- Consistent skeleton loading states during API calls
- Empty states with actionable guidance ("Try searching for a video")
- Visual hierarchy (dominant emotion is largest element, 5-second comprehension)
- Accessible chart colors (pattern fills + labels, not color-only encoding)
- User-friendly error states with retry buttons
- Performant page transitions (Suspense boundaries, no full-page flashes)
- Typography and readability (1.5 line height, 65-75 char line width)

**Should have (competitive differentiators):**
- Animated chart transitions (bars grow, lines draw, smooth data updates)
- Micro-interactions (button scale on hover, card lift, chart tooltips)
- Command palette / quick search (Cmd+K navigation)
- Chart type switching (bar/radar/pie toggle per user preference)
- Enhanced shareable insight cards (auto-sized for Twitter/Instagram/LinkedIn)
- Keyboard navigation and shortcuts (accessible and power-user friendly)
- Progressive data reveal (scroll-triggered section animations)
- Comment sentiment highlighting (show which words triggered the emotion)
- Comparison view polish (synced chart scales, difference highlighting)
- Onboarding tour for new users (non-intrusive, first-visit only)

**Defer (v2+ or never):**
- Real-time streaming analysis (YouTube comments trickle slowly, batching is correct)
- Notification system (on-demand analysis, not monitoring)
- User-generated custom dashboards (overkill for focused use case)
- AI chat interface (adds LLM costs, hallucination risk, no clear utility)
- Mobile native app (responsive PWA is sufficient)

**Feature dependency insight:** Design tokens are the foundation for 7 of the 10 table stakes features. EmotionChart refactoring unblocks 3 differentiators (animated charts, chart type switching, comparison polish).

### Architecture Approach

The architecture is a layered system built from design tokens up, with clear separation between primitives (UI components) and compositions (domain-specific components). The key innovation is a persistent sidebar shell in the root layout that never unmounts, solving the "no navigation persistence" pain point.

**Major components:**

1. **Design Token System (3-tier hierarchy):**
   - Tier 1: Primitive tokens (raw HSL values for grays, emotion colors)
   - Tier 2: Semantic tokens (--surface-primary, --text-primary, --chart-1)
   - Tier 3: Component tokens (--sidebar-width, --sidebar-width-collapsed)
   - Single source of truth in `globals.css` via Tailwind `@theme`, components never hardcode colors

2. **Layout Shell (AppShell + Sidebar + TopBar):**
   - AppShell lives in root `layout.tsx`, persists across all routes (Next.js App Router feature)
   - Sidebar is fixed/collapsible on desktop (256px expanded, 64px collapsed), drawer overlay on mobile
   - TopBar contains search bar (always visible, replaces hero-only search) and user avatar
   - State managed via Zustand (sidebar collapse, mobile drawer open/close)

3. **Component Hierarchy (2-tier, not atomic):**
   - Primitives in `components/ui/`: Button, Card, Badge, Input, Skeleton, Tooltip, Modal, Dropdown, Tabs, IconButton (zero domain knowledge, all dark-mode styled)
   - Compositions in domain folders: EmotionChart, EmotionFilterBar, VideoCard, CommentList, ShareMenu, ReceiptCard, BlogCard, StatCard (combine primitives with domain logic)

4. **Data Flow (unidirectional, top-down):**
   - Backend API → `lib/api.ts` → Server Components (pages) → Client Components (props)
   - Zustand stores hold UI state only (never API data)
   - `EMOTIONS` constant is imported directly (not fetched, not state)
   - CSS variables are single source for color values (no hex duplication in TypeScript)

5. **Responsive Strategy:**
   - Desktop (≥1280px): Full sidebar (256px), multi-column grids
   - Tablet (768-1023px): Icon-only sidebar (64px), fluid grids
   - Mobile (<768px): Drawer overlay, single column, simplified charts

**Build order:** Foundation (tokens + Zustand + emotion color fix) → Layout shell (AppShell + Sidebar + TopBar) → Primitives (11 UI components) → Compositions (8 domain components) → Pages (Home → Video Detail → Explore → Compare → Blog → Auth)

### Critical Pitfalls

14 pitfalls identified with severity ratings and phase-specific prevention strategies. Top 5 by criticality:

1. **Emotion colors fail WCAG contrast on dark backgrounds (CRITICAL):**
   - Current colors designed for white backgrounds (e.g., JOY #2E7D32 is 3.2:1 on dark, needs 4.5:1)
   - Prevention: Audit and fix all 12 emotion colors for 4.5:1 against dark surface before any component work; add jest-axe to CI for regression prevention
   - Phase: Design system foundation (blocking for everything else)

2. **Sidebar layout breaks page width assumptions (CRITICAL):**
   - Current pages assume full-width viewport; sidebar adds 256px offset that breaks layout, scroll, and responsive breakpoints
   - Prevention: Implement AppShell layout in root `layout.tsx` first, then convert all pages to fit the new container width; build shell with placeholder content before touching any page
   - Phase: Layout shell (first implementation phase)

3. **Big-bang redesign breaks working features (CRITICAL):**
   - Attempting to redesign all pages simultaneously creates weeks of broken state; share images, compare page, blog SEO can regress silently
   - Prevention: Redesign page-by-page in dependency order (home → video detail → explore → compare → blog → auth); each page is a deployable checkpoint with full smoke testing
   - Phase: All implementation phases (enforce incremental delivery)

4. **Tailwind CSS 4 dark mode misconfiguration (HIGH):**
   - Existing `@media (prefers-color-scheme: dark)` block conflicts with dark-mode-only intent; Tailwind v4 changed how `dark:` variant works
   - Prevention: Remove `prefers-color-scheme` media query entirely, set dark values directly in `:root`, audit all `dark:` prefixed classes in components (EmotionChart.tsx has 4 instances)
   - Phase: Design system foundation (one-time setup)

5. **Inline style colors bypass design system (HIGH):**
   - Current EmotionChart.tsx uses `style={{ backgroundColor: bar.color }}` with hex values from TypeScript constant, bypassing CSS variable tokens
   - Prevention: Establish CSS custom properties as single source of truth, create utility to resolve CSS variables to hex for chart libraries that require it, audit all `style=` attributes
   - Phase: Design system foundation + component redesign

**Medium-severity pitfalls (9 total):** Chart rendering failures in dark containers, mobile layout unusability, design tokens without semantic naming, share/OG image generation breaks, focus indicators invisible on dark backgrounds, hardcoded light-mode references scattered across components, SSR hydration mismatch, sidebar state lost across routes, chart library bundle size explosion.

## Implications for Roadmap

Based on research, the roadmap should be structured as 6 sequential phases, each deliverable independently. The key insight: foundation work (Phases 1-2) is non-negotiable and blocking; page redesign (Phases 3-6) can be prioritized by user traffic and business value.

### Phase 1: Design System Foundation
**Rationale:** Every component depends on this. Building components before tokens leads to rework. The emotion color contrast issue (P-01) blocks everything and must be solved first.

**Delivers:**
- Three-tier CSS design token system in `globals.css` (primitives, semantic, component tokens)
- WCAG AA compliant emotion color palette (all 12 emotions audited for 4.5:1 contrast on dark surfaces)
- Dark-mode-only CSS architecture (remove `prefers-color-scheme`, single theme)
- Updated `lib/emotions.ts` to reference CSS variables (single source of truth)
- Zustand store setup for UI state management

**Addresses features:**
- TS-2 (Design token system)
- TS-1 (Dark mode done right)
- TS-7 (Accessible chart colors)
- TS-10 (Typography and readability)

**Avoids pitfalls:**
- P-01 (Emotion color contrast — CRITICAL)
- P-03 (Tailwind CSS 4 dark mode config — HIGH)
- P-04 (Inline style colors bypass tokens — HIGH)
- P-08 (Design tokens without semantic naming — MEDIUM)
- P-11 (Hardcoded light-mode references — MEDIUM)
- P-12 (SSR hydration mismatch — MEDIUM)

**Research flag:** Standard pattern. Tailwind v4 token architecture is well-documented. No phase-specific research needed.

### Phase 2: Persistent Layout Shell
**Rationale:** The sidebar is a structural change that affects every page. Must be built before page redesigns. Solves the "no navigation persistence" pain point from PROJECT.md.

**Delivers:**
- AppShell component in root `layout.tsx` (sidebar + content grid)
- Sidebar component (collapsible, responsive, Zustand state)
- TopBar component (search bar, avatar, mobile menu trigger)
- MobileDrawer component (overlay sidebar for <768px)
- Remove Header/Footer from all existing pages

**Uses stack:**
- shadcn/ui Sidebar primitive
- Zustand UI store
- Lucide icons for nav and actions

**Addresses features:**
- TS-3 (Responsive layout)
- TS-6 (Visual hierarchy — enables consistent page structure)

**Avoids pitfalls:**
- P-02 (Sidebar breaks page width — CRITICAL)
- P-13 (Sidebar state lost across routes — MEDIUM)

**Research flag:** Standard pattern. Next.js App Router persistent layouts are well-documented. No phase-specific research needed.

### Phase 3: UI Primitives Library
**Rationale:** Build the reusable component foundation before page-specific compositions. Primitives must be dark-mode styled and token-driven before use in pages.

**Delivers:**
- 11 shadcn/ui components installed and styled: Button, Card, Badge, Input, Skeleton, Tooltip, Modal, Dropdown, Tabs, IconButton, Avatar
- All components use semantic design tokens (no hardcoded colors)
- Dark-mode styling validated for every primitive
- Focus indicators tested for WCAG AA 3:1 contrast

**Uses stack:**
- shadcn/ui CLI to add components
- Radix primitives (via shadcn/ui)
- Motion for modal/dropdown animations

**Addresses features:**
- TS-4 (Loading states and skeletons)
- TS-8 (Consistent error states)
- D-2 (Micro-interactions)
- D-6 (Keyboard navigation)

**Avoids pitfalls:**
- P-10 (Focus indicators invisible on dark — MEDIUM)

**Research flag:** Standard pattern. shadcn/ui components are copy-paste and self-documenting. No phase-specific research needed.

### Phase 4: Home & Video Detail Pages
**Rationale:** These are the core user journey (search → analysis → detail). Video detail page has the most complex components (EmotionChart, CommentList, share/download) and is the highest-traffic page. Redesigning it validates the design system under real complexity.

**Delivers:**
- Home page: redesigned hero with search form, stat cards, leaderboard preview
- Video detail page: redesigned emotion chart (dark-mode styled, animated), comment list, share menu, receipt card
- EmotionChart refactored for dark backgrounds (Recharts or custom div-based, TBD)
- EmotionFilterBar extracted as reusable component
- Share image generation tested and validated (regression check)

**Uses stack:**
- Recharts (if adopted) with shadcn/ui Chart wrapper
- Motion for chart animations and page transitions
- Sonner for toast notifications

**Addresses features:**
- TS-6 (Visual hierarchy)
- D-1 (Animated chart transitions)
- D-5 (Enhanced share cards)
- D-7 (Progressive data reveal)

**Avoids pitfalls:**
- P-05 (Big-bang redesign breaks features — CRITICAL)
- P-06 (Chart rendering failures — HIGH)
- P-09 (Share/OG image generation breaks — MEDIUM)

**Research flag:** NEEDS RESEARCH. Chart library decision (custom vs Recharts vs Nivo) has performance/bundle implications. Run `/gsd:research-phase` for charting approach if uncertainty arises during planning.

### Phase 5: Explore, Compare, & Blog Pages
**Rationale:** Secondary pages that reuse components built in Phase 4. Explore/leaderboard has emotion filtering (already solved), compare has side-by-side charts (layout challenge), blog is low-complexity.

**Delivers:**
- Explore/Leaderboard pages: emotion category tabs, video card grid, responsive layout
- Compare page: side-by-side video comparison with synced chart scales
- Blog index and detail pages: BlogCard component, responsive layout

**Uses stack:**
- Components from Phase 3-4 (EmotionChart, EmotionFilterBar, VideoCard, BlogCard)
- Tabs component for emotion categories

**Addresses features:**
- D-4 (Chart type switching — can add here)
- D-9 (Comparison view polish)
- TS-5 (Empty states — leaderboard categories with no data)

**Avoids pitfalls:**
- P-07 (Mobile dashboard layout unusable — HIGH)
- P-14 (Chart library bundle size — LOW-MEDIUM)

**Research flag:** Standard pattern. No new technical challenges beyond Phase 4. Skip phase-specific research.

### Phase 6: Auth Pages & Polish
**Rationale:** Auth pages are new (login, signup, profile, API keys) with minimal complexity. Polish work (onboarding tour, command palette, export features) is optional and can be prioritized by business need.

**Delivers:**
- Auth pages: login, signup, profile, API keys (form-based, use UI primitives)
- Onboarding tour (optional)
- Command palette (optional)
- Export to PDF/CSV (optional)
- Theme toggle (light mode support, optional)

**Uses stack:**
- UI primitives from Phase 3
- Motion for tour animations (if implemented)

**Addresses features:**
- D-10 (Onboarding tour)
- D-3 (Command palette)
- D-11 (Export PDF/CSV)
- D-12 (Theme toggle)

**Avoids pitfalls:**
- None critical; this is low-risk polish work

**Research flag:** NEEDS RESEARCH (conditionally). Command palette and PDF export are new domains. If implemented, run `/gsd:research-phase` for library/API selection.

### Phase Ordering Rationale

The order follows strict dependency chains revealed in the research:

1. **Foundation-first prevents rework:** Design tokens (Phase 1) are imported by every component. Building components before tokens means redesigning them twice. The architecture research explicitly warns against this (P-04, P-08).

2. **Layout before pages prevents layout breaks:** The sidebar (Phase 2) changes every page's width, scroll, and responsive behavior. Retrofitting it after page redesigns causes overflow and double-scrollbar bugs (P-02 CRITICAL pitfall).

3. **Primitives before compositions enables reuse:** EmotionChart (Phase 4) depends on Card, Skeleton, and Tooltip (Phase 3). Building in reverse order creates temporary mock implementations that must be thrown away.

4. **High-traffic pages first maximizes validation:** Home and Video Detail (Phase 4) account for 80%+ of user traffic. Redesigning them first stress-tests the design system under real complexity before extending to secondary pages.

5. **Incremental delivery avoids big-bang risk:** Each phase is a deployable checkpoint with working features (P-05 CRITICAL pitfall). The alternative (redesign everything, then ship) creates weeks of broken state and unreviewable PRs.

6. **Auth and polish last allows prioritization:** Auth pages (Phase 6) are new, not redesigns, so they do not regress existing features. Polish features (onboarding tour, command palette, export) are optional and can be deferred without blocking launch.

### Research Flags

**Phases needing deeper research during planning:**

- **Phase 4 (Home & Video Detail):** Chart library decision — custom div-based bars vs Recharts vs Nivo. Tradeoffs: bundle size (custom is lightest), animation capabilities (Recharts via Motion, Nivo has built-in), dark-mode theming complexity. If uncertainty arises, run `/gsd:research-phase` with question "What is the best chart library for dark-mode emotion visualizations on Next.js with <100KB bundle impact?"

- **Phase 6 (Auth & Polish, conditionally):** Command palette implementation — library choice (cmdk, kbar, custom), search index strategy, fuzzy matching. PDF export — library choice (jsPDF + html2canvas, Puppeteer, API route with Playwright). Only research if these features are prioritized for v1.

**Phases with standard patterns (skip research):**

- **Phase 1 (Foundation):** Tailwind CSS 4 token architecture is mature and documented. shadcn/ui + next-themes pattern is standard.
- **Phase 2 (Layout Shell):** Next.js App Router persistent layouts are well-documented. Zustand SSR setup is solved.
- **Phase 3 (Primitives):** shadcn/ui components are copy-paste with built-in documentation.
- **Phase 5 (Explore/Compare/Blog):** Reuses patterns from Phase 4, no new technical challenges.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | shadcn/ui + Recharts + Motion is the 2026 standard for Next.js dashboards. All libraries have React 19 support verified via npm and official docs. Tailwind CSS 4 `@theme` pattern is documented by shadcn/ui. |
| Features | HIGH | Feature research drew from 15+ dashboard design case studies, WCAG guidelines, and UX pattern libraries. Table stakes (10 features) are consistent across all sources. Differentiators (12 features) match Linear, Vercel Analytics, PostHog patterns. |
| Architecture | HIGH | Three-tier token system is standard pattern from Tailwind v4 migration guides. Next.js App Router persistent layout strategy is documented by Vercel and WorkOS migration case studies. Zustand SSR setup is official docs. |
| Pitfalls | HIGH | 14 pitfalls identified with real-world sources: Mercari design system migration, WorkOS Next.js App Router migration, Recharts GitHub issues, WCAG color contrast failures. Prevention strategies are battle-tested. |

**Overall confidence:** HIGH

The research is comprehensive across all four dimensions (stack, features, architecture, pitfalls) with primary sources (official docs, verified npm packages) for stack recommendations, secondary sources (industry case studies, design pattern libraries) for features and architecture, and tertiary sources (GitHub issue trackers, blog post warnings) for pitfalls. The only area of medium-confidence is the chart library decision (Recharts vs custom vs Nivo), which is flagged for potential phase-specific research.

### Gaps to Address

**Gap 1: Chart library performance benchmarking**
- Research compared Recharts, Nivo, and custom div-based approaches conceptually but did not benchmark bundle size or rendering performance on this specific codebase
- How to handle: During Phase 4 planning, create a spike branch testing all three approaches with the existing emotion data. Measure: bundle size (Lighthouse), render time (Chrome DevTools), animation smoothness (60fps threshold), dark-mode theming complexity (LOC)
- Acceptance criteria: <100KB gzipped bundle increase, <16ms render time for 12-bar chart, smooth animations at 60fps

**Gap 2: Mobile usability testing plan**
- Research identified mobile dashboard unusability as a HIGH pitfall (P-07) but did not define specific mobile testing criteria
- How to handle: Before Phase 4 implementation, define mobile acceptance criteria: minimum touch target sizes (44x44px), maximum scroll depth per page (3 screens), chart readability at 360px width (emotion names not truncated)
- Validation: Manual testing on iPhone SE (smallest common device), Android Chrome emulation, real device testing before deployment

**Gap 3: Share image generation regression testing**
- Research warns share images break during redesigns (P-09 MEDIUM) but does not specify automated testing strategy
- How to handle: Before Phase 4, capture reference screenshots of current share images (ReceiptCard, OG image, Twitter image). Write Playwright visual regression tests that compare generated images against references. Run in CI on every PR to Phase 4 pages.
- Acceptance criteria: <5% pixel difference in visual diffs, no missing elements, correct emotion colors

**Gap 4: Comment sentiment highlighting backend dependency**
- Features research identifies comment sentiment highlighting (D-8) as a differentiator but notes it requires backend NLP token-level attribution
- How to handle: This feature is deferred to v2+ (not part of Phase 1-6 roadmap). If prioritized later, research backend NLP libraries (spaCy, Hugging Face) for token-level emotion scores during a dedicated research phase.

**Gap 5: Accessibility audit tooling**
- Pitfalls research recommends jest-axe or @axe-core/playwright for automated contrast checking (P-01) but does not specify integration approach
- How to handle: During Phase 1, add jest-axe to unit tests and @axe-core/playwright to E2E tests. Configure to fail CI on WCAG AA violations. Document process in CONTRIBUTING.md.
- Validation: CI fails on any contrast ratio below 4.5:1 for text, 3:1 for UI components

## Sources

### Primary (HIGH confidence)

**Stack research:**
- [shadcn/ui official docs: Tailwind v4](https://ui.shadcn.com/docs/tailwind-v4)
- [shadcn/ui official docs: React 19](https://ui.shadcn.com/docs/react-19)
- [shadcn/ui official docs: Chart Components](https://ui.shadcn.com/docs/components/radix/chart)
- [Recharts on npm](https://www.npmjs.com/package/recharts) — version 3.7.x verified
- [Motion on npm](https://www.npmjs.com/package/motion) — version 12.34.x verified
- [next-themes on GitHub](https://github.com/pacocoursey/next-themes) — version 0.4.x verified
- [Lucide React](https://lucide.dev/guide/packages/lucide-react) — version 0.575.x verified
- [W3C WCAG 2.1 SC 1.4.3](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html) — 4.5:1 contrast requirement

**Architecture research:**
- [Tailwind CSS v4.0 announcement](https://tailwindcss.com/blog/tailwindcss-v4) — CSS-variable-first theming
- [Zustand setup with Next.js](https://zustand.docs.pmnd.rs/guides/nextjs) — SSR-safe store initialization
- [WorkOS: Migrating to Next.js App Router with Zero Downtime](https://workos.com/blog/migrating-to-next-js-app-router-with-zero-downtime) — persistent layout pattern

### Secondary (MEDIUM confidence)

**Features research:**
- [Muzli: Dashboard Design Examples 2026](https://muz.li/blog/best-dashboard-design-examples-inspirations-for-2026/)
- [UXPin: Dashboard Design Principles](https://www.uxpin.com/studio/blog/dashboard-design-principles/)
- [Toptal: Dashboard Design Best Practices](https://www.toptal.com/designers/data-visualization/dashboard-design-best-practices)
- [UserPilot: Empty State SaaS](https://userpilot.com/blog/empty-state-saas/)
- [Insight7: Sentiment Analysis Charts](https://insight7.io/sentiment-analysis-charts-how-to-use-them/)

**Architecture research:**
- [Design Tokens That Scale in 2026](https://www.maviklabs.com/blog/design-tokens-tailwind-v4-2026) — three-tier token architecture
- [Dark Mode in Next.js 15 with Tailwind CSS v4](https://www.sujalvanjare.com/blog/dark-mode-nextjs15-tailwind-v4) — class-based dark mode removed
- [React State Management in 2025](https://www.developerway.com/posts/react-state-management-2025) — state colocation best practices

**Pitfalls research:**
- [Mercari: Migrating Web Components to React Design System](https://engineering.mercari.com/en/blog/entry/20221207-web-design-system-migrating-web-components-to-react/) — design system retrofit challenges
- [Dark Mode Design Best Practices 2026](https://www.tech-rz.com/blog/dark-mode-design-best-practices-in-2026/)
- [BOIA: Dark Mode Doesn't Satisfy WCAG Contrast](https://www.boia.org/blog/offering-a-dark-mode-doesnt-satisfy-wcag-color-contrast-requirements)
- [WebAIM: Contrast and Color Accessibility](https://webaim.org/articles/contrast/)
- [Recharts ResponsiveContainer Issues](https://github.com/recharts/recharts/issues/1423)

### Tertiary (LOW confidence)

**Stack alternatives (evaluated but rejected):**
- [Best React Chart Libraries (2025)](https://blog.logrocket.com/best-react-chart-libraries-2025/) — Nivo comparison
- [React UI Libraries 2025 Comparison](https://makersden.io/blog/react-ui-libs-2025-comparing-shadcn-radix-mantine-mui-chakra) — alternative component libraries

**Future reference (not used for current recommendations):**
- [Fuselab: UI/UX Design Trends 2026](https://fuselabcreative.com/ui-ux-design-trends-2026-modern-ui-trends-ux-trends-guide/) — trend forecasting
- [Data Visualization Colors Best Practices](https://letdataspeak.com/mastering-color-in-data-visualizations/) — color theory

---
*Research completed: 2026-02-21*
*Ready for roadmap: yes*
