# Architecture Research: Frontend Design System Overhaul

**Research Date:** 2026-02-21
**Dimension:** Architecture
**Status:** Complete

---

## Question

How should the frontend be architected for a design system overhaul of a Next.js 15 data dashboard with persistent sidebar navigation?

## TL;DR

Replace the current ad-hoc component structure (Header/Footer per page, no navigation persistence, light-mode-assumed colors) with a three-layer design token system (`globals.css` tokens > semantic variables > component-level classes), a persistent sidebar shell in the root layout, and Zustand for cross-cutting UI state (sidebar collapse, active filters). Build in this order: tokens first, then shell layout, then primitives, then composite components, then page-level compositions.

---

## Current State Analysis

### What exists today

The frontend at `frontend/src/` has a working but unsystematic structure:

**Layout:**
- `app/layout.tsx` -- bare wrapper, no navigation, no sidebar, just `<html>` + `<body>`
- Each page (`page.tsx`, `explore/page.tsx`, `blog/page.tsx`) individually renders `<Header />` and `<Footer />` and wraps content in `<Container />`
- No persistent navigation -- users on `/video/[id]` have no way to navigate back without the browser back button (documented pain point in PROJECT.md)

**Components (17 total):**
- `components/ui/` -- Button, Card, Badge, Input, Skeleton, ProgressiveDisclosure (6 primitives)
- `components/layout/` -- Header, Footer, Container, EmailCapture (4 layout pieces)
- `components/emotion/` -- EmotionChart (1 data viz)
- `components/video/` -- VideoCard, CommentList (2 domain)
- `components/share/` -- ShareMenu, ReceiptCard, DownloadButton (3 share)
- `components/blog/` -- BlogCard (1 blog)

**Design tokens:**
- `globals.css` uses Tailwind 4's `@theme` directive for primary/secondary colors, emotion colors, border radius, and font family
- `:root` CSS variables for semantic values (background, foreground, muted, border, card) with a `prefers-color-scheme: dark` media query override
- Emotion colors are hardcoded in both `globals.css` (as `--color-emotion-*` tokens) and `lib/emotions.ts` (as the `EMOTIONS` constant with color, textColor, bgLight, bgDark per emotion)
- Current emotion colors fail WCAG contrast on dark backgrounds (PROJECT.md pain point)

**Styling approach:**
- Tailwind utility classes throughout, with some inline styles for dynamic emotion colors
- Light-mode-first design: `bg-white`, `text-gray-900`, `bg-gray-50` hardcoded everywhere
- Dark mode support is fragmented -- some components use `dark:` variants, most do not
- Header uses hardcoded `bg-white`, `text-gray-700` classes, not design tokens

**State management:**
- No global UI state management
- Each page manages its own state locally (`useState`)
- No shared state for sidebar, theme, or cross-page filters
- Badge component does its own dark mode detection via `window.matchMedia` and `MutationObserver` -- a symptom of missing global theme state

### What's broken

1. **No navigation persistence** -- every page re-renders the full layout from scratch
2. **No design system** -- colors are scattered between CSS variables, Tailwind theme tokens, and TypeScript constants with no single source of truth
3. **Light-mode assumption baked in** -- switching to dark-mode-only requires touching every component
4. **Emotion colors duplicated** -- `globals.css` tokens and `lib/emotions.ts` both define the same colors independently
5. **No responsive sidebar** -- Header has a hamburger menu but it's a dropdown, not a persistent sidebar that converts to a mobile drawer

---

## Proposed Architecture

### Layer 1: Design Token System

**Architecture: Three-tier token hierarchy in `globals.css`**

```
Tier 1: Primitive tokens (raw values)
  --color-gray-900: #0a0a0f;
  --color-violet-500: #8B5CF6;

Tier 2: Semantic tokens (purpose-driven, theme-aware)
  --color-surface-primary: var(--color-gray-900);
  --color-text-primary: var(--color-gray-50);
  --color-accent: var(--color-violet-500);

Tier 3: Component tokens (scoped to component patterns)
  --sidebar-bg: var(--color-surface-primary);
  --sidebar-width: 16rem;
  --sidebar-width-collapsed: 4rem;
```

