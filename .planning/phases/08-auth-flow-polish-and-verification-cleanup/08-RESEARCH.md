# Phase 8: Auth Flow Polish and Verification Cleanup - Research

**Researched:** 2026-02-21
**Domain:** Auth UX flow (redirects, tab switching, error handling, rate limiting, session management), Phase 2 verification artifact, ROADMAP cleanup
**Confidence:** HIGH

## Summary

Phase 8 is a gap closure phase with four distinct workstreams: (1) auth redirect flow after login, (2) signup completion flow with tab switching and success banner, (3) auth error/session handling improvements (rate limiting, password strength indicator, token refresh, vague error messages), (4) documentation cleanup (Phase 2 VERIFICATION.md, ROADMAP progress table). None of these require new libraries -- the existing stack (Next.js App Router, Radix Tabs, sonner, express-rate-limit, JWT refresh tokens) already provides the building blocks.

The auth page (`/auth`) currently uses `Tabs` from Radix UI (via shadcn) with `defaultValue="login"` -- meaning it is uncontrolled. To support programmatic tab switching after signup (switching to login tab with pre-filled email), the Tabs must become controlled (using `value` + `onValueChange` state). The auth page also has no redirect logic after login -- it shows a toast but leaves the user on `/auth`. The `useRouter()` from `next/navigation` and `useSearchParams()` are the standard Next.js patterns for implementing `returnTo` query parameter redirects.

On the backend, auth routes (`/api/v1/auth/*`) fall under the general `apiLimiter` (100 req/15 min) but have no auth-specific rate limiter. The user decision requires surfacing rate limit feedback to the user ("Too many attempts. Try again in 30 seconds."). The backend uses `express-rate-limit` which returns `429` status with `Retry-After` header -- the frontend needs to catch this and display the cooldown message. Email verification is partially scaffolded: the Prisma schema has `emailVerified` field (defaults to `false`), but the login flow does not check it and no verification email sending mechanism exists. The user decision explicitly requires email verification before login is allowed.

**Primary recommendation:** Lift Tabs state to the auth page component, implement `returnTo` query parameter for login redirect, add auth-specific rate limiter on backend, add email verification check to login, create password strength indicator component, implement silent token refresh on the frontend, create Phase 2 VERIFICATION.md by inspecting codebase against NAV-01--06 and ANIM-03, and update ROADMAP.md progress table.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- After successful login, redirect to the previous page the user was on (use returnTo/redirect query param or referrer)
- If no previous page (user navigated directly to /auth), fallback to home page (/)
- Instant redirect -- no success toast or delay
- Premium-gated pages should NOT redirect unauthenticated users to /auth; show the locked preview state instead (consistent with Phase 7 approach)
- After successful signup, switch to the login tab (do NOT auto-login)
- Pre-fill the email field on the login tab with the email they just signed up with
- Show an inline success banner above the login form: "Account created! Log in to continue."
- Email verification is required before login is allowed -- send verification email, user must click link before they can authenticate
- Login failures show inline error text below the form fields (no toast, no shake)
- Error messages are vague for security: always "Invalid email or password" -- do not reveal whether an account exists
- After N failed login attempts, show cooldown message: "Too many attempts. Try again in 30 seconds." (surface backend rate limiting to the user)
- Signup validation is as-you-type + on submit: password strength indicator shown live, email format checked on blur, full validation on submit
- Silent token refresh using refresh token -- user never notices expired access token
- If refresh token also fails (expired/revoked), redirect to /auth with returnTo parameter preserving current page
- Nav should reflect logged-in/out state and update when session changes -- add if not already present
- Session duration: 7-day refresh token TTL, user re-authenticates weekly

