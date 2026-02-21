# Phase 7: Premium Features and Access Gating - Research

**Researched:** 2026-02-21
**Domain:** Premium content gating, access control middleware, locked preview UI
**Confidence:** HIGH

## Summary

Phase 7 adds premium content sections to the video detail page -- transcript insights (key points, viewer takeaways, references), tone analysis, creator CTAs, and topic segments -- all gated behind a paid subscription tier. The backend already has the full transcript analysis pipeline built (Gemini-powered `TranscriptAnalysisService`), the `TranscriptInsights` database model, and working API endpoints at `/api/videos/:id/transcript-insights`. The frontend currently has a minimal `TranscriptInsights` component that just links to a transcript page. The core work is: (1) adding a subscription/plan field to the User model, (2) building server-side middleware to strip premium data from API responses for free users, (3) creating locked preview card components for the video detail page, and (4) rendering full premium content for paid users.

The existing architecture supports this cleanly. The backend already has `optionalAuth` and `requireAuth` middleware, role-based access, and a credit system. The User model has a `role` field (`user`/`admin`) but no `plan` or `subscription` field -- this needs to be added. The frontend is a Next.js 15 app with server components (the video detail page `page.tsx` is a server component), making it straightforward to check user authentication status server-side before rendering. No AuthProvider/context exists in the frontend yet -- one must be created or the premium check can be done server-side via cookie forwarding.

**Primary recommendation:** Add a `plan` field to the User model (`free`/`premium`), create a `requirePremium` middleware for API-level gating of transcript insights data, build a reusable `LockedPreviewCard` component with blur overlay and upgrade CTA, and add four new premium section components (TranscriptKeyPoints, ToneAnalysis, CreatorCTAs, TopicSegments) to the video detail page sidebar.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PREM-01 | Locked preview cards on video detail page for premium sections -- free users see blurred/teaser content with upgrade CTA | LockedPreviewCard component pattern with backdrop-blur, gradient overlay, and CTA button. Teaser data (truncated/partial) can be sent by API for preview. |
| PREM-02 | Transcript insights section (key points with timestamps, viewer takeaways, references mentioned) -- unlocked for paid users | Backend already returns `keyPoints`, `viewerTakeaways`, `references` from TranscriptInsights model. Build dedicated UI components for each subsection. |
| PREM-03 | Tone analysis section (overall tone label, tone segments over time with timestamps) -- unlocked for paid users | Backend already returns `overallTone` and `toneSegments` from TranscriptInsights. Build timeline visualization component showing tone changes with timestamps. |
| PREM-04 | Creator CTAs section (subscribe prompts, link mentions, engagement asks extracted from transcript) -- unlocked for paid users | Backend already returns `creatorCTAs` as string array. Build card listing each CTA with appropriate icons. |
| PREM-05 | Topic segments / auto-chapters (logical video sections with timestamps and descriptions) -- unlocked for paid users | Backend already returns `topicSegments` with start/end/topic. Build timeline/chapter list component with timestamp formatting. |
| PREM-06 | API-level access control -- premium data not returned to free-tier users, no client-side-only gating | Add `requirePremium` middleware that checks user plan. Modify transcript-insights GET endpoint to return only teaser data for free users. Server-side enforcement, not just UI hiding. |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | ^15.1.0 | Server components for auth-aware rendering | Already in project; server components can check auth before rendering premium content |
| Prisma | (existing) | User model extension with `plan` field | Already in project; simple schema migration |
| Express.js | (existing) | API middleware for premium gating | Already in project; `requireAuth` and `optionalAuth` patterns established |
| Tailwind CSS | ^4.0.0 | Blur overlay, gradient, and premium card styling | Already in project; `backdrop-blur-*` utilities available |
| lucide-react | ^0.575.0 | Icons for premium sections (Lock, Sparkles, Crown, etc.) | Already in project; used throughout |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| shadcn/ui | ^3.8.5 | Dialog/modal for upgrade CTA flow | Already in project; use for upgrade prompt modal |
| radix-ui | ^1.4.3 | Tooltip for locked content hints | Already in project; accessible tooltip primitives |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `plan` field on User | Separate Subscription model with dates/tiers | Subscription model is overkill -- no billing integration exists yet (Stripe is placeholder). Simple `plan` enum is sufficient for v1. Can migrate later. |
| Server-side auth check | Client-side useAuth context | Client-side gating is insecure (PREM-06 requires API-level enforcement). Server component checks + API middleware is the correct approach. |
| CSS backdrop-blur for locked cards | Overlay image or SVG pattern | backdrop-blur is GPU-accelerated, works on dark backgrounds, and creates the premium "frosted glass" look without additional assets |