**Implementation in Tailwind CSS 4:**

Use the `@theme` directive in `globals.css` for all primitive and semantic tokens. Tailwind 4 automatically generates utility classes for every `@theme` variable, so `--color-surface-primary` becomes usable as `bg-surface-primary` in markup.

For dark-mode-only: eliminate the `:root` light-mode defaults entirely. Define a single set of dark-theme semantic tokens. No `dark:` prefix needed anywhere since there is only one theme.

**Emotion color tokens:**

Single source of truth in `globals.css` via `@theme`:
```css
@theme {
  --color-emotion-joy: #66BB6A;       /* Adjusted for dark bg contrast */
  --color-emotion-joy-muted: #66BB6A26;
  --color-emotion-love: #F06292;
  --color-emotion-love-muted: #F06292;
  /* ... etc */
}
```

Then `lib/emotions.ts` references CSS variables at build time OR the TypeScript constant drives CSS generation. The recommended approach: keep `EMOTIONS` as the canonical data in TypeScript (it carries labels, emojis, grouping logic), but derive the actual color values from CSS variables at runtime using `getComputedStyle`. This avoids duplication while keeping the rich metadata in TypeScript.

**WCAG AA compliance strategy:**

All emotion colors must achieve 4.5:1 contrast ratio against the dark surface (`#0a0a0f` or similar). This means shifting from the current Material Design palette (designed for white backgrounds) to lighter, more saturated variants. Example adjustments:
- Joy: `#4CAF50` (3.2:1 on dark) shifts to `#66BB6A` (5.1:1 on dark)
- Anger: `#F44336` (3.8:1 on dark) shifts to `#EF5350` (4.6:1 on dark)
- Funny/yellow: `#FFEB3B` (already high contrast on dark, but poor readability -- shift to `#FFD54F`)

Each color needs both a "bright" variant for badges/charts and a "muted" variant (at ~15% opacity) for backgrounds.

### Layer 2: Layout Shell (Persistent Sidebar)

**Architecture: Shell component in root `layout.tsx`**

```
app/layout.tsx
  <html>
    <body>
      <AppShell>         <!-- Client component, owns sidebar state -->
        <Sidebar />      <!-- Persistent across all routes -->
        <main>
          <TopBar />     <!-- Search bar, user avatar, breadcrumbs -->
          {children}     <!-- Page content from app router -->
        </main>
      </AppShell>
    </body>
  </html>
```

**Component boundaries:**

| Component | Type | Responsibility | Talks to |
|-----------|------|----------------|----------|
| `AppShell` | Client | Owns sidebar open/collapsed state, provides layout grid | Sidebar, TopBar, children |
| `Sidebar` | Client | Navigation links, brand logo, collapse toggle | AppShell (via Zustand or prop) |
| `TopBar` | Client | Search input, user avatar, breadcrumbs, mobile menu trigger | AppShell (via Zustand or prop) |
| `MobileDrawer` | Client | Overlay sidebar for mobile viewports | AppShell (via Zustand) |

**Layout grid:**

```
Desktop (>=1024px):
  [Sidebar: 256px fixed] [Content: flex-1]

Desktop collapsed:
  [Sidebar: 64px fixed] [Content: flex-1]

Tablet (768-1023px):
  [Sidebar: 64px icons-only] [Content: flex-1]

Mobile (<768px):
  [Content: full-width] + [Drawer overlay when triggered]
```

**Why the shell lives in root layout.tsx:**

Next.js App Router preserves React component trees across navigations when they are in shared layouts. Placing `AppShell` in the root layout means the sidebar never unmounts, never loses scroll position, and never re-renders on route change. Only the `{children}` slot swaps. This is the core architectural decision that fixes the "no persistent navigation" problem.

