# Phase 6: Auth Pages and Responsive Polish - Research

**Researched:** 2026-02-21
**Domain:** Auth page UI/UX redesign (login, signup, profile, API keys) + cross-app responsive verification and polish
**Confidence:** HIGH

## Summary

Phase 6 has two distinct workstreams. **Workstream A** creates four new auth-related pages (login/signup on a single `/auth` route with tabs, profile at `/profile`, and API key management at `/api-keys`) styled with the established dark-mode design tokens. **Workstream B** audits and fixes responsive behavior across every page in the app at 360px, 768px, and 1366px+ breakpoints, ensuring charts/tables use horizontal scroll on mobile and all interactive elements meet 44x44px touch targets.

The backend already has full auth infrastructure: JWT-based authentication (`api/routes/auth.js`) with register, login, logout, refresh, and change-password endpoints; API key CRUD (`api/routes/keys.js`) with create, list, update, delete, and regenerate; Prisma User and ApiKey models with proper relations. The frontend has zero auth pages -- `/profile` and `/api-keys` are linked from TopNavbar/NavUser but no page components exist. The existing component library (Button with loading state, Input with error/label props, Card, Container, shadcn DropdownMenu/Sheet/Tooltip) covers most needs. New shadcn components needed: **Tabs** (auth page switching), **Dialog** (API key reveal modal), **AlertDialog** (key revocation confirmation), **Sonner** (toast notifications for form success), and **Label** (form field labels).

All Radix primitives (Tabs, Dialog, AlertDialog, Toast, Label) are already available in the installed `radix-ui@1.4.3` unified package. Sonner requires installing the `sonner` npm package separately. No other new dependencies are needed.

**Primary recommendation:** Use Next.js route groups to isolate the auth page layout (split-screen, no TopNavbar) from the main app layout. Build auth forms with native React state and onBlur validation (no form library needed for 3 simple forms). Install Sonner for toast notifications. For responsive polish, add Playwright as a devDependency and create screenshot tests at three breakpoints for all routes, then fix issues found. Wrap charts and tables in `overflow-x-auto` containers for mobile horizontal scroll.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Split-screen layout: form on one side, branding panel on the other
- Branding panel shows feature highlights (emotion analysis, charts, comparisons) -- static or rotating callouts
- Login and signup on a single /auth page with tabs to switch between them (no separate routes)
- On mobile: hide branding panel entirely, show form only on dark background
- Single scrollable form with all profile fields (name, email, avatar, password change) -- no tabs or sections
- Table row layout for API keys: each key as a row with name, masked value, created date, copy/revoke actions
- New key creation: show full key in a modal with copy button and warning it won't be shown again
- Key revocation: confirmation dialog ("Are you sure?") before destructive action
- Validation errors shown inline under each field (red text, contextual)
- Validation triggers on blur (when user leaves a field) -- doesn't interrupt typing
- Successful submissions confirmed via toast notification (non-blocking, auto-dismisses)
- Password fields always have visibility toggle (eye icon) to switch between masked and visible
- Charts on mobile: keep full chart in a horizontal scroll container (user swipes to see all data)
- Data tables on mobile: horizontal scroll (consistent approach with charts)
- Priority: Home and Video detail pages get the most responsive attention first (highest traffic), then remaining pages
- Verification: automated screenshots using Playwright or similar at each breakpoint for comparison

