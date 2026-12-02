import { expect, test, type Page } from '@playwright/test'

const backendUrl = 'http://127.0.0.1:4000'
const guestToken = 'e2e-guest-token'

type MockBackendOptions = {
  createGuestSession?: boolean
  validateGuestSession?: boolean
}

async function mockBackend(
  page: Page,
  options: MockBackendOptions = {},
) {
  let guestSessionValidations = 0
  const guestTokenHeaders: string[] = []

  // Keep WebSocket traffic out of these authentication-focused tests.
  await page.routeWebSocket(`${backendUrl}/ws`, () => {})

  await page.route(`${backendUrl}/**`, async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()

    if (method === 'GET' && pathname === '/api/auth/is-auth') {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ success: false }),
      })
      return
    }

    if (
      method === 'POST' &&
      pathname === '/api/auth/guest-session'
    ) {
      if (!options.createGuestSession) {
        await route.fulfill({ status: 404 })
        return
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          guestToken,
        }),
      })
      return
    }

    if (
      method === 'GET' &&
      pathname === '/api/auth/guest-session'
    ) {
      guestSessionValidations++

      guestTokenHeaders.push(
        request.headers()['x-guest-token'] ?? '',
      )

      await route.fulfill({
        status: options.validateGuestSession ? 200 : 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: options.validateGuestSession,
        }),
      })
      return
    }

    // Empty responses for the data requests made by the chat sidebar.
    if (
      method === 'GET' &&
      pathname === '/api/studyquest/domains/tree'
    ) {
      await route.fulfill({
        json: { domains: [] },
      })
      return
    }

    if (
      method === 'GET' &&
      pathname === '/api/studyquest/notes'
    ) {
      await route.fulfill({
        json: { notes: [] },
      })
      return
    }

    if (
      method === 'GET' &&
      pathname === '/api/studyquest/chat/history'
    ) {
      await route.fulfill({
        json: { conversations: [] },
      })
      return
    }

    if (
      method === 'GET' &&
      pathname === '/api/oauth/google-drive/status'
    ) {
      await route.fulfill({
        json: { connected: false },
      })
      return
    }

    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ success: false }),
    })
  })

  return {
    getGuestSessionValidations: () => guestSessionValidations,
    getGuestTokenHeaders: () => guestTokenHeaders,
  }
}

test('redirects unauthenticated visitors from chat to login', async ({
  page,
}) => {
  await mockBackend(page)

  await page.goto('/chat')

  await expect(page).toHaveURL(/\/login$/)
  await expect(
    page.getByRole('heading', { name: 'Hey, learner!' }),
  ).toBeVisible()
})

test('creates a guest session and opens chat', async ({ page }) => {
  await mockBackend(page, {
    createGuestSession: true,
  })

  await page.goto('/login')

  await page.getByRole('button', {
    name: 'Continue as Guest',
  }).click()

  await expect(page).toHaveURL(/\/chat$/)

  await expect(
    page.getByRole('heading', {
      name: 'Where will your curiosity take you?',
    }),
  ).toBeVisible()

  const storedToken = await page.evaluate(() =>
    sessionStorage.getItem('studyquest_guest_token'),
  )

  expect(storedToken).toBe(guestToken)
})

test('restores a valid guest session after refreshing chat', async ({
  page,
}) => {
  const backend = await mockBackend(page, {
    validateGuestSession: true,
  })

  // Seed the existing guest session before the application initializes.
  await page.addInitScript((token) => {
    sessionStorage.setItem('studyquest_guest_token', token)
  }, guestToken)

  await page.goto('/chat')

  await expect(
    page.getByRole('heading', {
      name: 'Where will your curiosity take you?',
    }),
  ).toBeVisible()

  await expect(page).toHaveURL(/\/chat$/)

  // Refresh and verify that the session is restored again.
  await page.reload()

  await expect(
    page.getByRole('heading', {
      name: 'Where will your curiosity take you?',
    }),
  ).toBeVisible()

  await expect(page).toHaveURL(/\/chat$/)

  expect(backend.getGuestSessionValidations()).toBe(2)

  expect(backend.getGuestTokenHeaders()).toEqual([
    guestToken,
    guestToken,
  ])

  const storedToken = await page.evaluate(() =>
    sessionStorage.getItem('studyquest_guest_token'),
  )

  expect(storedToken).toBe(guestToken)
})
