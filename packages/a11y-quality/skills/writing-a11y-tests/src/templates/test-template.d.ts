/**
 * Test Templates
 * Template literals for generating Playwright accessibility tests
 */
import type { GenerationInput } from '@bit-a11y/a11y-quality-shared';
import type { ParsedJourney } from '../types.js';
interface WritingTestsSkillConfig {
    vsr: {
        enabled: boolean;
    };
    snapshot: {
        requireApproval: boolean;
    };
    axe: {
        tags: string[];
    };
    generator: {
        includeFocusOrderTest: boolean;
        includeReflowTest: boolean;
        includeFocusVisibleTest: boolean;
        includeAriaSnapshotTest: boolean;
    };
    output: {
        baseDir: string;
        testsDir: string;
        snapshotsDir: string;
        journeysDir: string;
        vsrDir: string;
        earlDir: string;
    };
    selectorValidation: {
        enabled: boolean;
        runtimeCheck: boolean;
    };
}
/**
 * Common imports for all generated tests
 */
export declare const COMMON_IMPORTS = "import { test, expect } from '@playwright/test';\nimport AxeBuilder from '@axe-core/playwright';\n";
/**
 * VSR (Virtual Screen Reader) setup import
 */
export declare function getVSRSetup(screenreader?: 'vsr' | 'nvda' | 'voiceover'): string;
/**
 * VSR boilerplate for test files
 */
export declare const VSR_BOILERPLATE = "  const vsr = new VirtualScreenReader(page);\n  await vsr.start();\n\n  // ... test steps ...\n\n  await vsr.stop();\n";
/**
 * Creates a VSR step for journey tests
 */
export declare function createVSRStep(stepName: string, action: string, expectedPhrase?: string): string;
/**
 * Creates axe accessibility test
 */
export declare function createAxeTest(tags?: string[], description?: string): string;
/**
 * Creates ARIA snapshot test
 */
export declare function createAriaSnapshotTest(snapshotName: string, requireApproval?: boolean): string;
/**
 * Focus order test template
 */
export declare const FOCUS_ORDER_TEST = "  test('keyboard focus order is logical', async ({ page }) => {\n    await page.goto(url);\n    const focusOrder: string[] = [];\n\n    await page.keyboard.press('Tab');\n    let previousElement = await page.evaluate(() => document.activeElement?.outerHTML);\n    focusOrder.push(previousElement);\n\n    for (let i = 0; i < 50; i++) {\n      await page.keyboard.press('Tab');\n      const currentElement = await page.evaluate(() => document.activeElement?.outerHTML);\n      if (currentElement === previousElement) break;\n      focusOrder.push(currentElement);\n      previousElement = currentElement;\n    }\n\n    console.log('Focus order:', focusOrder);\n    expect(focusOrder.length).toBeGreaterThan(0);\n  });";
/**
 * Reflow test template (320px width for WCAG 1.4.10)
 */
export declare const REFLOW_TEST = "  test('reflow at 320px width (WCAG 1.4.10)', async ({ page }) => {\n    await page.goto(url);\n    await page.setViewportSize({ width: 320, height: 720 });\n    const horizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > 320);\n    expect(horizontalScroll).toBeFalsy();\n  });";
/**
 * Focus visible test template
 */
export declare const FOCUS_VISIBLE_TEST = "  test('focus indicator visible on all focusable elements', async ({ page }) => {\n    await page.goto(url);\n    const focusableElements = await page.locator(':focusable').all();\n\n    for (const element of focusableElements) {\n      await element.focus();\n      const hasFocusStyles = await element.evaluate((el) => {\n        const styles = window.getComputedStyle(el);\n        return styles.outline !== 'none' ||\n               styles.boxShadow !== 'none' ||\n               styles.border !== '0px none rgb(0, 0, 0)';\n      });\n      expect(hasFocusStyles).toBeTruthy();\n    }\n  });";
/**
 * Generates selector validation code
 */
export declare function generateSelectorValidationCode(selectors: string[]): string;
/**
 * Generates component test file from CodeInput
 */
export declare function generateComponentTestFile(input: GenerationInput, config: WritingTestsSkillConfig): string;
/**
 * Generates journey test file from ParsedJourney
 */
export declare function generateJourneyTestFile(journey: ParsedJourney, config: WritingTestsSkillConfig): string;
/**
 * Generates separate VSR regression test file
 */
export declare function generateVSRTestFile(journey: ParsedJourney, config: WritingTestsSkillConfig): string;
export {};
//# sourceMappingURL=test-template.d.ts.map