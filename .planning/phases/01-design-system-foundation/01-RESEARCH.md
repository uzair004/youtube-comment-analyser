# Phase 1: Design System Foundation - Research

**Researched:** 2026-02-21
**Domain:** CSS Design Tokens, WCAG AA Dark-Mode Color System, Tailwind CSS 4 Theming
**Confidence:** HIGH

## Summary

Phase 1 establishes the foundational design token system that every subsequent phase depends on. The core challenge is converting a light-mode-first codebase with scattered color definitions into a dark-mode-only app where all colors flow from CSS custom properties in a single `globals.css` file. The current codebase has two sources of truth for emotion colors (`globals.css` @theme tokens and `lib/emotions.ts` hex constants), a `prefers-color-scheme` media query that makes the theme OS-dependent, and 50+ hardcoded light-mode class references across components.

The contrast audit reveals that 2 of 12 current emotion colors (FEAR `#9C27B0` at 3.14:1, QUESTIONS `#3F51B5` at 2.88:1) fail WCAG AA 4.5:1 against the dark background (`#0a0a0a`), and 4 of 12 fail against the dark card surface (`#171717`). Additionally, ALL 12 `textColor` values in `emotions.ts` fail on dark backgrounds because they were designed for white surfaces. The fix requires replacing the entire emotion color palette with brighter variants that pass 4.5:1 on both surfaces, and restructuring the `EMOTIONS` constant to remove the dual `bgLight`/`bgDark` pattern in favor of a single dark-mode token set.

The approach is straightforward: define a three-tier CSS custom property hierarchy (primitive > semantic > component tokens) in `globals.css` using Tailwind CSS 4's `@theme inline` pattern, remove the `prefers-color-scheme` media query, set dark values unconditionally in `:root`, update `lib/emotions.ts` to reference CSS variables, and audit all components for hardcoded light-mode values. No new npm packages are required for this phase -- the existing Tailwind CSS 4 setup provides everything needed.

**Primary recommendation:** Restructure `globals.css` into a three-tier token system with WCAG AA compliant dark-mode-only values, make CSS custom properties the single source of truth for all colors, and systematically replace hardcoded light-mode references across components.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DS-01 | Dark-mode-only design token system with centralized palette (surface, text, border, accent colors as CSS custom properties) | Three-tier token architecture in `globals.css` via Tailwind `@theme inline`. Remove `:root` light defaults and `prefers-color-scheme` media query. Define all semantic tokens (surface, text, border, accent) as dark values unconditionally. See Architecture Patterns section. |
| DS-02 | WCAG AA compliant emotion color palette -- all 12 emotion colors pass 4.5:1 contrast ratio on dark backgrounds | Contrast audit computed: 2/12 current colors fail on `#0a0a0a`, 4/12 fail on `#171717`. Suggested replacement palette provided with all 12 passing 4.5:1+ on both surfaces. See Code Examples section for exact hex values. |
| DS-03 | Typography scale with consistent heading, body, caption, and label sizes across all pages | Define type scale tokens as CSS custom properties: `--font-size-heading`, `--font-size-body`, `--font-size-caption`, `--font-size-label` with corresponding line-height and font-weight values. Use Tailwind `@theme` to make them available as utility classes. See Architecture Patterns section. |
| DS-04 | Spacing and layout tokens (consistent padding, margins, gaps, border-radius) | Define spacing scale tokens alongside the existing `--radius-*` tokens. Add `--spacing-*` tokens for consistent padding/margins/gaps. These map to Tailwind's default spacing scale but are centralized as design tokens. See Architecture Patterns section. |
| DS-05 | Emotion colors defined as single source of truth (CSS variables referenced by both Tailwind classes and TypeScript helpers) | CSS custom properties in `@theme` are the canonical source. `lib/emotions.ts` EMOTIONS constant keeps metadata (labels, emojis, groups) but color values reference CSS variables via utility functions. Inline `style=` attributes in EmotionChart, Badge, VideoCard must be replaced with token references. See "Don't Hand-Roll" and Code Examples sections. |
</phase_requirements>