### Claude's Discretion
- Exact refresh token rotation implementation details
- Rate limiting thresholds (number of attempts before cooldown)
- Password strength indicator design/thresholds
- Phase 2 verification approach (mechanical -- verify NAV-01--06 and ANIM-03 against codebase)
- ROADMAP progress table cleanup approach

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next (App Router) | 15.x | `useRouter`, `useSearchParams`, `usePathname` for navigation and query params | Built-in Next.js navigation API |
| radix-ui (Tabs) | via shadcn | Controlled Tabs via `value`/`onValueChange` for programmatic tab switching | Already installed, supports controlled mode |
| sonner | via shadcn | Toast notifications (removing from login, keeping for other flows) | Already installed and wired in layout.tsx |
| express-rate-limit | installed | Backend rate limiting -- already used for analyze/read endpoints | Already in server.js, just needs auth-specific config |
| jsonwebtoken | installed | JWT access/refresh token generation and verification | Already in auth middleware |
| bcryptjs | installed | Password hashing | Already in authService.js |

### Supporting (may need)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| nodemailer | latest | Send verification emails from backend | Required for email verification flow |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| nodemailer | SendGrid/Resend SDK | External service -- more reliable in production but adds dependency and API key management. Nodemailer with SMTP is simpler for dev/MVP |
| Custom password strength | zxcvbn | zxcvbn is 400KB+ -- overkill for a visual indicator. Simple regex-based strength rules match backend validation |

**Installation:**
```bash
npm install nodemailer
npm install --save-dev @types/nodemailer  # If needed for TypeScript types
```

## Architecture Patterns

### Recommended Project Structure
```
frontend/src/
├── app/auth/page.tsx              # Lift Tabs to controlled state, add returnTo logic
├── components/auth/
│   ├── LoginForm.tsx              # Add redirect after success, remove toast, handle rate limit
│   ├── SignupForm.tsx             # Switch to login tab + pass email on success
│   ├── PasswordStrengthIndicator.tsx  # NEW: Live password strength visual
│   └── SuccessBanner.tsx          # NEW: Inline success banner component
├── hooks/
│   └── useAuth.ts                 # NEW: Auth context/hook for session state
├── lib/
│   └── auth.ts                    # NEW: Token refresh utility, auth helpers
└── components/layout/
    └── TopNavbar.tsx              # Update NavUser to reflect auth state

api/
├── routes/auth.js                 # Add email verification check on login
├── middleware/auth.js             # Already has token refresh support
└── services/auth/
    ├── authService.js             # Add email verification logic
    └── emailService.js            # NEW: Send verification emails

.planning/phases/
├── 02-layout-shell-and-navigation/
│   └── 02-VERIFICATION.md        # NEW: Formal verification artifact
└── ROADMAP.md                     # Update progress table
```

### Pattern 1: Controlled Tabs with Cross-Component Communication
**What:** The auth page Tabs must switch from uncontrolled (`defaultValue`) to controlled (`value`/`onValueChange`) so SignupForm can trigger a tab switch to LoginForm with pre-filled email.
**When to use:** When child components need to change parent tab state.
**Implementation approach:**

The auth page lifts `activeTab` state and an `onSignupSuccess(email)` callback. When signup succeeds:
1. SignupForm calls `onSignupSuccess(email)`
2. Auth page sets `activeTab` to `"login"` and stores `signupEmail`
3. Auth page passes `signupEmail` and `showSuccessBanner` to LoginForm
4. LoginForm pre-fills the email field and shows the success banner

```typescript
// auth/page.tsx (controlled Tabs pattern)
const [activeTab, setActiveTab] = useState("login")
const [signupEmail, setSignupEmail] = useState("")
const [showBanner, setShowBanner] = useState(false)

function handleSignupSuccess(email: string) {
  setSignupEmail(email)
  setShowBanner(true)
  setActiveTab("login")
}

<Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setShowBanner(false) }}>
  <TabsContent value="login">
    <LoginForm initialEmail={signupEmail} showSuccessBanner={showBanner} />
  </TabsContent>
  <TabsContent value="signup">
    <SignupForm onSuccess={handleSignupSuccess} />
  </TabsContent>
</Tabs>
```

Confidence: HIGH -- Radix Tabs supports controlled mode via `value`/`onValueChange` props (verified in tabs.tsx source).

