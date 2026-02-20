# Stack Research: Dark-Mode Data Dashboard UI/UX Overhaul

> **Research type:** Stack dimension for UI/UX overhaul milestone
> **Date:** 2026-02-21
> **Scope:** Frontend only -- component library, charting, color system, animation, icons
> **Baseline:** Next.js 15 + React 19 + Tailwind CSS 4 (already in place)

---

## 1. Executive Summary

The standard 2026 stack for a dark-mode, data-rich dashboard on Next.js 15 / React 19 / Tailwind CSS 4 is:

| Layer | Pick | Version | Confidence |
|---|---|---|---|
| Component primitives | **shadcn/ui** (wraps Radix) | latest CLI | High |
| Charts | **Recharts** via shadcn/ui Chart | 3.7.x | High |
| Theme switching | **next-themes** | 0.4.x | High |
| Animation | **Motion** (formerly Framer Motion) | 12.x | High |
| CSS animations | **tw-animate-css** | 1.4.x | High |
| Icons | **Lucide React** | 0.575.x | High |
| Variant management | **class-variance-authority (cva)** | 0.7.x | High |
| Class merging | **tailwind-merge** + **clsx** | 3.5.x / 2.1.x | High |
| Toast / feedback | **Sonner** | 2.0.x | High |
| Color contrast | WCAG AA (4.5:1) + APCA advisory | N/A | High |

This stack is prescriptive. Alternatives were evaluated and rejected with rationale below.

---

## 2. Component Library: shadcn/ui

### Recommendation: `shadcn/ui` (latest CLI) -- Confidence: HIGH

**What it is:** A collection of copy-paste React components built on Radix UI primitives, styled with Tailwind CSS, and managed via a CLI that adds components directly into your codebase.

**Why shadcn/ui:**
- **Full code ownership.** Components live in your repo (`components/ui/`), not in `node_modules`. You can modify any component without forking a library.
- **Built on Radix primitives.** Every interactive component (Dialog, Dropdown, Tooltip, Popover, Tabs, Sidebar) inherits Radix's accessibility -- keyboard navigation, focus trapping, ARIA attributes -- out of the box.
- **Tailwind CSS 4 native.** As of the latest release, shadcn/ui uses `@theme inline` with CSS variables and the new CSS-first configuration pattern. No `tailwind.config.js` required.
- **Dark mode by design.** All components use CSS custom properties (e.g., `--background`, `--foreground`, `--card`, `--muted`) defined under `:root` and `.dark` pseudo-classes, making dark-mode-only trivial.
- **Dashboard-ready blocks.** Official blocks include Sidebar (collapsible, responsive), DataTable, Card, Chart, Sheet, and full dashboard layouts.
- **Ecosystem dominance.** The most widely adopted component system for Tailwind-based React apps in 2025-2026. Massive community, templates, and examples.

**Underlying primitives (installed automatically):**
- `radix-ui` 1.4.x -- headless accessible primitives
- `class-variance-authority` 0.7.x -- component variant definitions
- `tailwind-merge` 3.5.x -- deduplicates conflicting Tailwind classes
- `clsx` 2.1.x -- conditional className composition
- `tw-animate-css` 1.4.x -- Tailwind v4 compatible animation utilities

**What NOT to use:**

| Rejected | Why |
|---|---|
| **Headless UI** | Tailwind Labs product, fewer primitives than Radix, smaller ecosystem, no composable chart/dashboard blocks. |
| **MUI / Chakra UI** | Runtime CSS-in-JS (Emotion/styled-components), fights Tailwind's utility-first model, heavy bundle, opinionated theming that conflicts with custom dark palettes. |
| **Mantine** | Strong library but ships its own styling system; mixing it with Tailwind 4 creates two competing style layers. |
| **Ant Design** | Enterprise-oriented, massive bundle, its own design language clashes with custom branding goals. |
| **Custom from scratch** | Rebuilding accessible Dialog, Dropdown, Tooltip, etc. is hundreds of hours of work for zero differentiation. Radix solved this. |

---

## 3. Charts / Data Visualization: Recharts via shadcn/ui Chart

### Recommendation: `recharts` 3.7.x (via shadcn/ui `<Chart>` components) -- Confidence: HIGH

**What it is:** A composable SVG charting library built on React and D3, with shadcn/ui providing a thin integration layer (`ChartContainer`, `ChartTooltip`, `ChartLegend`) that applies your design system's CSS variables to charts automatically.

