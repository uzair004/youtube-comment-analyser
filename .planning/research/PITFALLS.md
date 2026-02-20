# Pitfalls: UI/UX Overhaul to Dark-Mode Data Dashboard

**Research Date:** 2026-02-21
**Milestone:** UI/UX/Branding Overhaul
**Dimensions:** Full UI overhaul on brownfield app, dark-mode-only interfaces, WCAG AA on dark backgrounds, retrofitting a design system, data dashboard charts, mobile responsive analytics

---

## P-01: Emotion Colors Fail Contrast on Dark Backgrounds (Carried Forward)

**Domain:** WCAG AA accessibility / dark-mode-only color palette
**Severity:** Critical

**The Pitfall:** The current emotion color palette (defined in `frontend/src/lib/emotions.ts` and `frontend/src/app/globals.css`) was designed for light backgrounds. The `textColor` values (e.g., JOY `#2E7D32`, LOVE `#AD1457`, FEAR `#6A1B9A`) claim WCAG AA compliance but were tuned for white backgrounds, not dark surfaces like `#0a0a0a` or `#171717`. Simply inverting to use `bgDark` values as text on dark backgrounds does not guarantee 4.5:1 contrast. Additionally, the FUNNY emotion uses `#FDD835` / `#FFEB3B` (yellow) which is notoriously difficult to make accessible on any background, and EDUCATIONAL uses `#607D8B` (muted blue-gray) which will vanish against dark surfaces.

**Warning Signs:**
- Emotion badges or chart labels appear "washed out" or unreadable on dark cards
- Automated contrast checkers (axe, Lighthouse) flag emotion-colored text
- The FUNNY yellow and SPAM gray emotions are indistinguishable from each other or the background
- Users squint at small percentage labels on the EmotionChart bar overlays

**Prevention Strategy:**
1. Before any component work, create a new dark-surface-only emotion color palette. For each of the 12 emotions, pick a color that achieves 4.5:1 against `#121212` (dark surface) and 3:1 against `#1E1E1E` (card surface). Use WebAIM Contrast Checker to validate every pairing.
2. Replace the dual `bgLight`/`bgDark` approach with a single dark-only token set. Remove light-mode colors entirely since this is dark-mode-only.
3. Test the full palette against deuteranopia, protanopia, and tritanopia simulations. Ensure no two adjacent emotions in charts rely solely on red/green differentiation. Add secondary visual cues (patterns, labels, shapes) to chart segments.
4. Add automated contrast regression: integrate `jest-axe` or `@axe-core/playwright` to CI to catch future contrast violations.

**Phase:** Design system foundation phase (before any component redesign). Every downstream component inherits these tokens.

---

## P-02: "Just Reskin It" -- Underestimating Structural Layout Changes

**Domain:** Full UI overhaul on brownfield app
**Severity:** Critical

**The Pitfall:** The overhaul requires adding a persistent sidebar navigation, which fundamentally changes the page layout model. The current app has a top Header + Footer with full-width content (`frontend/src/app/layout.tsx` has a simple `<body>` wrapper with no sidebar). Every page (`page.tsx`, `VideoPageClient.tsx`, `EmotionLeaderboardClient.tsx`, `BlogIndexClient.tsx`, the compare page) assumes a full-width viewport. Adding a sidebar means every page's width assumptions, padding, breakpoints, and scroll behavior must change simultaneously. Teams commonly underestimate this and try to "just add a sidebar" which causes layout overflow, double scrollbars, and broken responsive behavior.

**Warning Signs:**
- Content overflows horizontally when sidebar is open on desktop
- Pages have inconsistent left margins (some account for sidebar, some do not)
- Mobile view shows sidebar and content simultaneously, creating a squished layout
- Scroll position jumps when navigating between pages because some pages have the sidebar and some do not

**Prevention Strategy:**
1. Implement the sidebar + main content shell layout in `layout.tsx` first, before touching any page content. Use a flex or grid container: `sidebar (fixed/collapsible) + main (scrollable content area)`.
2. Convert all pages to use a shared `<PageShell>` or `<DashboardLayout>` wrapper that handles sidebar offset, scroll containment, and responsive collapse.
3. On mobile, use an off-canvas drawer pattern (sidebar hidden by default, triggered by hamburger). Do not try to show a mini-sidebar on small screens -- it wastes too much horizontal space for a data dashboard.
4. Build and validate the layout shell with placeholder content on every route before redesigning individual pages.