### Pattern 2: returnTo Query Parameter Redirect
**What:** After login, redirect to the page the user came from using a `returnTo` URL search parameter.
**When to use:** Standard pattern for auth pages that should return users to their previous context.
**Implementation approach:**

```typescript
// In LoginForm or auth page
import { useRouter, useSearchParams } from "next/navigation"

const router = useRouter()
const searchParams = useSearchParams()
const returnTo = searchParams.get("returnTo") || "/"

// After successful login:
router.replace(returnTo)  // replace, not push, so back button doesn't go to /auth
```

Anywhere that links to `/auth` should include `returnTo`:
```typescript
// When session expires and redirecting to login
router.push(`/auth?returnTo=${encodeURIComponent(currentPath)}`)
```

**Security note:** Validate `returnTo` starts with `/` to prevent open redirect attacks. Never redirect to external URLs.

Confidence: HIGH -- `useRouter` and `useSearchParams` are standard Next.js App Router APIs, already used in the project (compare page uses useSearchParams).

### Pattern 3: Silent Token Refresh
**What:** Intercept 401 responses, attempt token refresh, retry the original request transparently.
**When to use:** When access token expires during normal browsing.
**Implementation approach:**

Create an auth utility that wraps fetch calls:
1. Make API request with access token (from cookie)
2. If 401 response, call `/api/v1/auth/refresh` with refresh token (from httpOnly cookie)
3. If refresh succeeds, backend sets new cookies, retry original request
4. If refresh fails, redirect to `/auth?returnTo=currentPath`

The backend already handles refresh token rotation -- `POST /api/v1/auth/refresh` accepts refresh token from cookie, returns new access token, and sets new refresh token cookie.

Key consideration: The current backend stores refresh token in httpOnly cookie with `sameSite: 'strict'`. The access token is returned in the JSON response body but NOT set as a cookie. The frontend code in profile/api-keys pages uses `credentials: "include"` to send cookies. However, `extractToken()` in auth middleware checks `req.cookies.accessToken` -- but the login route returns accessToken in the response body, not as a cookie. This means **there is a gap**: the access token needs to be either (a) stored as a cookie by the backend, or (b) stored client-side (localStorage/memory) and sent as Bearer header.

**Recommendation:** Store access token as a short-lived httpOnly cookie alongside the refresh token. This keeps auth stateless on the frontend and works with SSR (cookies are sent on server-side fetch too). Modify the login/register/refresh routes to also set `accessToken` as a cookie.

Confidence: HIGH for the pattern, MEDIUM for current implementation gap discovery.

### Pattern 4: Auth-Specific Rate Limiting
**What:** Stricter rate limits on login/register endpoints to prevent brute force.
**When to use:** Auth endpoints that accept credentials.
**Implementation approach:**

```javascript
// In server.js, add auth-specific limiter
const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  limit: 5,            // 5 attempts per minute per IP
  standardHeaders: 'draft-8',
  message: {
    status: 429,
    code: 'RATE_LIMITED',
    message: 'Too many attempts. Try again in 30 seconds.',
  },
})

app.use('/api/v1/auth/login', authLimiter)
app.use('/api/v1/auth/register', authLimiter)
```

Frontend catches 429:
```typescript
if (res.status === 429) {
  const data = await res.json()
  const retryAfter = res.headers.get('Retry-After')
  setFormError(`Too many attempts. Try again in ${retryAfter || 30} seconds.`)
}
```

Confidence: HIGH -- express-rate-limit is already installed and configured for other endpoints.

### Pattern 5: Email Verification Flow
**What:** After registration, user must verify email before login is allowed.
**When to use:** Required by user decision.
**Implementation approach:**

Backend:
1. On register, generate a verification token (crypto.randomBytes), store hash in DB or as JWT
2. Send verification email with link: `{FRONTEND_URL}/auth/verify?token=xxx`
3. On login, check `user.emailVerified` -- if false, return specific error code
4. Create `/api/v1/auth/verify-email` endpoint that validates token and sets `emailVerified = true`