**Why Recharts + shadcn/ui Chart:**
- **shadcn/ui does not wrap Recharts.** You use raw Recharts components (`<AreaChart>`, `<BarChart>`, `<RadialBarChart>`, `<PieChart>`) and only bring in shadcn helpers for tooltip and legend styling. No lock-in.
- **React 19 compatible.** Recharts 3.x supports React 19 natively.
- **CSS variable theming.** Chart colors are defined as `--chart-1` through `--chart-5` in your CSS, matching the dark-mode system. Charts automatically adapt to theme changes.
- **Responsive out of the box.** `<ResponsiveContainer>` handles resize; `<ChartContainer>` enforces `min-h` for consistent layout.
- **Emotion/sentiment data fit.** For a YouTube comment sentiment dashboard, the key chart types are: AreaChart (sentiment over time), BarChart (emotion distribution), RadialBarChart (sentiment score gauge), PieChart (comment category breakdown). Recharts handles all of these with simple composition.

**Specific chart types for this app:**

| Data | Chart Type | Recharts Component |
|---|---|---|
| Sentiment score over time | Area / Line | `<AreaChart>` or `<LineChart>` |
| Emotion breakdown (joy, anger, etc.) | Horizontal bar | `<BarChart layout="vertical">` |
| Overall sentiment gauge | Radial bar | `<RadialBarChart>` |
| Comment category split | Donut / Pie | `<PieChart>` with inner radius |
| Top keywords / topics | Treemap | `<Treemap>` |

**What NOT to use:**

