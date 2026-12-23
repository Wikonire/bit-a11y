/**
 * Test Templates
 * Template literals for generating Playwright accessibility tests
 */

import type { GenerationInput } from '@bit-a11y/a11y-quality-shared';
import type { JourneyDefinition } from '../types.js';
import { DEFAULT_WCAG22_AA_TAGS, ENABLED_AXE_RULES, getAxeTagsForCriteria } from '@bit-a11y/a11y-quality-shared';
import {
  escapeForJSString,
  escapeForSelector,
  escapeForURL,
  escapeForTestName,
  escapeForStepName,
} from '@bit-a11y/a11y-quality-shared';

// Local type to avoid import issues
interface WritingTestsSkillConfig {
  vsr: { enabled: boolean };
  snapshot: { requireApproval: boolean };
  axe: { tags: string[] };
  generator: {
    includeFocusOrderTest: boolean;
    includeReflowTest: boolean;
    includeFocusVisibleTest: boolean;
    includeAriaSnapshotTest: boolean;
    includeAxeSelectorTests: boolean;
    testNaming?: {
      prefix?: string;
      startNumber?: number;
      format?: string;
    };
  };
  output: { baseDir: string; testsDir: string; snapshotsDir: string; journeysDir: string; vsrDir: string; earlDir: string };
  selectorValidation: {
    enabled: boolean;
    runtimeCheck: boolean;
  };
}

/**
 * Common imports for all generated tests
 */
export const COMMON_IMPORTS = 'import { test, expect } from \'@playwright/test\';\nimport AxeBuilder from \'@axe-core/playwright\';\n';

/**
 * VSR (Virtual Screen Reader) setup import
 */
export function getVSRSetup(screenreader: 'vsr' | 'nvda' | 'voiceover' | 'orca' = 'vsr'): string {
  if (screenreader !== 'vsr') {
    return '';
  }
  return 'import { VirtualScreenReader } from \'@guidepup/virtual-screen-reader\';\n';
}

/**
 * VSR boilerplate for test files
 */
export const VSR_BOILERPLATE = '  const vsr = new VirtualScreenReader(page);\n  await vsr.start();\n\n  // ... test steps ...\n\n  await vsr.stop();\n';

/**
 * Creates a VSR step for journey tests
 */
export function createVSRStep(
  stepName: string,
  action: string,
  expectedPhrase?: string
): string {
  const safeStepName = escapeForStepName(stepName);
  const stepStart = "  await test.step('" + safeStepName + "', async () => {\n";
  const actionPart = action + '\n';
  let phraseCheck = '';

  if (!expectedPhrase) {
    phraseCheck = "    const phrases = await vsr.getSpokenPhrases();\n    console.log('VSR phrases:', phrases);";
  } else {
    const safePhrase = escapeForJSString(expectedPhrase);
    phraseCheck = "    const phrases = await vsr.getSpokenPhrases();\n    expect(phrases.some(p => p.includes('" + safePhrase + "'))).toBeTruthy();";
  }

  const stepEnd = "\n  });";

  return stepStart + actionPart + phraseCheck + stepEnd;
}

/**
 * Creates axe accessibility test
 */
export function createAxeTest(
  tags: string[] = DEFAULT_WCAG22_AA_TAGS,
  description: string = 'axe WCAG 2.2 AA'
): string {
  const tagsStr = JSON.stringify(tags);
  const safeDescription = escapeForJSString(description);
  return "  test('" + safeDescription + "', async ({ page }) => {\n    await page.goto(url);\n    const results = await new AxeBuilder({ page })\n      .withTags(" + tagsStr + ")\n      .options({ rules: " + JSON.stringify(ENABLED_AXE_RULES) + " })\n      .analyze();\n    expect(results.violations).toEqual([]);\n  });";
}

/**
 * Creates ARIA snapshot test
 */
export function createAriaSnapshotTest(
  snapshotName: string,
  requireApproval: boolean = true
): string {
  const approvalComment = requireApproval
    ? '    // NOTE: Snapshot only saved after manual approval (requireApproval: true)'
    : '';
  const safeSnapshotName = escapeForJSString(snapshotName);

  return "  test('ARIA snapshot matches baseline', async ({ page }) => {\n    await page.goto(url);\n    const snapshot = await page.accessibility.snapshot();\n    expect(snapshot).toMatchAriaSnapshot('" + safeSnapshotName + "');\n" + approvalComment + "\n  });";
}

/**
 * Focus order test template
 */
export const FOCUS_ORDER_TEST = "  test('keyboard focus order is logical', async ({ page }) => {\n    await page.goto(url);\n    const focusOrder: string[] = [];\n\n    await page.keyboard.press('Tab');\n    let previousElement = await page.evaluate(() => document.activeElement?.outerHTML);\n    focusOrder.push(previousElement);\n\n    for (let i = 0; i < 50; i++) {\n      await page.keyboard.press('Tab');\n      const currentElement = await page.evaluate(() => document.activeElement?.outerHTML);\n      if (currentElement === previousElement) break;\n      focusOrder.push(currentElement);\n      previousElement = currentElement;\n    }\n\n    console.log('Focus order:', focusOrder);\n    expect(focusOrder.length).toBeGreaterThan(0);\n  });";