**Installation:**
```bash
# No new packages needed -- all dependencies already installed
# Only Prisma migration required for User model update
npx prisma migrate dev --name add-user-plan-field
```

## Architecture Patterns

### Recommended Project Structure

```
frontend/src/
├── components/
│   ├── premium/
│   │   ├── LockedPreviewCard.tsx     # Reusable locked card with blur overlay + CTA
│   │   ├── TranscriptKeyPoints.tsx   # Key points with timestamps (PREM-02)
│   │   ├── ToneAnalysis.tsx          # Overall tone + tone segments timeline (PREM-03)
│   │   ├── CreatorCTAs.tsx           # Creator calls-to-action list (PREM-04)
│   │   ├── TopicSegments.tsx         # Auto-chapters with timestamps (PREM-05)
│   │   └── index.ts                 # Barrel export
│   └── video/
│       └── TranscriptInsights.tsx    # Updated: renders premium sections or locked cards
├── lib/
│   └── api.ts                       # Extended: fetchTranscriptInsights, TranscriptInsightsData type

api/
├── middleware/
│   └── auth.js                      # Extended: requirePremium middleware
├── routes/
│   └── transcriptInsights.js        # Modified: gate premium data based on user plan

prisma/
└── schema.prisma                    # Extended: User.plan field
```

### Pattern 1: Server-Side Premium Gating (API Level)

**What:** Middleware that checks `req.user.plan` before allowing access to premium data fields. Free users get a teaser response (counts, labels, truncated data). Paid users get full data.
**When to use:** Every endpoint that returns premium content.

```javascript
// api/middleware/auth.js -- new middleware
function requirePremium(req, res, next) {
  if (!req.user) {
    return response.unauthorized(res, 'Authentication required for premium features')
  }

  if (req.user.plan !== 'premium' && req.user.role !== 'admin') {
    return response.error(res, 'PREMIUM_REQUIRED', 'Premium subscription required', 403, {
      upgrade: true,
      upgradeUrl: '/pricing',
    })
  }

  next()
}
```

### Pattern 2: Conditional API Response (Teaser vs Full)

**What:** Instead of blocking the entire endpoint, return different response shapes based on user plan. Free users get teaser data (counts, first item, overall label). Paid users get full arrays.
**When to use:** When PREM-01 requires "preview" content for free users.

```javascript
// Transcript insights endpoint returns different data based on plan
router.get('/:id/transcript-insights', optionalAuth, async (req, res) => {
  const insights = await db.getTranscriptInsights(parseInt(id))

  const isPremium = req.user?.plan === 'premium' || req.user?.role === 'admin'

  if (isPremium) {
    // Full data
    res.json({ success: true, data: insights, premium: true })
  } else {
    // Teaser data -- counts and truncated previews only
    res.json({
      success: true,
      data: {
        keyPointCount: insights.keyPoints?.length || 0,
        creatorCTACount: insights.creatorCTAs?.length || 0,
        referenceCount: insights.references?.length || 0,
        toneSegmentCount: insights.toneSegments?.length || 0,
        topicSegmentCount: insights.topicSegments?.length || 0,
        overallTone: insights.overallTone, // Free teaser -- just the label
        hasInsights: true,
      },
      premium: false,
      teaser: true,
    })
  }
})
```

### Pattern 3: LockedPreviewCard Component

**What:** A reusable component that renders either the full content (when unlocked) or a blurred preview with an upgrade CTA overlay.
**When to use:** Every premium section on the video detail page.

```tsx
interface LockedPreviewCardProps {
  title: string
  icon: React.ReactNode
  isLocked: boolean
  teaserContent?: React.ReactNode  // What free users see (blurred behind overlay)
  children: React.ReactNode         // Full content for premium users
}

function LockedPreviewCard({ title, icon, isLocked, teaserContent, children }: LockedPreviewCardProps) {
  if (!isLocked) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          {icon}
          <h3 className="font-semibold text-foreground">{title}</h3>
        </div>
        {children}
      </Card>
    )
  }

  return (
    <Card className="p-6 relative overflow-hidden">
      <div className="flex items-center gap-3 mb-4">
        {icon}
        <h3 className="font-semibold text-foreground">{title}</h3>
        <Lock className="w-4 h-4 text-muted-foreground ml-auto" />
      </div>

      {/* Blurred teaser content */}
      <div className="relative">
        <div className="blur-sm select-none pointer-events-none">
          {teaserContent}
        </div>

        {/* Overlay with CTA */}
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-transparent via-card/80 to-card rounded-lg">
          <Sparkles className="w-6 h-6 text-primary-400 mb-2" />
          <p className="text-sm font-medium text-foreground mb-1">Premium Feature</p>
          <p className="text-xs text-muted-foreground mb-3">Unlock with a paid subscription</p>
          <a href="/pricing" className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors">
            Upgrade Now
          </a>
        </div>
      </div>
    </Card>
  )
}
```