### Claude's Discretion
- Exact split-screen proportions and branding panel design details
- Feature highlight content and presentation style on branding panel
- Toast notification positioning and timing
- Specific Playwright configuration and screenshot comparison approach
- Touch target enlargement strategy (how to reach 44x44px minimum)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | Redesigned login page with dark-mode styling | Split-screen layout with tabs on `/auth` route using Next.js route group `(auth)` for separate layout; shadcn Tabs for login/signup switching; existing Input component with error/label props; on-blur validation pattern |
| AUTH-02 | Redesigned signup page with dark-mode styling | Same `/auth` page as AUTH-01 (tabbed); register endpoint at `POST /api/v1/auth/register` accepts email, password, name; Zod validation on backend (8+ char password, valid email) |
| AUTH-03 | Redesigned user profile page with dark-mode styling | Single scrollable form at `/profile` route (main app layout with TopNavbar); `GET /api/v1/auth/me` for current user; `POST /api/v1/auth/change-password` for password update; existing Input/Button/Card components |
| AUTH-04 | API key management page with dark-mode styling | Table at `/api-keys` route (main app layout); `GET /api/v1/keys` lists keys; `POST /api/v1/keys` creates; `DELETE /api/v1/keys/:id` revokes; Dialog for key reveal; AlertDialog for revocation confirmation |
| RESP-01 | All pages responsive at 360px, 768px, 1366px+ breakpoints | Playwright screenshot tests at 3 viewports for all routes; Container component already has responsive padding (px-4 sm:px-6 lg:px-8); audit each page for overflow, stacking, and spacing issues |
| RESP-02 | Charts and data visualizations adapt for mobile | Wrap EmotionChart and data tables in `overflow-x-auto` containers with horizontal scroll; min-width on chart content to prevent squish; existing compare page mobile tabs pattern can stay |
| RESP-03 | Touch-friendly targets (minimum 44x44px) on all interactive elements | Audit all Button sizes (current smallest is h-6/size-6 for icon-xs); add `min-h-[44px] min-w-[44px]` to mobile-facing interactive elements; ensure adequate spacing between touch targets (8px+) |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.x | App Router, route groups for auth layout | Already installed; route groups are the standard pattern for separate layouts |
| React | 19.x | UI rendering, form state | Already installed |
| Tailwind CSS | 4.x | Styling with design tokens | Already installed; all semantic tokens in globals.css |
| radix-ui | 1.4.3 | Tabs, Dialog, AlertDialog, Label primitives | Already installed (unified package); all needed primitives available |
| lucide-react | 0.575.x | Icons (Eye, EyeOff, Copy, Trash2, KeyRound, etc.) | Already installed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| sonner | latest | Toast notifications for form success/error | User decision: toast for successful submissions; shadcn wraps sonner |
| @playwright/test | latest | Screenshot testing at responsive breakpoints | User decision: automated Playwright screenshots for verification |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native React state for forms | react-hook-form | Overkill for 3 simple forms with 3-5 fields each; adds dependency |
| Sonner (via shadcn) | react-hot-toast | Sonner is the shadcn-blessed toast; consistent with existing shadcn setup |
| Playwright screenshots | manual testing | User specifically requested automated screenshot verification |

**Installation:**
```bash
cd frontend && npx shadcn@latest add tabs dialog alert-dialog sonner label
npm install -D @playwright/test && npx playwright install
```

## Architecture Patterns

### Recommended Project Structure
```
frontend/src/
├── app/
│   ├── (auth)/              # Route group -- separate layout (no TopNavbar)
│   │   ├── layout.tsx       # Split-screen layout with branding panel
│   │   └── auth/
│   │       └── page.tsx     # Login + Signup tabs
│   ├── (main)/              # Route group -- inherits TopNavbar layout
│   │   ├── layout.tsx       # Main layout with TopNavbar
│   │   ├── page.tsx         # Home (moved)
│   │   ├── profile/
│   │   │   └── page.tsx     # Profile page (NEW)
│   │   ├── api-keys/
│   │   │   └── page.tsx     # API Key management (NEW)
│   │   ├── video/[id]/      # (existing)
│   │   ├── compare/         # (existing)
│   │   ├── explore/         # (existing)
│   │   └── blog/            # (existing)
│   ├── layout.tsx           # Root layout (html/body only, Toaster here)
│   └── globals.css
├── components/
│   ├── auth/                # NEW: auth-specific components
│   │   ├── LoginForm.tsx
│   │   ├── SignupForm.tsx
│   │   ├── BrandingPanel.tsx
│   │   ├── PasswordInput.tsx  # Input with eye toggle
│   │   └── ProfileForm.tsx
│   ├── api-keys/            # NEW: API key components
│   │   ├── ApiKeyTable.tsx
│   │   ├── CreateKeyDialog.tsx
│   │   └── RevokeKeyDialog.tsx
│   └── ui/
│       ├── tabs.tsx         # NEW: shadcn Tabs
│       ├── dialog.tsx       # NEW: shadcn Dialog
│       ├── alert-dialog.tsx # NEW: shadcn AlertDialog
│       ├── sonner.tsx       # NEW: shadcn Sonner wrapper
│       └── label.tsx        # NEW: shadcn Label
└── e2e/                     # NEW: Playwright tests
    ├── playwright.config.ts
    └── responsive.spec.ts
```

