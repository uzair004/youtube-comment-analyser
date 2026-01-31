# Phase 2: Shareable Sentiment Foundation - Research

**Researched:** 2026-02-01
**Domain:** Viral sharing mechanics, image generation, social metadata, progressive disclosure UI
**Confidence:** HIGH

## Summary

This phase implements viral sharing mechanics for the YouTube Comment Analyzer, enabling users to share their analysis results as visually distinctive receipt-style cards and rich social previews. The research covers three primary domains: (1) receipt-style PNG card generation for downloads, (2) dynamic Open Graph image generation for social previews, and (3) progressive disclosure UI patterns.

The Next.js 15 ecosystem provides excellent built-in support for dynamic OG images through `ImageResponse` from `next/og`, which uses Vercel's Satori library under the hood. For client-side downloadable cards, `html-to-image` is the recommended modern library. The receipt aesthetic draws from Receiptify's viral success pattern: simple, distinctive, personal, and share-worthy.

**Primary recommendation:** Use `next/og` ImageResponse for server-side OG images (already bundled in Next.js 15), and `html-to-image` for client-side downloadable PNG cards. Design receipt cards with thermal-printer nostalgia aesthetic following Receiptify's proven viral pattern.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `next/og` | Bundled with Next.js 15 | Server-side OG image generation | Official Next.js solution, uses Satori + Resvg, no install needed |
| `html-to-image` | ^1.11.x | Client-side DOM to PNG conversion | 1.6M monthly downloads, better performance than html2canvas, TypeScript support |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@hugocxl/react-to-image` | ^1.x | React hooks wrapper for html-to-image | If prefer hook-based API for downloads |
| `downloadjs` | ^1.4.x | Cross-browser file downloads | Simplifies download triggering |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| html-to-image | html2canvas | html2canvas has 2.6M downloads but html-to-image has better font handling and multiple output formats |
| html-to-image | satori (server-side) | satori needs Node.js runtime; html-to-image works client-side for instant downloads |
| next/og | puppeteer | Puppeteer is heavy (Chrome instance); next/og is Edge-optimized |

**Installation:**
```bash
cd frontend && npm install html-to-image downloadjs
npm install -D @types/downloadjs
```

## Architecture Patterns

### Recommended Project Structure
```
frontend/src/
├── app/
│   └── video/
│       └── [id]/
│           ├── page.tsx                    # Video analysis page
│           ├── opengraph-image.tsx         # Dynamic OG image for this video
│           └── twitter-image.tsx           # Twitter card image (optional, can reuse OG)
├── components/
│   ├── share/
│   │   ├── ReceiptCard.tsx                 # Receipt-style card component
│   │   ├── DownloadButton.tsx              # Download card as PNG button
│   │   ├── ShareMenu.tsx                   # Share dropdown with platforms
│   │   └── index.ts
│   └── ui/
│       └── ProgressiveDisclosure.tsx       # Click-to-expand component
├── lib/
│   ├── share/
│   │   ├── downloadCard.ts                 # html-to-image download logic
│   │   └── socialUrls.ts                   # Social share URL builders
│   └── og/
│       └── receiptTemplate.tsx             # Shared receipt template for OG
└── assets/
    └── fonts/
        └── ReceiptFont.ttf                 # Monospace receipt-style font
```

### Pattern 1: File-Based Dynamic OG Images
**What:** Place `opengraph-image.tsx` in dynamic route folders to auto-generate OG images
**When to use:** Every page that needs unique social previews
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image
// app/video/[id]/opengraph-image.tsx
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = 'Video Sentiment Analysis'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  // Fetch video data
  const res = await fetch(`${process.env.BACKEND_URL}/api/videos/${id}`)
  const data = await res.json()
  const video = data.data.video

  // Load custom font
  const fontData = await readFile(
    join(process.cwd(), 'assets/fonts/Inter-SemiBold.ttf')
  )

  return new ImageResponse(
    (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0a0a',
        padding: '40px',
      }}>
        {/* Receipt card design */}
        <div style={{
          backgroundColor: '#fefefe',
          padding: '32px',
          borderRadius: '8px',
          fontFamily: 'monospace',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
        }}>
          <div style={{ fontSize: 24, fontWeight: 'bold', textAlign: 'center' }}>
            EMOTION RECEIPT
          </div>
          <div style={{ fontSize: 40, marginTop: '16px' }}>
            {video.dominantEmotion === 'JOY' && '😊'}
            {video.dominantEmotion === 'LOVE' && '❤️'}
            {/* ... other emotions */}
          </div>
          <div style={{ fontSize: 28, fontWeight: 'bold', marginTop: '8px' }}>
            Viewers felt {video.dominantEmotion}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: 'Inter', data: fontData, style: 'normal', weight: 600 }],
    }
  )
}
```

