---
phase: 01-design-system-foundation
plan: 02
subsystem: ui
tags: [tailwind, css-variables, design-tokens, dark-mode, emotion-colors]

# Dependency graph
requires:
  - phase: 01-design-system-foundation/01
    provides: Three-tier CSS design token system in globals.css with emotion color custom properties
provides:
  - Emotion metadata referencing CSS custom properties (single source of truth)
  - All 20+ component/page files using semantic token classes
  - getEmotionColorHex() utility for chart libraries needing computed hex
  - Zero light-mode classes or dark: prefix classes remaining in codebase
affects: [phase-02, phase-03, phase-04, phase-05, phase-06]

# Tech tracking
tech-stack:
  added: []
  patterns: [color-mix-css-function, css-variable-inline-styles, fallback-hex-for-ssr]

key-files:
  created: []
  modified:
    - frontend/src/lib/emotions.ts
    - frontend/src/components/ui/Badge.tsx
    - frontend/src/components/emotion/EmotionChart.tsx
    - frontend/src/components/video/CommentList.tsx
    - frontend/src/components/video/VideoCard.tsx
    - frontend/src/components/ui/Card.tsx
    - frontend/src/components/ui/Input.tsx
    - frontend/src/components/ui/ProgressiveDisclosure.tsx
    - frontend/src/components/share/DownloadButton.tsx
    - frontend/src/components/share/ShareMenu.tsx
    - frontend/src/components/layout/Header.tsx
    - frontend/src/components/layout/EmailCapture.tsx
    - frontend/src/components/blog/BlogCard.tsx
    - frontend/src/app/page.tsx
    - frontend/src/app/video/[id]/page.tsx
    - frontend/src/app/video/[id]/VideoPageClient.tsx
    - frontend/src/app/compare/page.tsx
    - frontend/src/app/explore/page.tsx
    - frontend/src/app/explore/[emotion]/EmotionLeaderboardClient.tsx
    - frontend/src/app/blog/BlogIndexClient.tsx
    - frontend/src/app/blog/[slug]/BlogPostClient.tsx

key-decisions:
  - "Used color-mix(in srgb, color %, transparent) instead of Tailwind opacity modifiers for CSS variable colors in inline styles"
  - "Removed Badge.tsx MutationObserver/matchMedia dark mode detection -- app is dark-mode-only, no runtime detection needed"
  - "Kept bg-white on gradient backgrounds (newsletter signup, receipt card) as intentional design contrast, not light-mode holdovers"
  - "Used FALLBACK_HEX map mirroring globals.css values for server-side rendering where CSS variables are unavailable"

patterns-established:
  - "color-mix pattern: Use color-mix(in srgb, var(--color-emotion-*) N%, transparent) for opacity-modified emotion colors in inline styles"
  - "Semantic class mapping: bg-card for content surfaces, bg-muted for subtle backgrounds, bg-background for page-level containers"
  - "Emotion color access: getEmotionColor() for CSS var references, getEmotionColorHex() only for chart libraries needing hex strings"

requirements-completed: [DS-05]

# Metrics
duration: 45min
completed: 2026-02-21
---

# Phase 1 Plan 2: Token Migration Summary

**Rewired emotions.ts to CSS custom properties and replaced 200+ hardcoded light-mode classes across 21 files with semantic design tokens**

## Performance

- **Duration:** ~45 min
- **Started:** 2026-02-21
- **Completed:** 2026-02-21
- **Tasks:** 2
- **Files modified:** 21

## Accomplishments
- Restructured emotions.ts to reference CSS custom properties as single source of truth for emotion colors, eliminating dual-source divergence risk
- Replaced all hardcoded light-mode Tailwind classes (bg-white, bg-gray-50, text-gray-900, border-gray-200) with semantic token classes across 20 component/page files
- Removed all dark: prefix conditional classes (app is dark-mode-only)
- Added getEmotionColorHex() utility with FALLBACK_HEX map for SSR chart rendering
- Eliminated Badge.tsx dark mode detection complexity (MutationObserver, matchMedia, useState)

## Task Commits

Each task was committed atomically:

1. **Task 1: Restructure lib/emotions.ts to reference CSS custom properties** - `680f5bf` (feat)
2. **Task 2: Replace light-mode classes and inline hex styles across all components and pages** - `723b65b` (feat)