| Rejected | Why |
|---|---|
| **Nivo** (@nivo/* 0.99.x) | Excellent library with SSR support and beautiful defaults, but: (1) not integrated with shadcn/ui, so you lose automatic CSS variable theming, (2) depends on react-spring which adds bundle weight, (3) peer dependency conflicts with React 19 may require `--legacy-peer-deps`. Viable alternative if you outgrow Recharts. |
| **Tremor** | Built on Recharts itself, so it is a meta-library. Adds an abstraction layer you do not need when shadcn/ui Chart already provides the same convenience. Also ships its own design opinions that conflict with custom branding. |
| **Chart.js / react-chartjs-2** | Canvas-based (not SVG), harder to theme with CSS variables, worse React integration, no composable component model. |
| **Victory** | Declining momentum, heavier API, less community support than Recharts. |
| **D3 raw** | Too low-level for dashboard charts. Recharts already abstracts D3 appropriately. |
| **Syncfusion / Highcharts** | Commercial licenses, overkill for this project scope. |

---

## 4. Theme System: Dark-Mode-Only with next-themes

### Recommendation: `next-themes` 0.4.x + forced dark mode -- Confidence: HIGH

**What it is:** A zero-config Next.js theme provider that sets `class="dark"` on `<html>` and persists preference. For a dark-mode-only app, you force the theme to `"dark"` and skip the toggle.

**Setup pattern:**
```
// app/layout.tsx
<html suppressHydrationWarning>
  <body>
    <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
      {children}
    </ThemeProvider>
  </body>
</html>
```

**Why next-themes:**
- shadcn/ui's official dark mode documentation recommends it.
- Prevents flash-of-unstyled-content (FOUC) via script injection before hydration.
- Even for forced dark mode, using next-themes keeps the door open for a future light mode without refactoring.
- `suppressHydrationWarning` on `<html>` is required and documented.

**CSS variable architecture (Tailwind 4):**
```css
@layer base {
  .dark {
    --background: 224 71% 4%;
    --foreground: 213 31% 91%;
    --card: 224 71% 4%;
    --card-foreground: 213 31% 91%;
    --primary: 210 40% 98%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --muted: 223 47% 11%;
    --muted-foreground: 215.4 16.3% 56.9%;
    --chart-1: 220 70% 50%;
    --chart-2: 160 60% 45%;
    --chart-3: 30 80% 55%;
    --chart-4: 280 65% 60%;
    --chart-5: 340 75% 55%;
  }
}
```

Colors are defined as HSL channel values (without `hsl()` wrapper in Tailwind 4's `@theme inline` pattern), enabling `bg-background`, `text-foreground`, `bg-chart-1` etc. throughout the app.

---

## 5. Color System: WCAG AA Compliant Dark Palette

### Recommendation: WCAG 2.1 AA as baseline + APCA advisory for dark surfaces -- Confidence: HIGH

**Why dual approach:**
- **WCAG 2.1 AA (4.5:1 for normal text, 3:1 for large text/UI)** remains the legal standard globally. You must meet it for compliance claims.
- **APCA (Advanced Perceptual Contrast Algorithm)** is more accurate for dark mode. WCAG 2.x overstates contrast for dark colors -- a pair that passes 4.5:1 can be functionally unreadable on near-black backgrounds due to halation. APCA measures readability, not just contrast, and is expected to replace WCAG 2.x contrast in WCAG 3.0.
- **Practical approach:** Design to APCA Lc 75+ for body text on dark backgrounds (ensures readability), then verify every color pair passes WCAG AA 4.5:1 (ensures compliance).

**Tools for palette creation and validation:**

| Tool | Purpose |
|---|---|
| [InclusiveColors](https://www.inclusivecolors.com/) | Generate WCAG-compliant palettes from brand colors, exports Tailwind/CSS |
| [APCA Contrast Calculator](https://apcacontrast.com/) | Test dark-mode readability with perceptual accuracy |
| [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) | Quick WCAG AA/AAA pass/fail validation |
| [Coolors Contrast Checker](https://coolors.co/contrast-checker/) | Visual contrast ratio testing with preview |
| [Figma Contrast Checker Plugin](https://www.figma.com/color-contrast-checker/) | In-design contrast validation |

**Dark palette design rules:**

1. **Never use pure black (#000000).** Use a dark blue-gray (e.g., `hsl(224, 71%, 4%)`) as background to reduce halation and eye strain.
2. **Never use pure white (#FFFFFF) for body text.** Use off-white (e.g., `hsl(213, 31%, 91%)`) to soften contrast.
3. **Chart colors must pass 3:1 against the card background.** This is the WCAG AA requirement for UI components/graphics.
4. **Muted text (secondary info) must pass 4.5:1.** Do not go below `hsl(215, 16%, 57%)` on dark backgrounds.
5. **Interactive elements need visible focus rings.** Use `ring-primary/50` or similar with at least 3:1 contrast against adjacent colors.

---

## 6. Animation / Transitions: Motion (formerly Framer Motion)

### Recommendation: `motion` 12.x (import from `motion/react`) -- Confidence: HIGH

**What it is:** The production animation library for React, formerly known as Framer Motion, now rebranded as Motion. Provides declarative animations via props (`animate`, `exit`, `layout`, `whileHover`, `whileTap`), gesture recognition, scroll-triggered animations, and layout animations.

**Why Motion:**
- **React 19 compatible.** Version 12.x fully supports React 19 concurrent rendering, with React 19 in the CI test suite.
- **Declarative API.** `<motion.div animate={{ opacity: 1 }} />` -- no imperative refs or CSS keyframe management.
- **Layout animations.** Automatic smooth transitions when elements change position in the DOM -- critical for dashboard panels that reorder, expand, or collapse.
- **AnimatePresence for exit animations.** Components animate out before unmounting, essential for route transitions and modal dismissals.
- **Scroll-triggered animations.** `useScroll`, `useInView` for revealing dashboard sections as user scrolls.
- **Small incremental cost.** Tree-shakable; only imported features are bundled.

**Import pattern (post-rebrand):**
```tsx
import { motion, AnimatePresence } from "motion/react";
```

**Use cases for this app:**
- Page/route transitions (fade + slide)
- Dashboard card entrance animations (staggered)
- Chart data transitions (number counting, bar growth)
- Sidebar collapse/expand
- Modal/sheet enter/exit
- Skeleton-to-content reveal

**Complementary: tw-animate-css 1.4.x**

For simple CSS-only animations (accordion open/close, fade-in on mount), use `tw-animate-css` which provides Tailwind v4 compatible utility classes like `animate-in`, `animate-out`, `fade-in`, `slide-in-from-left`, etc. These are used by shadcn/ui components internally.

**What NOT to use:**

| Rejected | Why |
|---|---|
| **react-spring** | Lower-level, more complex API, less community adoption for dashboards, peer dependency issues with React 19. |
| **GSAP** | Powerful but imperative, not React-idiomatic, commercial license for some features. |
| **CSS-only animations everywhere** | Insufficient for layout animations, exit animations, gesture responses, and staggered orchestration. |
| **auto-animate** | Too simple -- only handles enter/exit/move, no gesture or scroll support. |

---

## 7. Icons: Lucide React

### Recommendation: `lucide-react` 0.575.x -- Confidence: HIGH

**What it is:** 1,500+ open-source SVG icons on a consistent 24x24 grid, delivered as individually tree-shakable React components.

**Why Lucide React:**
- **shadcn/ui's default icon set.** All shadcn components and examples use Lucide. Using it ensures visual consistency without configuration.
- **Tree-shakable.** `import { TrendingUp, BarChart3, MessageSquare } from "lucide-react"` -- only imported icons ship to the client.
- **Consistent design language.** 2px stroke weight, rounded joins, clean geometric shapes. Fits a bold data-rich aesthetic when sized up (24px to 20px default, 16px for inline).
- **Actively maintained.** New icons added regularly, current release is days old.
- **Customizable via props.** `size`, `strokeWidth`, `color`, `className` -- integrates with Tailwind classes directly.

**Icons particularly relevant to this app:**
- `TrendingUp`, `TrendingDown` -- sentiment direction
- `BarChart3`, `PieChart`, `Activity` -- data visualization indicators
- `MessageSquare`, `MessageCircle` -- comments
- `ThumbsUp`, `ThumbsDown` -- sentiment polarity
- `Search`, `Filter`, `SlidersHorizontal` -- controls
- `Share2`, `Download`, `Copy` -- actions
- `Youtube`, `ExternalLink` -- platform references

**What NOT to use:**

| Rejected | Why |
|---|---|
| **Heroicons** | Tailwind Labs product, good quality, but not shadcn/ui's default -- using both creates visual inconsistency. |
| **React Icons** | Mega-bundle that wraps multiple icon sets (FA, Material, etc.). Not tree-shakable by default, inconsistent design across sets. |
| **Font Awesome** | Heavy, requires font loading or separate SVG kit, commercial features gated, visual style does not match modern dashboard aesthetic. |
| **Phosphor Icons** | Good library, but smaller ecosystem than Lucide and not integrated with shadcn/ui. |
| **Tabler Icons** | Decent alternative to Lucide but less adoption in the shadcn ecosystem. |

---

## 8. Toast / Notifications: Sonner

### Recommendation: `sonner` 2.0.x -- Confidence: HIGH

**What it is:** An opinionated, accessible toast notification component for React with built-in animations, stacking, and dismissal.

**Why Sonner:**
- **shadcn/ui integration.** shadcn/ui wraps Sonner as its official toast component (`npx shadcn@latest add sonner`). Inherits your CSS variable theme automatically.
- **Beautiful dark mode defaults.** Toasts respect the `theme="dark"` prop and use your design system colors.
- **Zero-config API.** `toast.success("Analysis complete")` from anywhere -- no context providers beyond the root `<Toaster />`.

---

## 9. Full Dependency List

### New dependencies to add (UI overhaul):

```
# Component system (added via shadcn CLI, not npm directly)
npx shadcn@latest init
npx shadcn@latest add button card chart dialog dropdown-menu input
npx shadcn@latest add popover select separator sheet sidebar skeleton
npx shadcn@latest add sonner table tabs tooltip

# Direct npm installs
npm install motion@^12         # Animation (motion/react)
npm install next-themes@^0.4   # Theme provider
npm install recharts@^3.7      # Charts (also pulled by shadcn chart)
npm install lucide-react@^0.575 # Icons (also pulled by shadcn)
npm install sonner@^2          # Toasts (also pulled by shadcn sonner)
```

### Automatically installed by shadcn CLI:

```
radix-ui                      # Headless accessible primitives
class-variance-authority       # Component variant definitions
tailwind-merge                # Tailwind class deduplication
clsx                          # Conditional classNames
tw-animate-css                # Tailwind v4 animation utilities
```

### Dependencies NOT needed (already in project):

```
next              # 15.x -- already installed
react / react-dom # 19.x -- already installed
tailwindcss       # 4.x -- already installed
```

---

## 10. Architecture Notes for Downstream

### Server vs. Client Component Strategy

Charts and interactive dashboard components are inherently client-side (they need DOM access for SVG rendering, mouse events, resize observers). The recommended pattern:

- **Server Components** for: page layouts, data fetching, sidebar navigation structure, card shells, skeleton placeholders.
- **Client Components** (`"use client"`) for: chart rendering, interactive filters, search, theme provider, toast container, animated elements.
- **Suspense boundaries** around each chart/data section for progressive streaming. This keeps first-byte times under 100ms while charts hydrate independently.

### File Structure Convention

```
src/
  components/
    ui/           # shadcn/ui components (auto-generated, customizable)
    charts/       # App-specific chart compositions using Recharts
    dashboard/    # Dashboard layout components (sidebar, header, panels)
  lib/
    utils.ts      # cn() helper (tailwind-merge + clsx)
  styles/
    globals.css   # @theme inline, CSS variables, dark palette
```

### Performance Budget

- Recharts + Motion together add ~80-120KB gzipped to the client bundle. This is acceptable for a data dashboard.
- Lucide icons are tree-shaken; importing 20 icons adds ~5KB.
- shadcn/ui components add zero runtime dependency -- they are source code in your repo.

---

## 11. Verification Status

| Item | Verified Via | Date |
|---|---|---|
| shadcn/ui Tailwind v4 support | [ui.shadcn.com/docs/tailwind-v4](https://ui.shadcn.com/docs/tailwind-v4) | 2026-02-21 |
| shadcn/ui React 19 support | [ui.shadcn.com/docs/react-19](https://ui.shadcn.com/docs/react-19) | 2026-02-21 |
| Recharts 3.7.x on npm | [npmjs.com/package/recharts](https://www.npmjs.com/package/recharts) | 2026-02-21 |
| Motion 12.34.x on npm | [npmjs.com/package/motion](https://www.npmjs.com/package/motion) | 2026-02-21 |
| Lucide React 0.575.x on npm | [npmjs.com/package/lucide-react](https://www.npmjs.com/package/lucide-react) | 2026-02-21 |
| next-themes 0.4.x on npm | [npmjs.com/package/next-themes](https://www.npmjs.com/package/next-themes) | 2026-02-21 |
| tailwind-merge 3.5.x on npm | [npmjs.com/package/tailwind-merge](https://www.npmjs.com/package/tailwind-merge) | 2026-02-21 |
| tw-animate-css 1.4.x on npm | [npmjs.com/package/tw-animate-css](https://www.npmjs.com/package/tw-animate-css) | 2026-02-21 |
| Sonner 2.0.x on npm | [npmjs.com/package/sonner](https://www.npmjs.com/package/sonner) | 2026-02-21 |
| WCAG AA 4.5:1 requirement | [W3C WCAG 2.1 SC 1.4.3](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html) | 2026-02-21 |
| APCA dark mode guidance | [apcacontrast.com](https://apcacontrast.com/) | 2026-02-21 |

---

## 12. Sources

- [shadcn/ui - Tailwind v4](https://ui.shadcn.com/docs/tailwind-v4)
- [shadcn/ui - React 19](https://ui.shadcn.com/docs/react-19)
- [shadcn/ui - Dark Mode](https://ui.shadcn.com/docs/dark-mode)
- [shadcn/ui - Chart Components](https://ui.shadcn.com/docs/components/radix/chart)
- [shadcn/ui - Sidebar](https://ui.shadcn.com/docs/components/radix/sidebar)
- [Recharts on npm](https://www.npmjs.com/package/recharts)
- [Motion (formerly Framer Motion)](https://motion.dev)
- [Motion npm package](https://www.npmjs.com/package/motion)
- [Lucide React](https://lucide.dev/guide/packages/lucide-react)
- [next-themes on GitHub](https://github.com/pacocoursey/next-themes)
- [tw-animate-css on GitHub](https://github.com/Wombosvideo/tw-animate-css)
- [Sonner on npm](https://www.npmjs.com/package/sonner)
- [APCA Contrast Calculator](https://apcacontrast.com/)
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [InclusiveColors](https://www.inclusivecolors.com/)
- [Radix UI Primitives](https://www.radix-ui.com/primitives)
- [Build a Dashboard with shadcn/ui (2026)](https://designrevision.com/blog/shadcn-dashboard-tutorial)
- [React UI Libraries 2025 Comparison](https://makersden.io/blog/react-ui-libs-2025-comparing-shadcn-radix-mantine-mui-chakra)
- [Best React Chart Libraries (2025)](https://blog.logrocket.com/best-react-chart-libraries-2025/)
- [React Server Components in Production (2026)](https://www.growin.com/blog/react-server-components/)
- [APCA vs WCAG Accessibility](https://www.regoremor.com/design/apca-vs-wcag-why-the-future-of-visual-accessibility-has-already-changed/)
