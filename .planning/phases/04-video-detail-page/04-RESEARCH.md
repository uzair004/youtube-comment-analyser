# Phase 4: Video Detail Page - Research

**Researched:** 2026-02-21
**Domain:** Page redesign, chart animation, comment filtering, share/download
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Keep sidebar + main layout (current pattern) -- charts/verdict on left, comments on right
- Combined hero at the top: video thumbnail + dominant emotion side by side in one hero section, before the sidebar+main split
- Sidebar order: Audience Verdict card at top, Emotion Breakdown chart below, Transcript Insights at bottom
- Related Videos stays as a full-width grid at the bottom of the page, after all analysis content
- Share/download controls placed in the hero section alongside video info -- immediately accessible
- Emotion pill badges (colored chips with emoji + count) replace the current text tabs for filtering
- 5-6 comments visible in a fixed-height scrollable container -- compact, keeps page layout stable
- Top comment per emotion gets a distinct card treatment -- colored border, "Top" badge, slightly elevated
- Full details on each comment card: avatar, author name, date, emotion badge with confidence %, like count, full comment text
- Share controls in the hero section -- share and download buttons alongside video info
- Full sharing suite: Twitter/X, LinkedIn, Facebook share buttons, copy link, and download
- Download offers format options via small dropdown: PNG image, PDF report, or CSV data export

### Claude's Discretion
- Dominant emotion visual treatment in the combined hero (color splash, size, animation approach)
- Share card design for social previews (Claude designs for maximum social impact)
- Exact chart animation timing and easing
- Loading skeleton shapes for this page
- Error state handling
- Spacing and typography within the established design system

### Deferred Ideas (OUT OF SCOPE)
- Pro-only locked sections and gated analysis features -- monetization/access control is its own phase
- PDF report and CSV export may require backend support -- if not feasible in this phase, implement PNG download and defer others
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| VID-01 | Redesigned video detail page with clear visual hierarchy -- dominant emotion is most prominent | Combined hero section pattern with dominant emotion color splash; use emotion's WCAG AA color as hero accent; CSS `color-mix()` for tinted backgrounds already established in codebase |
| VID-02 | Emotion breakdown charts using WCAG AA compliant colors on dark background | Existing `EmotionChart` component already uses WCAG AA colors from CSS variables; enhance with CSS transition-based bar growth animation triggered by IntersectionObserver |
| VID-03 | Comment list with emotion badges and filtering by emotion category | Existing `VideoPageClient` already implements filtering with emotion pill buttons; redesign to match new pill badge spec (emoji + count chips), add top-comment card treatment |
| VID-04 | Video metadata display (title, thumbnail, channel, view count, publish date) | Current `VideoHero` already renders all metadata; restructure into combined hero with dominant emotion display alongside video info |
| VID-05 | Share and download functionality preserved with updated dark-mode styling | Existing `ShareMenu`, `DownloadButton`, `ReceiptCard` components work; move into hero section, add download format dropdown using Radix DropdownMenu |
| VID-06 | Transcript insights section with dark-mode styling | Current `TranscriptLink` component exists; restyle with design system tokens in sidebar position |
| ANIM-01 | Charts animate on load (bars grow, slices expand) and between state changes | Replace `requestAnimationFrame` animation in `EmotionChart` with CSS transitions + IntersectionObserver trigger for cleaner, GPU-accelerated animation |
</phase_requirements>

## Summary

Phase 4 redesigns the most data-rich page in the application. The existing video detail page (`/video/[id]/page.tsx`) already contains all the functional pieces: a hero section with video metadata, an audience verdict card, emotion breakdown chart, comment list with filtering, share/download functionality, transcript link, and related videos grid. The work is primarily a **visual restructuring** rather than building from scratch.

The key structural change is the **combined hero section** that merges the video thumbnail with the dominant emotion display, making the dominant emotion identifiable within 5 seconds (success criterion 1). Below the hero, the existing sidebar+main grid layout is preserved with the sidebar order locked by user decision.

The comment experience gets meaningful upgrades: emotion pill badges replace text tabs, a fixed-height scrollable container replaces the current unbounded list, and top comments per emotion receive distinct card treatment. The share/download controls move from a separate section into the hero for immediate accessibility, with a new download format dropdown (PNG/PDF/CSV).