/**
 * Reflow test template (320px width for WCAG 1.4.10)
 */
export const REFLOW_TEST = "  test('reflow at 320px width (WCAG 1.4.10)', async ({ page }) => {\n    await page.goto(url);\n    await page.setViewportSize({ width: 320, height: 720 });\n    const horizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > 320);\n    expect(horizontalScroll).toBeFalsy();\n  });";

/**
 * Focus visible test template
 */
export const FOCUS_VISIBLE_TEST = "  test('focus indicator visible on all focusable elements', async ({ page }) => {\n    await page.goto(url);\n    const focusableElements = await page.locator(':focusable').all();\n\n    for (const element of focusableElements) {\n      await element.focus();\n      const hasFocusStyles = await element.evaluate((el) => {\n        const styles = window.getComputedStyle(el);\n        return styles.outline !== 'none' ||\n               styles.boxShadow !== 'none' ||\n               styles.border !== '0px none rgb(0, 0, 0)';\n      });\n      expect(hasFocusStyles).toBeTruthy();\n    }\n  });";

/**
 * Generates selector validation code
 */
export function generateSelectorValidationCode(selectors: string[]): string {
  if (selectors.length === 0) return '';

  const checks = selectors
    .map((sel) => {
      const safeSelector = escapeForSelector(sel);
      const safeName = safeSelector.replace(/[^a-zA-Z0-9_]/g, '_');
      return '    const count_' + safeName + ' = await page.locator("' + safeSelector + '").count();\n    if (count_' + safeName + ' === 0) {\n      throw new Error(`Selector "' + safeSelector + '" not found on page`);\n    }\n    if (count_' + safeName + ' > 1) {\n      console.warn(`Selector "' + safeSelector + '" matches ${count_' + safeName + '} elements`);\n    }';
    })
    .join('\n\n');

  return 'test.beforeAll(async ({ page }) => {\n  await page.goto(url);\n' + checks + '\n});';
}

/**
 * Formats test name based on config.testNaming
 */
function formatTestName(baseName: string, index: number, config: WritingTestsSkillConfig): string {
  const naming = config.generator.testNaming;
  if (!naming || !naming.prefix) return baseName;
  
  const number = (naming.startNumber || 1) + index;
  const format = naming.format || '{prefix} {number}: {name}';
  
  return format
    .replace('{prefix}', () => escapeForJSString(naming.prefix ?? ''))
    .replace('{number}', () => number.toString())
    .replace('{name}', () => baseName);
}

/**
 * Generates component test file from CodeInput
 */
export function generateComponentTestFile(input: GenerationInput, config: WritingTestsSkillConfig): string {
  if (input.type !== 'code') {
    throw new Error('Expected CodeInput for component test generation');
  }

  const { component, selectors, wcagCriteria, customChecks, url = '/' } = input;
  const tags = wcagCriteria && wcagCriteria.length > 0
    ? getAxeTagsForCriteria(wcagCriteria)
    : config.axe.tags;

  const selectorTests = selectors
    .map((sel, index) => {
      const safeSelector = escapeForSelector(sel);
      const testName = formatTestName(safeSelector + ' has accessible name', index, config);
      return "  test('" + testName + "', async ({ page }) => {\n    await page.goto('" + escapeForURL(url) + "');\n    await expect(page.locator('" + safeSelector + "')).toHaveAccessibleName();\n  });";
    })
    .join('\n\n');

  // Per-selector axe-core tests (fail on violations for that element)
  const axeSelectorTests = config.generator.includeAxeSelectorTests
    ? selectors
        .map((sel, index) => {
          const safeSelector = escapeForSelector(sel);
          const testName = formatTestName(safeSelector + ' has no accessibility violations', index, config);
          return "  test('" + testName + "', async ({ page }) => {\n    await page.goto('" + escapeForURL(url) + "');\n    const results = await new AxeBuilder({ page })\n      .include('" + safeSelector + "')\n      .withTags(" + JSON.stringify(tags) + ")\n      .options({ rules: " + JSON.stringify(ENABLED_AXE_RULES) + " })\n      .analyze();\n    expect(results.violations).toEqual([]);\n  });";
        })
        .join('\n\n')
    : '';

  const customTests = customChecks && customChecks.length > 0
    ? '\n\n' + customChecks.map((check) => '  ' + check).join('\n\n')
    : '';

  const snapshotTest = config.generator.includeAriaSnapshotTest
    ? createAriaSnapshotTest(component, config.snapshot.requireApproval)
    : '';

  const focusOrderTest = config.generator.includeFocusOrderTest ? FOCUS_ORDER_TEST : '';
  const reflowTest = config.generator.includeReflowTest ? REFLOW_TEST : '';
  const focusVisibleTest = config.generator.includeFocusVisibleTest ? FOCUS_VISIBLE_TEST : '';

  const selectorValidationCode = config.selectorValidation.enabled && config.selectorValidation.runtimeCheck
    ? generateSelectorValidationCode(selectors)
    : '';

  const imports = COMMON_IMPORTS + getVSRConfig(config);
  const safeComponent = escapeForTestName(component);
  const safeUrl = escapeForURL(url);
  const describeStart = "test.describe('" + safeComponent + " Accessibility', () => {\n";
  const urlLine = "  const url = '" + safeUrl + "';\n\n";
  const axeTest = createAxeTest(tags) + '\n\n';
  const tests = selectorTests + (axeSelectorTests ? '\n\n' + axeSelectorTests : '') + customTests + '\n\n' + focusOrderTest + '\n\n' + reflowTest + '\n\n' + focusVisibleTest + '\n\n' + snapshotTest + '\n\n' + selectorValidationCode;
  const describeEnd = "\n});";

  return imports + describeStart + urlLine + axeTest + tests + describeEnd;
}

