import { test, expect } from '@playwright/test';
import { voiceOverTest } from '@guidepup/playwright';
import AxeBuilder from '@axe-core/playwright';

/**
 * Guidepup test for Home Page journey
 * Strategy: Playwright SR Tree (@guidepup/playwright)
 * Screenreader: voiceover (macOS)
 * Browser: safari
 * Generated from journey.json (B2 contract)
 * Date: 2026-12-09T16:13:09.357Z
 * 
 * Run with: npx playwright test --project=voiceover
 */

test.describe('Home Page Journey - VOICEOVER', () => {
  const url = 'http://localhost:4200/home';

  test('Home Page journey with voiceover', async ({ voiceOverTest }) => {
    await test.step('Navigate to page', async () => {
      await voiceOverTest.page.goto(url);
      await voiceOverTest.start();
    });

  await test.step('Step 1: 1', async ({ voiceOverTest }) => {
    await voiceOverTest.next({ expectedPhrase: 'Accessibility in a nutshell' });
  });

  await test.step('Step 2: 2', async ({ voiceOverTest }) => {
    await voiceOverTest.next({ expectedPhrase: 'What accessibility means' });
  });

    await test.step('Stop screenreader', async () => {
      await voiceOverTest.stop();
    });
  });

  test('Home Page - axe WCAG 2.2 AA', async ({ voiceOverTest }) => {
    await voiceOverTest.page.goto(url);
    const results = await new AxeBuilder({ page: voiceOverTest.page })
      .withTags(["wcag22aa","wcag2aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test('Home Page - compare with baseline', async ({ voiceOverTest }) => {
    await voiceOverTest.page.goto('http://localhost:4200/home');
    await voiceOverTest.start();

    // This test compares spoken phrases with baseline
    // Baseline must be created first with: npx tsx scripts/save-baseline.ts --sr=voiceover --journey="Home Page"
    const phrases = await voiceOverTest.getSpokenPhrases();
    
    // TODO: Implement baseline comparison
    // const baseline = await loadBaseline('homepage-voiceover');
    // expect(phrases).toEqual(baseline);
    
    console.log('Spoken phrases:', phrases);
    
    await voiceOverTest.stop();
  });
});