**Phase:** First implementation phase (layout shell). Must be completed before any page-level redesign begins.

---

## P-03: Tailwind CSS 4 `@theme` Dark Mode Misconfiguration

**Domain:** Design system retrofit / Tailwind CSS 4 migration
**Severity:** High

**The Pitfall:** The codebase already uses Tailwind CSS 4's `@theme` directive in `globals.css` for brand and emotion colors, plus `:root` / `@media (prefers-color-scheme: dark)` for semantic tokens. Switching to dark-mode-only creates a conflict: the existing `@media (prefers-color-scheme: dark)` block means colors depend on the user's OS setting, but the app should always be dark. Developers commonly make the mistake of leaving `prefers-color-scheme` media queries in place and then wondering why the app looks wrong in light-mode OS settings. Additionally, Tailwind v4 changed how `dark:` variant works -- it no longer uses a `.dark` class by default but relies on `prefers-color-scheme`, and the override mechanism differs from v3.

**Warning Signs:**
- App appears in light mode when user's OS is set to light mode
- `dark:` prefixed Tailwind classes stop working or behave inconsistently
- CSS variables resolve to light-mode values in certain OS/browser combinations
- Existing `dark:text-gray-300` and `dark:bg-gray-800` classes in components (like in `EmotionChart.tsx`) behave differently after the switch

**Prevention Strategy:**
1. Remove the `@media (prefers-color-scheme: dark)` block entirely. Set dark-only values directly in `:root`.
2. In Tailwind v4, configure dark mode to use a selector strategy if needed: `@variant dark (&:where(.dark, .dark *))` in CSS, or simply remove all `dark:` prefixed classes since there is only one mode.
3. Audit every component that uses `dark:` prefix classes. The codebase has them in `EmotionChart.tsx` (`dark:text-gray-300`, `dark:bg-gray-800`, `dark:text-gray-400`, `dark:text-blue-400`). These become unnecessary -- replace with the single-mode value.
4. Define all semantic tokens (background, foreground, card, muted, border) as dark-mode values only. No conditional logic.

**Phase:** Design system foundation phase, immediately after color palette definition.

---

## P-04: Inline Style Colors Bypass the Design System

**Domain:** Retrofitting design system onto existing codebase
**Severity:** High

**The Pitfall:** The current codebase uses `style={{ backgroundColor: bar.color }}` with dynamic hex values from the `EMOTIONS` object throughout chart components (see `EmotionChart.tsx` lines 164-167, 174-175). These inline styles bypass Tailwind's utility system and any CSS variable-based design tokens. When the design system updates emotion colors, inline styles will not update unless the TypeScript constant is also changed. This creates two sources of truth: CSS custom properties (`--color-emotion-joy`) in `globals.css` and hardcoded hex values in `emotions.ts`. Teams commonly retrofit a design system via CSS variables but forget about inline styles, leading to color mismatches.

**Warning Signs:**
- Chart bars show different colors than badges or text for the same emotion
- Updating a CSS variable changes badge colors but not chart colors (or vice versa)
- Color values are duplicated: once in `globals.css` `@theme` block and again in `emotions.ts`
- Recharts or other chart library components render colors that do not match the rest of the UI

**Prevention Strategy:**
1. Establish a single source of truth: define emotion colors as CSS custom properties in `@theme`, then read them in TypeScript via `getComputedStyle()` or a shared constant that both CSS and TS reference.
2. For chart libraries that require hex values (Recharts does), create a utility that resolves CSS variables to hex at runtime, or maintain a single `EMOTION_COLORS` object in TypeScript that `globals.css` also references (generated or imported).
3. Audit all uses of `getEmotionColor()` and inline `style=` attributes in components. Replace with design token references where possible.
4. For Recharts specifically, use the `var()` function in SVG fill/stroke where supported, or create a hook that resolves CSS variables on mount.

**Phase:** Design system foundation phase (token architecture), with cleanup during component redesign phases.

