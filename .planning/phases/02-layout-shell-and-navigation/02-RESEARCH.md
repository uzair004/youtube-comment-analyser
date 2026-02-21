# Phase 2: Layout Shell and Navigation - Research

**Researched:** 2026-02-21
**Domain:** Persistent sidebar layout, responsive navigation, mobile drawer, top bar search
**Confidence:** HIGH

## Summary

Phase 2 transforms the app from a Header/Footer per-page layout to a persistent sidebar shell in the root layout. The current app has no persistent navigation -- every page individually renders `<Header />` and `<Footer />`, and users on `/video/[id]` have no sidebar or consistent way to navigate. The sidebar must be collapsible (icon-only mode), persist its state across navigations, and convert to a drawer overlay on mobile (<768px). A top bar with a YouTube URL search input and user avatar menu must be accessible from every page.

The primary technical decision is whether to use shadcn/ui's built-in Sidebar component or build a custom sidebar. The research strongly recommends **shadcn/ui Sidebar** -- it provides collapsible behavior (offcanvas, icon, none), mobile Sheet drawer integration, cookie-based state persistence, keyboard shortcut (Cmd+B), and a composable sub-component system (SidebarProvider, SidebarMenu, SidebarMenuButton, SidebarTrigger, SidebarRail, SidebarInset) all out of the box. This eliminates hundreds of lines of custom code for accessibility, focus management, and responsive behavior.

**Critical prerequisite:** shadcn/ui has NOT been initialized in this project. There is no `components.json`, no `lib/utils.ts` (cn helper), no Radix dependencies, no lucide-react icons, and no tailwind-merge. Phase 2 must bootstrap shadcn/ui before adding the Sidebar component. This is a one-time setup that all subsequent phases benefit from.

**Primary recommendation:** Initialize shadcn/ui, install the Sidebar + Sheet components, build the AppShell in root layout.tsx with SidebarProvider + SidebarInset, then migrate all pages to remove their individual Header/Footer imports.

<phase_requirements>

## Phase Requirements

| ID      | Description                                                                                        | Research Support                                                                                                                                                                                                              |
| ------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NAV-01  | Persistent sidebar navigation visible on all pages with brand logo, nav links, and collapse toggle | shadcn/ui Sidebar component placed in root layout.tsx persists across all App Router navigations. SidebarHeader for brand, SidebarMenu for nav links, SidebarTrigger for collapse toggle.                                     |
| NAV-02  | Sidebar collapses to icon-only mode on user toggle, persists preference across navigations         | shadcn/ui Sidebar `collapsible="icon"` mode. State persisted via `sidebar_state` cookie (built into SidebarProvider). Cookie read in server layout via `cookies()` and passed as `defaultOpen`.                               |
| NAV-03  | Mobile drawer overlay replaces sidebar on viewports under 768px                                    | shadcn/ui Sidebar automatically renders as Sheet (drawer overlay) on mobile. `useSidebar().isMobile` detects viewport. `openMobile`/`setOpenMobile` control drawer state. No content shifting.                                |
| NAV-04  | Top bar with search input accessible from any page                                                 | Custom TopBar component in root layout, alongside Sidebar inside SidebarInset. Contains search form with `extractVideoId()` logic (already exists in page.tsx, needs extraction to shared utility).                           |
| NAV-05  | User avatar and account menu in top bar (links to profile, API keys, logout)                       | DropdownMenu (shadcn/ui) in TopBar. Avatar placeholder initially (no auth system exists yet). Links to future auth routes (/profile, /api-keys). Logout is a placeholder action.                                              |
| NAV-06  | Active route highlighted in sidebar navigation                                                     | `usePathname()` from `next/navigation` compared against nav link hrefs. `data-active` attribute or `isActive` prop on SidebarMenuButton applies active styling.                                                               |
| ANIM-03 | Smooth sidebar collapse/expand animation                                                           | shadcn/ui Sidebar has built-in CSS transitions for collapse/expand. For enhanced smoothness, the `transition-[width,padding]` CSS properties handle the width change. Optional: Motion `layout` animation for content reflow. |

</phase_requirements>

## Standard Stack

### Core

