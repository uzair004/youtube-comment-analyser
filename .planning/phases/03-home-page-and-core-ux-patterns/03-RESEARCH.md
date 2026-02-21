# Phase 3: Home Page and Core UX Patterns - Research

**Researched:** 2026-02-21
**Domain:** Frontend page redesign, reusable UX patterns (skeletons, empty states, hover effects)
**Confidence:** HIGH

## Summary

Phase 3 is a frontend-only redesign of the existing home page (`frontend/src/app/page.tsx`) combined with extracting three reusable UX pattern systems: skeleton loading, empty states, and hover micro-interactions. The current home page is a 726-line `'use client'` component containing seven sections (Hero, Product Showcase, Leaderboard Preview, Features, Stats, Email Capture) with inline sub-components and data fetching. The backend APIs already exist for all data needs -- leaderboard (`/api/leaderboard`), recent videos (`/api/leaderboard/recent`), and popular videos (`/api/leaderboard/popular`) -- so no backend work is required.

The existing codebase already has foundational pieces: a `Skeleton` component (with `text`, `circular`, `rectangular` variants and `animate-pulse`), a `Card` component (with `hover` prop and `.card-hover` CSS), a `VideoCard` component (with `VideoCardSkeleton`), and `Badge` (emotion-aware). The work centers on: (1) restructuring the page into the user-specified 7-section layout with gradient visual treatments, (2) removing the locked/gated FeatureCard pattern, (3) adding a new Recent Analyses section, (4) extracting skeleton, empty state, and hover patterns into reusable components, and (5) implementing skeleton-to-content reveal transitions.