### Pattern 4: Server Component Auth Check (Video Page)

**What:** The video detail page (`page.tsx`) is a server component. It can read cookies/headers to determine user plan, then pass `isPremium` prop to child components.
**When to use:** Rendering premium sections conditionally on the video detail page.

```tsx
// In video/[id]/page.tsx (server component)
import { cookies } from 'next/headers'

export default async function VideoPage({ params }: VideoPageProps) {
  const { id } = await params
  const video = await fetchVideo(id)

  // Check premium status server-side
  const isPremium = await checkPremiumStatus()

  // Fetch transcript insights (API returns teaser or full based on auth)
  const transcriptInsights = video.hasTranscript
    ? await fetchTranscriptInsights(id, isPremium)
    : null

  return (
    <main>
      {/* ... existing layout ... */}
      <div className="lg:col-span-1 space-y-6">
        <AudienceVerdict video={video} />
        <EmotionBreakdownCard emotionScores={video.emotionScores} />
        {/* Premium sections */}
        {video.hasTranscript && (
          <>
            <TranscriptKeyPoints data={transcriptInsights} isPremium={isPremium} />
            <ToneAnalysis data={transcriptInsights} isPremium={isPremium} />
            <CreatorCTAs data={transcriptInsights} isPremium={isPremium} />
            <TopicSegments data={transcriptInsights} isPremium={isPremium} />
          </>
        )}
      </div>
    </main>
  )
}
```

### Anti-Patterns to Avoid

- **Client-side-only gating:** Never hide premium content only via CSS/JS in the browser. The API must enforce access control. If the full data is in the network response, a user can extract it from DevTools regardless of blur/overlay. PREM-06 explicitly requires API-level enforcement.
- **Blocking the entire transcript-insights endpoint for free users:** Instead of 403, return teaser data so free users see meaningful previews that drive conversion. A locked card with "5 key points found" is more compelling than a blank space.
- **Creating a separate premium API route:** Use the same endpoint with conditional responses based on user plan. Avoids route sprawl and keeps the API surface clean.
- **Hardcoding premium check in every component:** Use a single `isPremium` boolean computed once in the server component and passed down as props. Avoids scattered auth checks.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Blur overlay effect | Custom canvas blur or blur image generation | Tailwind `blur-sm` + `backdrop-blur-md` CSS classes | GPU-accelerated, consistent across browsers, zero JS cost |
| Timestamp formatting (mm:ss) | Custom time formatting logic | Simple utility function (2 lines) | No library needed, but don't inline it everywhere -- extract to `lib/utils.ts` |
| User plan check middleware | Inline plan checks in every route handler | Reusable `requirePremium` middleware (like existing `requireAuth`) | Pattern already established in the codebase; middleware is composable |
| Premium data stripping | Manual field deletion in each response | Single response transformer function | Ensures consistency; prevents accidental data leaks when fields are added later |

**Key insight:** The backend already has 90% of the data pipeline built. The TranscriptAnalysisService, database model, and API endpoints all exist. The work is primarily: (1) adding a plan field, (2) adding access control middleware, and (3) building frontend components. No new AI/ML services, no new data models for insights, no new third-party integrations.

## Common Pitfalls

### Pitfall 1: Data Leak Through Existing Video Endpoint

**What goes wrong:** The existing `GET /api/videos/:id` endpoint returns `video.transcript` (full transcript text) in the response. If premium gating only covers `/transcript-insights`, free users could still access raw transcript data through the video endpoint.
**Why it happens:** The transcript data is included in the video response via Prisma `include: { transcript: true }` in `getVideoById()`.
**How to avoid:** Audit the video endpoint response. Either remove `transcript` from the default include, or strip it from the response for non-premium users. The frontend video page doesn't need raw transcript text.
**Warning signs:** Check if `video.transcript` appears in the video API response during testing.

### Pitfall 2: SSR Auth Cookie Forwarding

**What goes wrong:** Server components in Next.js can't access cookies the same way client components do. The `fetchTranscriptInsights` call from the server component won't automatically include the user's auth cookies.
**Why it happens:** Server component `fetch` calls don't automatically inherit browser cookies. You need to explicitly forward them.
**How to avoid:** Use `cookies()` from `next/headers` to read the access token cookie, then pass it as an Authorization header in the server-side fetch call.
**Warning signs:** Premium users see locked cards despite being logged in; API returns teaser data even for premium users when rendered via SSR.