---

## P-05: Big-Bang Redesign Breaks Working Features

**Domain:** Full UI overhaul on brownfield app
**Severity:** Critical

**The Pitfall:** Attempting to redesign all pages simultaneously (home, video detail, leaderboard, compare, blog, auth) introduces a long period where nothing works. The video detail page has complex interactions (emotion chart animations, comment filtering, share/download functionality with `html-to-image`, receipt card generation). The compare page has multi-video state management. The blog has server-side rendering with slug routing. Rewriting all of these at once means no working app for weeks, regression bugs compound, and the PR becomes unreviewable. WorkOS documented this exact issue when migrating their Next.js app -- doing it page by page caused UX disruptions between old and new pages.

**Warning Signs:**
- A single branch with 50+ changed files and no deployable checkpoint
- Features that worked before (share image download, compare page, blog SEO) break silently
- Manual QA becomes impossible because every page is half-done
- Merge conflicts pile up if any other work happens in parallel

**Prevention Strategy:**
1. Redesign page by page in this order: (a) layout shell + navigation, (b) home page, (c) video detail page, (d) explore/leaderboard, (e) compare, (f) blog, (g) auth pages. Each page is a deployable increment.
2. Use a feature flag or route-level approach: new pages can coexist with old pages during transition. Since this is a solo project, branch-per-page with frequent merges to main works too.
3. After each page redesign, run a manual smoke test: can you paste a URL, get results, view the detail page, share it, compare videos, read the blog? The critical path (URL -> analysis -> detail page) should never be broken.
4. Write the share/download image generation tests before redesigning, so you catch regressions in `ReceiptCard.tsx` and `DownloadButton.tsx` which depend on exact DOM structure.

**Phase:** Applies across all implementation phases. Plan phases as page-by-page increments, not "all components then all pages."

---

## P-06: Chart Library Rendering Failures in Dark Containers

**Domain:** Data dashboard with chart libraries
**Severity:** High

**The Pitfall:** The current `EmotionChart.tsx` is a custom bar chart built with divs and inline styles. If the overhaul moves to a proper chart library (Recharts, Nivo, Chart.js), these libraries have specific dark-mode pitfalls: (a) Recharts' `ResponsiveContainer` fails to render if its parent has no explicit dimensions, which happens often in flex/grid dashboard layouts. (b) Default axis labels, grid lines, and tooltips render in dark-on-dark (black text on dark background) because libraries default to light theme. (c) SVG-based charts do not inherit CSS custom properties the same way HTML elements do -- `fill: var(--color-text)` works in modern browsers but tooltip overlays and legend items may not pick it up. (d) Chart animations cause layout shifts in the sidebar + content layout.

**Warning Signs:**
- Charts render as 0x0 pixels (blank space) in the dashboard
- Axis labels and grid lines are invisible (dark on dark)
- Tooltips appear with white background and white text, or disappear behind other elements
- Charts do not resize when sidebar collapses/expands
- Console warnings: "ResponsiveContainer needs explicit width and height"

**Prevention Strategy:**
1. If adopting Recharts, always wrap charts in a container div with explicit `width: 100%` and `height` set (e.g., `h-[300px]`). Do not rely on flex-grow alone for chart containers.
2. Create a shared chart theme configuration that sets `tick`, `axisLine`, `grid`, `label`, and `tooltip` colors to match the dark design system. Apply this theme to every chart instance.
3. Test chart rendering after sidebar toggle. Use a `ResizeObserver` or listen for sidebar transition-end events to trigger chart reflow.
4. If sticking with custom div-based charts (current approach), ensure the bar colors, background tracks, and text colors all use design tokens, and test at multiple viewport widths.

**Phase:** Component redesign phase (video detail page and explore/leaderboard pages).

---

## P-07: Mobile Dashboard Layout That Is Unusable, Not Just Responsive

**Domain:** Mobile responsive analytics dashboard
**Severity:** High

**The Pitfall:** Making a data dashboard "responsive" by simply stacking desktop columns vertically on mobile creates an unusable experience. A video detail page with emotion chart + comment list + transcript insights + share tools becomes a 10-screen scroll on mobile. Leaderboard pages with 11 emotion categories become an infinite scroll. The compare page (multiple videos side by side) has no sensible mobile layout if you just stack them. Teams commonly add `@media` breakpoints to shrink and stack, but the result is technically responsive and practically useless.