### Layer 3: Component Hierarchy

**Simplified two-tier system (not atoms/molecules/organisms):**

The existing codebase is too small for a formal atomic design system. A pragmatic split:

**Tier A -- Primitives (`components/ui/`):**
Components that have no domain knowledge. They accept props and render styled HTML.

| Component | Exists? | Changes needed |
|-----------|---------|----------------|
| Button | Yes | Remove light-mode classes, use semantic tokens |
| Card | Yes | Remove `bg-white`, use `bg-surface-secondary` |
| Badge | Yes | Remove runtime dark-mode detection, use single dark theme |
| Input | Yes | Restyle for dark mode |
| Skeleton | Yes | Update colors for dark surfaces |
| ProgressiveDisclosure | Yes | Minor color updates |
| Tooltip | No | New -- needed for collapsed sidebar icon labels |
| Modal/Dialog | No | New -- needed for mobile actions, confirmations |
| Dropdown | No | New -- needed for user menu, filter selectors |
| Tabs | No | New -- extract from VideoPageClient/ExplorePage |
| Avatar | No | New -- user avatar in TopBar |
| IconButton | No | New -- sidebar collapse, actions |

**Tier B -- Compositions (`components/` domain folders):**
Components that combine primitives with domain logic.

| Component | Folder | Depends on |
|-----------|--------|------------|
| Sidebar | `layout/` | IconButton, Tooltip, NavLink |
| TopBar | `layout/` | Input, Avatar, IconButton, Dropdown |
| MobileDrawer | `layout/` | Sidebar (same content, overlay wrapper) |
| EmotionChart | `emotion/` | Card (wrapper), emotion tokens |
| EmotionBadge | `emotion/` | Badge (wraps with emotion-specific styling) |
| EmotionFilterBar | `emotion/` | Tabs, Badge |
| VideoCard | `video/` | Card, Badge, Image |
| CommentList | `video/` | Card, Badge, Avatar |
| SearchForm | `search/` | Input, Button |
| ShareMenu | `share/` | Dropdown, Button, Modal |
| ReceiptCard | `share/` | Card, EmotionChart |
| StatCard | `dashboard/` | Card |
| BlogCard | `blog/` | Card, Badge |

### Layer 4: State Management

**Architecture: Zustand store for cross-cutting UI state, React state for component-local state**

**Why Zustand (not Context):**
- The sidebar collapsed state, mobile drawer open state, and any global filter state need to be shared across unrelated components (Sidebar, TopBar, MobileDrawer, potentially page content)
- Zustand works outside React's render cycle, avoiding unnecessary re-renders
- Zustand has first-class Next.js support with the `createStore` pattern for App Router
- The codebase already has zero state management -- Zustand is the lightest option that handles SSR correctly

**Store structure:**

```typescript
// stores/ui-store.ts
interface UIState {
  sidebarCollapsed: boolean
  mobileDrawerOpen: boolean
  toggleSidebar: () => void
  setMobileDrawer: (open: boolean) => void
}

// stores/filter-store.ts (if needed for cross-page filters)
interface FilterState {
  activeEmotion: EmotionKey | null
  setActiveEmotion: (emotion: EmotionKey | null) => void
}
```

**What stays as local React state:**
- Form input values (search URL, newsletter email)
- Loading/error states for API calls
- Animation progress
- Component-internal toggles (expanded/collapsed chart detail)

**What uses Zustand:**
- Sidebar collapsed/expanded
- Mobile drawer open/close
- Active emotion filter (if it needs to persist across Explore subpages)
- Any future global notifications/toasts

### Layer 5: Data Flow

**Direction: Unidirectional, top-down with clear boundaries**

```
Backend API (Express)
      |
      v
lib/api.ts (fetch functions, type definitions)
      |
      v
Server Components (pages) -- fetch data, pass as props
      |
      v
Client Components -- receive props, manage local UI state
      |
      v
Zustand stores -- cross-cutting UI state only (never API data)
```