```tsx
// Correct pattern for server-side auth-aware fetch
import { cookies } from 'next/headers'

async function fetchTranscriptInsights(videoId: string): Promise<TranscriptInsightsData | null> {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('accessToken')?.value

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  const res = await fetch(`${API_URL}/videos/${videoId}/transcript-insights`, { headers })
  // ...
}
```

### Pitfall 3: No Premium Users Exist Yet (No Stripe)

**What goes wrong:** The payment service is a placeholder (returns "NOT_IMPLEMENTED"). There's no way for users to actually become premium. Testing is impossible without a workaround.
**Why it happens:** Stripe integration is deferred -- the `paymentService.initiatePurchase()` throws immediately.
**How to avoid:** Support setting user plan via: (1) admin API endpoint, (2) Prisma seed script, or (3) direct database update for testing. The `admin` role should implicitly have premium access.
**Warning signs:** Cannot test premium flows end-to-end; all users stuck on "free" plan.

### Pitfall 4: Locked Cards Without Transcript Data

**What goes wrong:** Not all videos have transcripts. If locked cards are always shown, free users see locked premium cards for videos that have no transcript, which is misleading -- there's nothing to unlock.
**Why it happens:** The `hasTranscript` flag on the Video model isn't checked before rendering premium sections.
**How to avoid:** Only render premium sections when `video.hasTranscript === true`. The existing `TranscriptInsights` component already does this check.
**Warning signs:** Premium locked cards appear for videos without transcripts.

### Pitfall 5: Layout Shift When Toggling Premium State

**What goes wrong:** Locked preview cards have different heights than unlocked content, causing layout jumps when the user's plan changes or on navigation between cached/fresh states.
**Why it happens:** Blurred teaser content may have different height than full content.
**How to avoid:** Use fixed-height containers for locked cards (e.g., `min-h-[200px]`), or ensure teaser content approximates the height of the full content. The card container should have consistent dimensions.
**Warning signs:** Visual jank when comparing locked vs unlocked states side by side.

## Code Examples

### Timestamp Formatting Utility

```typescript
// frontend/src/lib/utils.ts
export function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
```

### TranscriptInsights API Types

```typescript
// frontend/src/lib/api.ts
export interface KeyPoint {
  text: string
  timestamp: number
}

export interface ToneSegment {
  start: number
  end: number
  tone: string
}

export interface TopicSegment {
  start: number
  end: number
  topic: string
}

export interface TranscriptInsightsData {
  // Full data (premium)
  keyPoints?: KeyPoint[]
  creatorCTAs?: string[]
  viewerTakeaways?: string[]
  references?: string[]
  overallTone?: string
  toneSegments?: ToneSegment[]
  topicSegments?: TopicSegment[]
  analyzedAt?: string

  // Teaser data (free)
  keyPointCount?: number
  creatorCTACount?: number
  referenceCount?: number
  toneSegmentCount?: number
  topicSegmentCount?: number
  hasInsights?: boolean

  // Access level
  premium: boolean
  teaser?: boolean
}
```

### Prisma Schema Extension

```prisma
model User {
  // ... existing fields ...
  plan          String    @default("free") // "free" or "premium"
  // ... existing relations ...
}
```

### Premium Middleware

```javascript
// api/middleware/auth.js -- addition
function requirePremium(req, res, next) {
  if (!req.user) {
    return response.unauthorized(res, 'Authentication required')
  }
  if (req.user.plan !== 'premium' && req.user.role !== 'admin') {
    return response.error(res, 'PREMIUM_REQUIRED', 'Premium subscription required', 403, {
      upgrade: true,
    })
  }
  next()
}

// Helper to check premium status without blocking
function isPremiumUser(req) {
  return req.user && (req.user.plan === 'premium' || req.user.role === 'admin')
}
```

### Video Detail Page Layout (Updated Sidebar)

