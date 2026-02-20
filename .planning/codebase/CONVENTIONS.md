# Coding Conventions

**Analysis Date:** 2026-02-21

## Naming Patterns

**Files:**
- React components: PascalCase with `.tsx` extension (e.g., `CommentList.tsx`, `Button.tsx`, `VideoPageClient.tsx`)
- Utilities/lib files: camelCase with `.ts` extension (e.g., `emotions.ts`, `api.ts`, `seo.ts`)
- API routes: camelCase with `.js` extension (e.g., `analyze.js`, `auth.js`, `leaderboard.js`)
- Middleware files: camelCase with `.js` extension (e.g., `errorHandler.js`, `credits.js`)
- Constants/config files: camelCase or UPPERCASE_SNAKE_CASE (e.g., `validateEnv.js`, `CREDIT_COSTS`)

**Functions:**
- React components and regular functions: camelCase (e.g., `extractVideoId`, `formatCount`, `getEmotionColor`)
- Hooks: camelCase starting with `use` (e.g., `useCountUp`)
- Event handlers: camelCase starting with verb (e.g., `handleClick`, `handleSubmit`)
- Helper/utility functions: descriptive camelCase (e.g., `isValidYouTubeUrl`, `normalizeEmotionKey`, `groupEmotionScores`)

**Variables:**
- Local variables: camelCase (e.g., `videoId`, `filteredComments`, `emotionScores`)
- Constants: UPPERCASE_SNAKE_CASE (e.g., `MAX_COMMENTS_LIMIT`, `CONFIG`, `EMOTIONS`)
- Boolean variables: camelCase, often starting with `is` or `has` (e.g., `isHighlighted`, `hasTranscript`, `highlightTopComment`)

**Types:**
- TypeScript interfaces: PascalCase starting with capital letter (e.g., `CommentListProps`, `VideoPageClientProps`, `Comment`, `ApiError`)
- TypeScript type aliases: PascalCase (e.g., `ButtonVariant`, `EmotionKey`, `EmotionGroupKey`)
- Record/enum-like constants: PascalCase or UPPERCASE (e.g., `EMOTIONS`, `EMOTION_GROUPS`)

## Code Style

**Formatting:**
- Prettier with configured settings from `.prettierrc`:
  - Tab width: 2 spaces
  - No tabs: use spaces only
  - Semicolons: disabled (no semicolons at line ends)
  - Single quotes: enabled
  - Trailing commas: ES5 compatible (trailing commas in objects/arrays but not function parameters)

**Linting:**
- ESLint with `.eslintrc.js` configuration:
  - Enforces `prefer-const` - all variables must use `const` unless reassigned
  - Enforces `no-var` - ES6 `let`/`const` only, no `var`
  - Unused variables warning with underscore prefix (`_`) pattern to ignore (e.g., `_next`, `_res`)
  - Browser files use browser globals, Node.js files use Node globals
  - Public scripts define shared globals for use by other files

## Import Organization

**Order:**
1. React/Next.js imports (`import React`, `import { useState }`, `import Image`)
2. External dependencies (`import express`, `import cors`, `import Button from '...'`)
3. Internal absolute path imports using `@/` alias (e.g., `@/components`, `@/lib`, `@/utils`)
4. Relative imports for same-module dependencies (rarely used due to `@/` alias)

**Path Aliases:**
- Frontend: `@/*` maps to `./src/*` (configured in `frontend/tsconfig.json`)
- All components imported via `@/components`, `@/lib`, `@/app` path structure
- No relative `../../../` imports in frontend

**Example import patterns:**
```typescript
// React/Next imports first
import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

// External packages
import axios from 'axios';
import { z } from 'zod';

// Internal library imports
import { getEmotionColor, EMOTIONS } from '@/lib/emotions';
import { Comment, fetchVideo } from '@/lib/api';

// UI components
import Button from '@/components/ui/Button';
import { Header, Footer } from '@/components/layout';
```

## Error Handling

**Patterns:**

### Backend (Node.js)
- Custom `ApiError` class in `api/middleware/errorHandler.js` for all API errors
- Errors include `statusCode`, `errorCode`, and `message` properties
- Async route handlers wrapped with `asyncHandler()` utility to catch promise rejections
- Consistent error codes: `VALIDATION_ERROR`, `NOT_FOUND`, `RATE_LIMITED`, `UNAUTHORIZED`, `FORBIDDEN`, `INTERNAL_ERROR`, `BAD_REQUEST`, `SERVICE_UNAVAILABLE`
- Production mode: never expose internal stack traces or implementation details in response
- Development mode: include stack traces in error responses for debugging

**Example:**
```javascript
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

router.post('/endpoint', asyncHandler(async (req, res) => {
  if (!req.body.id) {
    throw new ApiError('ID is required', 400, 'BAD_REQUEST');
  }
  // ... rest of handler
}));
```