## Files Created/Modified
- `frontend/src/lib/emotions.ts` - Rewritten with cssVar/tailwindBg/tailwindText, FALLBACK_HEX, getEmotionColorHex()
- `frontend/src/components/ui/Badge.tsx` - Removed dark mode detection, uses color-mix() for emotion backgrounds
- `frontend/src/components/ui/Card.tsx` - bg-white dark:bg-card replaced with bg-card
- `frontend/src/components/ui/Input.tsx` - Light-mode input classes replaced with semantic tokens
- `frontend/src/components/ui/ProgressiveDisclosure.tsx` - Text color classes replaced
- `frontend/src/components/video/CommentList.tsx` - Full class rewrite with semantic tokens
- `frontend/src/components/video/VideoCard.tsx` - Full class rewrite with semantic tokens
- `frontend/src/components/share/DownloadButton.tsx` - Inverted color scheme to bg-foreground text-background
- `frontend/src/components/share/ShareMenu.tsx` - Dropdown and button classes replaced
- `frontend/src/components/emotion/EmotionChart.tsx` - Chart styling classes replaced
- `frontend/src/components/layout/Header.tsx` - Full navigation rewrite with semantic tokens
- `frontend/src/components/layout/EmailCapture.tsx` - Non-gradient variant classes replaced
- `frontend/src/components/blog/BlogCard.tsx` - Card and skeleton classes replaced
- `frontend/src/app/page.tsx` - Home page full rewrite with dark-first design tokens
- `frontend/src/app/video/[id]/page.tsx` - Server component class cleanup
- `frontend/src/app/video/[id]/VideoPageClient.tsx` - Tab and emotion display classes replaced
- `frontend/src/app/compare/page.tsx` - Full comparison page class rewrite
- `frontend/src/app/explore/page.tsx` - Explore page with CSS var emotion colors
- `frontend/src/app/explore/[emotion]/EmotionLeaderboardClient.tsx` - Leaderboard with CSS var colors
- `frontend/src/app/blog/BlogIndexClient.tsx` - Blog index class rewrite
- `frontend/src/app/blog/[slug]/BlogPostClient.tsx` - Blog post class rewrite

## Decisions Made
1. **color-mix() over Tailwind opacity modifiers** - Tailwind /20 opacity modifiers don't work on manually defined CSS classes (only on Tailwind-generated utilities). Used `color-mix(in srgb, color N%, transparent)` in inline styles for opacity-modified CSS variable colors.
2. **Removed Badge dark mode detection** - The MutationObserver and matchMedia listeners in Badge.tsx were complex runtime overhead. Since the app is dark-mode-only, these were removed entirely -- no mode to detect.
3. **Intentional bg-white kept on gradients** - `bg-white` and `bg-white/XX` classes on purple gradient backgrounds (newsletter signup, email capture, receipt card) are intentional contrast design, not light-mode holdovers. Left as-is.
4. **hover:bg-gray-100 on gradient button replaced with hover:bg-purple-50** - The EmailCapture gradient variant had a gray hover on a purple background. Changed to purple-50 for color consistency.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Exported normalizeEmotionKey from emotions.ts**
- **Found during:** Task 1
- **Issue:** Badge.tsx initially needed normalizeEmotionKey which was a private function
- **Fix:** Made normalizeEmotionKey an exported function. Subsequently redesigned Badge to not need it directly, but kept the export for API completeness.
- **Files modified:** frontend/src/lib/emotions.ts
- **Verification:** TypeScript compiles, Badge works without direct import
- **Committed in:** 680f5bf (Task 1 commit)

**2. [Rule 1 - Bug] Replaced color-mix patterns for inline hex opacity**
- **Found during:** Task 2
- **Issue:** Several components used `${hexColor}15` or `${hexColor}20` for opacity -- this pattern doesn't work when getEmotionColor() returns CSS var() references instead of hex strings. E.g., `var(--color-emotion-joy)15` is invalid CSS.
- **Fix:** Replaced all inline hex opacity patterns with `color-mix(in srgb, ${color} N%, transparent)` which works with both hex values and CSS var() references.
- **Files modified:** Badge.tsx, VideoPageClient.tsx, EmotionLeaderboardClient.tsx, explore/page.tsx, video/[id]/page.tsx
- **Verification:** Build passes, inline styles correctly produce opacity-modified colors
- **Committed in:** 723b65b (Task 2 commit)

**3. [Rule 1 - Bug] Fixed hover:bg-gray-100 on gradient button**
- **Found during:** Task 2 (verification)
- **Issue:** EmailCapture gradient variant button had `hover:bg-gray-100` which is a gray hover on a purple gradient -- inconsistent with the design
- **Fix:** Changed to `hover:bg-purple-50` for color consistency
- **Files modified:** frontend/src/components/layout/EmailCapture.tsx
- **Verification:** Build passes, hover color matches purple theme
- **Committed in:** 723b65b (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (2 bugs, 1 blocking)
**Impact on plan:** All auto-fixes necessary for correctness. The color-mix() pattern is a significant improvement over the plan's suggested approach. No scope creep.

## Issues Encountered
- Tailwind v4 opacity modifiers (e.g., `bg-emotion-joy/20`) only work on utilities generated by the `@theme` system, not on manually defined `.bg-emotion-*` CSS classes. Resolved by using `color-mix()` CSS function in inline styles instead.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Design token system is fully migrated: CSS custom properties are the single source of truth
- All components use semantic token classes -- ready for Phase 2 page-specific work
- The `color-mix()` pattern is established for any future components needing opacity-modified emotion colors
- ReceiptCard EMOTION_GRADIENTS remain as-is for Phase 4 chart/visualization work

## Self-Check: PASSED

- Commit 680f5bf: FOUND
- Commit 723b65b: FOUND
- frontend/src/lib/emotions.ts: FOUND
- frontend/src/components/ui/Badge.tsx: FOUND
- 01-02-SUMMARY.md: FOUND
- bg-gray-50 in .tsx: 0 matches
- text-gray-900 in .tsx: 0 matches
- dark: prefix in .tsx: 0 matches
- Removed functions in .tsx: 0 matches
- border-gray-200 in .tsx: 0 matches

---
*Phase: 01-design-system-foundation*
*Completed: 2026-02-21*