### Pattern 2: Client-Side Downloadable Card
**What:** Render a styled DOM element and convert to PNG for download
**When to use:** User clicks "Download Receipt" button
**Example:**
```typescript
// Source: https://github.com/bubkoo/html-to-image
// lib/share/downloadCard.ts
import { toPng } from 'html-to-image'
import download from 'downloadjs'

export async function downloadReceiptCard(
  elementRef: HTMLElement,
  filename: string
): Promise<void> {
  try {
    const dataUrl = await toPng(elementRef, {
      quality: 1.0,
      pixelRatio: 2, // Higher quality for retina
      backgroundColor: '#fefefe',
    })
    download(dataUrl, `${filename}.png`, 'image/png')
  } catch (error) {
    console.error('Failed to download card:', error)
    throw error
  }
}
```

### Pattern 3: Progressive Disclosure for Emotions
**What:** Show ONE dominant insight first, details on click/expand
**When to use:** Any data-dense analysis display
**Example:**
```typescript
// Source: https://www.nngroup.com/articles/progressive-disclosure/
// components/ui/ProgressiveDisclosure.tsx
'use client'

import { useState } from 'react'

interface ProgressiveDisclosureProps {
  headline: React.ReactNode
  details: React.ReactNode
  expandLabel?: string
  collapseLabel?: string
}

export function ProgressiveDisclosure({
  headline,
  details,
  expandLabel = 'See breakdown',
  collapseLabel = 'Hide details',
}: ProgressiveDisclosureProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div>
      <div className="text-center py-6">{headline}</div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-sm text-primary-500 hover:underline"
      >
        {expanded ? collapseLabel : expandLabel}
      </button>

      {expanded && (
        <div className="mt-4 animate-fade-in">
          {details}
        </div>
      )}
    </div>
  )
}
```

### Anti-Patterns to Avoid
- **Cluttered dashboard syndrome:** Showing all 12 emotions with percentages at once overwhelms users. Use progressive disclosure.
- **Generic OG images:** Using the same image for all pages misses engagement opportunity. Generate unique images per analysis.
- **Client-side OG generation:** Social crawlers don't execute JavaScript. OG images MUST be server-generated.
- **Missing loading states:** Card downloads take time; show progress indicator.
- **Forgetting alt text:** OG images need `alt` exports for accessibility and crawlers.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| DOM to PNG conversion | Custom canvas rendering | html-to-image | Cross-browser issues, font embedding, SVG handling are complex |
| Social share URLs | Manual URL construction | Dedicated socialUrls utility | Platform URL formats change; centralize for maintainability |
| OG image generation | Custom image server | next/og ImageResponse | Bundled, Edge-optimized, handles fonts/SVG/caching |
| File downloads | Manual Blob/anchor dance | downloadjs | Cross-browser download triggering has edge cases |
| Receipt paper texture | Custom CSS gradients | CSS paper-effect patterns | Proven patterns exist; don't waste time on aesthetics |

**Key insight:** Image generation and social sharing have many browser/platform edge cases that battle-tested libraries handle. Focus creative energy on the receipt DESIGN, not the rendering mechanics.

## Common Pitfalls

### Pitfall 1: ImageResponse CSS Limitations
**What goes wrong:** Using `display: grid`, `position: relative` without parent context, or unsupported CSS features
**Why it happens:** ImageResponse uses Satori which only supports a subset of CSS (primarily flexbox)
**How to avoid:** Only use flexbox layouts (`display: flex`). Reference Satori's CSS support docs.
**Warning signs:** OG images render blank or with broken layout

### Pitfall 2: Font Loading Failures in OG Images
**What goes wrong:** Fonts don't render, falling back to system fonts
**Why it happens:** WOFF2 fonts not supported; font file not found at runtime; font data not ArrayBuffer
**How to avoid:** Use TTF or OTF fonts only. Use `readFile` with `process.cwd()` for font path. Ensure font is in deployed bundle.
**Warning signs:** Text looks different in OG image vs preview