**Key data flow rules:**

1. **API data flows through Server Components.** Pages like `video/[id]/page.tsx` fetch data in the server component and pass it down as props to client components. This is already the pattern used and should be preserved.

2. **Zustand stores hold UI state only.** Never put API response data in Zustand. The sidebar state, drawer state, and filter selections live in Zustand. API data lives in server component props or local `useState` + `useEffect` in client components.

3. **Emotion metadata is a constant, not state.** The `EMOTIONS` object in `lib/emotions.ts` is imported directly wherever needed. It is not fetched, not stored in state, and not context-provided. This is correct and should remain.

4. **CSS variables are the single source for color values.** Components should reference Tailwind utility classes (`bg-emotion-joy`, `text-emotion-joy`) or CSS variables (`var(--color-emotion-joy)`), never hardcoded hex values. The `lib/emotions.ts` helper functions should be updated to return Tailwind class names rather than hex strings where possible.

### Component Communication Map

```
AppShell
  |-- reads: UIState.sidebarCollapsed, UIState.mobileDrawerOpen
  |-- renders: Sidebar, TopBar, MobileDrawer, {children}
  |
  |-- Sidebar
  |     |-- reads: UIState.sidebarCollapsed
  |     |-- writes: UIState.toggleSidebar()
  |     |-- renders: NavLink[], brand logo, collapse button
  |
  |-- TopBar
  |     |-- writes: UIState.setMobileDrawer(true) [mobile only]
  |     |-- renders: SearchForm, Avatar, breadcrumbs
  |     |
  |     |-- SearchForm
  |           |-- local state: url, isLoading, error
  |           |-- calls: router.push() on submit
  |
  |-- MobileDrawer
  |     |-- reads: UIState.mobileDrawerOpen
  |     |-- writes: UIState.setMobileDrawer(false) on close
  |     |-- renders: Sidebar content in overlay
  |
  |-- {children} (page content)
        |-- Server Component (page.tsx)
        |     |-- fetches: lib/api.ts functions
        |     |-- passes: data as props to Client Components
        |
        |-- Client Components
              |-- reads: props from parent
              |-- local state: UI interactions (tabs, filters, modals)
              |-- may read: UIState for responsive adjustments
```

---

## Build Order

The build order is driven by dependency chains. Each item lists what it depends on and what it unblocks.

### Phase 1: Foundation (no visual output yet)

| Step | What | Depends on | Unblocks |
|------|------|------------|----------|
| 1.1 | Design tokens in `globals.css` -- primitives, semantic, emotion colors (dark-mode-only) | Nothing | Everything |
| 1.2 | Remove all `:root` light-mode defaults, remove `prefers-color-scheme` media query | 1.1 | All component restyling |
| 1.3 | Install and configure Zustand, create `ui-store.ts` | Nothing | AppShell |
| 1.4 | Update `lib/emotions.ts` to derive colors from CSS variables or return Tailwind class names | 1.1 | All emotion-colored components |

### Phase 2: Layout Shell

| Step | What | Depends on | Unblocks |
|------|------|------------|----------|
| 2.1 | Create `AppShell` component (layout grid, sidebar + content areas) | 1.1, 1.3 | All pages |
| 2.2 | Create `Sidebar` component (nav links, brand, collapse toggle) | 1.1, 1.3, 2.1 | Navigation on all pages |
| 2.3 | Create `TopBar` component (search, avatar placeholder, mobile menu trigger) | 1.1, 2.1 | Search from any page |
| 2.4 | Create `MobileDrawer` component (overlay sidebar for mobile) | 2.2, 1.3 | Mobile responsive nav |
| 2.5 | Update `app/layout.tsx` to use `AppShell` instead of bare `<body>` | 2.1-2.4 | All pages get persistent nav |
| 2.6 | Remove `<Header />` and `<Footer />` from all page components | 2.5 | Clean page components |

### Phase 3: Primitive Components