**CRITICAL LAYOUT CONSIDERATION:** Moving existing pages into a `(main)` route group requires moving their files but does NOT change their URL paths. Route group names in parentheses are excluded from the URL. However, this is a significant file move. An alternative approach that avoids file moves is to keep the root `layout.tsx` minimal (just html/body/Toaster) and use a conditional layout pattern in a middleware or layout that checks the pathname. The simplest approach for this project: keep existing pages where they are, put the `(auth)` route group layout next to them, and have the root layout conditionally render `TopNavbar` based on pathname.

### Simpler Alternative (Recommended): Conditional TopNavbar
Instead of reorganizing all routes into groups, keep the existing structure and conditionally render `TopNavbar`:

```
frontend/src/
├── app/
│   ├── layout.tsx           # Root layout: conditional TopNavbar + Toaster
│   ├── auth/
│   │   └── page.tsx         # Login + Signup (split-screen handled in page)
│   ├── profile/
│   │   └── page.tsx         # Profile page (NEW)
│   ├── api-keys/
│   │   └── page.tsx         # API Key management (NEW)
│   ├── page.tsx             # Home (unchanged)
│   ├── video/[id]/          # (unchanged)
│   ├── compare/             # (unchanged)
│   ├── explore/             # (unchanged)
│   └── blog/                # (unchanged)
```

The root `layout.tsx` checks if the current path is `/auth` and conditionally renders `TopNavbar`. The auth page handles its own split-screen layout internally. This avoids moving any existing files.

### Pattern 1: Split-Screen Auth Layout
**What:** Full-viewport two-panel layout for login/signup -- form panel + branding panel
**When to use:** `/auth` page only
**Example:**
```tsx
// app/auth/page.tsx
export default function AuthPage() {
  return (
    <div className="min-h-screen flex">
      {/* Branding Panel -- hidden on mobile */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-900/40 via-background to-background items-center justify-center p-12">
        <BrandingPanel />
      </div>
      {/* Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Tabs defaultValue="login">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Log In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            <TabsContent value="login"><LoginForm /></TabsContent>
            <TabsContent value="signup"><SignupForm /></TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
```

### Pattern 2: On-Blur Form Validation
**What:** Validate fields when user leaves them, show inline errors
**When to use:** All auth forms (login, signup, profile)
**Example:**
```tsx
// components/auth/LoginForm.tsx
const [fields, setFields] = useState({ email: '', password: '' });
const [errors, setErrors] = useState<Record<string, string>>({});
const [touched, setTouched] = useState<Record<string, boolean>>({});

function validate(name: string, value: string): string {
  if (name === 'email' && !/\S+@\S+\.\S+/.test(value)) return 'Invalid email address';
  if (name === 'password' && value.length < 8) return 'Password must be at least 8 characters';
  return '';
}

function handleBlur(name: string) {
  setTouched(prev => ({ ...prev, [name]: true }));
  setErrors(prev => ({ ...prev, [name]: validate(name, fields[name]) }));
}

// In JSX:
<Input
  label="Email"
  value={fields.email}
  onChange={(e) => setFields(prev => ({ ...prev, email: e.target.value }))}
  onBlur={() => handleBlur('email')}
  error={touched.email ? errors.email : undefined}
/>
```

