---
phase: 04-video-detail-page
plan: 02
subsystem: ui
tags: [css-transitions, intersection-observer, download, csv, pdf, png, jspdf, radix-dropdown, animation]

# Dependency graph
requires:
  - phase: 04-video-detail-page plan 01
    provides: VideoHero component, EmotionChart component, ShareMenu, video detail page layout
  - phase: 01-design-system-and-tokens
    provides: Emotion color system, WCAG AA colors, CSS variables
provides:
  - useInView hook for scroll-triggered animations via IntersectionObserver
  - EmotionChart with CSS transition animation (bars grow on scroll into view with staggered delays)
  - DownloadDropdown component with PNG, PDF, and CSV export options
  - downloadCSV utility for client-side CSV generation
  - downloadPDF utility for client-side PDF report generation via jspdf
affects: [05-explore-compare-blog (may reuse useInView for chart animations)]

# Tech tracking
tech-stack:
  added: [jspdf]
  patterns: [useInView hook for scroll-triggered CSS transitions, client-side file generation (CSV/PDF), Radix DropdownMenu for action menus]

key-files:
  created:
    - frontend/src/hooks/use-in-view.ts
    - frontend/src/components/share/DownloadDropdown.tsx
    - frontend/src/lib/share/downloadCSV.ts
    - frontend/src/lib/share/downloadPDF.ts
  modified:
    - frontend/src/components/emotion/EmotionChart.tsx
    - frontend/src/components/share/index.ts
    - frontend/src/components/video/VideoHero.tsx
    - frontend/src/lib/api.ts
    - frontend/package.json

key-decisions:
  - "Replaced requestAnimationFrame animation with CSS transitions + IntersectionObserver for GPU-accelerated chart animation"
  - "80ms staggered delay per bar for visual wave effect on emotion chart"
  - "Added PDF export via jspdf (originally deferred) after user verification requested it"
  - "Used video.thumbnailUrl directly in VideoHero (backend already provides best quality)"
  - "Removed overflow-hidden from hero section to allow share/download dropdown to float above adjacent sections"

patterns-established:
  - "useInView hook pattern: IntersectionObserver with fire-once behavior, configurable threshold, returns ref + isInView boolean"
  - "Client-side download pattern: Blob + createObjectURL + temporary anchor for CSV/PDF file downloads"
  - "Radix DropdownMenu for action menus with loading states per item"

requirements-completed: [VID-02, VID-05, ANIM-01]

# Metrics
duration: 12min
completed: 2026-02-21
---

# Phase 4 Plan 2: Chart Animation and Download Dropdown Summary

**CSS transition chart animations with IntersectionObserver trigger, and download dropdown with PNG/PDF/CSV export options in the video hero section**

## Performance

- **Duration:** 12 min (includes checkpoint pause for visual verification)
- **Started:** 2026-02-21T10:22:00Z
- **Completed:** 2026-02-21T10:34:12Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Replaced requestAnimationFrame animation in EmotionChart with CSS transitions triggered by IntersectionObserver (GPU-accelerated, simpler code)
- Built reusable useInView hook that fires once when element scrolls 20% into view, usable for future animation triggers
- Created DownloadDropdown with PNG, PDF, and CSV export options via Radix DropdownMenu
- Added downloadCSV utility with UTF-8 BOM, proper quote escaping, and temporary anchor download pattern
- Added downloadPDF utility via jspdf with emotion breakdown bars, top comments, and emoji stripping for font compatibility
- Fixed share dropdown z-index by removing overflow-hidden from hero section
- Fixed video thumbnail to use backend-provided best quality URL

## Task Commits

Each task was committed atomically:

1. **Task 1: Create useInView hook, migrate EmotionChart to CSS transitions, and build download dropdown with CSV export** - `18444c1` (feat)
2. **Task 1 post-checkpoint fixes: PDF download, share popup z-index, thumbnail URL** - `61777b3` (fix)
3. **Task 2: Visual verification checkpoint** - approved by user (no commit; visual verification only)

