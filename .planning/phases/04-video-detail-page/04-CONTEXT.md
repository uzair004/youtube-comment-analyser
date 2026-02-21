# Phase 4: Video Detail Page - Context

**Gathered:** 2026-02-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Redesign the video detail page with clear visual hierarchy, animated emotion charts, filterable comments, and working share/download — the most data-rich page in the app, rendered on dark backgrounds using the design system from Phase 1. This does not include new capabilities like monetization/gating, new data sections, or features not already present.

</domain>

<decisions>
## Implementation Decisions

### Page layout & flow
- Keep sidebar + main layout (current pattern) — charts/verdict on left, comments on right
- Combined hero at the top: video thumbnail + dominant emotion side by side in one hero section, before the sidebar+main split
- Sidebar order: Audience Verdict card at top, Emotion Breakdown chart below, Transcript Insights at bottom
- Related Videos stays as a full-width grid at the bottom of the page, after all analysis content
- Share/download controls placed in the hero section alongside video info — immediately accessible

### Comment experience
- Emotion pill badges (colored chips with emoji + count) replace the current text tabs for filtering
- 5-6 comments visible in a fixed-height scrollable container — compact, keeps page layout stable
- Top comment per emotion gets a distinct card treatment — colored border, "Top" badge, slightly elevated
- Full details on each comment card: avatar, author name, date, emotion badge with confidence %, like count, full comment text

### Share & download
- Share controls in the hero section — share and download buttons alongside video info
- Full sharing suite: Twitter/X, LinkedIn, Facebook share buttons, copy link, and download
- Download offers format options via small dropdown: PNG image, PDF report, or CSV data export

### Claude's Discretion
- Dominant emotion visual treatment in the combined hero (color splash, size, animation approach)
- Share card design for social previews (Claude designs for maximum social impact)
- Exact chart animation timing and easing
- Loading skeleton shapes for this page
- Error state handling
- Spacing and typography within the established design system

</decisions>

<specifics>
## Specific Ideas

- Combined hero section should make the dominant emotion identifiable within 5 seconds (per success criteria) while showing video metadata — both elements share the hero space
- Emotion pill badges should be tappable/clickable and can wrap to multiple rows when many emotions are present
- Top comment card elevation should use the emotion's WCAG AA color for the border treatment
- Download dropdown should feel lightweight — not a modal, just a small popover with 3 options

</specifics>

<deferred>
## Deferred Ideas

- Pro-only locked sections and gated analysis features — monetization/access control is its own phase
- PDF report and CSV export may require backend support — if not feasible in this phase, implement PNG download and defer others

</deferred>

---

*Phase: 04-video-detail-page*
*Context gathered: 2026-02-21*