## Standard Stack

### Core (already installed -- no new dependencies for Phase 1)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Tailwind CSS | 4.x (installed) | CSS framework with `@theme` directive for design tokens | Already in project. `@theme inline` pattern generates utility classes from CSS custom properties automatically. |
| Next.js | 15.x (installed) | Framework providing `<html>` and `<body>` control in `layout.tsx` | Dark-mode-only requires setting CSS on `<html>` element; App Router layout provides this. |
| React | 19.x (installed) | UI library | No changes needed for design token work. |

### Supporting (defer to Phase 2+)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next-themes | 0.4.x | Theme provider preventing FOUC | Phase 2 when layout shell is built. For dark-mode-only, `forcedTheme="dark"` locks the theme. Not strictly required for Phase 1 since we set dark values directly in `:root`. |
| shadcn/ui | latest CLI | Component library built on Tailwind CSS 4 | Phase 2+ when new UI components are needed. Phase 1 focuses on tokens, not components. Existing components get restyled with tokens. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| CSS custom properties in `@theme` | JavaScript theme object (Tailwind v3 style) | `@theme` is Tailwind v4 native, generates utilities automatically, inspectable in DevTools. JS config is the v3 pattern and no longer needed. |
| `prefers-color-scheme` media query | `@custom-variant dark` with class selector | Since the app is dark-mode-only, neither is needed. Remove the media query, set dark values directly in `:root`. Simplest possible approach. |
| next-themes for Phase 1 | Manual `class="dark"` on `<html>` | For dark-mode-only, adding next-themes in Phase 1 is premature. Setting values directly in `:root` is simpler. next-themes adds value when you need toggle/FOUC prevention -- defer to Phase 2. |
| Three-tier tokens (primitive > semantic > component) | Flat token list | Three tiers prevent the "change one color, update 15 files" problem (Pitfall P-08). Worth the small upfront complexity. |

**Installation:**
```bash
# No new packages needed for Phase 1
# Existing: tailwindcss@^4.0.0, @tailwindcss/postcss@^4.0.0
```

## Architecture Patterns

### Recommended Token Structure in `globals.css`

```
globals.css
  @import "tailwindcss"
  |
  +-- @theme inline { ... }           # Tier 1: Primitive tokens (raw color values)
  |     --color-gray-50 through 950   #   Neutrals
  |     --color-emotion-*             #   12 emotion colors (WCAG AA)
  |     --color-emotion-*-muted       #   12 emotion muted variants (15% opacity)
  |     --color-primary-*             #   Brand primary scale
  |     --color-secondary-*           #   Brand secondary scale
  |
  +-- :root { ... }                   # Tier 2: Semantic tokens (dark-only values)
  |     --background                  #   Page background
  |     --foreground                  #   Primary text
  |     --card                        #   Card surface
  |     --card-foreground             #   Card text
  |     --muted                       #   Subtle background
  |     --muted-foreground            #   Secondary text
  |     --border                      #   Default border
  |     --accent                      #   Interactive accent
  |     --accent-foreground           #   Text on accent
  |
  +-- @theme inline { ... }           # Tier 2b: Semantic tokens registered with Tailwind
  |     --color-background            #   = var(--background)
  |     --color-foreground            #   = var(--foreground)
  |     --color-card                  #   = var(--card)
  |     ... (maps semantic vars to Tailwind utilities)
  |
  +-- Component tokens                # Tier 3: Component-specific tokens
        --sidebar-width: 16rem        #   (defer most to Phase 2)
        --sidebar-width-collapsed     #
```

### Pattern 1: Dark-Mode-Only CSS Architecture

**What:** Remove all conditional dark-mode logic. Set dark values directly and unconditionally.

**When to use:** Always in this project (dark-mode-only requirement).

**Current state (problematic):**
```css
/* globals.css -- current: light defaults + OS-dependent dark override */
:root {
  --background: #ffffff;    /* Light default */
  --foreground: #171717;
}
@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;  /* Only applies if OS is dark */
    --foreground: #ededed;
  }
}
```

