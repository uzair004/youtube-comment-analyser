# Phase 5: Explore, Compare, and Blog Pages - Research

**Researched:** 2026-02-21
**Domain:** UI/UX redesign of three secondary page groups (explore, compare, blog) with dark-mode consistency
**Confidence:** HIGH

## Summary

Phase 5 is a visual/UX redesign of three existing page groups -- explore (emotion leaderboard), compare (side-by-side video analysis), and blog (listing + detail). All three page groups already have working implementations with functional data fetching, routing, and component structures. The work is primarily about restyling these pages to match the dark-mode design system established in Phases 1-4 and refining the UX per user decisions (pill bar filtering, 2-video comparison, tabbed mobile compare, blog sidebar nav integration).

The existing codebase is well-structured with reusable patterns: `Container` for layout, `Card` for surfaces, `EmptyState` for empty states, `SkeletonTransition` for loading, `Badge` for emotion tags, `VideoCard`/`BlogCard` for card components, and `EmotionChart` for bar visualizations. The design token system (CSS custom properties in globals.css, Tailwind utilities, emotion color helpers in `lib/emotions.ts`) is mature and consistent. No new libraries are needed -- everything required is already installed (Next.js 15, React 19, Tailwind v4, lucide-react, radix-ui, shadcn).

**Primary recommendation:** Restyle each page group incrementally, reusing existing components and patterns. Focus on refining the explore page's pill bar, tightening the compare page to a strict 2-video model with mobile tabs, and restyling blog pages with proper dark-mode typography. Add blog link to sidebar navigation. No new dependencies needed.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Horizontal scrollable pill bar at the top for emotion filtering on explore page
- Default view shows top videos across all emotions (no emotion pre-selection required)
- Grid of cards layout (2-3 columns) for the video leaderboard
- Rich cards showing: thumbnail, title, channel name, view count, dominant emotion badge with score, and emotion color accent
- Users can add videos via both: "Compare" button on video cards throughout the app AND a search bar on the compare page itself
- Maximum 2 videos for comparison (classic side-by-side)
- Full breakdown comparison: synced emotion bar chart, dominant emotion, top 3 emotions, comment count, and overall sentiment score
- Mobile: tabbed toggle (Video A / Video B tabs) -- tap to switch between full views

### Claude's Discretion
- Blog card design and listing layout
- Blog detail typography and reading experience
- Blog navigation placement in sidebar
- Empty states for all three pages
- Loading skeleton patterns
- Compare tray persistence mechanism
- Exact grid column breakpoints for explore leaderboard

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| EXP-01 | Redesigned explore page with emotion category navigation | Existing `ExplorePage` has emotion tab bar and video grid; needs restyling to match dark-mode tokens, adding "all emotions" default view |
| EXP-02 | Leaderboard page showing top videos ranked by specific emotion score | Existing `EmotionLeaderboardClient` at `/explore/[emotion]` with infinite scroll; needs styling alignment with Phase 4 patterns |
| EXP-03 | Emotion filter tabs/pills for switching between emotion categories | Existing `EmotionTabBar` component with horizontal scroll; needs polish per user decision (pill bar) |
| EXP-04 | Video cards in leaderboard with emotion score badges | Existing `VideoCard` component already has `Badge`, rank, emotion scores; needs rich card enhancement per user spec (view count, emotion color accent) |
| CMP-01 | Redesigned comparison page with side-by-side video emotion breakdowns | Existing `ComparePageContent` has full comparison logic; needs restyle to 2-video max, synced charts, and "Compare" button integration |
| CMP-02 | Synced chart scales across compared videos for meaningful comparison | Existing `EmotionChart` accepts `emotionScores`; need shared max scale between two charts for visual sync |
| CMP-03 | Responsive compare layout (tabs/swipe on mobile instead of side-by-side) | Current grid uses `md:grid-cols-2`; need tabbed toggle for mobile viewports |
| BLOG-01 | Redesigned blog listing page with dark-mode styled blog cards | Existing `BlogIndexClient` with `BlogCard` component; needs dark-mode styling alignment |
| BLOG-02 | Redesigned blog detail page with readable typography on dark background | Existing `BlogPostClient` with markdown renderer; needs typography improvements for dark bg readability |
| BLOG-03 | Blog navigation integrated into sidebar | Blog link already in `TopNavbar`; needs addition to sidebar navigation if AppSidebar is used on any layout |
</phase_requirements>

## Standard Stack