Frontend:
1. After signup, show message: "Account created! Check your email to verify, then log in."
2. On login attempt with unverified email, show: "Please verify your email before logging in. Check your inbox."
3. Create `/auth/verify` page that calls the verify endpoint and shows success/failure

Schema support: The `emailVerified` field already exists in the User model (defaults to `false`). No migration needed.

Confidence: HIGH for the pattern. Note: Actual email sending requires SMTP configuration (nodemailer + SMTP credentials or email service API key).

### Pattern 6: Auth Context for Nav State
**What:** A React context/hook that provides auth state (logged in/out, user info) to the TopNavbar and other components.
**When to use:** When multiple components need to react to auth state changes.
**Implementation approach:**

Create a lightweight auth context that:
1. On mount, checks if user is authenticated (call `/api/v1/auth/me` or check cookie presence)
2. Provides `user`, `isAuthenticated`, `login()`, `logout()`, `refresh()` to descendants
3. TopNavbar reads auth context to show user name/email instead of "Guest", or show "Sign In" link

Currently, TopNavbar hardcodes "My Account" / "Guest" labels and does not check auth state. The Profile and API Keys pages independently fetch `/v1/auth/me`. An auth context would centralize this.

Confidence: HIGH -- standard React pattern, no external library needed.

### Anti-Patterns to Avoid
- **Storing access tokens in localStorage:** Vulnerable to XSS. Use httpOnly cookies for both tokens.
- **Auto-login after signup:** User decision explicitly says NO auto-login. Switch to login tab instead.
- **Revealing account existence on login failure:** Always show "Invalid email or password" regardless of whether the email exists. The backend already does this (`INVALID_CREDENTIALS` for both missing user and wrong password).
- **Toast for login success:** User decision says instant redirect, no toast. Remove the current `toast.success("Logged in successfully")`.
- **Open redirect via returnTo:** Always validate `returnTo` starts with `/` and does not contain `//` (to prevent protocol-relative URLs redirecting externally).
- **Blocking UI during token refresh:** Refresh should be silent. Never show a loading spinner or redirect during background token refresh.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Rate limiting | Custom request counter | express-rate-limit (already installed) | Handles sliding windows, IP extraction behind proxies, standard headers |
| Password hashing | Custom bcrypt wrapper | bcryptjs (already installed) | Already used in authService.js |
| Tab switching | Custom tab visibility CSS | Radix Tabs controlled mode (already installed) | Accessible, keyboard-navigable, controlled/uncontrolled modes |
| Email sending | Raw SMTP socket | nodemailer | Handles connection pooling, retries, MIME formatting |
| JWT creation | Custom token encoding | jsonwebtoken (already installed) | Already used, handles expiry, signing, verification |

**Key insight:** This phase is almost entirely about wiring existing tools together (Next.js router + Radix Tabs + express-rate-limit + JWT refresh). The only genuinely new piece is email verification (which requires nodemailer or similar).

## Common Pitfalls

### Pitfall 1: Race Condition on Token Refresh
**What goes wrong:** Multiple concurrent requests see expired token, all trigger refresh simultaneously, creating duplicate refresh calls.
**Why it happens:** JavaScript is async -- if three API calls fail with 401, each independently tries to refresh.
**How to avoid:** Use a singleton promise pattern -- the first 401 triggers refresh, subsequent 401s wait for the same promise to resolve.
**Warning signs:** Multiple "invalid refresh token" errors in logs after token expiry.

### Pitfall 2: Open Redirect on returnTo
**What goes wrong:** Attacker crafts URL like `/auth?returnTo=https://evil.com` and user gets redirected after login.
**Why it happens:** No validation of returnTo parameter.
**How to avoid:** Validate returnTo starts with `/` and does not start with `//`. Reject or strip external URLs.
**Warning signs:** returnTo value contains `:` or `//`.