| Library                  | Version    | Purpose                                           | Why Standard                                                                                                                                                        |
| ------------------------ | ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shadcn/ui (Sidebar)      | latest CLI | Persistent collapsible sidebar with mobile drawer | Official sidebar primitive with Radix accessibility, Sheet mobile integration, cookie persistence, keyboard shortcut. Eliminates 500+ lines of custom sidebar code. |
| shadcn/ui (Sheet)        | latest CLI | Mobile drawer overlay                             | Radix Dialog-based overlay used internally by Sidebar for mobile viewport. Slides from left edge, no content shift.                                                 |
| shadcn/ui (DropdownMenu) | latest CLI | User avatar menu in top bar                       | Accessible dropdown with keyboard navigation, focus trapping, and Radix primitives.                                                                                 |
| shadcn/ui (Tooltip)      | latest CLI | Icon-only sidebar labels when collapsed           | Shows nav link labels on hover when sidebar is in icon-only mode.                                                                                                   |
| lucide-react             | 0.575.x    | Navigation and action icons                       | shadcn/ui's default icon set. Tree-shakable. Nav icons: Home, Compass, GitCompare, BookOpen, Search, User, Settings, LogOut, PanelLeftClose, ChevronLeft.           |

### Supporting

| Library                        | Version | Purpose                           | When to Use                                                                                            |
| ------------------------------ | ------- | --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| class-variance-authority (cva) | 0.7.x   | Component variant definitions     | Installed by shadcn init. Used for Button, Badge variant styling.                                      |
| tailwind-merge                 | 3.5.x   | Tailwind class deduplication      | Installed by shadcn init. Powers the `cn()` utility in lib/utils.ts.                                   |
| clsx                           | 2.1.x   | Conditional className composition | Installed by shadcn init. Used alongside tailwind-merge.                                               |
| tw-animate-css                 | 1.4.x   | Tailwind v4 animation utilities   | Installed by shadcn init. Provides animate-in, slide-in-from-left, etc. for Sheet/Sidebar transitions. |

### Alternatives Considered

| Instead of               | Could Use                    | Tradeoff                                                                                                                                                                      |
| ------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shadcn/ui Sidebar        | Custom div + Zustand         | Full control but 500+ lines of accessibility code (focus trapping, aria-expanded, keyboard nav). No cookie persistence built-in. Not worth the effort for a standard sidebar. |
| shadcn/ui Sidebar        | Headless UI                  | Fewer primitives than Radix, no sidebar block, no Sheet integration. Would require building the sidebar shell from Dialog/Popover primitives.                                 |
| shadcn/ui Sheet (mobile) | Custom CSS off-canvas drawer | Misses focus trapping, scroll lock, backdrop click-to-close, and aria-hidden on content behind drawer. Accessibility is hard to get right.                                    |
| Cookie persistence       | localStorage + Zustand       | Works but causes hydration mismatch (server renders default state, client reads localStorage). Cookie approach lets server render correct state immediately.                  |
| lucide-react             | Heroicons                    | Visual inconsistency with shadcn/ui defaults. Would need to override icon references in all shadcn components.                                                                |

**Installation:**

```bash
# Step 1: Initialize shadcn/ui (creates components.json, lib/utils.ts, installs dependencies)
cd frontend && npx shadcn@latest init

# Step 2: Add required components
npx shadcn@latest add sidebar sheet dropdown-menu tooltip separator avatar button input
```

**Note:** `shadcn init` will automatically install: `@radix-ui/*`, `class-variance-authority`, `tailwind-merge`, `clsx`, `tw-animate-css`, and `lucide-react`. These do NOT need to be installed separately.

## Architecture Patterns

### Recommended Project Structure

