# Phase 5: Explore, Compare, and Blog Pages - Context

**Gathered:** 2026-02-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Redesign three secondary page groups — explore (emotion leaderboard), compare (side-by-side video analysis), and blog (listing + detail) — with consistent dark-mode styling that reuses components and patterns from phases 1-4. No new data features or capabilities; this is a visual/UX redesign of existing pages.

</domain>

<decisions>
## Implementation Decisions

### Explore leaderboard
- Horizontal scrollable pill bar at the top for emotion filtering
- Default view shows top videos across all emotions (no emotion pre-selection required)
- Grid of cards layout (2-3 columns) for the video leaderboard
- Rich cards showing: thumbnail, title, channel name, view count, dominant emotion badge with score, and emotion color accent

### Compare experience
- Users can add videos via both: "Compare" button on video cards throughout the app AND a search bar on the compare page itself
- Maximum 2 videos for comparison (classic side-by-side)
- Full breakdown comparison: synced emotion bar chart, dominant emotion, top 3 emotions, comment count, and overall sentiment score
- Mobile: tabbed toggle (Video A / Video B tabs) — tap to switch between full views

### Claude's Discretion
- Blog card design and listing layout
- Blog detail typography and reading experience
- Blog navigation placement in sidebar
- Empty states for all three pages
- Loading skeleton patterns
- Compare tray persistence mechanism
- Exact grid column breakpoints for explore leaderboard

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. Reuse existing design patterns (skeletons, empty states, card hover effects) from phases 3-4.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-explore-compare-and-blog-pages*
*Context gathered: 2026-02-21*