### Pitfall 3: Tab State Not Resetting on Manual Navigation
**What goes wrong:** User navigates away from /auth and back -- stale signup success banner or pre-filled email persists.
**Why it happens:** React state survives if component is not unmounted (unlikely with page navigation, but possible with client-side routing if layout persists).
**How to avoid:** Clear signupEmail and showBanner state when user manually changes tabs via click. The `onValueChange` handler already handles this.
**Warning signs:** Success banner shows on /auth without having just signed up.

### Pitfall 4: SSR and useSearchParams Hydration
**What goes wrong:** `useSearchParams()` triggers a hydration mismatch if not wrapped in Suspense.
**Why it happens:** Next.js App Router requires Suspense boundary for useSearchParams in client components that are rendered during SSR.
**How to avoid:** Wrap the auth page content in a Suspense boundary, or handle the case where searchParams is null on first render. The auth page is already `"use client"` so this should work, but test carefully.
**Warning signs:** Hydration mismatch warning in dev console, or returnTo being null on first render.

### Pitfall 5: Cookie sameSite Blocking Refresh
**What goes wrong:** Refresh token cookie not sent on cross-origin requests.
**Why it happens:** `sameSite: 'strict'` prevents cookies from being sent on cross-origin requests. If frontend and backend are on different origins (e.g., localhost:3001 and localhost:3456), strict may block cookies.
**How to avoid:** Use `sameSite: 'lax'` for development, `sameSite: 'strict'` for production where frontend and backend share the same origin. Or ensure both are on the same origin via proxy.
**Warning signs:** Login works but subsequent authenticated requests fail -- cookies not being sent.

### Pitfall 6: Verification Token Expiry
**What goes wrong:** User doesn't verify email immediately, token expires, they can never log in.
**Why it happens:** Verification tokens with short expiry and no resend mechanism.
**How to avoid:** Include a "Resend verification email" link on the error message shown when login fails due to unverified email. Use 24-hour expiry for verification tokens.
**Warning signs:** Users report they can't log in after signing up but not verifying.

## Code Examples

### Login Redirect with returnTo
```typescript
// frontend/src/app/auth/page.tsx
"use client"

import { useState, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { LoginForm } from "@/components/auth/LoginForm"
import { SignupForm } from "@/components/auth/SignupForm"

function AuthPageContent() {
  const searchParams = useSearchParams()
  const returnTo = searchParams.get("returnTo") || "/"
  const [activeTab, setActiveTab] = useState("login")
  const [signupEmail, setSignupEmail] = useState("")
  const [showBanner, setShowBanner] = useState(false)

  function handleSignupSuccess(email: string) {
    setSignupEmail(email)
    setShowBanner(true)
    setActiveTab("login")
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => { setActiveTab(v); setShowBanner(false) }}
    >
      <TabsContent value="login">
        <LoginForm
          returnTo={returnTo}
          initialEmail={signupEmail}
          showSuccessBanner={showBanner}
        />
      </TabsContent>
      <TabsContent value="signup">
        <SignupForm onSuccess={handleSignupSuccess} />
      </TabsContent>
    </Tabs>
  )
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthPageContent />
    </Suspense>
  )
}
```

### Success Banner Component
```typescript
// frontend/src/components/auth/SuccessBanner.tsx
export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="rounded-md bg-green-500/15 border border-green-500/30 px-4 py-3 text-sm text-green-400">
      {message}
    </div>
  )
}
```

### Password Strength Indicator
```typescript
// frontend/src/components/auth/PasswordStrengthIndicator.tsx
function getStrength(password: string): { level: number; label: string } {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^a-zA-Z0-9]/.test(password)) score++

  if (score <= 1) return { level: 1, label: "Weak" }
  if (score <= 2) return { level: 2, label: "Fair" }
  if (score <= 3) return { level: 3, label: "Good" }
  return { level: 4, label: "Strong" }
}
```

### Auth Rate Limiter (Backend)
```javascript
// Added to server.js
const authLimiter = rateLimit({
  windowMs: 30 * 1000, // 30 second window
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      status: 429,
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Try again in 30 seconds.',
    })
  },
})
```