## Files Created/Modified
- `frontend/src/hooks/use-in-view.ts` - Reusable IntersectionObserver hook returning ref + isInView boolean, fire-once with configurable threshold
- `frontend/src/components/emotion/EmotionChart.tsx` - Migrated from rAF to CSS transitions with staggered 80ms delays per bar, triggered by useInView
- `frontend/src/components/share/DownloadDropdown.tsx` - Download format picker (PNG, PDF, CSV) using Radix DropdownMenu with per-item loading states
- `frontend/src/lib/share/downloadCSV.ts` - Client-side CSV generation with UTF-8 BOM, quote escaping, Blob download
- `frontend/src/lib/share/downloadPDF.ts` - PDF report generation via jspdf with emotion bars, top comments, emoji stripping
- `frontend/src/components/share/index.ts` - Added DownloadDropdown to barrel exports
- `frontend/src/components/video/VideoHero.tsx` - Added DownloadDropdown alongside ShareMenu, removed overflow-hidden, switched to thumbnailUrl
- `frontend/src/lib/api.ts` - Improved thumbnailUrlHigh regex to handle all YouTube thumbnail size variants
- `frontend/package.json` - Added jspdf dependency

## Decisions Made
- Replaced rAF animation with CSS transitions for GPU-accelerated performance and simpler code (no useState for animationProgress needed)
- Used 80ms staggered delay per bar (index * 80ms) for visual wave effect matching research recommendation
- Added PDF export after user requested it during visual verification (originally deferred per CONTEXT.md)
- Used video.thumbnailUrl directly instead of constructed thumbnailUrlHigh because the backend already provides the best quality URL
- Removed overflow-hidden from hero section so Radix dropdown portals properly float above other page sections

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Share popup z-index / overflow clipping**
- **Found during:** Post-Task 1 verification
- **Issue:** Share and download dropdown popups were clipped by overflow-hidden on the hero section
- **Fix:** Removed overflow-hidden from the hero section's outer `<section>` element, added rounded-2xl to the inner background div instead
- **Files modified:** frontend/src/components/video/VideoHero.tsx
- **Committed in:** 61777b3

**2. [Rule 2 - Missing Critical] PDF download option**
- **Found during:** Post-Task 1 visual verification
- **Issue:** User requested PDF download capability during checkpoint review; plan had deferred it but client-side generation is feasible
- **Fix:** Added jspdf dependency, created downloadPDF.ts utility with emoji stripping, added PDF Report option to DownloadDropdown
- **Files modified:** frontend/src/lib/share/downloadPDF.ts, frontend/src/components/share/DownloadDropdown.tsx, frontend/package.json
- **Committed in:** 61777b3

**3. [Rule 1 - Bug] Video thumbnail URL incorrect**
- **Found during:** Post-Task 1 visual verification
- **Issue:** VideoHero used video.thumbnailUrlHigh (constructed via string replace) which could produce invalid URLs for some thumbnail formats
- **Fix:** Switched to video.thumbnailUrl directly (backend already provides best quality), improved thumbnailUrlHigh regex for other consumers
- **Files modified:** frontend/src/components/video/VideoHero.tsx, frontend/src/lib/api.ts
- **Committed in:** 61777b3

---

**Total deviations:** 3 auto-fixed (2 bugs, 1 missing critical)
**Impact on plan:** All fixes necessary for correct visual behavior and user-requested functionality. PDF export adds value beyond original plan scope but was feasible client-side.

## Issues Encountered
None beyond the deviations documented above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Video detail page fully complete: hero, sidebar, comments, charts, share/download all working
- useInView hook available for reuse in Phase 5 chart animations (explore/compare pages)
- Download pattern (PNG/PDF/CSV) established and reusable for future export features
- Phase 4 success criteria met: dominant emotion prominent, charts animate with WCAG AA colors, comment filtering works, share/download functional

## Self-Check: PASSED

All 7 created/modified files verified present on disk. Both commits (18444c1, 61777b3) verified in git log.

---
*Phase: 04-video-detail-page*
*Completed: 2026-02-21*