**Target state:**
```css
/* globals.css -- target: dark values only, no conditions */
:root {
  --background: #0a0a0a;
  --foreground: #ededed;
  --card: #171717;
  --card-foreground: #ededed;
  --muted: #262626;
  --muted-foreground: #a3a3a3;
  --border: #404040;
  --accent: #8B5CF6;
  --accent-foreground: #ffffff;
}
/* NO @media (prefers-color-scheme) block */
/* NO .dark class needed */
```
**Source:** [Tailwind CSS Dark Mode docs](https://tailwindcss.com/docs/dark-mode), architecture research

### Pattern 2: Emotion Color Token System

**What:** CSS custom properties as single source of truth for emotion colors, with TypeScript referencing them.

**When to use:** Everywhere emotion colors appear (badges, charts, cards, filters).

**Example:**
```css
/* globals.css @theme -- emotion colors that pass WCAG AA on dark */
@theme inline {
  --color-emotion-joy: #66BB6A;
  --color-emotion-love: #F06292;
  --color-emotion-fear: #CE93D8;
  --color-emotion-questions: #7986CB;
  /* ... all 12 */
  --color-emotion-joy-muted: oklch(from #66BB6A l c h / 15%);
  /* ... muted variants for backgrounds */
}
```

```typescript
// lib/emotions.ts -- metadata + CSS variable references
export const EMOTIONS = {
  JOY: {
    cssVar: '--color-emotion-joy',        // References CSS token
    tailwindClass: 'emotion-joy',         // Generates bg-emotion-joy, text-emotion-joy
    emoji: '...',
    label: 'Joy',
    leaderboardLabel: 'Most Joyful',
  },
  // ...
} as const

// Utility to get computed hex value (client-side only)
export function getEmotionColorHex(emotion: string): string {
  if (typeof window === 'undefined') return FALLBACK_COLORS[emotion] || '#757575'
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-emotion-${emotion.toLowerCase()}`)
    .trim()
}
```
**Source:** Architecture research, Tailwind v4 `@theme` docs

### Pattern 3: Typography Scale Tokens

**What:** Centralized type scale as CSS custom properties.

**When to use:** All text across the app.

**Example:**
```css
@theme inline {
  /* Type scale */
  --font-size-xs: 0.75rem;      /* 12px - labels, captions */
  --font-size-sm: 0.875rem;     /* 14px - secondary text */
  --font-size-base: 1rem;       /* 16px - body text */
  --font-size-lg: 1.125rem;     /* 18px - large body */
  --font-size-xl: 1.25rem;      /* 20px - section headings */
  --font-size-2xl: 1.5rem;      /* 24px - page headings */
  --font-size-3xl: 1.875rem;    /* 30px - hero text */
  --font-size-4xl: 2.25rem;     /* 36px - display text */
}
```
Note: Tailwind 4 already has a built-in type scale with these exact sizes. The value of defining them in `@theme` is that they become overridable per-component if needed, and they are documented alongside other tokens.

### Pattern 4: Spacing Tokens

**What:** Consistent spacing values as design tokens.

**When to use:** All padding, margins, gaps across the app.

**Note:** Tailwind 4's default spacing scale (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24) is already excellent. Rather than redefining these, the Phase 1 approach is:
1. Keep Tailwind's default spacing utilities (they are already token-based internally)
2. Add semantic spacing aliases only where needed (e.g., `--page-padding`, `--card-padding`, `--section-gap`)
3. Ensure the existing `--radius-*` tokens are used consistently (they already exist in `globals.css`)

### Anti-Patterns to Avoid

- **Hardcoded hex values in components:** `style={{ backgroundColor: '#4CAF50' }}` bypasses the design system. Use `style={{ backgroundColor: 'var(--color-emotion-joy)' }}` or Tailwind class `bg-emotion-joy`.
- **Dual light/dark values in TypeScript:** The current `bgLight`/`bgDark` pattern in `EMOTIONS` creates a second source of truth. Remove it; use CSS-only approach.
- **`dark:` prefix classes in a dark-only app:** There is no light mode. Classes like `dark:text-gray-300` should just be `text-gray-300` (or the semantic token equivalent).
- **Runtime dark-mode detection:** Badge component's `MutationObserver` + `matchMedia` hack is unnecessary when dark mode is unconditional. Remove it entirely.
- **`@media (prefers-color-scheme: dark)` block:** This makes the theme OS-dependent. Remove it; dark values go directly in `:root`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Color contrast validation | Custom contrast calculation scripts | [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) or computed ratios in CI | WCAG 2.1 relative luminance formula has edge cases. Use established tools. |
| CSS variable to hex conversion | Manual parsing | `getComputedStyle(el).getPropertyValue('--var')` | Browser-native, handles all color formats. |
| Type scale consistency | Custom font-size classes | Tailwind's built-in `text-xs` through `text-4xl` utilities | Already token-based. Define overrides in `@theme` only if deviating from defaults. |
| Muted/opacity color variants | Manual opacity hex calculations | `oklch(from var(--color) l c h / 15%)` or `color-mix()` | Modern CSS can derive variants from a base color without duplication. |

**Key insight:** The design token system is CSS infrastructure, not component code. Resist the urge to build JavaScript abstractions around it. CSS custom properties + Tailwind `@theme` provide everything needed. JavaScript utilities are only needed for the edge case where chart libraries require hex values.

## Common Pitfalls

### Pitfall 1: Emotion Colors Fail WCAG Contrast (CRITICAL)
**What goes wrong:** Current emotion colors were designed for white backgrounds. FEAR (#9C27B0) has only 3.14:1 contrast on dark; QUESTIONS (#3F51B5) has only 2.88:1. All 12 `textColor` values fail on dark backgrounds.
**Why it happens:** The original palette used Material Design colors tuned for light surfaces. Dark surfaces need lighter, more saturated colors.
**How to avoid:** Replace all 12 emotion colors with the suggested WCAG AA compliant alternatives (see Code Examples). Verify each with contrast checker against both `#0a0a0a` (background) and `#171717` (card). Remove the `textColor`, `bgLight`, `bgDark` properties from the EMOTIONS constant.
**Warning signs:** Badge text is unreadable, chart labels disappear into dark backgrounds, automated accessibility tools flag violations.

