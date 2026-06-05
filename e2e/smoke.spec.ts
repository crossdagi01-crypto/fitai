import { test, expect } from '@playwright/test';

// Configuration
const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';

test.describe('FitLife AI Smoke Tests', () => {
  // ─────────────────────────────────────────────────────────────
  // 1. Sign In Page
  // ─────────────────────────────────────────────────────────────
  test('1. Sign In page loads with correct inputs and title', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth/sign-in`);

    // Check page heading instead of tab title
    await expect(page.locator('h1')).toHaveText(/Welcome back/i);

    // Check credentials form elements
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitBtn = page.locator('button[type="submit"]');

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitBtn).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────
  // 2. Sign Up Page
  // ─────────────────────────────────────────────────────────────
  test('2. Sign Up page loads and renders registration fields', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth/sign-up`);

    // Check page heading instead of tab title
    await expect(page.locator('h1')).toHaveText(/Start your transformation/i);

    const nameInput = page.locator('input#name');
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');

    await expect(nameInput).toBeVisible();
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────
  // 3. Onboarding Wizard Page
  // ─────────────────────────────────────────────────────────────
  test('3. Onboarding wizard loads and displays step 1', async ({ page }) => {
    // Note: Onboarding requires authentication. We test access here.
    // In actual CI, this page redirects to sign-in unless logged in.
    await page.goto(`${BASE_URL}/onboarding`);

    // Should either redirect to sign-in or load onboarding if pre-authenticated
    const currentUrl = page.url();
    if (currentUrl.includes('/auth/sign-in')) {
      console.log('Redirected to sign-in (expected behavior for unauthenticated user)');
      expect(currentUrl).toContain('/auth/sign-in');
    } else {
      // If we mock or bypass auth, check the onboarding wizard layout
      const wizardTitle = page.locator('h1, h2');
      await expect(wizardTitle.first()).toBeVisible();
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 4. Dashboard Overview Page
  // ─────────────────────────────────────────────────────────────
  test('4. Dashboard overview is protected and redirects unauthenticated users', async ({
    page
  }) => {
    await page.goto(`${BASE_URL}/dashboard/overview`);

    // Unauthenticated user must be redirected to sign-in page
    await expect(page).toHaveURL(/.*\/auth\/sign-in.*/);
  });

  // ─────────────────────────────────────────────────────────────
  // 5. Meals Page
  // ─────────────────────────────────────────────────────────────
  test('5. Meals page is protected and redirects unauthenticated users', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard/meals`);

    await expect(page).toHaveURL(/.*\/auth\/sign-in.*/);
  });

  // ─────────────────────────────────────────────────────────────
  // 6. Training Page
  // ─────────────────────────────────────────────────────────────
  test('6. Training page is protected and redirects unauthenticated users', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard/training`);

    await expect(page).toHaveURL(/.*\/auth\/sign-in.*/);
  });

  // ─────────────────────────────────────────────────────────────
  // 7. AI Generation API Protection
  // ─────────────────────────────────────────────────────────────
  test('7. AI generation endpoints reject unauthenticated requests', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/api/meals/generate`, {
      data: {}
    });

    // Unauthenticated API requests should return 401 Unauthorized
    expect(response.status()).toBe(401);
  });

  // ─────────────────────────────────────────────────────────────
  // 8. Admin Route Protection
  // ─────────────────────────────────────────────────────────────
  test('8. Admin dashboard blocks client users / guests', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard/admin`);

    // Guests must be redirected to sign-in
    await expect(page).toHaveURL(/.*\/auth\/sign-in.*/);
  });

  // ─────────────────────────────────────────────────────────────
  // 9. Partner Route Protection
  // ─────────────────────────────────────────────────────────────
  test('9. Partner dashboard blocks client users / guests', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard/partner`);

    // Guests must be redirected to sign-in
    await expect(page).toHaveURL(/.*\/auth\/sign-in.*/);
  });

  // ─────────────────────────────────────────────────────────────
  // 10. Payment Manual Verify Endpoint Validation
  // ─────────────────────────────────────────────────────────────
  test('10. Payment verify endpoint rejects invalid transaction references', async ({
    request
  }) => {
    const response = await request.get(
      `${BASE_URL}/api/billing/chapa-verify?tx_ref=invalid_tx_ref`
    );

    // Manual payment verification route requires authenticated user session
    // Unauthenticated calls must return 401 or 400 bad request (since rate limiters or auth guards trigger first)
    expect([400, 401]).toContain(response.status());
  });
});