### Core (Already Installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | ^15.1.0 | App router, SSR, file-based routing | Already in use, all pages use Next.js patterns |
| react | ^19.0.0 | Component framework | Already in use |
| tailwindcss | ^4.0.0 | Utility-first CSS with design tokens | Already configured with dark-mode token system |
| lucide-react | ^0.575.0 | Icons | Already used across all components |
| radix-ui | ^1.4.3 | Accessible primitives (dropdown, sheet, tooltip) | Already via shadcn integration |
| class-variance-authority | ^0.7.1 | Variant-based component styling | Already used in Button, Input |

### Supporting (Already Installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| tailwind-merge | ^3.5.0 | Merge Tailwind classes safely | Used via `cn()` utility in `lib/utils.ts` |
| clsx | ^2.1.1 | Conditional class names | Used alongside tailwind-merge |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom markdown renderer | react-markdown + rehype-raw | Heavier dependency but more robust; current custom renderer works but fragile for complex markdown. Recommend keeping custom renderer for now since blog content is controlled |
| CSS tab transitions | framer-motion | Overkill for simple tab switching; CSS transitions sufficient |
| State management for compare tray | zustand/jotai | Overkill; URL search params + React state sufficient for 2-video comparison |

**Installation:**
```bash
# No new packages needed -- everything is already installed
```

## Architecture Patterns

### Existing Project Structure (Relevant Files)
```
frontend/src/
├── app/
│   ├── explore/
│   │   ├── page.tsx              # Explore landing (emotion tab bar + grid)
│   │   └── [emotion]/
│   │       ├── page.tsx          # SSR metadata, param validation
│   │       └── EmotionLeaderboardClient.tsx  # Client infinite scroll
│   ├── compare/
│   │   └── page.tsx              # Full compare page (client)
│   ├── blog/
│   │   ├── page.tsx              # SSR blog listing
│   │   ├── BlogIndexClient.tsx   # Client filtering/grid
│   │   └── [slug]/
│   │       ├── page.tsx          # SSR post detail + SEO
│   │       └── BlogPostClient.tsx # Client rendering
│   └── layout.tsx                # Root layout (TopNavbar only)
├── components/
│   ├── blog/BlogCard.tsx         # Blog card + skeleton
│   ├── video/VideoCard.tsx       # Video card + skeleton
│   ├── emotion/EmotionChart.tsx  # Bar chart with animation
│   ├── ui/empty-state.tsx        # Reusable empty state
│   ├── ui/skeleton-transition.tsx # Loading transition wrapper
│   ├── ui/Card.tsx               # Base card surface
│   ├── layout/TopNavbar.tsx      # Top nav with dropdowns + mobile sheet
│   └── layout/AppSidebar.tsx     # Sidebar (currently unused in layout.tsx)
├── hooks/
│   └── use-in-view.ts           # IntersectionObserver hook
└── lib/
    ├── emotions.ts              # Emotion constants, colors, helpers
    └── api.ts                   # API client, types, fetch helpers
```

### Pattern 1: Server Page + Client Component Split
**What:** Page files handle SSR (metadata, data fetching), then delegate to client components for interactivity
**When to use:** Pages with both SEO needs and client-side interactivity
**Example (existing pattern):**
```typescript
// app/explore/[emotion]/page.tsx (server)
export async function generateMetadata({ params }) { /* SEO */ }
export default async function Page({ params }) {
  return <EmotionLeaderboardClient emotionKey={key} emotionData={data} />;
}

// EmotionLeaderboardClient.tsx (client)
'use client';
export default function EmotionLeaderboardClient({ emotionKey, emotionData }) {
  // useState, useEffect, fetch, render
}
```

### Pattern 2: Design Token Color Usage
**What:** Emotion colors accessed via CSS custom properties, never hardcoded hex values
**When to use:** Any emotion-colored element
**Example:**
```typescript
// Style prop with CSS var
style={{ color: getEmotionColor('JOY') }}
// Returns: 'var(--color-emotion-joy)'

// Background with color-mix for opacity
style={{
  background: `linear-gradient(135deg, color-mix(in srgb, ${color} 15%, var(--background)) 0%, var(--background) 100%)`
}}
```

### Pattern 3: Compare Tray / Video Selection
**What:** Users can select videos for comparison from anywhere in the app, carried to the compare page
**When to use:** "Compare" button on VideoCard, compare page URL params
**Recommended implementation:** URL search params (`/compare?a=VIDEO_ID&b=VIDEO_ID`) -- already the existing pattern in `ComparePageContent`. The "Compare" button on cards should update search params or use a small client-side store (React context or simple state). URL params are preferred because they're bookmarkable/shareable.

