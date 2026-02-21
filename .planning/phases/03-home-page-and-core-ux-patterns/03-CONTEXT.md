# Phase 3: Home Page and Core UX Patterns - Context

**Gathered:** 2026-02-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Redesign the home page to communicate the product's purpose with clear pathways to analyze videos, explore leaderboards, and review recent analyses. Establish skeleton loading, empty states, and hover micro-interactions as reusable patterns for all future phases. No new backend capabilities — this is a frontend page redesign with reusable UX pattern extraction.

</domain>

<decisions>
## Implementation Decisions

### Page structure & section ordering
- Final section order top-to-bottom:
  1. **Hero** — search URL input, headline, social proof
  2. **Product showcase** — keep as-is (3-column feature previews + browser mockup)
  3. **Leaderboard preview** — top videos by emotion (Trending Drama + Internet's Favorites carousels)
  4. **Recent analyses** — newly added section showing recently analyzed videos
  5. **Features section** — reworked (see below), no locked/gated cards
  6. **Stats** — keep animated counters, restyle with gradient accents
  7. **Email capture** — keep with gradient treatment

### Visual treatment per section
- Each section gets **subtle gradient backgrounds or accent borders** that give it visual identity
- Move away from flat alternating bg-background / bg-card pattern
- Goal: sections feel distinct and attention-capturing, not repetitive
- Examples: purple glow for hero, warm tones for leaderboard, etc.

### Hero section
- **Rethink headline copy** — generate a few alternatives based on features offered and target user base
- Target audience: **both creators and general curious users** equally
- Hero speaks broadly; features section goes deeper for power users
- Keep URL input, social proof counter, and gradient text treatment
- Improve visual styling to match new gradient accent approach

### Features section (formerly "For Creators")
- **No locked/gated cards** — remove the coming-soon padlock pattern
- Rethink which features to highlight as real capabilities:
  - Deep comparison
  - Strength/weakness analysis
  - Niche insights
  - Video timeline
  - Compare
- Redesign card presentation and descriptions to match these capabilities
- Section should feel like a capabilities showcase, not a marketing upsell

### Stats section
- Keep animated count-up numbers (Videos Analyzed, Comments Processed, Dominant Emotion)
- Restyle with gradient accent treatment to match new visual language

### Email capture
- Keep with gradient treatment, polish to match new section styling

### Claude's Discretion
- Exact gradient colors and directions per section
- Specific hero headline copy alternatives (generate options during implementation)
- Product showcase section internal styling tweaks
- Recent analyses section layout (grid vs list, items shown)
- Skeleton loading visual style (shimmer vs pulse)
- Empty state illustration style and copy
- Hover effect intensity and timing
- Skeleton-to-content transition approach

</decisions>

<specifics>
## Specific Ideas

- Current page colors and backgrounds are "very simple and not capturing attention" — gradient accents per section should fix this
- Features section should highlight analytical depth: comparison, strength/weakness, niche analysis — not generic feature teasers
- Hero copy should reflect what the tool actually does for both creators and casual users
- Product showcase section works for first-time visitors — keep it as a visual explainer

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-home-page-and-core-ux-patterns*
*Context gathered: 2026-02-21*