### Pattern 3: Password Visibility Toggle
**What:** Eye icon button inside password input to toggle visibility
**When to use:** All password fields
**Example:**
```tsx
// components/auth/PasswordInput.tsx
function PasswordInput({ label, ...props }: InputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input type={visible ? 'text' : 'password'} label={label} {...props} />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        className="absolute right-3 top-[38px] text-muted-foreground hover:text-foreground min-w-[44px] min-h-[44px] flex items-center justify-center -mr-3"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
```

### Pattern 4: API Key Reveal Modal
**What:** After creating a key, show it once in a Dialog with copy button and warning
**When to use:** POST /api/v1/keys response
**Example:**
```tsx
<Dialog open={!!newKey} onOpenChange={() => setNewKey(null)}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>API Key Created</DialogTitle>
      <DialogDescription>
        Copy this key now. It will not be shown again.
      </DialogDescription>
    </DialogHeader>
    <div className="flex items-center gap-2 p-3 rounded-lg bg-muted font-mono text-sm break-all">
      {newKey}
      <Button variant="ghost" size="icon" onClick={() => copyToClipboard(newKey)}>
        <Copy className="size-4" />
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

### Pattern 5: Horizontal Scroll Container for Mobile
**What:** Wrap wide content (charts, tables) in scrollable container
**When to use:** Any content wider than viewport on mobile
**Example:**
```tsx
<div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
  <div className="min-w-[600px]">
    <EmotionChart emotionScores={scores} />
  </div>