**Primary recommendation:** Decompose into two plans -- Plan 1 restructures the page layout (hero, sidebar, comments) with skeleton loading, and Plan 2 handles chart animation polish and share/download with format dropdown.

## Standard Stack

### Core (Already Installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | ^15.1.0 | App Router, SSR page component | Already in use, server component pattern for data fetching |
| React | ^19.0.0 | UI rendering | Already in use |
| Tailwind CSS | ^4.0.0 | Styling with design system tokens | Already in use, all emotion colors as CSS variables |
| Radix UI | ^1.4.3 | DropdownMenu for download format picker | Already installed, shadcn wraps it |
| html-to-image | ^1.11.13 | PNG receipt card generation | Already in use for DownloadButton |
| downloadjs | ^1.4.7 | Trigger browser file downloads | Already in use for receipt download |
| lucide-react | ^0.575.0 | Icons | Already in use throughout app |

### Supporting (May Need to Install)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| jspdf | ^2.5.x | Client-side PDF generation | Only if PDF report is feasible this phase (deferred-safe per CONTEXT.md) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| jspdf for PDF | html2pdf.js | html2pdf bundles html2canvas+jspdf; heavier, less control. jspdf alone is lighter. |
| requestAnimationFrame animation | CSS transitions | CSS transitions are GPU-accelerated, simpler code, same visual result. Existing EmotionChart uses rAF -- migrate to CSS. |
| react-intersection-observer | Native IntersectionObserver | Project already uses native IO in `use-count-up.ts`; no need for extra dependency |

**Installation:**
```bash
# No new installs required for core work
# Only if PDF export is attempted:
npm install jspdf
```

## Architecture Patterns

### Recommended Project Structure
```
frontend/src/
├── app/video/[id]/
│   ├── page.tsx                    # Server component: data fetching + layout orchestration
│   ├── VideoPageClient.tsx         # Client component: comment filtering + interactivity
│   ├── opengraph-image.tsx         # OG image generation (existing)
│   └── twitter-image.tsx           # Twitter card image (existing)
├── components/video/
│   ├── VideoHero.tsx               # NEW: combined hero (thumbnail + dominant emotion + share controls)
│   ├── AudienceVerdict.tsx         # EXTRACTED from page.tsx inline function
│   ├── EmotionBreakdownCard.tsx    # EXTRACTED wrapper around EmotionChart
│   ├── TranscriptInsights.tsx      # RENAMED from TranscriptLink, restyled
│   ├── CommentList.tsx             # ENHANCED: top-comment card treatment, scrollable container
│   ├── CommentCard.tsx             # NEW: individual comment with full details
│   ├── EmotionPillFilter.tsx       # NEW: emotion pill badges for filtering
│   ├── TopCommentCard.tsx          # NEW: distinct elevated card for top comment per emotion
│   ├── RelatedVideos.tsx           # EXTRACTED from page.tsx inline function
│   ├── VideoCard.tsx               # EXISTING
│   └── index.ts                    # Barrel exports
├── components/share/
│   ├── ShareMenu.tsx               # ENHANCED: integrated into hero, social buttons visible
│   ├── DownloadDropdown.tsx        # NEW: PNG/PDF/CSV format picker using Radix DropdownMenu
│   ├── ReceiptCard.tsx             # ENHANCED: updated colors for dark mode
│   ├── DownloadButton.tsx          # EXISTING (may be absorbed into DownloadDropdown)
│   └── index.ts                    # Barrel exports
├── components/emotion/
│   ├── EmotionChart.tsx            # ENHANCED: CSS transition animation, IntersectionObserver trigger
│   └── index.ts
└── hooks/
    └── use-in-view.ts              # NEW: reusable IntersectionObserver hook for animation triggers
```