```
frontend/src/
├── app/
│   └── layout.tsx              # Root layout: SidebarProvider + AppSidebar + SidebarInset + TopBar
├── components/
│   ├── ui/                     # shadcn/ui primitives (auto-generated by CLI)
│   │   ├── sidebar.tsx         # shadcn Sidebar component (added by CLI)
│   │   ├── sheet.tsx           # Sheet component (added by CLI, used by Sidebar mobile)
│   │   ├── dropdown-menu.tsx   # DropdownMenu (added by CLI)
│   │   ├── tooltip.tsx         # Tooltip (added by CLI)
│   │   ├── separator.tsx       # Separator (added by CLI)
│   │   ├── avatar.tsx          # Avatar (added by CLI)
│   │   ├── button.tsx          # Button (added by CLI, replaces custom Button.tsx)
│   │   ├── input.tsx           # Input (added by CLI, replaces custom Input.tsx)
│   │   └── ...
│   └── layout/
│       ├── AppSidebar.tsx      # App-specific sidebar (brand + nav + footer)
│       ├── TopBar.tsx          # Search bar + user avatar menu
│       ├── NavUser.tsx         # User menu in sidebar footer (avatar + dropdown)
│       └── Container.tsx       # Keep: content width constraint
├── lib/
│   ├── utils.ts                # cn() helper (created by shadcn init)
│   ├── url.ts                  # extractVideoId() extracted from page.tsx
│   └── ...
```

### Pattern 1: Root Layout with SidebarProvider

**What:** The SidebarProvider wraps the entire app in root layout.tsx, making sidebar state available to all components via the `useSidebar()` hook.

**When to use:** Always -- this is the foundational layout pattern.

**Example:**

```typescript
// app/layout.tsx
// Source: https://ui.shadcn.com/docs/components/radix/sidebar
import { cookies } from "next/headers"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/AppSidebar"
import { TopBar } from "@/components/layout/TopBar"

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <html lang="en" suppressHydrationWarning>
      <head><meta name="color-scheme" content="dark" /></head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <SidebarProvider defaultOpen={defaultOpen}>
          <AppSidebar />
          <SidebarInset>
            <TopBar />
            <main className="flex-1 p-4 md:p-6">
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </body>
    </html>
  )
}
```

### Pattern 2: App-Specific Sidebar Component

**What:** A composition component that uses shadcn/ui Sidebar primitives to build the app's navigation.

**When to use:** This is the main sidebar component -- contains brand, nav links, and user menu.

**Example:**

```typescript
// components/layout/AppSidebar.tsx
// Source: https://ui.shadcn.com/docs/components/radix/sidebar
"use client"

import { Home, Compass, GitCompare, BookOpen } from "lucide-react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

const navItems = [
  { title: "Home", url: "/", icon: Home },
  { title: "Explore", url: "/explore", icon: Compass },
  { title: "Compare", url: "/compare", icon: GitCompare },
  { title: "Blog", url: "/blog", icon: BookOpen },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        {/* Brand logo */}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.url || pathname.startsWith(item.url + "/")}
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {/* NavUser component with avatar + dropdown */}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
```

### Pattern 3: TopBar with Search and SidebarTrigger

**What:** A top bar inside SidebarInset that contains the mobile sidebar trigger, search input, and user avatar.

**When to use:** Always visible at the top of the content area.

**Example:**

```typescript
// components/layout/TopBar.tsx
"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { Search } from "lucide-react"

export function TopBar() {
  return (
    <header className="flex h-14 items-center gap-3 border-b border-border px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="h-4" />
      {/* Search form */}
      <form className="flex-1 max-w-xl">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Paste YouTube URL..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-muted border-none text-sm"
          />
        </div>
      </form>
      {/* User avatar menu (placeholder) */}
    </header>
  )
}
```

### Pattern 4: Cookie-Based Sidebar State Persistence

**What:** shadcn/ui SidebarProvider automatically sets a `sidebar_state` cookie when open/close state changes. The server layout reads this cookie to set `defaultOpen`, preventing hydration mismatch.

**When to use:** Always -- this is how sidebar collapse preference survives page navigations and full reloads.

**Key detail:** The root layout.tsx becomes an `async` server component to use `cookies()` from `next/headers`. The SidebarProvider is a client component that reads the `defaultOpen` prop on initial render.

### Pattern 5: Mobile Responsive Behavior

**What:** shadcn/ui Sidebar automatically switches to a Sheet (drawer overlay) on mobile viewports. The `useSidebar().isMobile` flag is based on a media query (default: 768px). On mobile, `SidebarTrigger` opens the drawer instead of toggling collapse.

**When to use:** Automatic -- no custom code needed for the responsive switch.

**Key detail:** The mobile Sheet slides from the left edge as an overlay. Page content does NOT shift. The backdrop darkens and clicking it closes the drawer. The same nav content renders in both desktop sidebar and mobile drawer.