### Pitfall 2: Tailwind CSS 4 Dark Mode Misconfiguration (HIGH)
**What goes wrong:** Leaving the `@media (prefers-color-scheme: dark)` block in `globals.css` means colors depend on OS settings, not the app's intent. Users with light-mode OS see a broken light theme.
**Why it happens:** The current codebase has this block (lines 69-79 of `globals.css`). Developers forget to remove it when switching to dark-only.
**How to avoid:** Delete the entire `@media (prefers-color-scheme: dark)` block. Move its values into `:root` unconditionally. Audit for any `dark:` prefix classes in components and remove the prefix (keep the dark value).
**Warning signs:** App looks different depending on OS dark mode setting. `dark:` classes have no effect unless OS is in dark mode.

### Pitfall 3: Inline Style Colors Bypass Design System (HIGH)
**What goes wrong:** `EmotionChart.tsx` (lines 164-167, 173-175), `Badge.tsx` (line 82-86), `VideoCard.tsx` (line 61, 198), and `CommentList.tsx` (line 34) use `style={{ backgroundColor: someHexValue }}` with values from the TypeScript EMOTIONS constant. Updating CSS tokens does not update these.
**Why it happens:** Chart libraries and dynamic colors need computed values. Developers take the path of least resistance: pass a hex string.
**How to avoid:** For Tailwind classes: use `bg-emotion-joy` directly. For `style=` attributes that truly need computed values (chart bar widths, dynamic backgrounds): use `var(--color-emotion-joy)` in the style prop, which works in modern browsers.
**Warning signs:** CSS token change updates badges but not chart bars. Two different greens appear for "Joy" on the same page.

