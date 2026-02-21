# Phase 6: Auth Pages and Responsive Polish - Context

**Gathered:** 2026-02-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Redesign auth-related pages (login, signup, profile, API keys) with dark-mode design tokens, and verify/fix responsive behavior across every page in the app at mobile (360px), tablet (768px), and desktop (1366px+) breakpoints. No new features or capabilities — only visual redesign of auth pages and responsive fixes for existing pages.

</domain>

<decisions>
## Implementation Decisions

### Auth page layout
- Split-screen layout: form on one side, branding panel on the other
- Branding panel shows feature highlights (emotion analysis, charts, comparisons) — static or rotating callouts
- Login and signup on a single /auth page with tabs to switch between them (no separate routes)
- On mobile: hide branding panel entirely, show form only on dark background

### Profile page
- Single scrollable form with all profile fields (name, email, avatar, password change)
- No tabs or sections — keep it simple and linear

### API key management
- Table row layout: each key as a row with name, masked value, created date, copy/revoke actions
- New key creation: show full key in a modal with copy button and warning it won't be shown again
- Key revocation: confirmation dialog ("Are you sure?") before destructive action

### Form experience
- Validation errors shown inline under each field (red text, contextual)
- Validation triggers on blur (when user leaves a field) — doesn't interrupt typing
- Successful submissions confirmed via toast notification (non-blocking, auto-dismisses)
- Password fields always have visibility toggle (eye icon) to switch between masked and visible

### Responsive strategy
- Charts on mobile: keep full chart in a horizontal scroll container (user swipes to see all data)
- Data tables on mobile: horizontal scroll (consistent approach with charts)
- Priority: Home and Video detail pages get the most responsive attention first (highest traffic), then remaining pages
- Verification: automated screenshots using Playwright or similar at each breakpoint for comparison

### Claude's Discretion
- Exact split-screen proportions and branding panel design details
- Feature highlight content and presentation style on branding panel
- Toast notification positioning and timing
- Specific Playwright configuration and screenshot comparison approach
- Touch target enlargement strategy (how to reach 44x44px minimum)

</decisions>

<specifics>
## Specific Ideas

- Split-screen auth inspired by Stripe/Notion style — form side clean, branding side informative
- Feature highlights on branding panel should showcase what the product does (emotion analysis, charts, comparisons)
- API key reveal follows the standard "show once in modal" pattern common in developer tools
- Horizontal scroll is the consistent mobile strategy for both charts and tables — no layout mode switching

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 06-auth-pages-and-responsive-polish*
*Context gathered: 2026-02-21*