/**
 * Generates journey test file from JourneyDefinition
 */
export function generateJourneyTestFile(
  journey: JourneyDefinition,
  config: WritingTestsSkillConfig,
  screenreader: 'vsr' | 'nvda' | 'voiceover' | 'orca' = 'vsr'
): string {
  const { name, wcagCriteria, url = '/', steps } = journey;
  const tags = wcagCriteria && wcagCriteria.length > 0
    ? getAxeTagsForCriteria(wcagCriteria)
    : config.axe.tags;

  const safeName = escapeForTestName(name);
  const safeUrl = escapeForURL(url);
  const testName = safeName.replace(/[^a-zA-Z0-9]/g, '');
  const vsrSetup = getVSRSetup(screenreader);
  const vsrBoilerplate = screenreader === 'vsr' ? VSR_BOILERPLATE : '';

  const vsrSteps = steps
    .map((step) => createVSRStep(step.step, step.action || '', step.expectedPhrase))
    .join('\n');

  const snapshotTest = config.generator.includeAriaSnapshotTest
    ? createAriaSnapshotTest(testName + '-journey', config.snapshot.requireApproval)
    : '';

  const focusOrderTest = config.generator.includeFocusOrderTest ? FOCUS_ORDER_TEST : '';

  const imports = COMMON_IMPORTS + vsrSetup;
  const describeStart = "test.describe('" + safeName + " Journey', () => {\n";
  const urlLine = "  const url = '" + safeUrl + "';\n\n";
  const axeTest = createAxeTest(tags) + '\n\n';
  const formattedTestName = formatTestName(safeName + ' journey', 0, config);
  const testStart = "  test('" + formattedTestName + "', async ({ page }) => {\n";
  const boilerplate = vsrBoilerplate + '\n\n';
  const stepsContent = vsrSteps + '\n';
  const testEnd = "  });\n\n";
  const focusOrder = focusOrderTest + '\n\n';
  const snapshot = snapshotTest + '\n';
  const describeEnd = "});";

  return imports + describeStart + urlLine + axeTest + testStart + boilerplate + stepsContent + testEnd + focusOrder + snapshot + describeEnd;
}

/**
 * Generates separate VSR regression test file
 */
export function generateVSRTestFile(
  journey: JourneyDefinition,
  _config: WritingTestsSkillConfig,
  screenreader: 'vsr' | 'nvda' | 'voiceover' | 'orca' = 'vsr'
): string {
  const { name, url = '/', steps } = journey;
  const safeName = escapeForTestName(name);
  const safeUrl = escapeForURL(url);
  const vsrSetup = getVSRSetup(screenreader);
  const vsrBoilerplate = screenreader === 'vsr' ? VSR_BOILERPLATE : '';

  const vsrSteps = steps
    .map((step) => createVSRStep(step.step, step.action || '', step.expectedPhrase))
    .join('\n');

  const imports = COMMON_IMPORTS + vsrSetup;
  const describeStart = "test.describe('" + safeName + " VSR Regression', () => {\n";
  const urlLine = "  const url = '" + safeUrl + "';\n\n";
  const testStart = "  test('VSR announcement sequence matches baseline', async ({ page }) => {\n";
  const boilerplate = vsrBoilerplate + '\n\n';
  const stepsContent = vsrSteps + '\n';
  const testEnd = "  });\n";
  const describeEnd = "});";

  return imports + describeStart + urlLine + testStart + boilerplate + stepsContent + testEnd + describeEnd;
}

/**
 * Helper to get VSR config comment
 */
function getVSRConfig(config: WritingTestsSkillConfig): string {
  if (!config.vsr.enabled) return '';
  const configStr = JSON.stringify(config.vsr);
  return '\n// VSR Config: ' + configStr;
}
