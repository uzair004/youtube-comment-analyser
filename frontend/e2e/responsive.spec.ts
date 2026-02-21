import { test, expect } from '@playwright/test'

// Three breakpoints to test
const viewports = [
  { name: 'mobile', width: 360, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1366, height: 768 },
] as const

// All routes to test
const routes = [
  { path: '/', slug: 'home' },
  { path: '/auth', slug: 'auth' },
  { path: '/profile', slug: 'profile' },
  { path: '/api-keys', slug: 'api-keys' },
  { path: '/explore', slug: 'explore' },
  { path: '/compare', slug: 'compare' },
  { path: '/blog', slug: 'blog' },
]

// Disable all animations for stable screenshots
async function disableAnimations(page: import('@playwright/test').Page) {
  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }',
  })
}

for (const viewport of viewports) {
  test.describe(`${viewport.name} (${viewport.width}px)`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    for (const route of routes) {
      test(`${route.slug} renders correctly`, async ({ page }) => {
        await page.goto(route.path)
        await disableAnimations(page)
        await page.waitForLoadState('networkidle').catch(() => {
          // networkidle may timeout if dev server has long-polling; domcontentloaded is sufficient
        })

        // Wait a short moment for any lazy-loaded content
        await page.waitForTimeout(500)

        await expect(page).toHaveScreenshot(
          `${route.slug}-${viewport.name}.png`,
          { fullPage: true }
        )
      })
    }

    // Horizontal overflow test at mobile viewport
    if (viewport.name === 'mobile') {
      for (const route of routes) {
        test(`${route.slug} has no horizontal overflow`, async ({ page }) => {
          await page.goto(route.path)
          await disableAnimations(page)
          await page.waitForLoadState('networkidle').catch(() => {})
          await page.waitForTimeout(500)

          const bodyWidth = await page.evaluate(
            () => document.body.scrollWidth
          )
          const viewportWidth = await page.evaluate(
            () => window.innerWidth
          )

          expect(bodyWidth).toBeLessThanOrEqual(viewportWidth)
        })
      }
    }
  })
}