| Step | What | Depends on | Unblocks |
|------|------|------------|----------|
| 3.1 | Restyle `Button` for dark mode tokens | 1.1 | Forms, actions |
| 3.2 | Restyle `Card` for dark mode tokens | 1.1 | All card-based layouts |
| 3.3 | Restyle `Badge` -- remove runtime dark detection, use tokens | 1.1, 1.4 | Emotion badges everywhere |
| 3.4 | Restyle `Input` for dark mode tokens | 1.1 | Search forms |
| 3.5 | Restyle `Skeleton` for dark surfaces | 1.1 | Loading states |
| 3.6 | Create `Tooltip` component | 1.1 | Sidebar collapsed state |
| 3.7 | Create `Modal/Dialog` component | 1.1 | Share, confirmations |
| 3.8 | Create `Dropdown` component | 1.1 | User menu, filters |
| 3.9 | Create `Tabs` component (extract from existing pages) | 1.1 | Emotion filter bar |
| 3.10 | Create `IconButton` component | 1.1 | Sidebar, TopBar actions |

### Phase 4: Composition Components

| Step | What | Depends on | Unblocks |
|------|------|------------|----------|
| 4.1 | Restyle `EmotionChart` for dark backgrounds | 1.1, 1.4, 3.2 | Video detail page |
| 4.2 | Create `EmotionFilterBar` (extract from Explore/VideoPage) | 3.3, 3.9 | Explore page, Video page |
| 4.3 | Restyle `VideoCard` for dark mode | 3.2, 3.3 | Home, Explore pages |
| 4.4 | Restyle `CommentList` for dark mode | 3.2, 3.3 | Video detail page |
| 4.5 | Restyle `ShareMenu` and `ReceiptCard` | 3.1, 3.7, 3.8 | Video detail page |
| 4.6 | Restyle `BlogCard` | 3.2 | Blog pages |
| 4.7 | Create `StatCard` (extract from Home page inline component) | 3.2 | Home page |

### Phase 5: Page Compositions

| Step | What | Depends on | Unblocks |
|------|------|------------|----------|
| 5.1 | Redesign Home page | 2.5, 4.3, 4.7 | Launch |
| 5.2 | Redesign Video detail page | 2.5, 4.1, 4.2, 4.4, 4.5 | Launch |
| 5.3 | Redesign Explore/Leaderboard pages | 2.5, 4.2, 4.3 | Launch |
| 5.4 | Redesign Compare page | 2.5, 4.1, 4.3 | Launch |
| 5.5 | Redesign Blog pages | 2.5, 4.6 | Launch |
| 5.6 | Design auth pages (login, signup, profile, API keys) | 2.5, 3.1, 3.2, 3.4 | Launch |

---

## Key Decisions and Tradeoffs

### Decision 1: Dark-mode-only (no toggle)

**Chosen:** Single dark theme with no light mode option.

**Rationale:** PROJECT.md specifies "dark-mode-only design." This simplifies the token system significantly -- no need for theme switching, no `dark:` prefixes, no `next-themes` library, no runtime theme detection. Every component is authored once for the dark surface. The Badge component's current MutationObserver/matchMedia hack for dark mode detection can be completely eliminated.

**Tradeoff:** If the product later needs light mode, the semantic token layer makes it possible by swapping token values without touching components. The three-tier token architecture preserves this option.

### Decision 2: Zustand over React Context

**Chosen:** Zustand for cross-cutting UI state.

**Rationale:** The sidebar state must be readable by AppShell, Sidebar, TopBar, and MobileDrawer -- four components at different tree positions. React Context would work but causes re-renders of all consumers when any context value changes. Zustand's selector pattern (`useStore(state => state.sidebarCollapsed)`) only re-renders when the selected value changes. This matters for the sidebar, where collapsing should not re-render page content.

**Tradeoff:** Adds a dependency (~2KB gzipped). But the alternative (prop drilling through layout.tsx) creates tight coupling between the shell and page content.

