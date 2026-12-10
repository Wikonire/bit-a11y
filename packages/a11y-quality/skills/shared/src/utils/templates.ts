/**
 * Template Helpers for Test Generation
 * Template literals with helper functions for generating Playwright tests
 */

/**
 * Common imports for all generated tests
 */
export const COMMON_IMPORTS = `import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
`;

/**
 * Axe accessibility test template
 */
export function createAxeTest(
  tags: string[] = ['wcag2aa', 'wcag21aa', 'wcag22aa'],
  description: string = 'axe WCAG 2.2 AA'
): string {
  const tagsStr = JSON.stringify(tags);
  return `
  test('${description}', async ({ page }) => {
    await page.goto(url);
    const results = await new AxeBuilder({ page })
      .withTags(${tagsStr})
      .analyze();
    expect(results.violations).toEqual([]);
  });`;
}

export const TEMPLATES_VERSION = '0.1.0';
