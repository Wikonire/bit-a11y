import { test, expect } from '@playwright/test';
import { nvdaTest } from '@guidepup/playwright';
import AxeBuilder from '@axe-core/playwright';

/**
 * Guidepup test for Home Page journey
 * Strategy: Playwright SR Tree (@guidepup/playwright)
 * Screenreader: nvda (Windows)
 * Browser: chrome
 * Generated from journey.json (B2 contract)
 * Date: 2026-12-09T16:13:09.356Z
 * 
 * Run with: npx playwright test --project=nvda
 */

test.describe('Home Page Journey - NVDA', () => {
  const url = 'http://localhost:4200/home';

  test('Home Page journey with nvda', async ({ nvdaTest }) => {
    await test.step('Navigate to page', async () => {
      await nvdaTest.page.goto(url);
      await nvdaTest.start();
    });

  await test.step('Step 1: 1', async ({ nvdaTest }) => {
    await nvdaTest.next({ expectedPhrase: 'Accessibility in a nutshell' });
  });

  await test.step('Step 2: 2', async ({ nvdaTest }) => {
    await nvdaTest.next({ expectedPhrase: 'What accessibility means' });
  });

    await test.step('Stop screenreader', async () => {
      await nvdaTest.stop();
    });
  });

  test('Home Page - axe WCAG 2.2 AA', async ({ nvdaTest }) => {
    await nvdaTest.page.goto(url);
    const results = await new AxeBuilder({ page: nvdaTest.page })
      .withTags(["wcag22aa","wcag2aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test('Home Page - compare with baseline', async ({ nvdaTest }) => {
    await nvdaTest.page.goto('http://localhost:4200/home');
    await nvdaTest.start();

    // This test compares spoken phrases with baseline
    // Baseline must be created first with: npx tsx scripts/save-baseline.ts --sr=nvda --journey="Home Page"
    const phrases = await nvdaTest.getSpokenPhrases();
    
    // TODO: Implement baseline comparison
    // const baseline = await loadBaseline('homepage-nvda');
    // expect(phrases).toEqual(baseline);
    
    console.log('Spoken phrases:', phrases);
    
    await nvdaTest.stop();
  });
});