### Anti-Patterns to Avoid

- **Zustand for sidebar state:** shadcn/ui Sidebar manages its own state internally via React context (SidebarProvider). Adding Zustand creates a second source of truth. Use `useSidebar()` hook instead.
- **Custom responsive detection:** Do not use `window.matchMedia` or `useEffect` to detect mobile. shadcn/ui Sidebar uses an internal `useIsMobile()` hook that returns a consistent value.
- **Placing sidebar inside page components:** The sidebar MUST be in the root layout.tsx. Placing it in individual page components causes it to unmount and remount on navigation.
- **Keeping Header/Footer alongside sidebar:** The existing Header and Footer must be removed from all pages. The sidebar replaces the Header's navigation, and the Footer content can move to the sidebar footer or be removed.
- **Importing Sidebar in Server Components:** The AppSidebar is a client component (`"use client"`) because it uses `usePathname()`. But it is rendered by the root layout which IS a server component -- this is fine because React Server Components can render client components as children.

## Don't Hand-Roll

| Problem                                 | Don't Build                                     | Use Instead                                            | Why                                                                                                                                       |
| --------------------------------------- | ----------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Collapsible sidebar with icon-only mode | Custom width animation + state toggle           | shadcn/ui Sidebar `collapsible="icon"`                 | Handles width transition, text hiding, tooltip labels, and keyboard shortcut. 200+ lines of edge cases.                                   |
| Mobile drawer overlay                   | Custom off-canvas CSS + backdrop + scroll lock  | shadcn/ui Sidebar (auto-switches to Sheet on mobile)   | Focus trapping, aria-hidden, scroll lock, backdrop click-to-close, and swipe-to-close all built in via Radix Dialog.                      |
| Accessible dropdown menu                | Custom div with onClick toggle                  | shadcn/ui DropdownMenu                                 | Keyboard navigation (arrow keys, Enter, Escape), focus management, ARIA roles, typeahead search, sub-menus.                               |
| Sidebar state persistence               | localStorage + useEffect + hydration workaround | shadcn/ui SidebarProvider cookie                       | Cookie is readable on the server, so `defaultOpen` renders correct state in SSR. localStorage requires client-only read and causes flash. |
| Active route highlighting               | Manual string matching in each nav link         | `usePathname()` + `isActive` prop on SidebarMenuButton | shadcn/ui applies `data-active` attribute that styles automatically via Tailwind `data-[active=true]:` selector.                          |
| cn() utility for className merging      | Manual template literal concatenation           | shadcn/ui `lib/utils.ts` (tailwind-merge + clsx)       | Deduplicates conflicting Tailwind classes (e.g., `bg-red-500` + `bg-blue-500` = only `bg-blue-500`).                                      |

**Key insight:** The shadcn/ui Sidebar component is purpose-built for exactly this use case (dashboard with collapsible sidebar + mobile drawer). Building it from scratch replicates ~800 lines of tested, accessible code with zero upside.

## Common Pitfalls

### Pitfall 1: shadcn/ui Init Conflicts with Existing Components

**What goes wrong:** Running `npx shadcn@latest init` when custom Button.tsx, Input.tsx, etc. already exist in `components/ui/` creates conflicts. The init process may overwrite files or create duplicate exports.

**Why it happens:** The project has 6 hand-written UI components in `components/ui/` (Button, Card, Badge, Input, Skeleton, ProgressiveDisclosure). shadcn/ui wants to own that directory.

**How to avoid:**
1. During `shadcn init`, configure the components path to `src/components/ui` (matching existing structure).
2. After init, compare existing Button.tsx/Input.tsx with shadcn versions. The shadcn versions are more complete (variant system, size props, asChild pattern). Replace custom versions with shadcn equivalents, preserving any custom styling.
3. For components shadcn does NOT provide equivalents for (ProgressiveDisclosure), keep them alongside shadcn components.
4. Update barrel exports in `components/ui/index.ts` after adding shadcn components.

**Warning signs:** TypeScript errors about duplicate exports, components rendering with wrong styles, `cn()` undefined errors.

### Pitfall 2: Sidebar Breaks Existing Page Width Assumptions (P-02 from Research)