**Warning Signs:**
- Mobile users must scroll 10+ screen heights to reach key content
- Chart bars are too thin to tap or read on mobile (especially with 12 emotions)
- Compare page shows one video at a time with no way to see the comparison
- Sidebar navigation covers the entire mobile screen when opened, with no content visible

**Prevention Strategy:**
1. Design mobile-first for each page with specific content prioritization: on video detail mobile, show the grouped emotion chart (4 groups, not 12 individual), top 3 comments, and a "View All" expansion. Do not show everything by default.
2. For the compare page on mobile, use a tabbed or swipeable card interface (video 1 / video 2) instead of side-by-side columns.
3. For leaderboard/explore on mobile, use horizontal scroll cards or a category picker dropdown instead of 11 visible tabs.
4. Set minimum touch target sizes of 44x44px per WCAG 2.5.5. Test with actual thumb navigation, not just Chrome DevTools device mode.
5. Consider removing or collapsing less-critical sections on mobile (transcript insights, blog sidebar) behind expandable sections.

**Phase:** Each page's redesign phase must include mobile layout design before implementation. Mobile wireframes should be approved before coding.

---

## P-08: Design System Tokens Without Semantic Naming

**Domain:** Retrofitting design system onto existing codebase
**Severity:** Medium

**The Pitfall:** The current `globals.css` has two token layers: Tailwind `@theme` tokens (generic: `--color-primary-500`) and `:root` CSS variables (semi-semantic: `--background`, `--foreground`, `--card`). Components use a mix of both: `Button.tsx` uses `bg-primary-500` (scale-based), while `body` uses `var(--background)` (semantic). When retrofitting a design system, teams commonly create color scales (50-900) without semantic aliases, then every component references a specific shade. Later, when the overall tone needs adjustment (e.g., surface should be slightly lighter), every usage of `gray-900` across dozens of components must be found and updated. The result is a "design system" that is just a shared color palette with no semantic abstraction.

**Warning Signs:**
- Components reference `bg-gray-800` and `bg-gray-900` interchangeably for surfaces
- Changing the card background color requires updating 15+ files
- New team members do not know whether to use `--card` or `bg-gray-800` for card backgrounds
- Visual inconsistency: some cards are slightly different shades because different developers picked different grays

**Prevention Strategy:**
1. Define a complete semantic token set before starting component work: `--surface-primary`, `--surface-secondary`, `--surface-elevated`, `--text-primary`, `--text-secondary`, `--text-muted`, `--border-default`, `--border-subtle`, plus emotion-specific tokens.
2. Map these semantic tokens to the underlying scale values in one place (globals.css). Components only ever use semantic tokens, never raw scale values.
3. Create a Tailwind v4 `@theme` configuration that exposes semantic tokens as utilities: `bg-surface-primary`, `text-content-primary`, etc.
4. Document the token hierarchy: when to use `surface-primary` vs `surface-elevated` vs `surface-secondary`. Include a visual reference in the planning docs.

**Phase:** Design system foundation phase. This is the first technical deliverable, before any component work.

---

## P-09: Share Image / OG Image Generation Breaks After Redesign

**Domain:** Full UI overhaul on brownfield app (regression)
**Severity:** Medium

**The Pitfall:** The app has share image generation (`ReceiptCard.tsx`, `DownloadButton.tsx`, `ShareMenu.tsx`) using `html-to-image` library, plus OG image generation (`opengraph-image.tsx`, `twitter-image.tsx`) for social cards. These features depend on exact DOM structure, specific CSS classes, and hardcoded color values. A UI overhaul that changes component structure, class names, or color tokens will silently break image generation. The generated images may have wrong colors, missing elements, broken layouts, or render as blank. Since these features are not part of the normal browsing flow, they are easily missed in testing.

**Warning Signs:**
- Share images appear blank or have missing elements
- OG images show old branding or wrong colors when shared on social media
- `html-to-image` throws errors about missing DOM nodes
- Share preview on Twitter/LinkedIn shows broken card layout
- Download button generates a PNG but it looks nothing like the on-screen card