</div>
```

### Anti-Patterns to Avoid
- **Route group refactoring for one page:** Moving all existing pages into `(main)` just to isolate `/auth` adds risk and diff noise. Use conditional TopNavbar rendering instead.
- **Form library for simple forms:** react-hook-form adds complexity for 3 forms with 3-5 fields each. Native state + onBlur is sufficient.
- **Client-side-only auth gating:** Never rely on client-side checks alone. Backend already validates JWT/API keys on protected endpoints.
- **Storing JWT in localStorage:** The backend already uses httpOnly cookies for refresh tokens. Follow this pattern for access tokens too.
- **Responsive breakpoints in JS:** Prefer Tailwind responsive prefixes (sm:, md:, lg:) over useIsMobile() hook for layout. The hook is appropriate for behavior changes (like the compare page tab logic), but CSS should handle layout shifts.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Tab switching UI | Custom tab state + buttons | shadcn Tabs (Radix) | Handles ARIA, keyboard nav, focus management |
| Modal dialogs | Custom portal + overlay | shadcn Dialog (Radix) | Focus trapping, escape handling, scroll lock |
| Destructive confirmations | window.confirm() | shadcn AlertDialog (Radix) | Styled, accessible, consistent with design system |
| Toast notifications | Custom timeout div | Sonner (via shadcn) | Queue management, auto-dismiss, swipe-to-dismiss, positioning |
| Password visibility toggle | Separate show/hide buttons | Single PasswordInput component | Consistent pattern across all password fields |
| Responsive screenshot testing | Manual browser resizing | Playwright toHaveScreenshot() | Automated, reproducible, pixel-diff comparison |
| Touch target sizing | Per-element custom padding | CSS utility class `.touch-target` | Consistent 44x44px minimum across all interactive elements |

**Key insight:** Auth UIs have subtle accessibility requirements (focus management in tabs, trap focus in modals, announce toast messages). Radix primitives handle all of this correctly. Custom solutions inevitably miss edge cases.

## Common Pitfalls

### Pitfall 1: Auth Page Flashing TopNavbar
**What goes wrong:** TopNavbar renders briefly on `/auth` before client-side layout switch
**Why it happens:** Root layout renders TopNavbar server-side before client JS evaluates pathname
**How to avoid:** Use server-side pathname check in root layout via `headers()` or pass pathname from middleware. Alternatively, make TopNavbar a client component that reads pathname and returns null for `/auth`.
**Warning signs:** Flash of navbar on auth page load

### Pitfall 2: Form Submission Without Validation
**What goes wrong:** User submits form with invalid data, gets server error instead of inline feedback
**Why it happens:** onBlur validation only runs when fields are touched; submit button doesn't trigger validation on untouched fields
**How to avoid:** On submit, mark all fields as touched and run validation. Only proceed if no errors.
**Warning signs:** Backend returns 400 errors that should have been caught client-side

### Pitfall 3: API Key Shown After Modal Close
**What goes wrong:** User accidentally closes the key reveal modal, key is lost forever
**Why it happens:** Dialog onOpenChange fires on overlay click or Escape
**How to avoid:** Disable closing until user explicitly clicks "Done" or has copied the key. Use `onInteractOutside={(e) => e.preventDefault()}` on DialogContent.
**Warning signs:** Support requests for lost API keys

### Pitfall 4: Horizontal Overflow on Mobile
**What goes wrong:** Page has horizontal scrollbar at 360px, content bleeds off-screen
**Why it happens:** Fixed-width elements (charts with min-width, tables, long URLs) exceed viewport
**How to avoid:** Use `overflow-x-auto` wrappers with negative margins. Test every page at 360px. Use `max-w-full` and `break-all`/`truncate` on text content.
**Warning signs:** Horizontal scrollbar on body element at narrow viewports

### Pitfall 5: Touch Targets Too Small on Mobile
**What goes wrong:** Users tap wrong element, rage-tap, or can't activate buttons
**Why it happens:** Desktop-sized buttons (h-6, h-8) are below 44px minimum for touch
**How to avoid:** Add mobile-specific minimum sizing: `min-h-[44px] min-w-[44px]` on interactive elements visible at mobile breakpoints. Use padding to expand clickable area without changing visual size.
**Warning signs:** Small icon buttons (size-6 = 24px), links without padding, tightly packed interactive elements

### Pitfall 6: Playwright Screenshots Flaky Due to Animations
**What goes wrong:** Screenshot comparisons fail because animations are in different states
**Why it happens:** CSS transitions and animations create non-deterministic visual states
**How to avoid:** Add `* { animation-duration: 0s !important; transition-duration: 0s !important; }` via Playwright's `addStyleTag` before screenshots. Wait for network idle.
**Warning signs:** Intermittent screenshot test failures showing animation mid-state

## Code Examples

### Conditional TopNavbar in Root Layout
```tsx
// app/layout.tsx
import { headers } from 'next/headers';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { Toaster } from '@/components/ui/sonner';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headersList = await headers();
  const pathname = headersList.get('x-pathname') || '';
  const isAuthPage = pathname.startsWith('/auth');

  return (
    <html lang="en" suppressHydrationWarning>
      <head><meta name="color-scheme" content="dark" /></head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        {!isAuthPage && <TopNavbar />}
        <main className="flex-1">{children}</main>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
```

Note: `x-pathname` header must be set via Next.js middleware. Alternative: make TopNavbar a client component that reads `usePathname()` and returns null for `/auth`.

### Simpler Client-Side Approach (Recommended)
```tsx
// app/layout.tsx
import { TopNavbar } from '@/components/layout/TopNavbar';
import { Toaster } from '@/components/ui/sonner';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><meta name="color-scheme" content="dark" /></head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <TopNavbar />
        <main className="flex-1">{children}</main>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}

