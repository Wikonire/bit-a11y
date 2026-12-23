/**
 * Selector Utilities
 * Heuristics for selector quality, ranking, and runtime validation
 */

import type { SelectorHeuristic } from '../config/schema.js';
import { escapeForJSString } from './xss-protection.js';

/**
 * Default selector heuristics (priority order, lower = better)
 * Order: data-testid > data-cy > role > aria-label > #id > .class > tag
 */
export const DEFAULT_SELECTOR_HEURISTICS: SelectorHeuristic[] = [
  { pattern: '^\\[data-testid=', priority: 10, description: 'data-testid attribute (best for testing)' },
  { pattern: '^\\[data-cy=', priority: 20, description: 'data-cy attribute (Cypress convention)' },
  { pattern: '^\\[data-test=', priority: 30, description: 'data-test attribute' },
  { pattern: '^role=', priority: 40, description: 'ARIA role selector' },
  { pattern: '^\\[aria-label=', priority: 50, description: 'aria-label attribute' },
  { pattern: '^\\[aria-labelledby=', priority: 60, description: 'aria-labelledby attribute' },
  { pattern: '^#', priority: 70, description: 'ID selector' },
  { pattern: '^\\.', priority: 80, description: 'Class selector' },
  { pattern: '^[a-z]', priority: 90, description: 'Tag selector (least specific)' },
];

/**
 * Ranks selectors by heuristic quality (best first)
 */
export function rankSelectors(
  selectors: string[],
  customHeuristics: SelectorHeuristic[] = []
): Array<{ selector: string; score: number; heuristic: SelectorHeuristic | null }> {
  const allHeuristics = [...DEFAULT_SELECTOR_HEURISTICS, ...customHeuristics].sort(
    (first, second) => first.priority - second.priority
  );

  return selectors
    .map((selector) => {
      const heuristic = allHeuristics.find((heuristicItem) => new RegExp(heuristicItem.pattern).test(selector)) || null;
      const score = heuristic ? heuristic.priority : 100;
      return { selector, score, heuristic };
    })
    .sort((first, second) => first.score - second.score);
}

/**
 * Validates a selector against the page at runtime
 */
export async function validateSelectorOnPage(
  page: { locator: (selector: string) => { count: () => Promise<number> } },
  selector: string,
  options: { expectedCount?: number; exactMatch?: boolean } = {}
): Promise<{ valid: boolean; count: number; warning?: string }> {
  const { expectedCount = 1, exactMatch = true } = options;

  try {
    const count = await page.locator(selector).count();

    if (count === 0) {
      return { valid: false, count: 0, warning: `Selector "${selector}" not found on page` };
    }

    if (exactMatch && count !== expectedCount) {
      return {
        valid: true,
        count,
        warning: `Selector "${selector}" matches ${count} elements (expected: ${expectedCount})`,
      };
    }

    return { valid: true, count };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { valid: false, count: 0, warning: `Error validating selector "${selector}": ${message}` };
  }
}

/**
 * Generates runtime validation code for Playwright tests
 */
export function generateSelectorValidationCode(selectors: string[]): string {
  if (selectors.length === 0) return '';

  const checks = selectors
    .map((sel) => {
      const escaped = escapeForJSString(sel);
      return `    const count_${escaped.replace(/[^a-zA-Z0-9_]/g, '_')} = await page.locator("${escaped}").count();
    if (count_${escaped.replace(/[^a-zA-Z0-9_]/g, '_')} === 0) {
      throw new Error(\`Selector "${escaped}" not found on page\`);
    }
    if (count_${escaped.replace(/[^a-zA-Z0-9_]/g, '_')} > 1) {
      console.warn(\`Selector "${escaped}" matches \${count_${escaped.replace(/[^a-zA-Z0-9_]/g, '_')}} elements\`);
    }`;
    })
    .join('\n');

  return `test.beforeAll(async ({ page }) => {
  await page.goto(url);
${checks}
});`;
}

/**
 * Gets the best selector from a list
 */
export function getBestSelector(
  selectors: string[],
  customHeuristics: SelectorHeuristic[] = []
): string | null {
  const ranked = rankSelectors(selectors, customHeuristics);
  if (ranked.length === 0) return null;
  return ranked[0]!.selector;
}

/**
 * Suggests better selectors for a given selector
 */
export function suggestBetterSelectors(
  selector: string,
  _customHeuristics: SelectorHeuristic[] = []
): string[] {
  const suggestions: string[] = [];

  // If it's an ID, suggest data-testid
  if (selector.startsWith('#')) {
    const id = selector.slice(1);
    suggestions.push(`[data-testid="${id}"]`);
    suggestions.push(`[data-cy="${id}"]`);
  }

  // If it's a class, suggest role or aria-label
  if (selector.startsWith('.')) {
    suggestions.push(`role=button[name="${selector.slice(1)}"]`);
    suggestions.push(`[aria-label="${selector.slice(1)}"]`);
  }

  // If it's a tag, suggest more specific
  if (/^[a-z]+$/i.test(selector)) {
    suggestions.push(`[data-testid] >> ${selector}`);
    suggestions.push(`role=button >> ${selector}`);
  }

  return suggestions;
}