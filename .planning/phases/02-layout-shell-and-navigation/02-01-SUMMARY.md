---
phase: 02-layout-shell-and-navigation
plan: 01
subsystem: ui
tags: [shadcn-ui, sidebar, navigation, layout, tailwind-v4, radix-ui, lucide-react]

# Dependency graph
requires:
  - phase: 01-design-system-foundation
    provides: three-tier design token system, dark-only CSS variables, Tailwind v4 config
provides:
  - shadcn/ui initialized with components.json and cn() utility
  - Sidebar shell (AppSidebar) with nav links, brand, collapse, user menu
  - TopBar with YouTube URL search and sidebar trigger
  - NavUser dropdown with Profile, API Keys, Sign Out
  - Root layout wrapping all pages in SidebarProvider + SidebarInset
  - Cookie-based sidebar collapse state persistence
  - Sidebar CSS variables mapped to existing dark theme tokens
affects: [02-02-PLAN, all future page plans, auth integration (Phase 6)]

# Tech tracking
tech-stack:
  added: [shadcn/ui, class-variance-authority, clsx, tailwind-merge, tw-animate-css, radix-ui, lucide-react]
  patterns: [shadcn component installation, sidebar shell layout, cookie-based server-side state]

key-files:
  created:
    - frontend/components.json
    - frontend/src/lib/utils.ts
    - frontend/src/components/layout/AppSidebar.tsx
    - frontend/src/components/layout/TopBar.tsx
    - frontend/src/components/layout/NavUser.tsx
    - frontend/src/components/ui/sidebar.tsx
    - frontend/src/components/ui/sheet.tsx
    - frontend/src/components/ui/dropdown-menu.tsx
    - frontend/src/components/ui/tooltip.tsx
    - frontend/src/components/ui/separator.tsx
    - frontend/src/components/ui/avatar.tsx
    - frontend/src/hooks/use-mobile.ts
  modified:
    - frontend/src/app/layout.tsx
    - frontend/src/app/globals.css
    - frontend/src/components/ui/button.tsx
    - frontend/src/components/ui/input.tsx
    - frontend/src/components/ui/skeleton.tsx
    - frontend/src/components/ui/index.ts
    - frontend/src/components/layout/index.ts
    - frontend/package.json

key-decisions:
  - "Restored dark-only token architecture after shadcn init overwrote with light/dark dual-mode oklch values"
  - "Mapped sidebar CSS variables to existing semantic tokens (--sidebar: var(--card)) for visual consistency"
  - "Merged custom loading prop into shadcn Button while preserving full variant system"
  - "Preserved error/label props in shadcn Input to maintain backward compatibility"
  - "Renamed Button/Input/Skeleton to lowercase convention for shadcn ecosystem consistency"
  - "Used shadcn's built-in cookie persistence (sidebar_state) read server-side in async layout"

patterns-established:
  - "shadcn component pattern: install via npx shadcn add, components go to src/components/ui/"
  - "Layout shell pattern: SidebarProvider > AppSidebar + SidebarInset > TopBar + main"
  - "Active route detection: usePathname() with exact match for / and prefix match for others"
  - "Sidebar collapse: collapsible='icon' with cookie persistence via sidebar_state"

requirements-completed: [NAV-01, NAV-02, NAV-03, NAV-04, NAV-05, NAV-06, ANIM-03]

# Metrics
duration: 11min
completed: 2026-02-21
---

# Phase 02 Plan 01: Sidebar Shell and Navigation Summary

**shadcn/ui sidebar shell with 4 nav links, collapsible icon mode, cookie persistence, YouTube URL search bar, and user avatar dropdown wrapping all pages via root layout**

## Performance

- **Duration:** 11 min
- **Started:** 2026-02-21T00:34:16Z
- **Completed:** 2026-02-21T00:45:32Z
- **Tasks:** 2
- **Files modified:** 24

## Accomplishments
- Initialized shadcn/ui for Tailwind v4 dark-only project with all required components
- Built persistent sidebar with brand logo, nav links (Home, Explore, Compare, Blog), active route highlighting, and icon-only collapse mode
- Created top bar with sidebar trigger and YouTube URL search form using existing extractVideoId utility
- Wired everything into async root layout with server-side cookie reading for sidebar state persistence

## Task Commits

Each task was committed atomically:

1. **Task 1: Initialize shadcn/ui and configure for dark-mode project** - `5e8d929` (feat)
2. **Task 2: Build AppSidebar, TopBar, NavUser and wire into root layout** - `cad28fc` (feat)