### Pitfall 4: Hardcoded Light-Mode Classes Throughout Codebase (HIGH)
**What goes wrong:** A comprehensive grep reveals 50+ instances of `bg-white`, `text-gray-700`, `text-gray-900`, `bg-gray-50`, `bg-gray-100`, `border-gray-200` across components and pages. These render as light patches on the dark background.
**Why it happens:** The app was built light-mode-first. Each component was styled independently.
**How to avoid:** Create a systematic find-and-replace map (see Code Examples). Process all `.tsx` files in `frontend/src/` in a single pass. The map converts light-mode classes to semantic token classes.
**Warning signs:** Random white or light-gray patches appear in the dark interface. Hover states flash to light colors.

### Pitfall 5: Share Image / OG Image Uses Separate Color Definitions (MEDIUM)
**What goes wrong:** `ReceiptCard.tsx` has its own `EMOTION_GRADIENTS` map (lines 13-26). `opengraph-image.tsx` has a duplicate `EMOTION_GRADIENTS` map (lines 9-22), plus duplicate `EMOTION_EMOJIS` and `EMOTION_LABELS`. These are independent of the design system.
**Why it happens:** Server-side OG image generation cannot access CSS custom properties (no DOM). The gradient colors are artistic choices independent of the badge/chart colors.
**How to avoid:** For Phase 1, document but do not change the share/OG image gradients -- they are separate from the design token system and use gradient backgrounds, not solid emotion colors. They will be updated in Phase 4 (Video Detail Page) when those components are redesigned. The key action for Phase 1 is ensuring the share card `downloadCard.ts` default `backgroundColor` is changed from `#ffffff` to a dark value.
**Warning signs:** None immediate for Phase 1. Flag for Phase 4.

### Pitfall 6: Typography Inconsistency Across Pages (MEDIUM)
**What goes wrong:** Different pages use different heading sizes, font weights, and line heights for equivalent content. There is no documented type scale.
**Why it happens:** Each page was built independently without a shared type scale. Heading classes range from `text-2xl` to `text-4xl` for page titles depending on the page.
**How to avoid:** Define and document a type scale mapping: page title = `text-3xl font-bold`, section heading = `text-xl font-bold`, card heading = `text-lg font-semibold`, body = `text-sm` or `text-base`, caption = `text-xs text-muted-foreground`, label = `text-sm font-medium`. Apply consistently during the hardcoded-class cleanup pass.
**Warning signs:** Headings look different across pages. Caption text is different sizes on different cards.

## Code Examples

### Current vs. Target `globals.css` Structure