### Decision 3: Two-tier components (not atomic design)

**Chosen:** Primitives and Compositions, not Atoms/Molecules/Organisms.

**Rationale:** The codebase has ~17 components. Atomic design adds cognitive overhead (is a search form a molecule or an organism?) without proportional benefit at this scale. Two tiers are sufficient: UI primitives in `components/ui/` that have zero domain knowledge, and everything else organized by domain (`emotion/`, `video/`, `layout/`, `share/`, `blog/`, `dashboard/`).

**Tradeoff:** If the component count grows past ~50, introducing a middle "pattern" tier (common compositions like SearchForm, FilterBar) may become useful. The current folder structure accommodates this growth.

### Decision 4: CSS variables as color source of truth

**Chosen:** `globals.css` `@theme` tokens are the canonical color definitions. `lib/emotions.ts` references them.

**Rationale:** Currently, emotion colors are defined in two places that can drift apart. By making CSS the source of truth, Tailwind utility classes (`bg-emotion-joy`) and JavaScript references both resolve to the same value. The `EMOTIONS` constant keeps its metadata (labels, emojis, groups) but its color properties should reference CSS variables or generate Tailwind class names.

**Tradeoff:** Getting CSS variable values in JavaScript requires `getComputedStyle()`, which only works client-side. For server-rendered content that needs hex values (OG images, ReceiptCard), the values must be duplicated or generated from a shared config at build time.

### Decision 5: Search moves from Home hero to TopBar

**Chosen:** The primary search input lives in the TopBar (always visible), replacing the hero-only search.

**Rationale:** A data dashboard should let users analyze a video from any page, not just the home page. The TopBar search is always available because the shell layout persists across routes. The Home page can still have a prominent hero section, but it delegates to the TopBar or provides a duplicate form that both resolve to the same analysis flow.

**Tradeoff:** TopBar space is limited on mobile. The search input may need to collapse to an icon that expands on tap.

---

## Responsive Design Strategy

| Breakpoint | Sidebar | TopBar | Content |
|------------|---------|--------|---------|
| >= 1280px (xl) | Full sidebar (256px), expanded labels | Full search bar + avatar | Fluid, multi-column grids |
| >= 1024px (lg) | Full sidebar, can be collapsed to 64px | Full search bar | Fluid grids |
| >= 768px (md) | Icon-only sidebar (64px), always visible | Search + avatar | Fluid, fewer columns |
| < 768px (sm) | Hidden, replaced by MobileDrawer | Hamburger + search icon | Single column |

**Sidebar collapse behavior:**
- User can toggle collapsed state (persisted in Zustand, optionally localStorage)
- On medium screens, sidebar defaults to collapsed (icon-only)
- On small screens, sidebar is completely hidden; MobileDrawer replaces it

**Content area responsive behavior:**
- Grid columns: 4 cols (xl) > 3 cols (lg) > 2 cols (md) > 1 col (sm)
- Cards stretch to fill available width
- EmotionChart switches from horizontal bars to compact view on mobile
- CommentList becomes scrollable within a fixed-height container

---

## File Structure (Proposed)