### Pitfall 3: Cross-Origin Image Issues with html-to-image
**What goes wrong:** YouTube thumbnails or external images appear blank in downloaded PNG
**Why it happens:** Cross-origin images taint the canvas unless proxied
**How to avoid:** Either proxy external images through your server or convert to base64 before capture
**Warning signs:** Card downloads but external images are missing

### Pitfall 4: OG Image Caching in Development
**What goes wrong:** Changes to OG image code don't appear when testing
**Why it happens:** OG images are statically optimized and cached aggressively
**How to avoid:** Add cache-busting query param in dev, or use `export const dynamic = 'force-dynamic'` temporarily
**Warning signs:** Old OG image appears despite code changes

### Pitfall 5: Mobile Download UX Issues
**What goes wrong:** Download button works on desktop but fails silently on mobile
**Why it happens:** Mobile browsers handle downloads differently; some block programmatic downloads
**How to avoid:** Use downloadjs which handles mobile edge cases; provide "long press to save" fallback instructions
**Warning signs:** Download works in Chrome desktop but not iOS Safari

### Pitfall 6: Next.js 15 Async Params
**What goes wrong:** TypeScript errors or runtime crashes when accessing route params
**Why it happens:** Next.js 15+ changed `params` to be a Promise that must be awaited
**How to avoid:** Always type params as `Promise<{ id: string }>` and await before use
**Warning signs:** `params.id` is undefined or type errors about Promise

## Code Examples

Verified patterns from official sources:

### Receipt Card Component
```typescript
// components/share/ReceiptCard.tsx
'use client'

import { forwardRef } from 'react'
import { getEmotionEmoji, getEmotionLabel, getEmotionColor } from '@/lib/emotions'
import type { Video } from '@/lib/api'

interface ReceiptCardProps {
  video: Video
  className?: string
}

export const ReceiptCard = forwardRef<HTMLDivElement, ReceiptCardProps>(
  function ReceiptCard({ video, className = '' }, ref) {
    const emoji = getEmotionEmoji(video.dominantEmotion)
    const label = getEmotionLabel(video.dominantEmotion)
    const color = getEmotionColor(video.dominantEmotion)

    const total = Object.values(video.emotionScores).reduce((a, b) => a + b, 0)
    const percentage = ((video.emotionScores[video.dominantEmotion] / total) * 100).toFixed(0)

    return (
      <div
        ref={ref}
        className={`bg-white p-6 font-mono text-black w-[320px] ${className}`}
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 27px, #eee 28px)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
        }}
      >
        {/* Header */}
        <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4">
          <div className="text-xs tracking-widest mb-1">*** EMOTION RECEIPT ***</div>
          <div className="text-[10px] text-gray-500">YouTube Comment Analyzer</div>
        </div>

        {/* Video Info */}
        <div className="text-xs mb-4">
          <div className="truncate font-bold">{video.title}</div>
          <div className="text-gray-500 truncate">{video.channelTitle}</div>
        </div>

        {/* Main Emotion - Progressive Disclosure Focus */}
        <div
          className="text-center py-6 rounded-lg mb-4"
          style={{ backgroundColor: `${color}15` }}
        >
          <div className="text-5xl mb-2">{emoji}</div>
          <div className="text-lg font-bold" style={{ color }}>
            Viewers felt {label}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            {percentage}% of comments
          </div>
        </div>

        {/* Footer */}
        <div className="text-center border-t-2 border-dashed border-gray-300 pt-4 text-[10px] text-gray-400">
          <div>{new Date().toLocaleDateString()}</div>
          <div className="mt-1">youtubeanalyzer.app</div>
        </div>

        {/* Decorative torn edge */}
        <div className="mt-4 h-4 bg-[repeating-linear-gradient(90deg,transparent,transparent_4px,white_4px,white_8px)]" />
      </div>
    )
  }
)
```