**Prevention Strategy:**
1. Before redesigning the video detail page, manually generate a share image and OG image and save them as reference screenshots.
2. After redesigning, verify share image generation works by testing the download flow. Compare against the reference.
3. The OG image route (`opengraph-image.tsx`) uses Next.js image generation which runs on the server -- it will not automatically inherit client-side CSS changes. This must be updated separately with matching dark-mode colors.
4. Consider moving share image styling to inline styles or a dedicated CSS scope that is decoupled from the main app theme, so future style changes do not break it.

**Phase:** Video detail page redesign phase. Test share/download as an explicit acceptance criterion for that phase.

---

## P-10: Focus Indicators and Keyboard Navigation Invisible on Dark Backgrounds

**Domain:** WCAG AA accessibility on dark backgrounds
**Severity:** Medium

**The Pitfall:** The current codebase has a `.focus-ring` class that uses `outline: 2px solid var(--color-primary-500)` (purple `#8B5CF6`) for focus indicators. On a dark background (`#0a0a0a`), this purple outline is visible but may not meet 3:1 contrast against the element's own background if the element is also dark purple. Beyond focus rings, keyboard navigation through the sidebar, emotion tabs, chart interactions, and comment lists needs explicit focus management. Dark dashboards commonly have focus indicators that blend into dark surfaces or colored elements.

**Warning Signs:**
- Tab navigation shows no visible focus indicator on dark cards
- Focus ring blends into emotion-colored elements (e.g., purple focus ring on purple badge)
- Skip-to-content link is missing or invisible
- Sidebar navigation cannot be fully operated via keyboard
- Screen reader announces elements but visual focus indicator is absent

**Prevention Strategy:**
1. Define a high-contrast focus indicator that works universally on dark surfaces: a bright, consistent outline (e.g., white or bright cyan `#67E8F9`) with `outline-offset: 2px` that contrasts against any background.
2. Test focus visibility on every interactive element: sidebar links, search input, emotion filter buttons, chart toggle, share buttons, comment list items, pagination.
3. Add a skip-to-main-content link at the top of the layout, visible on focus, styled for dark background.
4. For the sidebar, implement proper `aria-current`, `aria-expanded`, and `role="navigation"` attributes.

**Phase:** Design system foundation (focus token definition) and then validated during each page redesign phase.

---

## P-11: Hardcoded Light-Mode References Scattered in Components

**Domain:** Dark-mode-only interface / brownfield cleanup
**Severity:** Medium

**The Pitfall:** The codebase has hardcoded light-mode color references throughout components that will not automatically switch when the design system goes dark-only. Examples from the current code: `Button.tsx` uses `hover:bg-primary-50` and `active:bg-primary-100` (light pastel shades that will look wrong on dark), `EmotionChart.tsx` uses `bg-gray-100` for the bar track background, emotion `bgLight` values like `#E8F5E9` exist in the `EMOTIONS` constant. A search for `bg-white`, `text-gray-700`, `border-gray-200`, `bg-gray-100`, and similar light-mode classes across all components will reveal dozens of instances.

**Warning Signs:**
- Random patches of white or light gray appearing in the otherwise dark interface
- Button hover states show jarring light pastel colors on dark surfaces
- Badge backgrounds use `bgLight` values that are nearly white
- Card hover shadows (`rgba(0, 0, 0, 0.1)`) are invisible on dark backgrounds

**Prevention Strategy:**
1. Run a comprehensive audit before starting component work. Search for: `bg-white`, `bg-gray-50`, `bg-gray-100`, `text-gray-700`, `text-gray-800`, `text-gray-900`, `border-gray-200`, `border-gray-300`, `#fff`, `#ffffff`, `rgba(0, 0, 0`, `bgLight`, `-50`, `-100` across all `.tsx`, `.ts`, and `.css` files in `frontend/src/`.
2. Create a find-and-replace map: `bg-gray-100` -> `bg-surface-secondary`, `text-gray-700` -> `text-content-secondary`, etc. Apply systematically per-component.
3. Remove the `bgLight` property from the `EMOTIONS` type and constant entirely -- it has no use in a dark-mode-only app.
4. Add a lint rule or PostCSS plugin that warns on light-mode-only utility classes to prevent regression.