### Pattern 1: Combined Hero with Dominant Emotion Prominence
**What:** A full-width hero section that places the video thumbnail on the left and the dominant emotion display on the right, using the emotion's WCAG AA color as the accent.
**When to use:** Top of the video detail page, before the sidebar+main grid.
**Example:**
```tsx
// VideoHero.tsx - combined hero
function VideoHero({ video }: { video: Video }) {
  const dominantColor = getEmotionColor(video.dominantEmotion);

  return (
    <section className="relative rounded-2xl overflow-hidden mb-8">
      {/* Tinted background using dominant emotion color */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg,
            color-mix(in srgb, ${dominantColor} 15%, var(--background)) 0%,
            var(--background) 100%)`
        }}
      />

      <div className="relative grid md:grid-cols-2 gap-8 p-8 items-center">
        {/* Left: Video thumbnail */}
        <div className="aspect-video rounded-xl overflow-hidden shadow-2xl">
          <img src={video.thumbnailUrlHigh} alt={video.title} className="w-full h-full object-cover" />
        </div>

        {/* Right: Dominant emotion + video info + share controls */}
        <div>
          {/* Dominant emotion - most visually prominent */}
          <div className="text-center mb-6">
            <span className="text-7xl">{getEmotionEmoji(video.dominantEmotion)}</span>
            <h2 className="text-3xl font-bold mt-3" style={{ color: dominantColor }}>
              Predominantly {getEmotionLabel(video.dominantEmotion)}
            </h2>
            <p className="text-muted-foreground mt-1">{percentage}% of comments</p>
          </div>

          {/* Video metadata */}
          <h1 className="text-xl font-bold text-foreground line-clamp-2">{video.title}</h1>
          {/* ... channel, stats, share controls */}
        </div>
      </div>
    </section>
  );
}
```

### Pattern 2: CSS Transition Animation with IntersectionObserver Trigger
**What:** Bar chart bars start at `width: 0` and transition to their target width when the chart scrolls into view. Uses a reusable `useInView` hook.
**When to use:** EmotionChart and any element that should animate on first visibility.
**Example:**
```tsx
// hooks/use-in-view.ts
export function useInView(options?: IntersectionObserverInit) {
  const ref = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsInView(true);
        observer.disconnect(); // Only trigger once
      }
    }, { threshold: 0.2, ...options });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return { ref, isInView };
}

// EmotionChart.tsx - bar animation via CSS transition
<div
  className="h-6 rounded-full transition-all duration-700 ease-out"
  style={{
    width: isInView ? `${(bar.percentage / maxPercentage) * 100}%` : '0%',
    backgroundColor: bar.color,
    transitionDelay: `${index * 80}ms`, // Staggered entry
  }}
/>
```

### Pattern 3: Emotion Pill Badge Filter
**What:** Colored pill buttons with emoji + label + count that act as filter toggles for the comment list.
**When to use:** Comment section header, replacing the current text-based tab navigation.
**Example:**
```tsx
// EmotionPillFilter.tsx
<button
  onClick={() => onFilter(emotion)}
  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all"
  style={{
    backgroundColor: isActive
      ? color
      : `color-mix(in srgb, ${color} 15%, transparent)`,
    color: isActive ? 'white' : color,
  }}
>
  <span>{emoji}</span>
  <span>{label}</span>
  <span className={`px-1.5 py-0.5 rounded-full text-xs ${isActive ? 'bg-white/20' : 'bg-black/10'}`}>
    {count}
  </span>
</button>
```

### Pattern 4: Download Format Dropdown using Radix DropdownMenu
**What:** A lightweight popover dropdown with 3 download options (PNG, PDF, CSV) using the existing shadcn DropdownMenu components.
**When to use:** Hero section download button.
**Example:**
```tsx
// DownloadDropdown.tsx
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <button className="px-4 py-2 bg-foreground text-background rounded-lg font-medium">
      <Download className="w-4 h-4 mr-2" />
      Download
    </button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" className="w-48">
    <DropdownMenuItem onClick={handleDownloadPNG}>
      <Image className="w-4 h-4 mr-2" /> PNG Image
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleDownloadPDF}>
      <FileText className="w-4 h-4 mr-2" /> PDF Report
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleDownloadCSV}>
      <Table className="w-4 h-4 mr-2" /> CSV Data
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### Pattern 5: Top Comment Card with Elevated Treatment
**What:** The highest-liked comment per active emotion filter gets a visually distinct card with colored border, "Top" badge, and slight elevation.
**When to use:** First item in the filtered comment list when an emotion filter is active.
**Example:**
```tsx
// TopCommentCard.tsx
<div
  className="p-5 rounded-xl border-2 shadow-lg relative"
  style={{
    borderColor: emotionColor,
    backgroundColor: `color-mix(in srgb, ${emotionColor} 8%, var(--card))`,
  }}
>
  <span
    className="absolute -top-3 left-4 px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider"
    style={{ backgroundColor: emotionColor, color: 'white' }}
  >
    Top {emotionLabel}
  </span>
  {/* Comment content: avatar, author, date, text, emotion badge, confidence %, likes */}
</div>
```