// components/layout/TopNavbar.tsx (add at top of component)
export function TopNavbar() {
  const pathname = usePathname();
  if (pathname.startsWith('/auth')) return null;
  // ... rest of existing code
}
```

Since TopNavbar is already a client component using `usePathname()`, this is the simplest approach.

### API Key Table Row
```tsx
function ApiKeyRow({ apiKey, onRevoke }: { apiKey: ApiKeyData; onRevoke: (id: number) => void }) {
  return (
    <tr className="border-b border-border">
      <td className="py-3 px-4 text-sm font-medium text-foreground">{apiKey.name}</td>
      <td className="py-3 px-4 text-sm font-mono text-muted-foreground">
        {apiKey.keyPrefix}...
      </td>
      <td className="py-3 px-4 text-sm text-muted-foreground">
        {new Date(apiKey.createdAt).toLocaleDateString()}
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" onClick={() => copyPrefix(apiKey.keyPrefix)}>
            <Copy className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" className="text-destructive" onClick={() => onRevoke(apiKey.id)}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
```

### Playwright Responsive Screenshot Test
```ts
// e2e/responsive.spec.ts
import { test, expect } from '@playwright/test';

const VIEWPORTS = {
  mobile: { width: 360, height: 800 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1366, height: 768 },
};

const ROUTES = ['/', '/auth', '/profile', '/api-keys', '/explore', '/compare', '/blog', '/video/test-id'];

for (const [device, viewport] of Object.entries(VIEWPORTS)) {
  for (const route of ROUTES) {
    test(`${route} at ${device} (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize(viewport);
      // Disable animations for stable screenshots
      await page.addStyleTag({
        content: '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }'
      });
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveScreenshot(`${route.replace(/\//g, '-')}-${device}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.01,
      });
    });
  }
}
```

### Touch Target Utility Class
```css
/* Add to globals.css */
@media (pointer: coarse) {
  .touch-target {
    min-height: 44px;
    min-width: 44px;
  }
}
```

Or use Tailwind:
```tsx
// On mobile-facing interactive elements:
className="min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0"
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Separate @radix-ui/* packages | Unified `radix-ui` package | radix-ui 1.x (2025) | Single import, no version conflicts between primitives |
| shadcn Toast component | shadcn Sonner wrapper | Late 2024 | Sonner replaces deprecated toast; better mobile UX with swipe-to-dismiss |
| CSS media queries for touch | `@media (pointer: coarse)` | CSS Level 5 (stable) | Target touch devices specifically, not just viewport width |
| Manual responsive testing | Playwright toHaveScreenshot | Playwright 1.40+ | Pixel-diff comparison with configurable thresholds |
| Form libraries for all forms | Native React state for simple forms | React 19 | React 19 form actions reduce need for libraries; simple forms don't need abstraction |

**Deprecated/outdated:**
- shadcn `toast` component: replaced by `sonner` wrapper
- `@radix-ui/react-tabs` etc. individual packages: replaced by unified `radix-ui` package (already using unified)

## Backend API Reference

All auth endpoints exist and are functional:

| Endpoint | Method | Auth Required | Purpose |
|----------|--------|---------------|---------|
| `/api/v1/auth/register` | POST | No | Create account (email, password, name?) |
| `/api/v1/auth/login` | POST | No | Login (email, password) |
| `/api/v1/auth/logout` | POST | No | Clear refresh token cookie |
| `/api/v1/auth/refresh` | POST | No | Refresh access token |
| `/api/v1/auth/me` | GET | Yes (JWT) | Get current user profile |
| `/api/v1/auth/change-password` | POST | Yes (JWT) | Change password (currentPassword, newPassword) |
| `/api/v1/keys` | GET | Yes | List user's API keys |
| `/api/v1/keys` | POST | Yes | Create new key (name?, permissions?, expiresAt?) |
| `/api/v1/keys/:id` | GET | Yes | Get single key |
| `/api/v1/keys/:id` | PATCH | Yes | Update key (name, permissions, isActive) |
| `/api/v1/keys/:id` | DELETE | Yes | Revoke/delete key |
| `/api/v1/keys/:id/regenerate` | POST | Yes | Regenerate key secret |

**Auth flow:** Backend uses JWT with 15-minute access tokens and 7-day refresh tokens in httpOnly cookies. Frontend needs to store the access token (returned in response body) and include it as `Authorization: Bearer <token>` header.

**User model fields:** id, email, passwordHash, name (optional), role, isActive, emailVerified, createdAt, updatedAt, lastLoginAt

**ApiKey model fields:** id, userId, name, keyPrefix, keyHash, permissions[], isActive, expiresAt?, lastUsedAt?, createdAt, rateLimit

## Open Questions

1. **Auth state management on frontend**
   - What we know: Backend returns JWT access token in response body, refresh token in httpOnly cookie. No frontend auth state exists yet.
   - What's unclear: Where to store access token client-side (React context? Cookie? In-memory?). How to handle token refresh transparently.
   - Recommendation: Use React context with in-memory token storage. Create an `AuthProvider` that wraps the app, stores the access token in state, and intercepts API calls to add the Bearer header. On page load, call `/auth/refresh` to restore session from the httpOnly refresh cookie. This is the most secure approach (tokens not in localStorage).

2. **Profile page: which fields are editable?**
   - What we know: Backend has `GET /auth/me` returning user profile and `POST /auth/change-password` for password changes. No "update profile" endpoint exists.
   - What's unclear: Whether name/email can be updated. No PATCH /auth/me endpoint in the backend.
   - Recommendation: For this phase, profile page shows user info (name, email, joined date) as read-only display + password change form. Note the missing update endpoint in PLAN.md so the planner can decide whether to add it or keep profile read-only.

3. **Responsive audit scope**
   - What we know: Every page must work at 360px, 768px, and 1366px+. Home and Video detail pages are priority.
   - What's unclear: How many responsive bugs exist currently. The project has used responsive prefixes (sm:, md:, lg:) throughout, so major issues are unlikely.
   - Recommendation: Run Playwright screenshots first to establish baselines, then manually review each screenshot. Fix issues found. The most likely problem areas are: video detail sidebar stacking on mobile, explore page emotion pill bar overflow, blog detail long content wrapping.

## Sources

### Primary (HIGH confidence)
- Codebase inspection: `api/routes/auth.js`, `api/routes/keys.js`, `api/middleware/auth.js` -- full auth backend reference
- Codebase inspection: `prisma/schema.prisma` -- User and ApiKey model definitions
- Codebase inspection: `frontend/src/components/ui/input.tsx` -- existing Input with error/label props
- Codebase inspection: `frontend/src/components/layout/TopNavbar.tsx` -- existing nav with /profile, /api-keys links
- Codebase inspection: `frontend/node_modules/radix-ui` -- confirmed Tabs, Dialog, AlertDialog, Label, Toast exports
- Codebase inspection: `frontend/package.json` -- current dependency versions
- Codebase inspection: `frontend/components.json` -- shadcn config (new-york style, aliases)

### Secondary (MEDIUM confidence)
- Next.js Route Groups documentation: https://nextjs.org/docs/app/api-reference/file-conventions/route-groups
- Playwright Visual Comparisons: https://playwright.dev/docs/test-snapshots
- shadcn Tabs: https://ui.shadcn.com/docs/components/radix/tabs
- shadcn Dialog: https://ui.shadcn.com/docs/components/radix/dialog
- shadcn Alert Dialog: https://ui.shadcn.com/docs/components/radix/alert-dialog
- shadcn Sonner: https://ui.shadcn.com/docs/components/radix/sonner
- WCAG 2.5.5 Target Size: https://www.w3.org/WAI/WCAG21/Understanding/target-size.html

### Tertiary (LOW confidence)
- None -- all findings verified against codebase or official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed or are standard shadcn additions; verified against codebase
- Architecture: HIGH -- patterns follow existing codebase conventions (Container, Card, Input with error); route groups are documented Next.js feature
- Pitfalls: HIGH -- pitfalls derived from codebase-specific patterns (TopNavbar as client component, existing animation patterns)
- Backend API: HIGH -- all endpoints verified by reading source code directly

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable domain -- auth UI and responsive CSS don't change rapidly)