```css
/* ==========================================
   TARGET: globals.css (Phase 1 complete)
   ========================================== */
@import "tailwindcss";

/* ---- Tier 1: Primitive Tokens ---- */
@theme inline {
  /* Neutral Scale (dark palette) */
  --color-gray-50: #fafafa;
  --color-gray-100: #f5f5f5;
  --color-gray-200: #e5e5e5;
  --color-gray-300: #d4d4d4;
  --color-gray-400: #a3a3a3;
  --color-gray-500: #737373;
  --color-gray-600: #525252;
  --color-gray-700: #404040;
  --color-gray-800: #262626;
  --color-gray-900: #171717;
  --color-gray-950: #0a0a0a;

  /* Primary Brand */
  --color-primary-50: #f5f3ff;
  --color-primary-100: #ede9fe;
  --color-primary-200: #ddd6fe;
  --color-primary-300: #c4b5fd;
  --color-primary-400: #a78bfa;
  --color-primary-500: #8B5CF6;
  --color-primary-600: #7C3AED;
  --color-primary-700: #6d28d9;
  --color-primary-800: #5b21b6;
  --color-primary-900: #4c1d95;

  /* Secondary */
  --color-secondary-50: #fff7ed;
  --color-secondary-500: #F97316;
  --color-secondary-600: #ea580c;

  /* WCAG AA Emotion Colors (all pass 4.5:1 on #0a0a0a AND #171717) */
  --color-emotion-joy: #66BB6A;           /* 8.37:1 on bg, 7.58:1 on card */
  --color-emotion-love: #F06292;          /* 6.47:1 on bg, 5.86:1 on card */
  --color-emotion-surprise: #FFB74D;      /* 11.44:1 on bg, 10.36:1 on card */
  --color-emotion-sadness: #64B5F6;       /* 8.94:1 on bg, 8.09:1 on card */
  --color-emotion-anger: #EF5350;         /* 5.68:1 on bg, 5.14:1 on card */
  --color-emotion-fear: #CE93D8;          /* 8.29:1 on bg, 7.50:1 on card */
  --color-emotion-funny: #FFD54F;         /* 14.03:1 on bg, 12.71:1 on card */
  --color-emotion-educational: #90A4AE;   /* 7.64:1 on bg, 6.92:1 on card */
  --color-emotion-inspiring: #4DD0E1;     /* 10.77:1 on bg, 9.75:1 on card */
  --color-emotion-questions: #7986CB;     /* 5.74:1 on bg, 5.20:1 on card */
  --color-emotion-suggestions: #4DB6AC;   /* 8.11:1 on bg, 7.34:1 on card */
  --color-emotion-spam: #BDBDBD;          /* 10.54:1 on bg, 9.54:1 on card */

  /* Border Radius */
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-2xl: 1.5rem;
  --radius-full: 9999px;

  /* Font Family */
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* ---- Tier 2: Semantic Tokens (dark-mode-only, unconditional) ---- */
:root {
  --background: #0a0a0a;
  --foreground: #ededed;
  --card: #171717;
  --card-foreground: #ededed;
  --muted: #262626;
  --muted-foreground: #a3a3a3;
  --border: #404040;
  --border-subtle: #2a2a2a;
  --primary: #8B5CF6;
  --primary-hover: #7C3AED;
  --primary-foreground: #ffffff;
  --secondary: #F97316;
  --secondary-foreground: #ffffff;
  --accent: #8B5CF6;
  --accent-foreground: #ffffff;
  --destructive: #EF5350;
  --destructive-foreground: #ffffff;
  color-scheme: dark;
}

/* ---- Tier 2b: Register semantic tokens with Tailwind ---- */
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
}

/* NO @media (prefers-color-scheme: dark) block */
```

### WCAG AA Emotion Color Audit Results

```
CURRENT COLORS vs dark background (#0a0a0a):
----------------------------------------------
Emotion        Current    Ratio     Status
JOY            #4CAF50    7.12:1    PASS (keep or brighten)
LOVE           #E91E63    4.55:1    PASS (marginal -- brighten)
SURPRISE       #FF9800    9.19:1    PASS
SADNESS        #2196F3    6.34:1    PASS
ANGER          #F44336    5.38:1    PASS
FEAR           #9C27B0    3.14:1    FAIL -- must replace
FUNNY          #FFEB3B   16.21:1    PASS
EDUCATIONAL    #607D8B    4.53:1    PASS (marginal -- brighten)
INSPIRING      #00BCD4    8.62:1    PASS
QUESTIONS      #3F51B5    2.88:1    FAIL -- must replace
SUGGESTIONS    #009688    5.39:1    PASS
SPAM           #9E9E9E    7.39:1    PASS

SUGGESTED REPLACEMENTS (all pass 4.5:1 on BOTH #0a0a0a and #171717):
----------------------------------------------
JOY            #66BB6A    8.37:1 / 7.58:1
LOVE           #F06292    6.47:1 / 5.86:1
SURPRISE       #FFB74D   11.44:1 / 10.36:1
SADNESS        #64B5F6    8.94:1 / 8.09:1
ANGER          #EF5350    5.68:1 / 5.14:1
FEAR           #CE93D8    8.29:1 / 7.50:1     (was 3.14:1 -- FIXED)
FUNNY          #FFD54F   14.03:1 / 12.71:1
EDUCATIONAL    #90A4AE    7.64:1 / 6.92:1
INSPIRING      #4DD0E1   10.77:1 / 9.75:1
QUESTIONS      #7986CB    5.74:1 / 5.20:1     (was 2.88:1 -- FIXED)
SUGGESTIONS    #4DB6AC    8.11:1 / 7.34:1
SPAM           #BDBDBD   10.54:1 / 9.54:1
```