### Anti-Patterns to Avoid
- **Inlining all sections in page.tsx:** The current page.tsx has 6 inline function components. Extract them to separate files for maintainability. The server component should be a thin orchestrator (same pattern established in Phase 3).
- **Using requestAnimationFrame for simple bar growth:** CSS transitions with `transition: width 700ms ease-out` are simpler, GPU-accelerated, and achieve the same visual effect. Reserve rAF for complex multi-step animations.
- **Building custom dropdown from scratch:** The ShareMenu currently uses a hand-rolled dropdown with click-outside detection. The download format picker should use Radix DropdownMenu (already installed via shadcn) for accessibility (keyboard nav, focus management, Escape to close).
- **Hardcoding emotion colors:** Always use `getEmotionColor()` which returns `var(--color-emotion-*)`. Never import hex values directly for UI rendering (hex values are only for SSR fallback in OG images).
- **Unbounded comment lists:** The user locked "5-6 comments visible in a fixed-height scrollable container." Use `max-height` with `overflow-y: auto` to keep layout stable.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Download format dropdown | Custom dropdown with click-outside logic | Radix DropdownMenu (already in `@/components/ui/dropdown-menu.tsx`) | Handles keyboard nav, focus trap, Escape key, portal rendering, ARIA attributes |
| PNG image from DOM | Canvas-based capture | `html-to-image` `toPng()` (already installed) | Handles cross-origin, fonts, complex CSS; battle-tested |
| CSV generation | Manual string concatenation | Blob + `URL.createObjectURL()` pattern | Standard browser API, handles escaping, UTF-8 BOM for Excel |
| Social share URLs | Custom URL building | Existing `socialShareUrls` utility in `lib/share/socialUrls.ts` | Already correct, handles encoding |
| Intersection Observer hook | Inline observer in each component | Reusable `useInView` hook (create once) | Project pattern: `use-count-up.ts` already uses native IO |

**Key insight:** This phase is mostly restructuring existing functionality, not building from scratch. The emotion system, share utilities, chart component, and comment list all exist. The work is extracting, restyling, and enhancing them within the new layout.

## Common Pitfalls

### Pitfall 1: Server/Client Component Boundary Confusion
**What goes wrong:** Putting interactive elements (filters, dropdowns, animation hooks) inside the server component, or accidentally making the entire page a client component losing SSR benefits.
**Why it happens:** The video detail page needs both server-side data fetching (video data) and client-side interactivity (comment filtering, chart animation, share dropdown).
**How to avoid:** Keep `page.tsx` as a server component that fetches data and renders the layout. Pass data down to client components (`VideoPageClient`, `VideoHero` with share controls) via props. The hero section needs `'use client'` for share/download interactivity.
**Warning signs:** `'use client'` at the top of `page.tsx`, or errors about hooks in server components.

### Pitfall 2: CSS Transition Not Animating on Initial Render
**What goes wrong:** Bars render at their final width immediately instead of growing from 0, because the browser batches the initial render.
**Why it happens:** When an element is first painted with `width: 0` and immediately gets `width: X%`, the browser may skip the transition because both states happen in the same frame.
**How to avoid:** Use IntersectionObserver to trigger the animation *after* the element is in the viewport. The `useInView` hook returns `isInView: false` initially, then `true` when visible, causing the CSS transition to fire.
**Warning signs:** Chart bars appear at full width without animation on page load.

### Pitfall 3: ReceiptCard Color Mismatch Between Screen and Download
**What goes wrong:** The downloaded PNG has different colors than what's shown on screen because `html-to-image` resolves CSS variables at capture time.
**Why it happens:** The `ReceiptCard` is rendered off-screen (position: fixed, left: -9999px). CSS variables may not compute correctly in that context, or the background color option overrides the gradient.
**How to avoid:** The current `ReceiptCard` already uses hardcoded gradient strings (not CSS variables) for this exact reason. Keep this pattern -- use the `EMOTION_GRADIENTS` map for the receipt card, not `getEmotionColor()`.
**Warning signs:** Downloaded image has wrong colors or transparent background.