**What goes wrong:** All existing pages (home, video detail, explore, compare, blog) assume full-viewport width. Adding a 256px sidebar causes content overflow, broken responsive breakpoints, and horizontal scrolling.

**Why it happens:** Pages use `max-w-7xl` Container with `px-4 sm:px-6 lg:px-8` padding, calculated against full viewport. With sidebar, the content area is `viewport - 256px` on desktop and `viewport - 64px` when collapsed.

**How to avoid:**

1. shadcn/ui SidebarInset automatically handles content width -- it uses `flex-1` to fill remaining space. Pages inside SidebarInset should NOT add their own `max-w-7xl` constraints that assume full viewport.
2. The existing `Container` component with `max-w-7xl` can remain but will need testing at the new effective widths.
3. After adding the sidebar, visually test every existing page at desktop, tablet, and mobile to verify no overflow.

**Warning signs:** Horizontal scrollbar on desktop, content cut off on the right side, responsive breakpoints triggering at wrong viewport widths.

### Pitfall 3: Removing Header/Footer During Migration Creates Broken Pages

**What goes wrong:** Header and Footer are imported in 6 files (page.tsx, explore/page.tsx, compare/page.tsx, EmotionLeaderboardClient.tsx, blog/layout.tsx, plus individual blog pages). Removing them from some but not all creates a half-migrated state with pages that have double navigation or no navigation.

**Why it happens:** The migration must touch every page file that imports Header or Footer. Missing one creates an inconsistency.

**How to avoid:**

1. Map all files that import Header/Footer before starting removal. Current files:
   - `app/page.tsx` (Header + Footer)
   - `app/explore/page.tsx` (Header + Footer)
   - `app/compare/page.tsx` (Header + Footer, appears twice for different states)
   - `app/explore/[emotion]/EmotionLeaderboardClient.tsx` (Header + Footer)
   - `app/blog/layout.tsx` (Header + Footer)
2. Remove all imports in a single commit after the sidebar is working.
3. After removal, the existing `components/layout/Header.tsx` and `Footer.tsx` files should be deleted (not just unused) to prevent accidental re-import.
4. The layout barrel export (`components/layout/index.ts`) must be updated to remove Header and Footer exports.

**Warning signs:** TypeScript compilation errors about missing imports, pages rendering without any navigation, pages rendering with both sidebar and old header.

### Pitfall 4: Blog Sub-Layout Conflicts with Root Layout Shell

**What goes wrong:** The blog section has its own layout at `app/blog/layout.tsx` that wraps content in `<Header />` + `<Footer />` + `<div className="min-h-screen flex flex-col">`. After adding the sidebar to the root layout, the blog layout creates a nested shell (sidebar > blog layout > content) with redundant Header/Footer and conflicting flex containers.

**Why it happens:** Next.js App Router nests layouts -- blog/layout.tsx renders INSIDE layout.tsx. The root layout now provides the navigation shell, so the blog layout must be simplified.

**How to avoid:**

1. Strip the blog layout to only its metadata export and a pass-through `{children}` (similar to how explore/layout.tsx already works).
2. Remove Header and Footer from blog/layout.tsx.
3. Keep the metadata (title template, description, OpenGraph) -- only the visual wrapper changes.

**Warning signs:** Double sidebar, double header, CSS flex conflicts causing content to overflow or collapse to zero height.

### Pitfall 5: Sidebar CSS Variables Conflict with Existing Token System

**What goes wrong:** shadcn/ui Sidebar defines its own CSS variables (`--sidebar-background`, `--sidebar-foreground`, `--sidebar-accent`, etc.) in the sidebar.tsx component file. These may conflict with or override the existing semantic tokens (`--background`, `--foreground`, `--accent`) defined in globals.css.

**Why it happens:** shadcn/ui assumes its default dark theme colors. The project has a custom dark palette from Phase 1 that differs from shadcn defaults.

**How to avoid:**

1. After installing the Sidebar component, update the sidebar CSS variables in globals.css to use the project's existing semantic tokens:
   ```css
   :root {
     --sidebar-background: var(
       --background
     ); /* or --card for slightly lighter */
     --sidebar-foreground: var(--foreground);
     --sidebar-primary: var(--primary);
     --sidebar-primary-foreground: var(--primary-foreground);
     --sidebar-accent: var(--muted);
     --sidebar-accent-foreground: var(--foreground);
     --sidebar-border: var(--border);
     --sidebar-ring: var(--primary);
   }
   ```