### Updated `lib/emotions.ts` Structure

```typescript
// Target structure: metadata + CSS variable references, no hex duplication
export const EMOTIONS = {
  JOY: {
    cssVar: '--color-emotion-joy',
    tailwindBg: 'bg-emotion-joy',
    tailwindText: 'text-emotion-joy',
    emoji: '...',
    label: 'Joy',
    leaderboardLabel: 'Most Joyful',
  },
  // ... 11 more
} as const

// For chart libraries that need hex values (client-side only)
export function getEmotionColorHex(emotion: string): string {
  const key = normalizeEmotionKey(emotion)
  if (!key) return '#757575'
  if (typeof window === 'undefined') return FALLBACK_HEX[key]
  return getComputedStyle(document.documentElement)
    .getPropertyValue(EMOTIONS[key].cssVar)
    .trim()
}

// Fallback hex map for server-side rendering (OG images, etc.)
const FALLBACK_HEX: Record<EmotionKey, string> = {
  JOY: '#66BB6A',
  LOVE: '#F06292',
  // ... mirrors CSS custom property values
}
```

### Light-Mode Class Replacement Map

```
FIND                        REPLACE WITH
------                      ------
bg-white                    bg-card (or bg-background)
bg-gray-50                  bg-muted (or bg-background)
bg-gray-100                 bg-muted
text-gray-900               text-foreground
text-gray-800               text-foreground
text-gray-700               text-muted-foreground
text-gray-600               text-muted-foreground
text-gray-500               text-muted-foreground
border-gray-200             border-border
border-gray-300             border-border
border-gray-100             border-border/50

dark:bg-gray-800            bg-muted (remove dark: prefix)
dark:bg-gray-900            bg-background (remove dark: prefix)
dark:text-gray-300          text-muted-foreground (remove dark: prefix)
dark:text-gray-400          text-muted-foreground (remove dark: prefix)
dark:text-gray-100          text-foreground (remove dark: prefix)
dark:text-white             text-foreground (remove dark: prefix)
dark:border-gray-700        border-border (remove dark: prefix)
dark:border-gray-800        border-border (remove dark: prefix)

bg-white dark:bg-card       bg-card (unified)
bg-white dark:bg-gray-800   bg-muted (unified)
text-gray-700 dark:text-gray-300    text-muted-foreground (unified)
```

### `layout.tsx` Update

