# Testing Patterns

**Analysis Date:** 2026-02-21

## Test Framework

**Status:** No test infrastructure configured

**Run Commands:**
```bash
npm test                    # Not configured - outputs error
```

The project currently has no test framework set up. The `package.json` test script is:
```json
"test": "echo \"Error: no test specified\" && exit 1"
```

**No test runner installed:**
- Jest not in devDependencies
- Vitest not in devDependencies
- React Testing Library not in devDependencies
- No test configuration files (jest.config.js, vitest.config.ts)

## Test File Organization

**Current State:** No test files exist in the codebase

**Location:** Not yet established (no tests present)

**Naming:** Not yet established (no tests present)

## Approach to Testing (When Implemented)

**Recommended patterns based on codebase structure:**

### Frontend Testing (React/Next.js)
- Use Vitest or Jest with React Testing Library
- Place test files co-located with components or in `__tests__` folder
- Test files: `ComponentName.test.tsx` or `ComponentName.spec.tsx`

**What to test:**
- Component rendering with different props
- User interactions (clicks, form submissions)
- Conditional rendering (emotion filters, empty states)
- Data transformations in hooks (useMemo calculations)

**Example structure (not currently in codebase):**
```
frontend/src/components/video/
├── CommentList.tsx
├── CommentList.test.tsx
└── __tests__/
    ├── CommentList.spec.tsx
    └── fixtures/comments.json
```

### Backend Testing (Node.js/Express)
- Use Jest with Supertest for HTTP endpoint testing
- Place test files in `api/__tests__` or alongside routes
- Test files: `routeName.test.js` or `routeName.spec.js`

**What to test:**
- Endpoint validation (URL format checking)
- Error responses with correct error codes and status
- Database interactions (mocked)
- Rate limiting behavior
- Authentication/authorization

**Example structure (not currently in codebase):**
```
api/routes/
├── analyze.js
├── analyze.test.js
└── __tests__/
    └── analyze.spec.js
```

## Mocking

**Not yet established** - No mocking patterns present in tests

**Recommended approach:**
- Frontend: Mock API calls with MSW (Mock Service Worker) or jest.mock
- Backend: Mock external services (Gemini API, YouTube API, database) with jest.mock

**What to mock:**
- External API calls (Gemini sentiment analysis, YouTube Data API)
- Database operations
- Environment variables

**What NOT to mock:**
- Core business logic
- Data transformation functions
- Response formatting utilities

## Fixtures and Factories

**Not yet established** - No test fixtures or factories present

**Recommended location:**
- `frontend/src/__tests__/fixtures/` for API response data
- `api/__tests__/fixtures/` for test data and mocks
- Factory functions for creating test objects

**Example pattern (not currently in codebase):**
```typescript
// frontend/src/__tests__/fixtures/comments.ts
export const mockComments: Comment[] = [
  {
    id: '1',
    author: 'Test User',
    text: 'Great video!',
    emotion: 'JOY',
    certainty: 0.95,
    likeCount: 42,
    publishedAt: '2026-02-21T00:00:00Z',
  },
];

export const mockVideo: Video = {
  id: 'testVideoId',
  title: 'Test Video',
  // ... other fields
};
```

## Coverage

**Requirements:** None currently enforced

**View Coverage:** Not configured

**Recommended targets:**
- Aim for >80% coverage on critical paths
- Focus on business logic and error handling
- Less critical: styling, display logic, layouts

## Test Types

**Unit Tests (Recommended)**
- Scope: Individual functions, components in isolation
- Testing utilities: `formatCount()`, `getEmotionColor()`, `extractVideoId()`
- Testing components: Component rendering with props, state changes
- Approach: Jest with Vitest/React Testing Library

**Integration Tests (Recommended)**
- Scope: Multiple components or services working together
- Testing API endpoints with database interaction
- Testing comment analysis flow: scraping → analysis → save
- Approach: Jest with Supertest for HTTP testing

**E2E Tests (Not currently used)**
- Status: Not implemented
- Could use: Cypress, Playwright
- Would test full user journeys (analyze video → view results → filter emotions)

## Common Patterns (When Tests Are Written)

**Async Testing:**
Not yet established, but recommended pattern:
```typescript
// Using Jest/Vitest
describe('fetchVideo', () => {
  it('should fetch and transform video data', async () => {
    const result = await fetchVideo('testId');
    expect(result).toEqual(expect.objectContaining({
      id: 'testId',
      title: expect.any(String),
    }));
  });
});
```

**Error Testing:**
Not yet established, but recommended pattern:
```typescript
describe('analyzeVideo', () => {
  it('should throw error for invalid URL', async () => {
    await expect(analyzeVideo('invalid')).rejects.toThrow();
  });

  it('should return ApiError with correct code', async () => {
    try {
      await fetchVideo('nonexistent');
    } catch (error) {
      expect(error.code).toBe('NOT_FOUND');
      expect(error.status).toBe(404);
    }
  });
});
```

## Existing Error Handling Patterns

While tests aren't implemented, error handling is structured for testability:

**Backend error handling:**
- Centralized `ApiError` class in `api/middleware/errorHandler.js`
- Consistent error response format with error codes
- Async route handler wrapper catches all promise rejections
- All errors include unique request ID for tracing

**Frontend error handling:**
- Try-catch in async operations
- Typed `ApiError` interface with code, message, status
- Error boundaries can be implemented around route segments

## Test Organization Recommendations

**Suggested directory structure when tests are added:**

```
youtube-comment-analyser/
├── frontend/
│   └── src/
│       ├── components/
│       │   └── video/
│       │       ├── CommentList.tsx
│       │       └── CommentList.test.tsx
│       ├── lib/
│       │   ├── api.ts
│       │   └── api.test.ts
│       └── __tests__/
│           ├── fixtures/
│           │   ├── comments.json
│           │   └── videos.json
│           └── mocks/
│               └── api.ts
│
├── api/
│   ├── routes/
│   │   ├── analyze.js
│   │   └── analyze.test.js
│   └── __tests__/
│       ├── fixtures/
│       │   └── responses.js
│       └── mocks/
│           ├── db.js
│           └── services.js
│
└── vitest.config.ts (frontend)
└── jest.config.js (backend)
```

## Snapshot Testing

**Not recommended for this codebase:**
- Component snapshots can be brittle with Tailwind styling
- Large API response snapshots are hard to maintain
- Better to test specific data properties instead

---

*Testing analysis: 2026-02-21*