### Download Button with Loading State
```typescript
// components/share/DownloadButton.tsx
'use client'

import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import download from 'downloadjs'
import { ReceiptCard } from './ReceiptCard'
import type { Video } from '@/lib/api'

interface DownloadButtonProps {
  video: Video
}

export function DownloadButton({ video }: DownloadButtonProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleDownload = async () => {
    if (!cardRef.current) return

    setIsLoading(true)
    try {
      const dataUrl = await toPng(cardRef.current, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      })

      const filename = `emotion-receipt-${video.id}`
      download(dataUrl, `${filename}.png`, 'image/png')
    } catch (err) {
      console.error('Download failed:', err)
      // Show error toast
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* Hidden card for capture - positioned off-screen */}
      <div className="fixed -left-[9999px] top-0">
        <ReceiptCard ref={cardRef} video={video} />
      </div>

      <button
        onClick={handleDownload}
        disabled={isLoading}
        className="px-4 py-2 bg-primary-500 text-white rounded-lg font-medium
                   hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed
                   flex items-center gap-2"
      >
        {isLoading ? (
          <>
            <span className="animate-spin">...</span>
            Generating...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Receipt
          </>
        )}
      </button>
    </>
  )
}
```

### Social Share URL Utilities
```typescript
// lib/share/socialUrls.ts
interface ShareParams {
  url: string
  title: string
  description?: string
}

export const socialShareUrls = {
  twitter: ({ url, title }: ShareParams) =>
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,

  linkedin: ({ url, title, description }: ShareParams) =>
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,

  facebook: ({ url }: ShareParams) =>
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,

  // Discord doesn't have share intents; users paste link and OG preview appears

  copyToClipboard: async (url: string): Promise<void> => {
    await navigator.clipboard.writeText(url)
  },
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@vercel/og` install | `next/og` bundled | Next.js 14.0.0 | No separate package needed in App Router |
| `params: { id: string }` | `params: Promise<{ id: string }>` | Next.js 15.0.0 | Must await params in all dynamic routes |
| html2canvas for DOM capture | html-to-image preferred | 2024+ | Better performance, font handling, TypeScript |
| Static OG images | Dynamic per-page OG | 2022+ | Engagement increase from personalized previews |

**Deprecated/outdated:**
- `getStaticProps`/`getServerSideProps` for metadata: Use `generateMetadata` function instead
- `next/server` ImageResponse import: Use `next/og` in App Router
- `@vercel/og` direct install in Next.js 14+: Already bundled

## Open Questions

Things that couldn't be fully resolved:

1. **Font licensing for receipt aesthetic**
   - What we know: Monospace fonts like "Courier Prime", "IBM Plex Mono" are open source
   - What's unclear: Whether custom receipt-specific fonts need licensing for commercial use
   - Recommendation: Start with system monospace or Inter; add custom receipt font as enhancement

2. **Discord rich preview handling**
   - What we know: Discord reads OG tags but has specific requirements
   - What's unclear: Discord's exact dimension preferences and caching behavior
   - Recommendation: Stick with 1200x630 which works universally; test Discord manually

3. **iOS Safari download behavior**
   - What we know: Safari handles downloads differently; sometimes opens in new tab
   - What's unclear: Whether downloadjs fully handles all iOS Safari edge cases in 2025
   - Recommendation: Test on real iOS device; add "long press to save" instruction as fallback

## Sources

### Primary (HIGH confidence)
- [Next.js ImageResponse API Reference](https://nextjs.org/docs/app/api-reference/functions/image-response) - Complete API, supported CSS, options
- [Next.js opengraph-image File Convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image) - File-based OG image setup
- [Next.js Metadata and OG Images Guide](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) - generateMetadata patterns

### Secondary (MEDIUM confidence)
- [html-to-image GitHub](https://github.com/bubkoo/html-to-image) - DOM to image library
- [Vercel OG Playground](https://og-playground.vercel.app/) - Test OG image JSX
- [OG Image Dimensions Guide 2024](https://www.ogimage.gallery/libary/the-ultimate-guide-to-og-image-dimensions-2024-update) - Platform-specific dimensions

### Tertiary (LOW confidence)
- [Receiptify viral success analysis](https://receiptifyinsights.com/2024/11/24/exploring-the-viral-success-of-receiptify-on-tiktok-and-instagram/) - Design pattern inspiration
- [Progressive Disclosure NNGroup](https://www.nngroup.com/articles/progressive-disclosure/) - UX pattern reference

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official Next.js docs + npm download stats verify recommendations
- Architecture: HIGH - File conventions and patterns from official Next.js documentation
- Pitfalls: MEDIUM - Some based on GitHub issues and community reports, not all verified firsthand
- Receipt design: MEDIUM - Inspired by Receiptify pattern but aesthetic choices are subjective

**Research date:** 2026-02-01
**Valid until:** 2026-03-01 (30 days - Next.js ecosystem relatively stable)
