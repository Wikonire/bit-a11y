import { test, expect } from '@playwright/test';
import { nvda } from '@guidepup/guidepup';
import AxeBuilder from '@axe-core/playwright';

/**
 * Guidepup test for Home Page journey
 * Strategy: Guidepup Core (direct API)
 * Screenreader: nvda
 * Generated from journey.json (B2 contract)
 * Date: 2026-12-09T16:13:09.358Z
 * 
 * Run with: npx playwright test
 */

test.describe('Home Page Journey - NVDA (Core)', () => {
  const url = 'http://localhost:4200/home';

  test.beforeAll(async () => {
    await nvda.start();
  });

  test.afterAll(async () => {
    await nvda.stop();
  });

  test('Home Page journey with nvda', async () => {
    await test.step('Navigate to page', async () => {
      await nvda.page.goto(url);
    });

  await test.step('Step 1: 1', async () => {
    await nvda.next({ expectedPhrase: 'Accessibility in a nutshell' });
  });

  await test.step('Step 2: 2', async () => {
    await nvda.next({ expectedPhrase: 'What accessibility means' });
  });
  });

  test('Home Page - axe WCAG 2.2 AA', async () => {
    await nvda.page.goto(url);
    const results = await new AxeBuilder({ page: nvda.page })
      .withTags(["wcag22aa","wcag2aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