```tsx
{/* Left sidebar: Verdict, Chart, Premium Sections */}
<div className="lg:col-span-1 space-y-6">
  <AudienceVerdict video={video} />
  <EmotionBreakdownCard emotionScores={video.emotionScores} />

  {/* Premium sections -- only when transcript exists */}
  {video.hasTranscript && transcriptInsights && (
    <>
      <TranscriptKeyPoints data={transcriptInsights} isPremium={isPremium} />
      <ToneAnalysis data={transcriptInsights} isPremium={isPremium} />
      <CreatorCTAs data={transcriptInsights} isPremium={isPremium} />
      <TopicSegments data={transcriptInsights} isPremium={isPremium} />
    </>
  )}
</div>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Client-side auth checks only | Server Component auth + API middleware dual enforcement | Next.js 13+ (App Router) | Premium content never reaches client for free users; no data leak risk |
| Separate locked/unlocked routes | Single endpoint with conditional response based on user plan | API design best practice | Cleaner API surface; same URL works for free and premium users |
| Heavy blur via canvas/JS | CSS `backdrop-blur` + `blur-sm` Tailwind utilities | CSS backdrop-filter support (2020+) | GPU-accelerated, no JS, works in all modern browsers |
| Full page paywall | Inline locked preview cards with teaser data | SaaS conversion pattern | Higher conversion: users see value before paying; each locked card is a conversion touchpoint |

**Deprecated/outdated:**
- The existing `TranscriptInsights` component (link to `/video/:id/transcript`) should be replaced with inline premium sections on the video detail page itself, not a separate transcript page.

## Open Questions

1. **Pricing Page**
   - What we know: PREM-01 requires an "upgrade CTA" button. The locked cards need to link somewhere.
   - What's unclear: Is a `/pricing` page part of Phase 7, or is it a simple external link or placeholder?
   - Recommendation: Create a minimal `/pricing` page or link the CTA to `/auth` with a message. Keep it simple -- Stripe integration is not in scope.

2. **Premium Plan Assignment Mechanism**
   - What we know: Stripe is a placeholder (`NOT_IMPLEMENTED`). There's no way to actually purchase premium.
   - What's unclear: How will premium status be assigned for testing and demo purposes?
   - Recommendation: Allow admin users to set plan via existing admin API. Add `plan` to the admin user update endpoint. Admins implicitly have premium access.

3. **Transcript Analysis Trigger for Premium Users**
   - What we know: The `POST /:id/transcript-insights/analyze` endpoint triggers analysis with credit cost. Currently uses `optionalAuth`.
   - What's unclear: Should premium users automatically get transcript analysis, or must they still trigger it manually? Should it be free for premium users?
   - Recommendation: Keep manual trigger but make it free (0 credits) for premium users. Auto-trigger would increase Gemini API costs significantly.

4. **Full-Width vs Sidebar Placement**
   - What we know: Current sidebar has AudienceVerdict + EmotionBreakdownCard + TranscriptInsights (3 cards). Adding 4 more premium cards would make the sidebar very long.
   - What's unclear: Should premium sections be in the sidebar or in a separate full-width row below the existing grid?
   - Recommendation: Place premium sections in a new full-width row below the sidebar/comments grid. This gives them proper width for timeline visualizations and doesn't overload the narrow sidebar column.

## Sources

### Primary (HIGH confidence)
- Project codebase: `prisma/schema.prisma` -- User model, TranscriptInsights model, no existing plan field
- Project codebase: `api/routes/transcriptInsights.js` -- Existing transcript insights endpoints, data shape
- Project codebase: `services/analysis/transcriptAnalysis.js` -- Gemini-powered analysis, output schema (keyPoints, creatorCTAs, viewerTakeaways, references, overallTone, toneSegments, topicSegments)
- Project codebase: `api/middleware/auth.js` -- requireAuth, optionalAuth, role-based middleware patterns
- Project codebase: `frontend/src/app/video/[id]/page.tsx` -- Server component, current layout structure
- Project codebase: `services/credits/creditService.js` -- Credit costs, free tier configuration
- Project codebase: `services/payments/paymentService.js` -- Stripe placeholder, NOT_IMPLEMENTED

### Secondary (MEDIUM confidence)
- [Next.js Server and Client Components docs](https://nextjs.org/docs/app/getting-started/server-and-client-components) -- Server component rendering and data fetching patterns
- [Express.js role-based permissions middleware](https://gist.github.com/joshnuss/37ebaf958fe65a18d4ff) -- Middleware pattern for role/plan-based access control
- [Tailwind CSS backdrop-blur utilities](https://kombai.com/tailwind/backdrop-blur/) -- CSS blur patterns for locked content overlay
- [Auth0 Express.js RBAC code sample](https://developer.auth0.com/resources/code-samples/api/express/basic-role-based-access-control) -- API access control patterns

### Tertiary (LOW confidence)
- None -- all patterns verified against codebase and official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- All libraries already in project; no new dependencies needed
- Architecture: HIGH -- Patterns directly extend existing codebase patterns (middleware, server components, Card component)
- Pitfalls: HIGH -- Identified from direct codebase analysis (transcript leak via video endpoint, SSR cookie forwarding, no Stripe)
- UI patterns: MEDIUM -- Blur overlay pattern well-established but specific teaser content design needs iteration

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable -- no fast-moving dependencies)