## Files Created/Modified
- `frontend/components.json` - shadcn/ui configuration
- `frontend/src/lib/utils.ts` - cn() className merge utility
- `frontend/src/components/layout/AppSidebar.tsx` - Sidebar with brand, nav links, collapse toggle, user menu
- `frontend/src/components/layout/TopBar.tsx` - Top bar with sidebar trigger and YouTube URL search
- `frontend/src/components/layout/NavUser.tsx` - User avatar dropdown with Profile, API Keys, Sign Out
- `frontend/src/components/ui/sidebar.tsx` - shadcn sidebar primitives (SidebarProvider, Sidebar, SidebarInset, etc.)
- `frontend/src/components/ui/sheet.tsx` - Sheet component for mobile sidebar drawer
- `frontend/src/components/ui/dropdown-menu.tsx` - Dropdown menu for NavUser
- `frontend/src/components/ui/tooltip.tsx` - Tooltip for collapsed sidebar labels
- `frontend/src/components/ui/separator.tsx` - Visual separator for TopBar
- `frontend/src/components/ui/avatar.tsx` - Avatar for NavUser
- `frontend/src/hooks/use-mobile.ts` - Mobile breakpoint detection hook
- `frontend/src/app/layout.tsx` - Root layout with SidebarProvider, AppSidebar, SidebarInset, TopBar
- `frontend/src/app/globals.css` - Restored dark theme tokens + sidebar CSS variables + shadcn imports
- `frontend/src/components/ui/button.tsx` - shadcn Button with custom loading prop preserved
- `frontend/src/components/ui/input.tsx` - shadcn Input with error/label props preserved
- `frontend/src/components/ui/skeleton.tsx` - Hybrid Skeleton supporting both shadcn and original variant APIs
- `frontend/src/components/ui/index.ts` - Updated barrel exports for lowercase filenames
- `frontend/src/components/layout/index.ts` - Added AppSidebar, TopBar, NavUser exports
- `frontend/package.json` - Added shadcn/ui dependencies

## Decisions Made
- **Restored dark-only tokens:** shadcn init overwrote :root with light-mode oklch values and added .dark class. Restored original hex dark-mode values unconditionally in :root since app is dark-only. Removed .dark class block entirely.
- **Sidebar token mapping:** Used `--sidebar: var(--card)` to match sidebar background to card color for visual consistency with existing dark theme.
- **Button loading prop:** Merged the original Button's loading/spinner pattern into shadcn Button, preserving the full CVA variant system while maintaining backward compatibility.
- **Input error/label props:** shadcn Input lacks error/label support. Restored these from the original Input to avoid breaking compare page.
- **Skeleton hybrid:** Created a Skeleton that supports both the shadcn API (className-based) and the original variant API, using named + default exports.
- **Lowercase renaming:** Renamed Button.tsx/Input.tsx/Skeleton.tsx to lowercase for shadcn ecosystem consistency, using git mv two-step for case-insensitive filesystem.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Restored dark-only token architecture after shadcn init overwrote with light-mode values**
- **Found during:** Task 1 (Step 7 - globals.css review)
- **Issue:** shadcn init replaced all :root hex dark-mode values with light-mode oklch values and added a .dark class block, breaking the dark-only design
- **Fix:** Rewrote :root to restore original dark hex values, added new shadcn tokens (popover, input, ring, chart, sidebar), removed .dark class block
- **Files modified:** frontend/src/app/globals.css
- **Verification:** npm run build passes, sidebar CSS variables resolve correctly
- **Committed in:** 5e8d929 (Task 1 commit)

**2. [Rule 1 - Bug] Preserved error/label props in shadcn Input to avoid breaking compare page**
- **Found during:** Task 1 (Step 8 - build verification)
- **Issue:** shadcn Input lacks error/label props; compare/page.tsx passes error prop causing TypeScript compilation failure
- **Fix:** Added error, label, hideLabel props to shadcn Input matching original API
- **Files modified:** frontend/src/components/ui/input.tsx
- **Verification:** npm run build passes with no type errors
- **Committed in:** 5e8d929 (Task 1 commit)

**3. [Rule 1 - Bug] Preserved Skeleton variant prop for backward compatibility**
- **Found during:** Task 1 (Step 3 - component conflict review)
- **Issue:** shadcn overwrote Skeleton.tsx with a simpler version lacking the variant prop used in page.tsx and compare/page.tsx
- **Fix:** Created hybrid Skeleton supporting both shadcn API and original variant system
- **Files modified:** frontend/src/components/ui/skeleton.tsx
- **Verification:** npm run build passes, all Skeleton usages compile
- **Committed in:** 5e8d929 (Task 1 commit)

---

**Total deviations:** 3 auto-fixed (3 Rule 1 bugs from shadcn init overwriting existing components)
**Impact on plan:** All auto-fixes necessary to maintain backward compatibility with existing components. No scope creep.

## Issues Encountered
- macOS case-insensitive filesystem required two-step git mv (Button.tsx -> button-temp.tsx -> button.tsx) to rename tracked files to lowercase
- shadcn init aggressively overwrites globals.css with its own light/dark oklch token system, requiring manual restoration of the project's dark-only architecture

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Sidebar shell is in place wrapping all pages; Plan 02-02 can now remove old Header/Footer and refine page layouts
- All shadcn/ui primitives installed and ready for future component development
- NavUser dropdown has placeholder links ready for auth integration in Phase 6

---
*Phase: 02-layout-shell-and-navigation*
*Completed: 2026-02-21*