### Pattern 4: Synced Chart Scales
**What:** When comparing two videos, both EmotionCharts should use the same max scale so bars are visually comparable
**When to use:** Compare page side-by-side view
**Implementation approach:**
```typescript
// Calculate shared max from both videos' scores
const maxA = Math.max(...Object.values(videoA.emotionScores));
const maxB = Math.max(...Object.values(videoB.emotionScores));
const sharedMax = Math.max(maxA, maxB);
// Pass sharedMax to EmotionChart or compute normalized percentages
```
The existing `EmotionChart` already normalizes bars relative to `maxPercentage` within a single chart. For synced comparison, the parent component should compute a shared total and pass pre-normalized percentages, or the chart component should accept an optional `maxValue` prop.

### Pattern 5: Mobile Tabbed View for Compare
**What:** On mobile (<768px), replace side-by-side grid with tabs (Video A / Video B)
**When to use:** Compare page on mobile viewports
**Implementation approach:**
```typescript
// Simple state-based tab switching with Tailwind responsive visibility
const [activeTab, setActiveTab] = useState<'A' | 'B'>('A');

// Tab bar (visible on mobile only)
<div className="flex md:hidden gap-2 mb-4">
  <button onClick={() => setActiveTab('A')} className={activeTab === 'A' ? 'active' : ''}>
    Video A
  </button>
  <button onClick={() => setActiveTab('B')} className={activeTab === 'B' ? 'active' : ''}>
    Video B
  </button>
</div>

// Desktop: side-by-side grid
<div className="hidden md:grid md:grid-cols-2 gap-6">
  <VideoComparisonCard video={videoA} />
  <VideoComparisonCard video={videoB} />
</div>

// Mobile: tabbed single view
<div className="md:hidden">
  {activeTab === 'A' ? <VideoComparisonCard video={videoA} /> : <VideoComparisonCard video={videoB} />}
</div>
```

### Anti-Patterns to Avoid
- **Hardcoded colors:** Never use hex values for emotion colors; always use `getEmotionColor()` or CSS custom properties
- **Inline SVGs for common icons:** Use lucide-react icons (established in Phase 4)
- **Custom Container widths:** Use the `Container` component with its size prop (`sm`, `md`, `lg`, `full`)
- **New loading patterns:** Reuse `Skeleton`, `VideoCardSkeleton`, `BlogCardSkeleton`, `EmptyState`, `SkeletonTransition`
- **Direct API base URL construction:** Use the existing `getApiBaseUrl()` pattern from `lib/api.ts`
- **Duplicating BlogPost/LeaderboardVideo types:** These are already defined in `lib/api.ts` and `app/blog/page.tsx`

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Emotion colors | Color lookup maps | `getEmotionColor()` from `lib/emotions.ts` | Single source of truth, CSS variable backed |
| Card surfaces | Custom div styling | `Card` component from `components/ui/Card.tsx` | Consistent bg-card, rounded-xl, shadow |
| Loading skeletons | Custom shimmer divs | `Skeleton` + `VideoCardSkeleton` / `BlogCardSkeleton` | Already built with proper animation |
| Empty states | Custom empty divs | `EmptyState` from `components/ui/empty-state.tsx` | Consistent design with optional CTA |
| Icon components | SVG elements | `lucide-react` named imports | Tree-shakeable, consistent 24px grid |
| Layout containers | Custom max-width divs | `Container` from `components/layout/Container.tsx` | Responsive padding, size variants |
| URL search param management | Custom parsing | Next.js `useSearchParams()` | Already used in compare page |

**Key insight:** This phase is a restyle, not a rebuild. Every page already works. The temptation is to rewrite; the discipline is to modify existing components to match the design system.

## Common Pitfalls

### Pitfall 1: Breaking Existing Functionality During Restyle
**What goes wrong:** While restyling, accidentally breaking data fetching, routing, or component props
**Why it happens:** Overzealous refactoring during what should be visual changes
**How to avoid:** Make visual changes in isolation. If a component needs restructuring, do it in a separate task from the styling task.
**Warning signs:** Page errors after style changes, missing data, broken links

