import { test, expect } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3001';

test.describe('Client Coach Selection & Hiring Flow', () => {
  test.beforeAll(async () => {
    const prisma = new PrismaClient();
    try {
      const clientUser = await prisma.user.findUnique({
        where: { email: 'crossdagi.fx@gmail.com' }
      });
      if (clientUser) {
        await prisma.coachAssignment.deleteMany({
          where: { userId: clientUser.id }
        });
        console.log('Cleared coach assignment for testing client.');
      }
    } catch (e) {
      console.error('Failed to clean up assignment:', e);
    } finally {
      await prisma.$disconnect();
    }
  });

  test('Should log in as client, view coaches, verify dynamic price, and hire trainer', async ({
    page
  }) => {
    test.setTimeout(90000);
    console.log(`Starting client test on BASE_URL: ${BASE_URL}`);

    try {
      // 1. Navigate to Sign In Page
      await page.goto(`${BASE_URL}/auth/sign-in`);
      await expect(page.locator('h1')).toHaveText(/Welcome back/i);

      // 2. Fill in login form
      await page.fill('input[type="email"]', 'crossdagi.fx@gmail.com');
      await page.fill('input[type="password"]', 'password123');

      // 3. Click Sign In and wait for navigation
      await Promise.all([page.waitForURL(/.*\/dashboard.*/), page.click('button[type="submit"]')]);
      console.log('Logged in successfully!');

      // 4. Navigate directly to Coach section
      await page.goto(`${BASE_URL}/dashboard/coach`);
      console.log('Navigated to Coach Page.');

      // 5. Look for "Direct Coach" tab button and click it
      const directCoachTab = page.locator('button', { hasText: 'Direct Coach' });
      await expect(directCoachTab).toBeVisible({ timeout: 15000 });
      await directCoachTab.click();
      console.log('Clicked Direct Coach tab.');

      // 6. Verify coach list is loaded and "Dagmawi Amare" card is visible
      const coachCard = page.locator('div', { hasText: 'Dagmawi Amare' }).first();
      await expect(coachCard).toBeVisible({ timeout: 35000 });

      // 7. Verify the dynamic pricing text (e.g., '1,500 ETB / month' or whatever price is set)
      const priceText = coachCard.locator('span.text-emerald-500');
      await expect(priceText).toBeVisible();
      const priceVal = await priceText.textContent();
      console.log(`Verified pricing displayed: ${priceVal}`);
      expect(priceVal).toContain('ETB / month');

      // 8. Click "Hire Trainer"
      const hireButton = coachCard.locator('button', { hasText: 'Hire Trainer' });
      await expect(hireButton).toBeVisible();

      // We expect a toast notification after clicking
      await hireButton.click();
      console.log('Clicked Hire Trainer button.');

      // 9. Confirm the subscription by checking that the active tab has switched to Coach Dagmawi
      const activeTab = page.locator('button', { hasText: 'Coach Dagmawi' });
      await expect(activeTab).toBeVisible({ timeout: 35000 });
      console.log('Active tab successfully switched to Coach Dagmawi.');

      // 10. Confirm that the page transitions to active chat with the hired trainer
      const chatInput = page.locator('textarea[placeholder="Message Dagmawi..."]');
      await expect(chatInput).toBeVisible({ timeout: 10000 });
      console.log('Hiring flow verification complete!');
    } catch (error) {
      console.error('Test failed! Taking screenshot...');
      await page.screenshot({
        path: 'C:/Users/Cross/.gemini/antigravity-ide/brain/c916a519-7412-4f1a-900b-1c9540b2165c/hire_flow_failure.png',
        fullPage: true
      });
      throw error;
    }
  });
});