### Pitfall 4: PDF/CSV Export Scope Creep
**What goes wrong:** Spending excessive time on PDF layout and CSV formatting when the user explicitly marked these as deferred-safe.
**Why it happens:** The CONTEXT.md says "PDF report and CSV export may require backend support -- if not feasible in this phase, implement PNG download and defer others."
**How to avoid:** Implement PNG download first (it already works). Then attempt CSV (pure client-side, straightforward Blob approach). Only attempt PDF if time permits; use jspdf's simple `text()` and `addImage()` APIs rather than trying to replicate the receipt card layout perfectly. If PDF proves complex, defer to v2.
**Warning signs:** Spending more than 30% of phase time on PDF/CSV export.

### Pitfall 5: Breaking Existing OG Image Generation
**What goes wrong:** Restructuring the page component breaks the `opengraph-image.tsx` or `twitter-image.tsx` dynamic image generation.
**Why it happens:** These files import from the same backend API and have their own data fetching. They should remain untouched during page restructuring.
**How to avoid:** The OG image files are self-contained with their own fetch logic. Do not import from or depend on the restructured page components. Verify OG images still work after restructuring.
**Warning signs:** Social media previews showing "Video Not Found" after deployment.

### Pitfall 6: Emotion Pill Filter State Loss on Navigation
**What goes wrong:** User selects an emotion filter, scrolls through comments, then navigates away and back -- the filter resets.
**Why it happens:** Filter state is local React state in the client component. URL search params are not used.
**How to avoid:** This is acceptable for Phase 4 (local state is the current pattern). If URL-based filtering is desired later, use `useSearchParams()` from Next.js. Do not over-engineer now.
**Warning signs:** Spending time on URL state management when it's not in the requirements.

## Code Examples

Verified patterns from the existing codebase:

### Accessing Emotion Colors (Established Pattern)
```typescript
// Source: frontend/src/lib/emotions.ts
import { getEmotionColor, getEmotionEmoji, getEmotionLabel } from '@/lib/emotions';

// Returns CSS variable reference: 'var(--color-emotion-joy)'
const color = getEmotionColor('JOY');

// For tinted backgrounds (established pattern in AudienceVerdict, VideoPageClient):
style={{ backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)` }}
```

### Data Fetching in Server Component (Established Pattern)
```typescript
// Source: frontend/src/app/video/[id]/page.tsx
export default async function VideoPage({ params }: VideoPageProps) {
  const { id } = await params;
  let video: Video;
  try {
    video = await fetchVideo(id);
  } catch {
    notFound();
  }
  // Pass data to client components via props
  return <VideoHero video={video} />;
}
```

### HTML-to-Image Download (Existing Implementation)
```typescript
// Source: frontend/src/lib/share/downloadCard.ts
import { toPng } from 'html-to-image';
import download from 'downloadjs';