### Pitfall 2: Explore Page Default View Conflict
**What goes wrong:** The current explore page defaults to `FUNNY` emotion. The user wants "top videos across all emotions" as default.
**Why it happens:** The existing leaderboard API fetches by emotion. An "all" view needs a different API call.
**How to avoid:** Use the existing `/api/leaderboard` endpoint which returns all categories. For the default "all" view, aggregate or use `/api/leaderboard/recent` or `/api/leaderboard/popular`. The pill bar should have an "All" option as the first pill, selected by default.
**Warning signs:** Loading spinner that never resolves, empty grid on initial load

### Pitfall 3: Compare Chart Scale Desync
**What goes wrong:** Two side-by-side charts use their own internal scales, making a 40% bar look the same height as a 20% bar if one video has fewer total comments
**Why it happens:** `EmotionChart` currently normalizes internally using `maxPercentage` within its own data
**How to avoid:** For comparison mode, pre-compute percentages using the same total, or pass a `syncMax` prop to the chart. Percentages (not raw counts) are already displayed in the chart.
**Warning signs:** Visually identical bar heights for different actual values

### Pitfall 4: Blog API Response Shape Mismatch
**What goes wrong:** Frontend BlogPost type (with `category`, `readTime`, `views`, `author`, `tags`) doesn't match the backend API response (which has `type`, `emotion`, no `readTime`/`views`/`author`/`tags`)
**Why it happens:** The frontend BlogPost interface was designed with a richer schema than the actual API provides
**How to avoid:** Map the backend `type` field to the frontend `category` display, compute `readTime` from content length, handle missing fields gracefully with defaults
**Warning signs:** TypeScript errors on blog page, undefined values in blog cards

### Pitfall 5: Mobile Compare Tab State Loss
**What goes wrong:** Switching between Video A and Video B tabs causes re-renders that lose scroll position or form state
**Why it happens:** Conditionally rendering entire components unmounts/remounts them
**How to avoid:** Use CSS visibility/display toggling instead of conditional rendering, or use `hidden` class: `<div className={activeTab === 'A' ? '' : 'hidden'}>`. This keeps both components mounted.
**Warning signs:** Flickering on tab switch, scroll jumping to top

### Pitfall 6: Blog Sidebar Navigation Scope
**What goes wrong:** Adding blog to sidebar navigation but the sidebar (AppSidebar) isn't currently used in the root layout
**Why it happens:** The root `layout.tsx` only renders `TopNavbar`, not `AppSidebar`. The sidebar is defined but not integrated.
**How to avoid:** Blog is already in TopNavbar (under Explore dropdown). BLOG-03 says "blog navigation integrated into sidebar" but the sidebar isn't active. If adding to sidebar, need to integrate AppSidebar into the layout first. However, blog is already accessible via TopNavbar. The simplest approach: ensure blog has prominent navigation in TopNavbar (already done) and leave AppSidebar for a future layout revision if needed.
**Warning signs:** Users unable to find blog navigation

## Code Examples

Verified patterns from the existing codebase:

### Emotion Pill/Tab Bar (existing pattern, needs "All" addition)
```typescript
// Current pattern from explore/page.tsx
<EmotionTab
  emotion={emotion}
  isActive={activeEmotion === emotion}
  onClick={() => onEmotionChange(emotion)}
/>

// Recommended: Add "All" as first option
const tabs = ['ALL', ...LEADERBOARD_EMOTIONS];
// "All" fetches from /api/leaderboard (all categories) or /api/leaderboard/recent
```

### Rich VideoCard with Emotion Color Accent (existing component)
```typescript
// VideoCard already supports: id, title, thumbnail, channel, viewCount,
// commentCount, emotionScores, dominantEmotion, highlightComment, rank, size
<VideoCard
  id={video.videoId}
  title={video.title}
  thumbnail={video.thumbnailUrl}
  channel={video.channelName}
  viewCount={video.viewCount}
  commentCount={video.commentCount}
  dominantEmotion={video.dominantEmotion}
  emotionScores={video.emotionScores}
  rank={index < 3 ? index + 1 : undefined}
/>
```

### EmptyState Component (reusable)
```typescript
<EmptyState
  icon={<span className="text-5xl">🎬</span>}
  title="No videos yet"
  description="Be the first to analyze a video in this category!"
  action={{ label: "Analyze a Video", href: "/" }}
/>
```

### Container Layout
```typescript
<Container size="lg" className="py-12">
  {/* Content */}
</Container>
```