2. Test that sidebar background, text, and hover states match the existing dark theme.

**Warning signs:** Sidebar appears in a different shade of dark than the rest of the app, hover states are jarring, active item colors do not match the brand purple.

### Pitfall 6: Search Form Needs extractVideoId() Shared Utility

**What goes wrong:** The YouTube URL parsing logic (`extractVideoId()`) is currently defined as a local function inside `app/page.tsx`. The TopBar search form needs the same logic, but importing from a page file is not possible.

**Why it happens:** The function was written for the home page hero search and was never extracted.

**How to avoid:**

1. Extract `extractVideoId()` from `app/page.tsx` to a shared utility file (e.g., `lib/url.ts`).
2. Update `app/page.tsx` to import from the new location.
3. Use the same utility in the TopBar search form.

**Warning signs:** Duplicated URL parsing logic, inconsistent parsing behavior between home page and top bar.

## Code Examples

Verified patterns from official sources:

### shadcn/ui Sidebar Installation

```bash
# Source: https://ui.shadcn.com/docs/installation/next
cd frontend

# Initialize shadcn (creates components.json, lib/utils.ts)
npx shadcn@latest init

# Add sidebar and supporting components
npx shadcn@latest add sidebar sheet dropdown-menu tooltip separator avatar button input
```

### Sidebar CSS Variables for Dark Theme

```css
/* Source: https://ui.shadcn.com/docs/components/radix/sidebar */
/* Add to globals.css :root block */
:root {
  /* Sidebar-specific tokens mapped to existing semantic tokens */
  --sidebar-background: var(--card);
  --sidebar-foreground: var(--foreground);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: var(--muted);
  --sidebar-accent-foreground: var(--foreground);
  --sidebar-border: var(--border);
  --sidebar-ring: var(--primary);
}
```

### Cookie-Based State Persistence in Server Layout

```typescript
// Source: https://ui.shadcn.com/docs/components/radix/sidebar
import { cookies } from "next/headers"

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  )
}
```

### Active Route Detection

```typescript
// Source: Next.js docs + shadcn/ui Sidebar
"use client"
import { usePathname } from "next/navigation"

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(href + "/")
}

// Usage in SidebarMenuButton:
<SidebarMenuButton isActive={isRouteActive(pathname, item.url)} />
```

### extractVideoId Shared Utility

```typescript
// lib/url.ts -- extracted from app/page.tsx
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}
```

## State of the Art

| Old Approach                                                               | Current Approach                                       | When Changed                      | Impact                                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------- | ---------------------------------------------------------------------------- |
| Custom sidebar with `useEffect` + `window.matchMedia` for mobile detection | shadcn/ui Sidebar with built-in `useIsMobile()` hook   | shadcn Sidebar released 2024-2025 | No custom responsive detection needed                                        |
| localStorage for sidebar state                                             | Cookie-based persistence via SidebarProvider           | shadcn Sidebar built-in           | Server-side rendering of correct state (no flash)                            |
| Zustand for sidebar open/close state                                       | SidebarProvider React context with `useSidebar()` hook | shadcn Sidebar pattern            | One less dependency; state managed by the component that owns it             |
| Framer Motion `import { motion } from "framer-motion"`                     | Motion `import { motion } from "motion/react"`         | Rebrand in 2024-2025              | Same library, new import path. motion/react is the correct import for React. |
| Tailwind v3 `dark:` prefix toggle                                          | Tailwind v4 `@theme` with unconditional dark values    | Tailwind CSS v4                   | No dark: prefix needed. Already implemented in Phase 1.                      |

**Deprecated/outdated:**

- `framer-motion` package: Rebranded to `motion`. Import from `motion/react`, not `framer-motion`.
- `next-themes` for dark-only: Not needed in this project. Phase 1 established dark-only via `:root` + `color-scheme: dark` meta. shadcn/ui Sidebar needs only the CSS variables, not a theme provider.
- Zustand for sidebar: Research initially recommended Zustand (in ARCHITECTURE.md), but shadcn/ui Sidebar's built-in SidebarProvider + cookie persistence makes Zustand unnecessary for this specific use case. Zustand may still be useful in later phases for other cross-cutting UI state (emotion filters, etc.).

