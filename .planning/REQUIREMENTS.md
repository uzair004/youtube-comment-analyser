# Requirements: YouTube Comment Analyzer UI/UX Overhaul

**Defined:** 2026-02-21
**Core Value:** Users can instantly understand the emotional landscape of any YouTube video's comments

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Design System

- [x] **DS-01**: Dark-mode-only design token system with centralized palette (surface, text, border, accent colors as CSS custom properties)
- [x] **DS-02**: WCAG AA compliant emotion color palette — all 12 emotion colors pass 4.5:1 contrast ratio on dark backgrounds
- [x] **DS-03**: Typography scale with consistent heading, body, caption, and label sizes across all pages
- [x] **DS-04**: Spacing and layout tokens (consistent padding, margins, gaps, border-radius)
- [x] **DS-05**: Emotion colors defined as single source of truth (CSS variables referenced by both Tailwind classes and TypeScript helpers)

### Navigation

- [x] **NAV-01**: Persistent sidebar navigation visible on all pages with brand logo, nav links, and collapse toggle
- [x] **NAV-02**: Sidebar collapses to icon-only mode on user toggle, persists preference across navigations
- [x] **NAV-03**: Mobile drawer overlay replaces sidebar on viewports under 768px
- [x] **NAV-04**: Top bar with search input accessible from any page
- [x] **NAV-05**: User avatar and account menu in top bar (links to profile, API keys, logout)
- [x] **NAV-06**: Active route highlighted in sidebar navigation

### Home Page

- [x] **HOME-01**: Redesigned home page with search hero section for pasting YouTube URLs
- [x] **HOME-02**: Leaderboard preview section showing top videos by emotion
- [x] **HOME-03**: Recent analyses section showing recently analyzed videos
- [x] **HOME-04**: Dark-mode-only styling with bold, data-rich aesthetic

### Video Detail Page

- [x] **VID-01**: Redesigned video detail page with clear visual hierarchy — dominant emotion is most prominent
- [x] **VID-02**: Emotion breakdown charts using WCAG AA compliant colors on dark background
- [x] **VID-03**: Comment list with emotion badges and filtering by emotion category
- [x] **VID-04**: Video metadata display (title, thumbnail, channel, view count, publish date)
- [x] **VID-05**: Share and download functionality preserved with updated dark-mode styling
- [x] **VID-06**: Transcript insights section with dark-mode styling

### Explore/Leaderboard Pages

- [x] **EXP-01**: Redesigned explore page with emotion category navigation
- [x] **EXP-02**: Leaderboard page showing top videos ranked by specific emotion score
- [x] **EXP-03**: Emotion filter tabs/pills for switching between emotion categories
- [x] **EXP-04**: Video cards in leaderboard with emotion score badges

### Compare Page

- [x] **CMP-01**: Redesigned comparison page with side-by-side video emotion breakdowns
- [x] **CMP-02**: Synced chart scales across compared videos for meaningful comparison
- [x] **CMP-03**: Responsive compare layout (tabs/swipe on mobile instead of side-by-side)

### Blog Section

- [x] **BLOG-01**: Redesigned blog listing page with dark-mode styled blog cards
- [x] **BLOG-02**: Redesigned blog detail page with readable typography on dark background
- [x] **BLOG-03**: Blog navigation integrated into sidebar

### Auth Pages

- [x] **AUTH-01**: Redesigned login page with dark-mode styling
- [x] **AUTH-02**: Redesigned signup page with dark-mode styling
- [x] **AUTH-03**: Redesigned user profile page with dark-mode styling
- [x] **AUTH-04**: API key management page with dark-mode styling

### Loading & Empty States

- [x] **UX-01**: Skeleton loading screens for all data-fetching states (video analysis, leaderboard, comments)
- [x] **UX-02**: Empty states with guidance for: no search results, no analyzed videos, empty leaderboard categories, first-time user
- [x] **UX-03**: Loading indicators during video analysis (progress feedback)

### Responsive Design

- [x] **RESP-01**: All pages responsive at 360px (mobile), 768px (tablet), and 1366px+ (desktop) breakpoints
- [x] **RESP-02**: Charts and data visualizations adapt for mobile (simplified views, horizontal scroll where needed)
- [x] **RESP-03**: Touch-friendly targets (minimum 44x44px) on all interactive elements

### Animation & Micro-Interactions

- [x] **ANIM-01**: Charts animate on load (bars grow, slices expand) and between state changes
- [x] **ANIM-02**: Hover effects on interactive elements (cards lift, buttons scale, badges highlight)
- [x] **ANIM-03**: Smooth sidebar collapse/expand animation
- [x] **ANIM-04**: Skeleton-to-content reveal transitions

### Premium Features & Access Gating

