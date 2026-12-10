import { test, expect } from '@playwright/test';
import { voiceOver } from '@guidepup/guidepup';
import AxeBuilder from '@axe-core/playwright';

/**
 * Guidepup test for Home Page journey
 * Strategy: Guidepup Core (direct API)
 * Screenreader: voiceover
 * Generated from journey.json (B2 contract)
 * Date: 2026-12-09T16:13:09.358Z
 * 
 * Run with: npx playwright test
 */

test.describe('Home Page Journey - VOICEOVER (Core)', () => {
  const url = 'http://localhost:4200/home';

  test.beforeAll(async () => {
    await voiceOver.start();
  });

  test.afterAll(async () => {
    await voiceOver.stop();
  });

  test('Home Page journey with voiceover', async () => {
    await test.step('Navigate to page', async () => {
      await voiceOver.page.goto(url);
    });

  await test.step('Step 1: 1', async () => {
    await voiceOver.next({ expectedPhrase: 'Accessibility in a nutshell' });
  });

  await test.step('Step 2: 2', async () => {
    await voiceOver.next({ expectedPhrase: 'What accessibility means' });
  });
  });

  test('Home Page - axe WCAG 2.2 AA', async () => {
    await voiceOver.page.goto(url);
    const results = await new AxeBuilder({ page: voiceOver.page })
      .withTags(["wcag22aa","wcag2aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