**Primary recommendation:** Decompose the monolithic `page.tsx` into section components, add a `fetchRecentVideos` API helper, create `EmptyState` and enhanced `Skeleton` wrapper components as reusable patterns, and implement CSS transition-based skeleton-to-content reveals using existing `tw-animate-css` utilities.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Final section order top-to-bottom:
  1. **Hero** -- search URL input, headline, social proof
  2. **Product showcase** -- keep as-is (3-column feature previews + browser mockup)
  3. **Leaderboard preview** -- top videos by emotion (Trending Drama + Internet's Favorites carousels)
  4. **Recent analyses** -- newly added section showing recently analyzed videos
  5. **Features section** -- reworked, no locked/gated cards
  6. **Stats** -- keep animated counters, restyle with gradient accents
  7. **Email capture** -- keep with gradient treatment
- Each section gets **subtle gradient backgrounds or accent borders** that give it visual identity
- Move away from flat alternating bg-background / bg-card pattern
- Hero speaks broadly to **both creators and general curious users** equally
- **No locked/gated cards** in features section -- remove the coming-soon padlock pattern
- Features to highlight: Deep comparison, Strength/weakness analysis, Niche insights, Video timeline, Compare
- Stats section: keep animated count-up numbers, restyle with gradient accents
- Email capture: keep with gradient treatment

### Claude's Discretion
- Exact gradient colors and directions per section
- Specific hero headline copy alternatives (generate options during implementation)
- Product showcase section internal styling tweaks
- Recent analyses section layout (grid vs list, items shown)
- Skeleton loading visual style (shimmer vs pulse)
- Empty state illustration style and copy
- Hover effect intensity and timing
- Skeleton-to-content transition approach

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| HOME-01 | Redesigned home page with search hero section for pasting YouTube URLs | Hero section already exists with URL input, analyze logic, and social proof. Needs visual restyle with gradient treatment and headline rethink. All existing logic (extractVideoId, POST /api/analyze, router.push) reusable as-is. |
| HOME-02 | Leaderboard preview section showing top videos by emotion | Already implemented as "Trending Drama" + "Internet's Favorites" carousels fetching from `/api/leaderboard`. Needs gradient section background and potentially expanded to show more emotion categories. Carousel component exists and works. |
| HOME-03 | Recent analyses section showing recently analyzed videos | Backend endpoint exists: `GET /api/leaderboard/recent?limit=N&offset=N`. Returns Video records ordered by `analyzedAt desc` with `_count.comments`. Need to add a `fetchRecentVideos()` helper to `lib/api.ts` and create a new section component. VideoCard component already handles display. |
| HOME-04 | Dark-mode-only styling with bold, data-rich aesthetic | Already dark-mode-only (`:root` tokens, `color-scheme: dark`). User wants gradient accents per section -- needs CSS gradient backgrounds applied per section wrapper. Existing design tokens fully support this. |
| UX-01 | Skeleton loading screens for all data-fetching states | Skeleton primitive exists (`animate-pulse`, 3 variants). VideoCardSkeleton exists. Need to create reusable skeleton wrapper patterns and ensure every data-fetching section (leaderboard, recent analyses, stats) has matching skeletons. Extract as composable pattern for future phases. |
| UX-02 | Empty states with guidance for: no search results, no analyzed videos, empty leaderboard categories, first-time user | Ad-hoc empty states exist in current page (e.g., "No trending videos yet"). Need to extract into a reusable `EmptyState` component with icon/emoji slot, title, description, and optional CTA button. Create instances for each required scenario. |
| UX-03 | Loading indicators during video analysis (progress feedback) | Hero section already shows `isLoading` state with spinner button (`loading` prop on Button). Need to enhance with progress-style feedback during analysis submission -- could use the existing Button loading state plus a status message area. |
| ANIM-02 | Hover effects on interactive elements (cards lift, buttons scale, badges highlight) | `.card-hover` CSS class exists (translateY(-2px) + box-shadow). Card component has `hover` prop. Need to standardize hover effects: cards lift, buttons scale, badges highlight. Create a consistent hover utility approach. |
| ANIM-04 | Skeleton-to-content reveal transitions | No current implementation. Need skeleton-to-content transition using CSS transitions or `tw-animate-css` utilities (`animate-in`, `fade-in`). Pattern: skeleton renders first, content fades in when data arrives. Implement as wrapper component or CSS pattern. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | ^15.1.0 | App router, RSC, pages | Already installed, project framework |
| React | ^19.0.0 | UI rendering | Already installed |
| Tailwind CSS | ^4.0.0 | Utility-first styling | Already installed, design tokens registered |
| tw-animate-css | ^1.4.0 | Animation utilities (animate-in, fade-in, slide-in) | Already installed, used in ProgressiveDisclosure |
| lucide-react | ^0.575.0 | Icon library | Already installed, used throughout |
| class-variance-authority | ^0.7.1 | Component variant management | Already installed, used in Button |
| clsx + tailwind-merge | ^2.1.1 / ^3.5.0 | Class composition | Already installed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| radix-ui | ^1.4.3 | Accessible primitives (Slot, DropdownMenu, etc.) | Already installed, for compound components |
| shadcn | ^3.8.5 (devDep) | Component generation CLI | Only for adding new shadcn components if needed |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| CSS animate-pulse for skeletons | framer-motion shimmer | Unnecessary dep; CSS pulse is standard, shimmer achievable with CSS gradient animation |
| Custom empty state component | shadcn Alert or placeholder libs | Custom is better -- app-specific copy, styling, and CTA patterns |
| CSS transitions for reveal | framer-motion AnimatePresence | CSS transitions sufficient for fade-in reveal; no new dependency needed |

**Installation:**
No new packages needed. Everything required is already installed.

## Architecture Patterns

### Recommended Project Structure
```
frontend/src/
├── app/
│   └── page.tsx                    # Home page (decomposed, imports section components)
├── components/
│   ├── home/
│   │   ├── HeroSection.tsx         # Hero with search input
│   │   ├── ProductShowcase.tsx     # 3-column previews + browser mockup (mostly existing)
│   │   ├── LeaderboardPreview.tsx  # Trending Drama + Favorites carousels (extracted)
│   │   ├── RecentAnalyses.tsx      # NEW -- recently analyzed videos grid
│   │   ├── FeaturesSection.tsx     # Reworked capabilities showcase (no locked cards)
│   │   ├── StatsSection.tsx        # Animated counters with gradient accents
│   │   ├── FeatureCard.tsx         # MODIFY -- remove locked prop and pattern
│   │   └── MockupFrame.tsx         # Keep as-is
│   ├── ui/
│   │   ├── skeleton.tsx            # ENHANCE -- add shimmer variant option
│   │   ├── empty-state.tsx         # NEW -- reusable empty state component
│   │   └── ...existing
│   └── layout/
│       └── EmailCapture.tsx        # MODIFY -- polish gradient treatment
├── hooks/
│   └── use-count-up.ts             # EXTRACT from page.tsx (already exists inline)
└── lib/
    └── api.ts                      # ADD fetchRecentVideos()
```

### Pattern 1: Section Component Extraction
**What:** Break the monolithic 726-line `page.tsx` into focused section components
**When to use:** When a page has 5+ sections with independent data/state
**Example:**
```typescript
// app/page.tsx -- thin orchestrator
export default function Home() {
  return (
    <>
      <HeroSection />
      <ProductShowcase />
      <LeaderboardPreview />
      <RecentAnalyses />
      <FeaturesSection />
      <StatsSection />
      <EmailCapture variant="gradient" />
    </>
  );
}
```
Each section component owns its own data fetching (useEffect + useState) and loading/empty states. This keeps each component testable and allows independent skeleton/empty state patterns.

### Pattern 2: Reusable Empty State
**What:** A composable empty state component with consistent structure
**When to use:** Anywhere data might be empty (lists, grids, search results)
**Example:**
```typescript
// components/ui/empty-state.tsx
interface EmptyStateProps {
  icon?: React.ReactNode;     // emoji or lucide icon
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  className?: string;
}

function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("text-center py-12 bg-card rounded-2xl", className)}>
      {icon && <div className="text-5xl mb-4">{icon}</div>}
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">{description}</p>
      {action && (
        // Button or Link depending on href vs onClick
      )}
    </div>
  );
}
```

### Pattern 3: Skeleton-to-Content Reveal Transition
**What:** Content fades in smoothly when replacing skeleton placeholders
**When to use:** All data-fetching sections
**Example approach using CSS classes (already available via tw-animate-css):**
```typescript
// Wrapper that applies fade-in animation when content replaces skeleton
function SkeletonTransition({
  isLoading,
  skeleton,
  children,
}: {
  isLoading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  if (isLoading) return <>{skeleton}</>;
  return (
    <div className="animate-in fade-in duration-300">
      {children}
    </div>
  );
}
```
The `animate-in` and `fade-in` classes come from `tw-animate-css` which is already imported in `globals.css`. This is the simplest approach and avoids any new dependency.

### Pattern 4: Gradient Section Backgrounds
**What:** Each page section has a distinct gradient or accent background
**When to use:** Home page sections per user decision
**Example:**
```typescript
// Hero: purple radial glow (already partially exists)
<section className="relative overflow-hidden py-20 lg:py-28">
  <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-background to-background pointer-events-none" />
  <Container className="relative z-10">...</Container>
</section>

// Leaderboard preview: warm accent
<section className="relative py-16">
  <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-background to-pink-500/5 pointer-events-none" />
  <Container className="relative z-10">...</Container>
</section>
```
Uses `color-mix` or Tailwind opacity modifiers on existing primitive tokens. No new CSS variables needed.

### Anti-Patterns to Avoid
- **Monolithic page component:** Do NOT keep all 7 sections in one file. The current 726-line page.tsx is already at the complexity limit. Extract to section components.
- **Inline data fetching without error/loading states:** Every fetch must have loading skeleton + empty state + error handling.
- **Skeleton shape mismatch:** Skeletons must match the exact dimensions and layout of the content they replace. A `VideoCardSkeleton` must have the same height as a `VideoCard`.
- **Hard-coded API URLs:** Use the existing `getApiBaseUrl()` pattern from `lib/api.ts`, not inline `process.env.NEXT_PUBLIC_API_URL`.
- **Adding framer-motion for simple transitions:** CSS transitions and `tw-animate-css` are sufficient. Do not add new animation libraries.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Skeleton loading animation | Custom keyframe shimmer from scratch | Existing `Skeleton` component with `animate-pulse`. Optionally add CSS gradient shimmer as a variant. | Consistent across app, already working |
| Scroll-based carousel | New carousel implementation | Existing `Carousel` component from current `page.tsx` (scroll-based with arrow buttons) | Already tested, handles resize/scroll state |
| Empty state layout | Ad-hoc div structures per section | Reusable `EmptyState` component (new, but build once) | Currently 3+ different inline empty states with inconsistent styling |
| Hover effect system | Per-component hover CSS | Extend existing `.card-hover` CSS class + Tailwind `hover:` utilities | Already defined in `globals.css`, just needs consistent application |
| Count-up animation | New counter library | Existing `useCountUp` hook from current `page.tsx` (extract to `hooks/`) | Already handles IntersectionObserver, easing, and number formatting |
| API data fetching | Raw fetch calls in components | `lib/api.ts` helpers (`fetchLeaderboard`, new `fetchRecentVideos`) | Centralized error handling, URL management, type safety |

**Key insight:** The current home page already has working implementations of carousels, video card skeletons, leaderboard fetching, and count-up animation. The work is extraction and standardization, not building from scratch.

## Common Pitfalls

### Pitfall 1: Skeleton Layout Shift (CLS)
**What goes wrong:** Skeleton has different dimensions than real content, causing visible layout shift when data loads
**Why it happens:** Skeleton placeholders use hardcoded heights that don't match actual rendered content
**How to avoid:** Skeleton components MUST use identical outer dimensions, padding, and grid placement as the real components. Use the same CSS classes for the wrapper. Test by toggling loading state.
**Warning signs:** Content "jumps" when skeletons are replaced. Test at different viewport widths.

### Pitfall 2: Flash of Empty State on Initial Load
**What goes wrong:** Empty state briefly appears before data loads because initial state is `[]`
**Why it happens:** Component initializes with empty data + `isLoading: false`, then sets loading
**How to avoid:** Initialize loading state to `true` (as current code already does: `const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true)`). Show skeleton first, never empty state during initial fetch.
**Warning signs:** Brief flash of "No videos yet" text before skeletons appear.

### Pitfall 3: Gradient Overdose
**What goes wrong:** Too many saturated gradients create visual noise instead of visual identity
**Why it happens:** Each section competing for attention with aggressive color treatments
**How to avoid:** Keep gradient opacity very low (5-10% opacity). Use directional variety (radial for hero, linear for sections). Test full page scroll to ensure sections feel distinct but cohesive.
**Warning signs:** Page feels "noisy" or "garish" when scrolled through quickly.

### Pitfall 4: Stale Carousel Component Reference
**What goes wrong:** The `Carousel` component is currently defined inline in `page.tsx` and not reusable
**Why it happens:** It was built as a local component, not extracted
**How to avoid:** Extract `Carousel` to `components/ui/carousel.tsx` or `components/home/Carousel.tsx` during section extraction. The carousel also needs the `LeaderboardPreview` section, so extraction is mandatory.
**Warning signs:** Duplicate carousel implementations across sections.

### Pitfall 5: Recent Videos API Response Shape Mismatch
**What goes wrong:** The `/api/leaderboard/recent` endpoint returns Prisma Video objects (snake_case DB fields), not the frontend's expected shape
**Why it happens:** The endpoint returns raw Prisma results without explicit field mapping
**How to avoid:** The `fetchRecentVideos` API helper must transform the response to match the existing `VideoCardProps` interface (id, title, thumbnail, channel, dominantEmotion, etc.). Look at how the existing leaderboard data is transformed in the current `page.tsx` `transformVideos` function.
**Warning signs:** TypeScript errors about missing properties, undefined thumbnails or titles.

### Pitfall 6: Client-Side Data Fetching Waterfall
**What goes wrong:** If each section component fetches data independently on mount, you get sequential network waterfalls
**Why it happens:** Each `useEffect` runs after the component renders, creating a cascade
**How to avoid:** Two options: (a) Keep fetching in the parent page component and pass data down as props (current approach), or (b) Use React 19 `use()` with server components. For this phase, option (a) is simpler -- fetch all data (leaderboard + recent) in parallel from the page component or a shared data provider, then pass down.
**Warning signs:** Network tab shows sequential requests, not parallel.

## Code Examples

### Fetching Recent Videos (new API helper)
```typescript
// lib/api.ts -- add alongside existing fetchLeaderboard
interface RecentVideo {
  youtubeId: string;
  title: string;
  thumbnailUrl: string;
  channelName: string;
  dominantEmotion: string;
  emotionScores: Record<string, number>;
  viewCount: number;
  totalComments: number;
  analyzedAt: string;
  _count?: { comments: number };
}

interface RecentVideosResponse {
  success: boolean;
  data: { videos: RecentVideo[] };
}

export async function fetchRecentVideos(limit = 6): Promise<RecentVideo[]> {
  const response = await apiRequest<RecentVideosResponse>(
    `/leaderboard/recent?limit=${limit}`
  );
  return response.data?.videos || [];
}
```

### Gradient Section Wrapper
```typescript
// Reusable section wrapper with gradient background
function GradientSection({
  children,
  gradient,
  className = '',
}: {
  children: React.ReactNode;
  gradient: string; // Tailwind gradient classes or CSS gradient
  className?: string;
}) {
  return (
    <section className={`relative py-16 lg:py-20 overflow-hidden ${className}`}>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: gradient }}
      />
      <Container className="relative z-10">{children}</Container>
    </section>
  );
}
```

### Enhanced Hover Effects
```css
/* globals.css -- extend existing .card-hover */
.card-hover {
  transition: all 0.2s ease;
}
.card-hover:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px -5px rgba(0, 0, 0, 0.3);
}

/* Button scale on hover */
.btn-hover-scale {
  transition: transform 0.15s ease;
}
.btn-hover-scale:hover {
  transform: scale(1.02);
}

/* Badge highlight on hover */
.badge-hover:hover {
  filter: brightness(1.15);
  transition: filter 0.15s ease;
}
```

### tw-animate-css Skeleton-to-Content Reveal
```typescript
// Already available classes from tw-animate-css import:
// animate-in, fade-in, slide-in-from-bottom-2, duration-300

// Usage in section component:
{isLoading ? (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
    {Array.from({ length: 6 }).map((_, i) => (
      <VideoCardSkeleton key={i} />
    ))}
  </div>
) : videos.length > 0 ? (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
    {videos.map((video) => (
      <VideoCard key={video.videoId} {...mapVideoProps(video)} />
    ))}
  </div>
) : (
  <EmptyState
    icon="🎬"
    title="No recent analyses"
    description="Paste a YouTube URL above to analyze your first video!"
    action={{ label: "Analyze a Video", href: "#hero" }}
  />
)}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Generic spinner for all loading | Content-shaped skeletons matching layout | Industry standard since ~2020 (Facebook pattern) | Reduces perceived load time, prevents CLS |
| Blank screens for empty data | Guided empty states with CTAs | Modern UX pattern | Reduces bounce rate, guides user to action |
| Instant content swap | Skeleton-to-content fade transition | CSS-only approach, no library needed | Smoother perceived experience |
| Per-component hover styles | Consistent hover utility classes | Part of design system approach | Predictable, maintainable interaction layer |

**Deprecated/outdated:**
- `framer-motion` for simple fade transitions: overkill when `tw-animate-css` is already installed
- Custom shimmer keyframes: `animate-pulse` is sufficient and consistent; shimmer is optional enhancement
- `react-loading-skeleton` library: Not needed when project has custom `Skeleton` component

## Open Questions

1. **Recent Videos API response shape**
   - What we know: `GET /api/leaderboard/recent` returns Prisma Video objects with `_count.comments`
   - What's unclear: Exact field names in response (camelCase vs snake_case from Prisma). The response is wrapped in `response.success(res, { videos }, ...)` which adds a `success` boolean wrapper.
   - Recommendation: Test the endpoint once during implementation to verify exact response shape, then build the transformer. LOW risk since pattern is identical to existing leaderboard handling.

2. **Hero headline copy**
   - What we know: User wants alternatives that speak to both creators and general users
   - What's unclear: Exact copy (marked as Claude's discretion)
   - Recommendation: Generate 3-4 headline options during implementation. Current "Decode the Real Reaction Behind Every Video" is a reasonable baseline.

3. **Features section capability list mapping**
   - What we know: User wants to highlight: Deep comparison, Strength/weakness analysis, Niche insights, Video timeline, Compare
   - What's unclear: How these map to actual current functionality vs aspirational features
   - Recommendation: Write descriptions that accurately reflect current capabilities. "Compare" links to `/compare` page. "Deep comparison" and "Strength/weakness analysis" can reference the video detail page's emotion breakdown. Avoid implying features that don't exist.

## Sources

### Primary (HIGH confidence)
- **Codebase inspection** -- Direct reading of all relevant source files:
  - `frontend/src/app/page.tsx` (current home page, 726 lines)
  - `frontend/src/components/ui/skeleton.tsx` (Skeleton component)
  - `frontend/src/components/ui/Card.tsx` (Card with hover)
  - `frontend/src/components/ui/Badge.tsx` (emotion Badge)
  - `frontend/src/components/ui/button.tsx` (Button with loading)
  - `frontend/src/components/video/VideoCard.tsx` (VideoCard + VideoCardSkeleton)
  - `frontend/src/components/home/FeatureCard.tsx` (current feature card with locked prop)
  - `frontend/src/components/home/MockupFrame.tsx` (product showcase mockup)
  - `frontend/src/components/layout/EmailCapture.tsx` (email capture section)
  - `frontend/src/components/layout/Container.tsx` (layout container)
  - `frontend/src/components/layout/TopNavbar.tsx` (navigation)
  - `frontend/src/lib/api.ts` (API client with types)
  - `frontend/src/lib/emotions.ts` (emotion constants and helpers)
  - `frontend/src/app/globals.css` (design tokens, animations, utility classes)
  - `frontend/src/app/layout.tsx` (root layout)
  - `frontend/package.json` (dependencies)
  - `api/routes/leaderboard.js` (backend API routes)
  - `db/index.js` (database queries: getRecentVideos, getPopularVideos)
  - `prisma/schema.prisma` (Video model schema)

### Secondary (MEDIUM confidence)
- **tw-animate-css** -- Package is installed and imported; `animate-in`, `fade-in`, `slide-in-from-*` classes are standard utilities from this library based on package inspection and usage in `ProgressiveDisclosure.tsx`

### Tertiary (LOW confidence)
- None -- all findings verified from direct codebase inspection

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- everything already installed, verified from `package.json` and actual usage
- Architecture: HIGH -- decomposition pattern is straightforward, all existing components inspected
- Pitfalls: HIGH -- identified from actual code review (not theoretical), each pitfall references specific files and line-level concerns
- API integration: HIGH -- backend endpoints verified from `api/routes/leaderboard.js` and `db/index.js`

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable -- no external dependency changes expected)