### Frontend (React/TypeScript)
- Errors thrown in async operations caught with `.catch()` chains
- ApiError interface with `message`, `code`, `status` properties
- Try-catch blocks in server-side functions (RSC) and async handlers
- Graceful degradation: components show error states or fallback UI

**Example:**
```typescript
try {
  const data = await fetchVideo(id);
} catch (error) {
  const apiError = error as ApiError;
  showErrorMessage(apiError.message);
}
```

## Logging

**Framework:** console methods (console.log, console.warn, console.error)

**Patterns:**
- Development: verbose logging with context (e.g., `console.log('Fetching comments...')`)
- Production: minimal logging, errors logged with request ID and structured info
- Request IDs: unique hex ID generated per request for tracing across logs
- Log format includes context: action, resource, state changes

**When to log:**
- Significant operations starting/completing (e.g., "Fetching video metadata...", "Saving to database...")
- Errors with full context (e.g., `console.error('[{requestId}] Error:', { message, code, path, method })`)
- Performance metrics or quota usage
- State transitions or important decision points

**Do NOT log:**
- Request/response bodies containing user data
- Sensitive values (API keys, tokens, secrets)
- Repetitive low-level operations (e.g., individual array iterations)

## Comments

**When to Comment:**
- JSDoc for exported functions, especially in utilities and libraries
- Explanation of "why" not "what" - code should be self-documenting
- Complex algorithms or non-obvious logic
- Workarounds or temporary solutions (mark with TODO/FIXME)
- Configuration explanations at top of files

**JSDoc/TSDoc:**
- Used extensively in backend utilities (`api/utils/response.js`, `api/middleware/errorHandler.js`)
- Format: `/** @param {Type} name - Description */` for functions
- Frontend TypeScript files use interface/type annotations instead of JSDoc
- Example from codebase:
```javascript
/**
 * Standard success response
 * @param {Object} res - Express response object
 * @param {Object} data - Response data
 * @param {Object} meta - Optional metadata (pagination, etc.)
 * @param {number} statusCode - HTTP status code (default 200)
 */
function success(res, data, meta = null, statusCode = 200) {
  // implementation
}
```

## Function Design

**Size:**
- Prefer smaller functions (< 50 lines for complex logic)
- Break down into smaller named functions rather than nested helpers when possible
- Example: `extractVideoId`, `isValidYouTubeUrl` are separate single-purpose functions

**Parameters:**
- Destructure object parameters for clarity (e.g., `{ comments, emotionFilter, maxHeight }`)
- Use rest parameters for variable-length arguments
- Provide sensible defaults for optional parameters
- Avoid more than 5 parameters; use object pattern for complex configs

**Return Values:**
- Consistent return types (don't mix Promise and sync)
- Async functions always return Promise
- Filter/map operations return new arrays/objects, don't mutate input
- Null/undefined for missing values, empty arrays for empty collections

**Example:**
```typescript
const CommentList: React.FC<CommentListProps> = ({
  comments,
  emotionFilter = null,
  maxHeight = '600px',
  highlightTopComment = true,
  className = '',
}) => {
  const filteredComments = useMemo(() => {
    if (!emotionFilter) return comments;
    return comments.filter(c => c.emotion.toLowerCase() === emotionFilter.toLowerCase());
  }, [comments, emotionFilter]);

  return <div>{/* ... */}</div>;
};
```

## Module Design

**Exports:**
- Named exports for utilities and constants (e.g., `export const EMOTIONS = { ... }`)
- Default export for React components (e.g., `export default CommentList;`)
- Barrel exports in index files (e.g., `frontend/src/components/ui/index.ts` exports all UI components)

**Barrel Files:**
- Used in `components/ui/index.ts`, `components/layout/index.ts` to aggregate exports
- Pattern: `export { default as Button } from './Button'`
- Enables convenient imports: `import { Button, Card } from '@/components/ui'`

**API Response Format:**
- Standardized response helpers in `api/utils/response.js`
- Success: `{ success: true, data: {...}, meta?: {...} }`
- Error: `{ success: false, error: { code: "ERR_CODE", message: "..." }, requestId }`
- Use helper functions: `response.success(res, data)`, `response.error(res, code, message, statusCode)`

## Type Definitions

**Location:**
- Frontend: TypeScript interfaces co-located in same file as usage, or in `lib/api.ts` for API types
- Backend: JSDoc type annotations in comments or inline
- Shared types: `lib/api.ts` exports `Comment`, `Video`, `ApiResponse` types used across frontend

**Patterns:**
- Interfaces for props/parameters: `ComponentNameProps` or `FunctionNameParams`
- Interfaces for API responses: `VideoApiData`, `LeaderboardCategory`
- Type unions for discriminated variants: `type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost'`
- EmotionKey type: union of all valid emotion strings extracted from EMOTIONS object

---

*Convention analysis: 2026-02-21*