const dataUrl = await toPng(element, {
  quality: 1.0,
  pixelRatio: 2,
  backgroundColor: '#ffffff',
});
download(dataUrl, `${filename}.png`, 'image/png');
```

### CSV Export (New -- Client-Side Blob Pattern)
```typescript
// Pattern for CSV generation from comment data
function downloadCSV(video: Video) {
  const headers = ['Author', 'Comment', 'Emotion', 'Confidence', 'Likes'];
  const rows = video.comments.map(c => [
    c.author,
    `"${c.text.replace(/"/g, '""')}"`, // Escape quotes in CSV
    c.emotion,
    `${(c.certainty * 100).toFixed(1)}%`,
    String(c.likeCount),
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }); // UTF-8 BOM for Excel
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `emotion-analysis-${video.id}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
```

### Radix DropdownMenu (Already Available)
```typescript
// Source: frontend/src/components/ui/dropdown-menu.tsx
// All shadcn DropdownMenu components are exported and ready to use.
// Import: { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem }
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| requestAnimationFrame for bar growth | CSS transitions + IntersectionObserver | Current best practice | Simpler code, GPU-accelerated, staggered entry via `transition-delay` |
| Custom dropdown with click-outside | Radix DropdownMenu primitive | Radix UI stable | Accessible by default, keyboard navigation, focus management |
| Hand-rolled social share | Web Share API (where supported) + fallback URLs | Available in modern browsers | Could use `navigator.share()` as progressive enhancement (not required) |
| html2canvas for screenshots | html-to-image (already used) | Project choice | Lighter, handles SVG better, already integrated |

**Deprecated/outdated:**
- None affecting this phase. All existing libraries are current.

## Open Questions

1. **PDF Report Feasibility**
   - What we know: `jspdf` can generate PDFs client-side. The receipt card design exists. The user explicitly said "PDF report may require backend support -- defer if not feasible."
   - What's unclear: How complex should the PDF layout be? A simple text-based summary is trivial; replicating the receipt card visually requires jspdf's image embedding.
   - Recommendation: Implement PNG first (already works), then CSV (client-side Blob, straightforward). Attempt a minimal PDF (video title, emotion summary, top emotions table, comment highlights) only if time permits. Keep it simple -- use jspdf `text()` and `autoTable()` rather than trying to render the full receipt card into PDF.

2. **ShareMenu Restructuring for Hero Placement**
   - What we know: Current ShareMenu is a self-contained dropdown button. The user wants it "in the hero section alongside video info."
   - What's unclear: Should the social share buttons be always visible (inline) or still in a dropdown? The user said "share and download buttons alongside video info" suggesting visible buttons.
   - Recommendation: Show share icon button + download dropdown button side by side in the hero. Share button opens the existing ShareMenu dropdown. This is the minimal restructuring needed.

3. **Skeleton Loading for Video Detail Page**
   - What we know: Phase 3 established `Skeleton` and `SkeletonTransition` components. The video detail page currently has no loading state (server component renders with data).
   - What's unclear: Since `page.tsx` is a server component that `await`s data, the user sees a blank page during server-side fetch. Should we add a `loading.tsx` for route-level loading?
   - Recommendation: Create `app/video/[id]/loading.tsx` that renders a skeleton matching the new page layout (hero skeleton, sidebar skeleton, comment area skeleton). This is the Next.js App Router standard pattern and provides instant visual feedback during navigation.

## Sources

### Primary (HIGH confidence)
- Existing codebase analysis: `page.tsx`, `VideoPageClient.tsx`, `EmotionChart.tsx`, `CommentList.tsx`, `ShareMenu.tsx`, `DownloadButton.tsx`, `ReceiptCard.tsx`, `emotions.ts`, `api.ts`, `globals.css`, `dropdown-menu.tsx`
- [MDN: CSS and JavaScript animation performance](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/CSS_JavaScript_animation_performance) - CSS transitions vs rAF comparison
- [html-to-image npm](https://www.npmjs.com/package/html-to-image) - Already installed, confirmed API for toPng
- [Radix UI DropdownMenu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu) - Already wrapped by shadcn in the project

### Secondary (MEDIUM confidence)
- [Animations on the Web (2026)](https://www.benedikt-sperl.de/blog/2026-01-13-animations-on-the-web) - CSS transition recommendation for UI animations
- [JavaScript client-side CSV download using Blob](https://riptutorial.com/javascript/example/24711/client-side-csv-download-using-blob) - Standard Blob/URL.createObjectURL pattern
- [react-intersection-observer](https://github.com/thebuilder/react-intersection-observer) - Confirmed native IO is sufficient (project already uses it)

### Tertiary (LOW confidence)
- jspdf integration with Next.js 15 - No definitive Next.js 15-specific guidance found; general jspdf docs apply. PDF export is deferred-safe per user decision.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All core libraries already installed and in use; no new dependencies needed for core work
- Architecture: HIGH - Page structure directly follows patterns established in Phase 3 (thin server component orchestrator, extracted section components); existing code is being restructured, not replaced
- Pitfalls: HIGH - Common issues identified from direct codebase analysis (CSS variable handling, server/client boundaries, animation timing)
- Chart animation: HIGH - CSS transitions are well-documented, existing EmotionChart already has animation infrastructure to enhance
- Share/download: MEDIUM - PNG works today, CSV is straightforward; PDF is the only uncertain area and is explicitly deferred-safe

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable domain, no fast-moving dependencies)