**Phase:** Design system foundation (audit and mapping), then applied during each component redesign phase.

---

## P-12: Server-Side Rendering Hydration Mismatch with Theme

**Domain:** Next.js 15 / React 19 dark-mode-only
**Severity:** Medium

**The Pitfall:** Next.js 15 renders pages on the server where `prefers-color-scheme` is not available and `window` does not exist. If the dark-mode implementation relies on client-side JavaScript to set a `.dark` class or detect system preferences, the server-rendered HTML will be light-themed and then flash to dark on hydration. This causes a visible "flash of unstyled content" (FOUC) or hydration mismatch warnings in React 19. Since this app is dark-mode-only (no toggle), this is actually simpler to solve than dual-theme apps, but teams commonly implement `next-themes` or client-side detection out of habit, introducing unnecessary complexity and FOUC.

**Warning Signs:**
- White flash on initial page load before dark mode kicks in
- React hydration mismatch warnings in the console
- `next-themes` ThemeProvider causing `suppressHydrationWarning` usage
- Different rendering between server and client (SSR HTML has white background)

**Prevention Strategy:**
1. Since this is dark-mode-only, do not use `next-themes` or any client-side theme detection. Hardcode the dark values directly in CSS without media queries or class conditions.
2. Set CSS custom properties to dark values in `:root` unconditionally. No `@media (prefers-color-scheme)`, no `.dark` class.
3. Optionally add `<meta name="color-scheme" content="dark">` in the `<head>` via Next.js metadata to hint browsers about the dark scheme.
4. Test SSR output: run `curl` against the rendered page and verify the HTML has dark background inline, no flash.

**Phase:** Design system foundation phase (CSS architecture). This is a one-time setup decision, not a per-component concern.

---

## P-13: Sidebar Navigation State Management Across Routes

**Domain:** Dashboard navigation / Next.js App Router
**Severity:** Medium

**The Pitfall:** A persistent sidebar in Next.js App Router must maintain its state (open/collapsed, active item, scroll position) across route navigations. Since App Router uses React Server Components by default and the layout re-renders on navigation, sidebar state can be lost if stored in component state without proper persistence. Teams commonly build a sidebar that "resets" to default state (or re-collapses) every time the user navigates to a new page, creating a frustrating experience.

**Warning Signs:**
- Sidebar collapses back to default state when navigating to a new page
- Active sidebar item does not update when navigating via direct URL or back/forward buttons
- Mobile sidebar drawer closes and re-opens with animation on every navigation
- Sidebar scroll position resets to top when navigating between nested pages

**Prevention Strategy:**
1. Place the sidebar in the root `layout.tsx` which persists across navigations in App Router. The sidebar component itself should be a Client Component (`'use client'`), but the layout can be a Server Component that renders it.
2. Use `usePathname()` from `next/navigation` to determine the active route and highlight the correct sidebar item.
3. For collapse state, use a React context or a simple state in the layout. If the user collapses the sidebar, persist that preference to `localStorage` and read it on mount.
4. On mobile, the sidebar should be a drawer that closes after navigation but remembers the user's desktop collapse preference separately.

**Phase:** Layout shell implementation phase (first phase).

---

## P-14: Recharts / Chart Library Bundle Size Explosion

**Domain:** Data dashboard with chart libraries
**Severity:** Low-Medium

**The Pitfall:** Adding a full chart library like Recharts (~500KB uncompressed) or Chart.js to a Next.js app significantly increases the client bundle. If charts are imported at the top level of pages that are Server Components, they will fail (Recharts requires browser APIs). If every page imports the chart library eagerly, the initial load time increases noticeably. The current app uses custom div-based charts in `EmotionChart.tsx` which are lightweight. Switching to a library should be done deliberately, not as a default.

**Warning Signs:**
- First Contentful Paint (FCP) regresses by 500ms+ after adding chart library
- Lighthouse performance score drops below 80
- Chart library imported in Server Components causes build errors
- Users on slow connections see blank chart areas for several seconds