## Open Questions

1. **shadcn/ui Button vs existing custom Button.tsx**

   - What we know: The existing Button.tsx has custom variant styling (loading state, gradient support) that works with the current dark theme. shadcn/ui Button has a different variant system (default, destructive, outline, secondary, ghost, link).
   - What's unclear: Whether replacing custom Button with shadcn Button will break existing usages across 15+ files.
   - Recommendation: During shadcn init, install shadcn Button. Then manually merge the custom loading state prop and gradient variant into the shadcn Button. This is the recommended pattern -- shadcn components are owned code that you modify. Test all existing Button usages after the merge.

2. **User avatar menu without auth system**

   - What we know: NAV-05 requires avatar menu with profile/API keys/logout links. No auth system exists yet (Phase 6 scope). No session management, no user data.
   - What's unclear: What the avatar menu should show/do before auth exists.
   - Recommendation: Render a generic avatar (Lucide User icon or initials "U") with a dropdown containing disabled/placeholder links to Profile, API Keys, and Sign Out. The links navigate to their future routes but the pages will not exist until Phase 6. This satisfies the structural requirement without blocking on auth implementation.

3. **Footer content disposition**
   - What we know: The current Footer has brand info, links (About, Privacy, Terms), and social links. The sidebar replaces the Header, but what happens to Footer content?
   - What's unclear: Whether footer content should move to sidebar footer, be removed entirely, or remain at the bottom of the main content area.
   - Recommendation: Remove the full-width Footer component. Move essential legal links (Privacy, Terms) to the SidebarFooter area as small text links below the user menu. Social links can be dropped (they currently link to "#" placeholders).

## Sources

### Primary (HIGH confidence)

- [shadcn/ui Sidebar documentation](https://ui.shadcn.com/docs/components/radix/sidebar) - Full component API, sub-components, useSidebar hook, collapsible modes, CSS variables, cookie persistence
- [shadcn/ui Sheet documentation](https://ui.shadcn.com/docs/components/radix/sheet) - Mobile drawer overlay component
- [shadcn/ui Installation for Next.js](https://ui.shadcn.com/docs/installation/next) - Init process, components.json, Tailwind v4 support
- [shadcn/ui Tailwind v4 guide](https://ui.shadcn.com/docs/tailwind-v4) - @theme inline pattern, CSS variable integration
- [Zustand setup with Next.js](https://zustand.docs.pmnd.rs/guides/nextjs) - SSR-safe store initialization (evaluated but not needed for sidebar)
- [Next.js App Router layouts](https://nextjs.org/docs/app/building-your-application/routing/layouts-and-templates) - Persistent layout architecture

### Secondary (MEDIUM confidence)

- [Build a Dashboard with shadcn/ui (2026)](https://designrevision.com/blog/shadcn-dashboard-tutorial) - Real-world dashboard implementation patterns
- [shadcn Sidebar state persistence blog](https://adiletsatylganov.medium.com/how-to-keep-shadcn-sidebar-state-when-reloading-a-page-client-side-90310a146fe0) - Cookie persistence implementation details
- [Motion layout animations](https://motion.dev/docs/react-layout-animations) - Sidebar collapse/expand animation reference

### Tertiary (LOW confidence)

- [shadcn/ui SidebarProvider persistence issue #9189](https://github.com/shadcn-ui/ui/issues/9189) - Potential issue with Next.js 16 (not applicable to Next.js 15)
- [shadcn/ui defaultOpen issue #7340](https://github.com/shadcn-ui/ui/issues/7340) - Discussion about defaultOpen prop behavior

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH - shadcn/ui Sidebar is the standard solution for collapsible responsive sidebars in Next.js. Official docs, verified API, real-world usage confirmed.
- Architecture: HIGH - SidebarProvider in root layout + cookie persistence is the documented pattern. Next.js App Router persistent layouts are well-understood.
- Pitfalls: HIGH - All pitfalls identified from direct codebase analysis (which files import Header/Footer, existing component conflicts, CSS variable conflicts) rather than speculation.

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable libraries, unlikely to change)
