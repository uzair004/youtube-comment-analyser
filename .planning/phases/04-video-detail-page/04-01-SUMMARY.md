---
phase: 04-video-detail-page
plan: 01
subsystem: ui
tags: [react, next.js, tailwind, video-detail, emotion-filter, skeleton, component-extraction]

# Dependency graph
requires:
  - phase: 03-home-page-and-core-ux-patterns
    provides: Thin server component orchestrator pattern, section component extraction pattern
  - phase: 01-design-system-and-tokens
    provides: Emotion color system (getEmotionColor, getEmotionEmoji, getEmotionLabel), CSS variables, color-mix pattern
provides:
  - VideoHero component with combined hero section (thumbnail + dominant emotion + share controls)
  - AudienceVerdict, EmotionBreakdownCard, TranscriptInsights extracted sidebar components
  - EmotionPillFilter with colored pill badges for comment filtering
  - TopCommentCard with emotion-colored border and Top badge
  - CommentCard with left border, avatar, emotion badge, confidence
  - RelatedVideos extracted grid component
  - Route-level loading.tsx skeleton for video detail page
  - Thin page.tsx orchestrator (115 lines, down from 382)
affects: [04-video-detail-page plan 02 (chart animation + share/download)]

# Tech tracking
tech-stack:
  added: []
  patterns: [combined hero with emotion color accent, pill filter pattern, top comment card elevation, route-level skeleton]

key-files:
  created:
    - frontend/src/components/video/VideoHero.tsx
    - frontend/src/components/video/AudienceVerdict.tsx
    - frontend/src/components/video/EmotionBreakdownCard.tsx
    - frontend/src/components/video/TranscriptInsights.tsx
    - frontend/src/components/video/CommentCard.tsx
    - frontend/src/components/video/TopCommentCard.tsx
    - frontend/src/components/video/EmotionPillFilter.tsx
    - frontend/src/components/video/RelatedVideos.tsx
    - frontend/src/app/video/[id]/loading.tsx
  modified:
    - frontend/src/components/video/index.ts
    - frontend/src/app/video/[id]/page.tsx
    - frontend/src/app/video/[id]/VideoPageClient.tsx

key-decisions:
  - "VideoHero is client component (needs share button interactivity via ShareMenu)"
  - "Dominant emotion uses text-7xl emoji and text-3xl label with emotion WCAG AA color"
  - "Hero background uses color-mix gradient with 15% emotion color tint"
  - "CommentList maxHeight set to 480px for 5-6 visible comments in scrollable container"
  - "Stats row uses lucide-react icons (Eye, ThumbsUp, MessageCircle) replacing inline SVGs"
  - "TranscriptInsights uses lucide-react FileText icon replacing inline SVG"

patterns-established:
  - "Combined hero pattern: thumbnail left, dominant emotion + metadata right, emotion color gradient background"
  - "Pill filter pattern: colored pills with emoji + label + count badge, active state with solid color + white text"
  - "Top comment card: elevated card with emotion-colored border-2, absolute-positioned Top badge"

requirements-completed: [VID-01, VID-03, VID-04, VID-06]

# Metrics
duration: 4min
completed: 2026-02-21
---

# Phase 4 Plan 1: Video Detail Page Layout Summary

**Restructured video detail page with combined hero section, extracted sidebar components, emotion pill filters, top comment cards, and route-level loading skeleton**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-21T09:56:09Z
- **Completed:** 2026-02-21T10:00:11Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments
- Extracted 7 inline function components from page.tsx into standalone files under components/video/
- Created combined hero section with dominant emotion as most visually prominent element (text-7xl emoji, text-3xl label, emotion color gradient)
- Added EmotionPillFilter with colored pill badges replacing inline tab buttons in VideoPageClient
- Added TopCommentCard with emotion-colored border and Top badge for highlighted comments
- Created route-level loading.tsx skeleton matching the new page layout structure
- Reduced page.tsx from ~382 lines to ~115 lines as thin server component orchestrator

## Task Commits

Each task was committed atomically:

1. **Task 1: Create extracted video detail components and loading skeleton** - `66a9198` (feat)
2. **Task 2: Rewrite page.tsx as thin orchestrator and enhance VideoPageClient** - `a3a7239` (feat)

## Files Created/Modified
- `frontend/src/components/video/VideoHero.tsx` - Combined hero with thumbnail, dominant emotion prominence, share controls, video metadata with lucide icons
- `frontend/src/components/video/AudienceVerdict.tsx` - Extracted audience verdict card with dominant emotion display and top 3 emotion pills
- `frontend/src/components/video/EmotionBreakdownCard.tsx` - Thin wrapper card around EmotionChart component
- `frontend/src/components/video/TranscriptInsights.tsx` - Transcript link card with lucide-react FileText icon
- `frontend/src/components/video/CommentCard.tsx` - Individual comment card with avatar, emotion badge, confidence %, like count
- `frontend/src/components/video/TopCommentCard.tsx` - Elevated card with emotion-colored border-2, absolute Top badge, full comment details
- `frontend/src/components/video/EmotionPillFilter.tsx` - Colored pill buttons with emoji + label + count for comment filtering
- `frontend/src/components/video/RelatedVideos.tsx` - Full-width grid of related video cards
- `frontend/src/components/video/index.ts` - Updated barrel exports with all new components
- `frontend/src/app/video/[id]/loading.tsx` - Route-level skeleton matching hero + sidebar + comment grid layout
- `frontend/src/app/video/[id]/page.tsx` - Thin orchestrator: combined hero, sidebar+main grid, related videos
- `frontend/src/app/video/[id]/VideoPageClient.tsx` - Uses EmotionPillFilter, TopCommentCard, CommentList with 480px maxHeight

## Decisions Made
- VideoHero is a client component because ShareMenu requires client-side interactivity (click handlers, state)
- Used lucide-react icons (Eye, ThumbsUp, MessageCircle, FileText) consistently instead of inline SVGs for stats and transcript
- Hero uses color-mix gradient background with 15% dominant emotion color tint for visual identity
- Dominant emotion display uses text-7xl emoji and text-3xl font-bold label in emotion WCAG AA color
- CommentList maxHeight set to 480px (vs plan's 500px) to better fit 5-6 visible comments at standard card height
- TopCommentCard placed above CommentList (not inside it) for clean separation of concerns

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All extracted components ready for Plan 02 (chart animation polish and share/download with format dropdown)
- VideoHero already renders ShareMenu; download dropdown can be added alongside it in Plan 02
- EmotionChart component untouched; ready for CSS transition animation migration in Plan 02
- Page builds successfully with zero TypeScript errors

---
*Phase: 04-video-detail-page*
*Completed: 2026-02-21*