### Responsive Grid for Video Cards
```typescript
// 2-3 columns per user decision
// Current: grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4
// Recommended for explore: grid-cols-1 sm:grid-cols-2 lg:grid-cols-3
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
```

### Compare URL Param Pattern (existing)
```typescript
// Already implemented in compare page
const videoAId = searchParams.get('a');
const videoBId = searchParams.get('b');
// Navigate with: /compare?a=VIDEO_ID&b=VIDEO_ID
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| AppSidebar layout | TopNavbar only layout | Phase 2 redesign | Blog nav goes in TopNavbar, not sidebar |
| Inline SVG icons | lucide-react icons | Phase 4 | Use named icon imports for consistency |
| Manual dark-mode classes | Dark-only CSS custom properties | Phase 1 | All colors via `var(--token)`, no conditional dark: prefix |
| Raw fetch() calls | `apiRequest()` helper in api.ts | Phase 3 | Centralized error handling, base URL resolution |

**Deprecated/outdated:**
- `AppSidebar` is defined but NOT used in the current layout. Root layout uses `TopNavbar` only. Blog navigation (BLOG-03) should target TopNavbar placement, which already exists. If the sidebar is ever re-integrated, it already has a Blog nav item.

## Open Questions

1. **Explore "All" default view data source**
   - What we know: The existing `/api/leaderboard` returns all categories with videos grouped by emotion. The `/api/leaderboard/recent` returns recently analyzed videos. The `/api/leaderboard/popular` returns popular videos.
   - What's unclear: Which endpoint best serves the "default view showing top videos across all emotions" -- aggregated leaderboard top picks, recent videos, or popular videos?
   - Recommendation: Use `/api/leaderboard` and flatten/merge the top N videos from each category into a single mixed grid, sorted by overall score. This gives the "best of all emotions" feel. If that's too complex, fall back to `/api/leaderboard/popular` which already ranks cross-emotion.

2. **"Compare" button on VideoCards app-wide**
   - What we know: Users want to add videos to comparison from any page via a button on video cards. Currently, VideoCard links to `/video/[id]` on click.
   - What's unclear: How to add a "Compare" button without conflicting with the card's link behavior. Also, where to store the comparison selection state across pages.
   - Recommendation: Add a small "Compare" icon button (absolute positioned on the card, like the rank badge) that prevents event propagation and navigates to `/compare?a=VIDEO_ID` (first video) or `/compare?a=EXISTING&b=VIDEO_ID` (second video). Use URL params as the persistence mechanism -- no global state needed. The compare button reads current comparison state from a simple context or just navigates directly.

3. **Blog API field mapping**
   - What we know: Backend BlogPost has `type` (weekly_roundup, emotion_spotlight, creator_profile, trend_piece), `emotion`, no `readTime`/`views`/`author`/`tags`. Frontend expects `category` (drama, funny, insights, trends), `readTime`, `views`, `author`, `tags`.
   - What's unclear: Whether to update the backend API or adapt the frontend to the existing API shape.
   - Recommendation: Adapt the frontend. Map `type` to display categories (e.g., emotion_spotlight -> insights, weekly_roundup -> trends). Compute `readTime` client-side from content word count. Omit `views` and `author` fields (not in DB). This avoids backend changes.

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `frontend/src/app/explore/page.tsx`, `frontend/src/app/compare/page.tsx`, `frontend/src/app/blog/page.tsx` -- existing page implementations
- Codebase analysis: `frontend/src/components/video/VideoCard.tsx`, `frontend/src/components/blog/BlogCard.tsx` -- existing card components
- Codebase analysis: `frontend/src/lib/emotions.ts`, `frontend/src/lib/api.ts` -- shared utilities and types
- Codebase analysis: `frontend/src/app/globals.css` -- design token system
- Codebase analysis: `api/routes/leaderboard.js`, `api/routes/blog.js` -- backend API shapes
- Codebase analysis: `prisma/schema.prisma` -- BlogPost model definition

### Secondary (MEDIUM confidence)
- Phase 4 patterns (VideoHero, EmotionChart with CSS transitions, DownloadDropdown) as established precedent for this project's UI approach

### Tertiary (LOW confidence)
- None -- all findings are from direct codebase analysis

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- everything is already installed, no new dependencies
- Architecture: HIGH -- all patterns are established in phases 1-4, documented via codebase analysis
- Pitfalls: HIGH -- identified from direct analysis of existing code vs. user requirements, concrete API shape mismatches documented

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable -- no external dependencies changing)