### Email Verification Check in Login
```javascript
// In authService.login()
if (!user.emailVerified) {
  throw new AuthError('EMAIL_NOT_VERIFIED', 'Please verify your email before logging in. Check your inbox.')
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Uncontrolled Tabs (`defaultValue`) | Controlled Tabs (`value`/`onValueChange`) | This phase | Enables programmatic tab switching after signup |
| Toast on login success | Instant redirect via `router.replace()` | This phase | Better UX -- user doesn't wait |
| No auth state in nav | Auth context provides user state to TopNavbar | This phase | Nav reflects login/logout dynamically |
| General rate limiter for auth | Auth-specific rate limiter (stricter) | This phase | Prevents brute force on login |
| No email verification | Email verification required before login | This phase | Security improvement |

**Deprecated/outdated:**
- `toast.success("Logged in successfully")` in LoginForm -- will be removed in favor of instant redirect
- `toast.success("Account created! You can now log in.")` in SignupForm -- will be replaced by inline success banner + tab switch

## Implementation Notes for Specific Decisions

### Access Token Storage Gap
**Current state:** Login returns `accessToken` in JSON body. The middleware `extractToken()` checks `req.cookies.accessToken` but the login endpoint does NOT set an `accessToken` cookie. The profile page and api-keys page use `credentials: "include"` but there is no accessToken cookie being set.

**Investigation:** The video detail page SSR (at `frontend/src/app/video/[id]/page.tsx`) reads `cookieStore.get('accessToken')?.value` for server-side transcript insights fetching. This suggests accessToken IS expected to be a cookie.

**Recommendation:** Modify the login/register/refresh endpoints to set `accessToken` as a short-lived httpOnly cookie (15-minute expiry matching JWT_EXPIRES_IN). This makes the auth flow work consistently for both client and server-side requests. The refresh token cookie is already 7 days. When access token cookie expires, the silent refresh mechanism refreshes it.

### Nav Auth State
**Current state:** TopNavbar's NavUserDesktop shows hardcoded "My Account" / "Guest". The Sign Out button has no handler.

**Needed:** An auth hook or context that:
1. Checks auth state on mount (fetch `/v1/auth/me`)
2. Provides user object if authenticated
3. Provides `logout()` that calls `POST /v1/auth/logout` and clears state
4. Shows user name/email in NavUser when logged in
5. Shows "Sign In" link when logged out (instead of user menu)

### Phase 2 VERIFICATION.md
**Current state:** Phase 2 has no VERIFICATION.md. All other completed phases (1, 3, 4, 5, 6, 7) have verification artifacts.

**Approach:** Create a VERIFICATION.md following the same format as existing verification files (e.g., 06-VERIFICATION.md). Verify the 7 requirements (NAV-01 through NAV-06, ANIM-03) against the actual codebase. Note that the implementation deviated from the plan -- the plan called for a sidebar but a top navbar was built instead. The VERIFICATION should verify against the requirements as stated in REQUIREMENTS.md, not the plan's implementation details.

Key files to verify:
- `frontend/src/components/layout/TopNavbar.tsx` -- persistent nav on all pages (NAV-01), active route highlighting (NAV-06)
- `frontend/src/app/layout.tsx` -- TopNavbar rendered in root layout (NAV-01)
- TopNavbar mobile Sheet drawer (NAV-03)
- TopNavbar search input is absent (NAV-04 was for search in top bar -- currently no search in TopNavbar, search is in home page hero)
- NavUserDesktop dropdown (NAV-05)
- NAV-02 (sidebar collapses to icon-only) -- N/A since sidebar was replaced with top navbar, but the requirement was marked complete. Verify what was actually delivered.
- ANIM-03 (smooth sidebar collapse/expand) -- Same issue. Top navbar has no collapse animation. Mobile sheet has slide animation.

### ROADMAP Progress Table
**Current state:** ROADMAP.md shows Phase 7 as "0/0 | Not started" and Phase 8 as "0/0 | Not started". But STATE.md shows Phase 7 as complete with 2/2 plans. The ROADMAP needs updating.

**What to fix:**
1. Phase 7 status should be "2/2 | Complete | 2026-02-21"
2. Phase 7 plan list should show both plans as checked (`[x]`)
3. Phase 8 status should reflect its current state after this phase's work completes

## Open Questions

1. **Email sending infrastructure**
   - What we know: nodemailer is the standard Node.js library for email. The project doesn't have any email sending capability yet.
   - What's unclear: What SMTP service or email provider to use. In development, can use Ethereal (fake SMTP for testing) or console logging. In production, would need SendGrid, AWS SES, Resend, or similar.
   - Recommendation: Use nodemailer with Ethereal for development (prints email URL to console). Make the transport configurable via environment variables so production can use a real SMTP service. If email infrastructure is considered too heavy for a gap closure phase, the verification email could be logged to console in dev mode as a pragmatic first step.

2. **Access token as cookie vs Bearer header**
   - What we know: The codebase has mixed patterns -- some code expects cookie, some expects Bearer header. The middleware supports both.
   - What's unclear: Whether to standardize on cookies (simpler, works with SSR) or Bearer headers (more explicit, requires client-side storage).
   - Recommendation: Standardize on httpOnly cookies for both tokens. Set accessToken as a cookie in login/register/refresh responses. This works seamlessly with `credentials: "include"` on client-side and `cookies()` on server-side.

3. **Countdown timer for rate limit cooldown**
   - What we know: User wants to show a countdown timer if possible. `Retry-After` header provides the number of seconds.
   - What's unclear: Whether to build a real-time countdown or just show the static message.
   - Recommendation: Build a simple `useEffect` interval-based countdown that decrements from `Retry-After` value. When it reaches 0, re-enable the form. This is a nice UX touch and straightforward to implement.

## Sources

### Primary (HIGH confidence)
- **Codebase inspection** -- All findings based on direct reading of source files:
  - `frontend/src/app/auth/page.tsx` -- Current auth page structure (uncontrolled Tabs)
  - `frontend/src/components/auth/LoginForm.tsx` -- Current login flow (toast on success, no redirect)
  - `frontend/src/components/auth/SignupForm.tsx` -- Current signup flow (toast on success, no tab switch)
  - `frontend/src/components/ui/tabs.tsx` -- Radix Tabs wrapper (supports controlled mode)
  - `frontend/src/components/layout/TopNavbar.tsx` -- Current nav (hardcoded Guest, no auth state)
  - `api/routes/auth.js` -- Backend auth routes (login, register, refresh, logout)
  - `api/middleware/auth.js` -- Token verification, extractToken, requireAuth
  - `services/auth/authService.js` -- Auth business logic (register, login, refreshTokens)
  - `api/server.js` -- Rate limiting config (no auth-specific limiter)
  - `prisma/schema.prisma` -- User model with emailVerified field
  - `.planning/phases/02-layout-shell-and-navigation/` -- Plan and summary files for Phase 2 verification

### Secondary (MEDIUM confidence)
- **Radix UI Tabs** -- Controlled mode via `value`/`onValueChange` is standard Radix pattern
- **Next.js App Router** -- `useRouter`, `useSearchParams`, `router.replace()` are documented Next.js APIs
- **express-rate-limit** -- Standard pattern for endpoint-specific rate limiting

### Tertiary (LOW confidence)
- None -- all findings based on direct codebase inspection

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries needed except nodemailer for email
- Architecture: HIGH -- patterns are standard React/Next.js, verified against existing codebase
- Pitfalls: HIGH -- based on concrete codebase gaps discovered during research (access token storage, rate limiting, email verification)
- Phase 2 verification: HIGH -- can be done mechanically by inspecting existing files
- ROADMAP cleanup: HIGH -- straightforward text updates

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (stable -- no fast-moving dependencies)
