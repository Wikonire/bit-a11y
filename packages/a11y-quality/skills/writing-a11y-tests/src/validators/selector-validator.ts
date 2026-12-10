/**
 * Selector Validator
 * Combines heuristic analysis with runtime validation for robust selectors
 */

import type { SelectorHeuristic, SelectorValidationResult, WritingTestsSkillConfig } from '../types.js';
import type { Page } from '@playwright/test';
import { rankSelectors, validateSelectorOnPage, suggestBetterSelectors, getBestSelector } from '@bit-a11y/a11y-quality-shared';

/**
 * Validates selectors using heuristics and optional runtime check
 */
export class SelectorValidator {
  private config: WritingTestsSkillConfig;

  constructor(config: WritingTestsSkillConfig) {
    this.config = config;
  }

  /**
   * Validates a single selector
   */
  async validateSelector(
    selector: string,
    page?: Page // Playwright Page for runtime check
  ): Promise<SelectorValidationResult> {
    const warnings: string[] = [];
    const customHeuristics = this.config.selectorValidation.customHeuristics;

    // Heuristic analysis
    const heuristic = this.analyzeHeuristic(selector, customHeuristics);

    // Generate suggestions
    const suggestions = suggestBetterSelectors(selector, customHeuristics);

    // Runtime validation if page provided and enabled
    let valid = true;
    if (page && this.config.selectorValidation.runtimeCheck) {
      const runtimeResult = await validateSelectorOnPage(page, selector, { expectedCount: 1 });
      valid = runtimeResult.valid;
      if (runtimeResult.warning) {
        warnings.push(runtimeResult.warning);
      }
    }

    // Add heuristic warnings
    if (heuristic && heuristic.priority > 50) {
      warnings.push(
        `Selector "${selector}" uses low-specificity pattern (${heuristic.description}). Consider using data-testid, role, or aria-label.`
      );
    }

    if (suggestions.length > 0) {
      warnings.push(`Suggestions: ${suggestions.join(', ')}`);
    }

    return {
      selector,
      valid,
      heuristic,
      warnings,
      suggestions,
    };
  }

  /**
   * Validates multiple selectors
   */
  async validateSelectors(
    selectors: string[],
    page?: Page
  ): Promise<SelectorValidationResult[]> {
    const results: SelectorValidationResult[] = [];

    for (const selector of selectors) {
      const result = await this.validateSelector(selector, page);
      results.push(result);

      // Fail fast if configured
      if (!result.valid && this.config.selectorValidation.failOnInvalid) {
        throw new Error(`Selector validation failed: ${result.warnings.join('; ')}`);
      }
    }

    return results;
  }

  /**
   * Analyzes selector against heuristics
   */
  private analyzeHeuristic(
    selector: string,
    customHeuristics: SelectorHeuristic[]
  ): SelectorHeuristic | null {
    const allHeuristics = [
      { pattern: '^\\[data-testid=', priority: 10, description: 'data-testid attribute (best for testing)' },
      { pattern: '^\\[data-cy=', priority: 20, description: 'data-cy attribute (Cypress convention)' },
      { pattern: '^\\[data-test=', priority: 30, description: 'data-test attribute' },
      { pattern: '^role=', priority: 40, description: 'ARIA role selector' },
      { pattern: '^\\[aria-label=', priority: 50, description: 'aria-label attribute' },
      { pattern: '^\\[aria-labelledby=', priority: 60, description: 'aria-labelledby attribute' },
      { pattern: '^#', priority: 70, description: 'ID selector' },
      { pattern: '^\\.', priority: 80, description: 'Class selector' },
      { pattern: '^[a-z]', priority: 90, description: 'Tag selector (least specific)' },
      ...customHeuristics,
    ].sort((heuristicA, heuristicB) => heuristicA.priority - heuristicB.priority);

    return allHeuristics.find((heuristic) => new RegExp(heuristic.pattern).test(selector)) || null;
  }

  /**
   * Gets the best selector from a list
   */
  getBestSelector(selectors: string[]): string | null {
    return getBestSelector(selectors, this.config.selectorValidation.customHeuristics);
  }

  /**
   * Ranks selectors by quality
   */
  rankSelectors(
    selectors: string[]
  ): Array<{ selector: string; score: number; heuristic: SelectorHeuristic | null }> {
    return rankSelectors(selectors, this.config.selectorValidation.customHeuristics);
  }

  /**
   * Generates runtime validation code for Playwright tests
   */
  generateValidationCode(selectors: string[]): string {
    if (selectors.length === 0) return '';

    const checks = selectors
      .map((sel) => {
        const escaped = sel.replace(/"/g, '\\"');
        const safeName = escaped.replace(/[^a-zA-Z0-9_]/g, '_');
        return `    const count_${safeName} = await page.locator("${escaped}").count();\n    if (count_${safeName} === 0) {\n      throw new Error(\`Selector "${escaped}" not found on page\`);\n    }\n    if (count_${safeName} > 1) {\n      console.warn(\`Selector "${escaped}" matches \${count_${safeName}} elements\`);\n    }`;
      })
      .join('\n\n');

    return `test.beforeAll(async ({ page }) => {\n  await page.goto(url);\n${checks}\n});`;
  }
}

/**
 * Creates a selector validator instance
 */
export function createSelectorValidator(config: WritingTestsSkillConfig): SelectorValidator {
  return new SelectorValidator(config);
}