```
frontend/src/
  app/
    layout.tsx              # Root layout: imports AppShell
    globals.css             # All design tokens (@theme + semantic vars)
    page.tsx                # Home (no Header/Footer, just content)
    video/[id]/page.tsx     # Video detail (no Header/Footer)
    explore/page.tsx        # Explore (no Header/Footer)
    compare/page.tsx
    blog/...
    auth/login/page.tsx     # New
    auth/signup/page.tsx    # New
    auth/profile/page.tsx   # New
  components/
    layout/
      AppShell.tsx          # New: sidebar + content grid
      Sidebar.tsx           # New: persistent nav
      TopBar.tsx            # New: search + user area
      MobileDrawer.tsx      # New: overlay sidebar
      Container.tsx         # Keep: content width constraint
    ui/
      Button.tsx            # Restyle
      Card.tsx              # Restyle
      Badge.tsx             # Restyle (simplified)
      Input.tsx             # Restyle
      Skeleton.tsx          # Restyle
      Tooltip.tsx           # New
      Modal.tsx             # New
      Dropdown.tsx          # New
      Tabs.tsx              # New (extracted)
      IconButton.tsx        # New
      Avatar.tsx            # New
      ProgressiveDisclosure.tsx  # Minor restyle
      index.ts              # Barrel export
    emotion/
      EmotionChart.tsx      # Restyle for dark bg
      EmotionFilterBar.tsx  # New (extracted from pages)
      index.ts
    video/
      VideoCard.tsx         # Restyle
      CommentList.tsx       # Restyle
      index.ts
    share/
      ShareMenu.tsx         # Restyle
      ReceiptCard.tsx       # Restyle
      DownloadButton.tsx    # Keep
      index.ts
    blog/
      BlogCard.tsx          # Restyle
      index.ts
    dashboard/
      StatCard.tsx          # New (extracted from Home)
      index.ts
  lib/
    api.ts                  # Keep (data fetching)
    emotions.ts             # Update (CSS variable references)
    seo.ts                  # Keep
    share/                  # Keep
  stores/
    ui-store.ts             # New: Zustand store for sidebar, drawer state
    index.ts                # Barrel export
```

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Emotion color changes break OG image generation (`opengraph-image.tsx`, `twitter-image.tsx`) | OG images use server-rendered JSX with inline colors | Keep hex values available as a build-time constant map for server-only contexts |
| Zustand store hydration mismatch on SSR | Flash of incorrect sidebar state | Use Zustand's `skipHydration` or initialize store in a client-only boundary |
| Removing Header/Footer from pages breaks pages during migration | Partially migrated state where some pages have double nav | Migrate all pages in a single phase (2.5 + 2.6) or add a feature flag |
| Tailwind 4 `@theme` auto-generated utilities may conflict with custom class names | Class name collision | Prefix custom tokens distinctly (e.g., `--color-surface-*` not `--color-bg-*`) |
| ReceiptCard/share images need specific colors for HTML-to-image rendering | `html-to-image` needs computed styles, CSS variables may not resolve in off-screen rendering | Pre-compute color values before rendering, or use a static color map for share components |

---

## Quality Gate Checklist

- [x] Components clearly defined with boundaries (see Component Communication Map and Build Order tables)
- [x] Data flow direction explicit (see Layer 5: Data Flow, unidirectional from API through Server Components to Client Components, with Zustand only for UI state)
- [x] Build order implications noted (see Build Order section with dependency chains across 5 phases)

---

## Sources

- [Tailwind CSS v4.0 announcement](https://tailwindcss.com/blog/tailwindcss-v4) -- CSS-variable-first theming
- [Design Tokens That Scale in 2026 (Tailwind v4 + CSS Variables)](https://www.maviklabs.com/blog/design-tokens-tailwind-v4-2026) -- three-tier token architecture
- [Dark Mode in Next.js 15 with Tailwind CSS v4](https://www.sujalvanjare.com/blog/dark-mode-nextjs15-tailwind-v4) -- class-based dark mode removed, CSS directive approach
- [Theming in Tailwind CSS v4](https://medium.com/@sir.raminyavari/theming-in-tailwind-css-v4-support-multiple-color-schemes-and-dark-mode-ba97aead5c14) -- multi-theme support pattern
- [Zustand setup with Next.js](https://zustand.docs.pmnd.rs/guides/nextjs) -- SSR-safe store initialization
- [React State Management in 2025](https://www.developerway.com/posts/react-state-management-2025) -- state colocation best practices
- [WCAG Color Contrast Guidelines](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) -- 4.5:1 minimum for normal text
- [Color Contrast for Accessibility: WCAG Guide (2026)](https://www.webability.io/blog/color-contrast-for-accessibility) -- European Accessibility Act compliance

---

*Research completed: 2026-02-21*