```tsx
// Target: dark-mode-only, add color-scheme meta
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  )
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `tailwind.config.js` for theme | `@theme inline` in CSS | Tailwind CSS 4.0 (2025) | No JS config file needed; tokens are pure CSS |
| `dark:` class variant via `.dark` class | `@custom-variant dark` directive in CSS | Tailwind CSS 4.0 (2025) | Dark mode config moved from JS to CSS |
| HSL channel values without `hsl()` | Full color values in `@theme` | Tailwind CSS 4.0 (2025) | Simpler syntax, OKLCH support |
| `prefers-color-scheme` default | Still default, but overridable | Tailwind CSS 4.0 (2025) | For dark-only apps: just set values in `:root`, skip media query |

**Deprecated/outdated:**
- `tailwind.config.js` theme extensions: Replaced by `@theme` directive in v4
- HSL channel trick (`--color: 220 70% 50%` without `hsl()`): No longer needed in v4; use full color values
- `dark:` variant with `.dark` class (v3 default): v4 defaults to `prefers-color-scheme`; use `@custom-variant` to override

## Open Questions

1. **Whether to install next-themes in Phase 1 or defer to Phase 2**
   - What we know: The project research recommends next-themes for preventing FOUC. For dark-mode-only, `forcedTheme="dark"` locks the theme.
   - What's unclear: Whether the simpler approach (dark values directly in `:root` + `<meta name="color-scheme" content="dark">`) produces any flash. Since there is no toggle and values are unconditional, FOUC should not occur.
   - Recommendation: Defer next-themes to Phase 2 when the layout shell (with ThemeProvider wrapping) is built. Phase 1 uses the simpler direct approach. If FOUC is observed during Phase 1 testing, add next-themes immediately.

2. **Whether to keep the `EMOTIONS` constant with hex fallback values or derive entirely from CSS**
   - What we know: Server-side OG image generation (`opengraph-image.tsx`) cannot access CSS custom properties. It needs hex values.
   - What's unclear: Whether maintaining a parallel hex map is acceptable tech debt or should be generated from a shared config.
   - Recommendation: Keep a `FALLBACK_HEX` map in `lib/emotions.ts` that mirrors the CSS values. Document that any color change must update both. This is pragmatic for a 12-color palette. If the palette grew to 50+ tokens, a build-time generation step would be justified.

3. **Whether `@theme inline` or `@theme` (without inline) is correct for this project**
   - What we know: shadcn/ui uses `@theme inline` which prevents the CSS variables from appearing in the final output as custom properties and instead inlines them. Regular `@theme` creates CSS custom properties that are visible in DevTools.
   - What's unclear: Whether DevTools visibility matters for debugging.
   - Recommendation: Use `@theme inline` for primitive and semantic tokens registered with Tailwind (consistent with shadcn/ui pattern). Use `:root` for semantic CSS variables that components reference via `var()`. This gives both Tailwind utility generation and DevTools visibility.

## Sources

### Primary (HIGH confidence)
- [Tailwind CSS Dark Mode docs](https://tailwindcss.com/docs/dark-mode) -- `@custom-variant dark` syntax, `prefers-color-scheme` default behavior, forcing dark mode
- [shadcn/ui Tailwind v4 docs](https://ui.shadcn.com/docs/tailwind-v4) -- `@theme inline` pattern, CSS variable structure, chart color definitions
- [shadcn/ui Dark Mode for Next.js](https://ui.shadcn.com/docs/dark-mode/next) -- ThemeProvider setup, `suppressHydrationWarning`, `forcedTheme`
- [WCAG 2.1 SC 1.4.3: Contrast Minimum](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html) -- 4.5:1 for normal text, 3:1 for large text/UI
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) -- contrast ratio validation tool
- Computed contrast ratios: Python script using WCAG relative luminance formula applied to all 12 current and suggested emotion colors against `#0a0a0a` and `#171717`

### Secondary (MEDIUM confidence)
- [next-themes GitHub](https://github.com/pacocoursey/next-themes) -- `forcedTheme` API, FOUC prevention mechanism
- [Tailwind CSS v4 @custom-variant dark](https://schoen.world/n/tailwind-dark-mode-custom-variant) -- practical example of custom dark variant
- [Solving dark mode with Next 15 + Tailwind 4](https://iifx.dev/en/articles/456423217/solved-enabling-class-based-dark-mode-with-next-15-next-themes-and-tailwind-4) -- class-based dark mode with @custom-variant
- [InclusiveColors](https://www.inclusivecolors.com/) -- WCAG accessible color palette creation tool
- [Accessible Palette](https://accessiblepalette.com/) -- CIELAB-based color system with consistent contrast ratios

### Tertiary (LOW confidence)
- [Design Tokens That Scale in 2026 (Tailwind v4)](https://www.maviklabs.com/blog/design-tokens-tailwind-v4-2026) -- three-tier token architecture concept (pattern, not verified implementation)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- Tailwind CSS 4 `@theme` pattern verified via official docs, shadcn/ui docs, and Tailwind GitHub discussions. No new dependencies needed.
- Architecture: HIGH -- Three-tier token system is a well-documented pattern. Codebase analysis confirms exact files to change and current state.
- Pitfalls: HIGH -- Contrast ratios computed mathematically. Hardcoded light-mode class count verified by grep. Inline style locations verified by reading component source.
- Emotion color replacements: HIGH -- All 12 suggested colors verified to pass 4.5:1 on both dark surfaces via WCAG relative luminance calculation.

**Research date:** 2026-02-21
**Valid until:** 2026-04-21 (90 days -- stable domain, Tailwind CSS 4 is GA, WCAG 2.1 is stable standard)