- [x] **PREM-01**: Locked preview cards on video detail page for premium sections — free users see blurred/teaser content with upgrade CTA
- [x] **PREM-02**: Transcript insights section (key points with timestamps, viewer takeaways, references mentioned) — unlocked for paid users
- [x] **PREM-03**: Tone analysis section (overall tone label, tone segments over time with timestamps) — unlocked for paid users
- [x] **PREM-04**: Creator CTAs section (subscribe prompts, link mentions, engagement asks extracted from transcript) — unlocked for paid users
- [x] **PREM-05**: Topic segments / auto-chapters (logical video sections with timestamps and descriptions) — unlocked for paid users
- [x] **PREM-06**: API-level access control — premium data not returned to free-tier users, no client-side-only gating

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Accessibility Enhancement

- **A11Y-01**: High-contrast keyboard focus indicators on all interactive elements
- **A11Y-02**: Skip-to-main-content link for keyboard users
- **A11Y-03**: Chart patterns/shapes alongside colors for colorblind users
- **A11Y-04**: Full keyboard navigation with visible shortcut hints

### Advanced Features

- **ADV-01**: Command palette (Cmd+K) for quick search and navigation
- **ADV-02**: Chart type switching (bar, radar, pie/donut) per user preference
- **ADV-03**: Enhanced shareable insight cards optimized for social platforms
- **ADV-04**: Export analysis to PDF report or CSV data
- **ADV-05**: Onboarding tooltip tour for new users
- **ADV-06**: Light mode toggle option

### Polish

- **POL-01**: User-friendly error states with retry buttons
- **POL-02**: Smooth page transitions (fade/slide between routes)
- **POL-03**: Progressive data reveal (scroll-triggered animations)
- **POL-04**: Comment sentiment word highlighting

## Out of Scope

| Feature | Reason |
|---------|--------|
| Real-time streaming analysis | YouTube comments trickle slowly; batch analysis is correct model |
| Notification system | On-demand tool, not continuous monitoring; massive backend complexity |
| Custom dashboard layouts | Focused use case doesn't benefit from drag-and-drop; overkill |
| AI chat / conversational interface | LLM API costs, latency, hallucination risk; data already presented visually |
| Glassmorphism / heavy effects | Reduces contrast and data readability; conflicts with accessibility goals |
| Mandatory login before first use | Kills conversion; frictionless first use drives growth |
| Complex faceted comment filtering | Over-engineering for current data scale; simple emotion filter sufficient |
| Native mobile app | Responsive web covers use case; no native capabilities needed |
| Backend feature additions | Only minor API tweaks for new UI data shapes |
| Product rename | Using placeholder; name decision deferred |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| DS-01 | Phase 1 | Complete |
| DS-02 | Phase 1 | Complete |
| DS-03 | Phase 1 | Complete |
| DS-04 | Phase 1 | Complete |
| DS-05 | Phase 1 | Complete |
| NAV-01 | Phase 2 | Complete |
| NAV-02 | Phase 2 | Complete |
| NAV-03 | Phase 2 | Complete |
| NAV-04 | Phase 2 | Complete |
| NAV-05 | Phase 2 | Complete |
| NAV-06 | Phase 2 | Complete |
| HOME-01 | Phase 3 | Complete |
| HOME-02 | Phase 3 | Complete |
| HOME-03 | Phase 3 | Complete |
| HOME-04 | Phase 3 | Complete |
| VID-01 | Phase 4 | Complete |
| VID-02 | Phase 4 | Complete |
| VID-03 | Phase 4 | Complete |
| VID-04 | Phase 4 | Complete |
| VID-05 | Phase 4 | Complete |
| VID-06 | Phase 4 | Complete |
| EXP-01 | Phase 5 | Complete |
| EXP-02 | Phase 5 | Complete |
| EXP-03 | Phase 5 | Complete |
| EXP-04 | Phase 5 | Complete |
| CMP-01 | Phase 5 | Complete |
| CMP-02 | Phase 5 | Complete |
| CMP-03 | Phase 5 | Complete |
| BLOG-01 | Phase 5 | Complete |
| BLOG-02 | Phase 5 | Complete |
| BLOG-03 | Phase 5 | Complete |
| AUTH-01 | Phase 6 | Complete |
| AUTH-02 | Phase 6 | Complete |
| AUTH-03 | Phase 6 | Complete |
| AUTH-04 | Phase 6 | Complete |
| UX-01 | Phase 3 | Complete |
| UX-02 | Phase 3 | Complete |
| UX-03 | Phase 3 | Complete |
| RESP-01 | Phase 6 | Complete |
| RESP-02 | Phase 6 | Complete |
| RESP-03 | Phase 6 | Complete |
| ANIM-01 | Phase 4 | Complete |
| ANIM-02 | Phase 3 | Complete |
| ANIM-03 | Phase 2 | Complete |
| ANIM-04 | Phase 3 | Complete |
| PREM-01 | Phase 7 | Complete |
| PREM-02 | Phase 7 | Complete |
| PREM-03 | Phase 7 | Complete |
| PREM-04 | Phase 7 | Complete |
| PREM-05 | Phase 7 | Complete |
| PREM-06 | Phase 7 | Complete |

**Coverage:**
- v1 requirements: 51 total
- Mapped to phases: 51
- Unmapped: 0

---
*Requirements defined: 2026-02-21*
*Last updated: 2026-02-21 after roadmap creation*