**Prevention Strategy:**
1. Evaluate whether the custom div-based bar chart (current `EmotionChart.tsx`) is sufficient for the redesign. For simple horizontal bars and donut/pie charts, custom implementations may be lighter.
2. If adopting Recharts/Nivo, use `next/dynamic` with `ssr: false` for all chart components. This keeps them out of the server bundle and loads them only when needed.
3. Import only the specific chart types used (e.g., `import { BarChart, Bar, XAxis } from 'recharts'`) rather than the entire library. Check if the library supports tree-shaking.
4. Set a performance budget: page weight should not exceed current levels by more than 100KB compressed. Monitor with Lighthouse CI.

**Phase:** Component redesign phase. Decide chart approach early (design system phase) but implement during page redesign.

---

## Summary Matrix

| ID | Pitfall | Severity | Phase |
|----|---------|----------|-------|
| P-01 | Emotion colors fail contrast on dark backgrounds | Critical | Design system foundation |
| P-02 | Sidebar changes every page's layout assumptions | Critical | Layout shell (first phase) |
| P-03 | Tailwind CSS 4 dark mode misconfiguration | High | Design system foundation |
| P-04 | Inline style colors bypass design system tokens | High | Design system foundation + component redesign |
| P-05 | Big-bang redesign breaks working features | Critical | All phases (plan incremental) |
| P-06 | Chart library rendering failures in dark containers | High | Component redesign (video detail + leaderboard) |
| P-07 | Mobile dashboard layout is unusable, not just responsive | High | Each page redesign phase |
| P-08 | Design tokens without semantic naming | Medium | Design system foundation |
| P-09 | Share/OG image generation breaks after redesign | Medium | Video detail page redesign |
| P-10 | Focus indicators invisible on dark backgrounds | Medium | Design system foundation + each page |
| P-11 | Hardcoded light-mode references scattered in components | Medium | Design system foundation (audit) + each page |
| P-12 | SSR hydration mismatch with theme | Medium | Design system foundation (one-time) |
| P-13 | Sidebar navigation state lost across routes | Medium | Layout shell (first phase) |
| P-14 | Chart library bundle size explosion | Low-Medium | Component redesign phase |

---

## Sources

- [Dark Mode Design Best Practices 2026](https://www.tech-rz.com/blog/dark-mode-design-best-practices-in-2026/)
- [10 Dark Mode UI Best Practices & Principles 2026](https://www.designstudiouiux.com/blog/dark-mode-ui-design-best-practices/)
- [Toptal: Principles of Dark UI Design](https://www.toptal.com/designers/ui/dark-ui-design)
- [DubBot: Dark Mode Best Practices for Accessibility](https://dubbot.com/dubblog/2023/dark-mode-a11y.html)
- [BOIA: Dark Mode Doesn't Satisfy WCAG Contrast](https://www.boia.org/blog/offering-a-dark-mode-doesnt-satisfy-wcag-color-contrast-requirements)
- [WebAIM: Contrast and Color Accessibility](https://webaim.org/articles/contrast/)
- [Color Contrast Accessibility WCAG 2026 Guide](https://www.webability.io/blog/color-contrast-for-accessibility)
- [Mercari: Migrating Web Components to React Design System](https://engineering.mercari.com/en/blog/entry/20221207-web-design-system-migrating-web-components-to-react/)
- [WorkOS: Migrating to Next.js App Router with Zero Downtime](https://workos.com/blog/migrating-to-next-js-app-router-with-zero-downtime)
- [Recharts ResponsiveContainer Issues](https://github.com/recharts/recharts/issues/1423)
- [Tailwind CSS v4: Dark Mode Configuration](https://tailwindcss.com/docs/dark-mode)
- [Tailwind CSS v4: Missing Defaults and Broken Dark Mode](https://github.com/tailwindlabs/tailwindcss/discussions/16517)
- [shadcn/ui: Dark Mode for Next.js](https://ui.shadcn.com/docs/dark-mode/next)
- [Data Visualization Colors Best Practices](https://letdataspeak.com/mastering-color-in-data-visualizations/)
- [InclusiveColors: WCAG Accessible Color Palette Creator](https://www.inclusivecolors.com/)

---

*Research completed: 2026-02-21*
