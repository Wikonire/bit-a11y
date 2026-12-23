/**
 * @bit-a11y/a11y-quality – eval-utils.ts
 * Shared helpers for evaluation scripts (matching, results writing, axe runs)
 */

import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { Page } from 'playwright';
import type { AxeResults } from 'axe-core';

declare const axe: {
  run: (
    context: unknown,
    options: { runOnly: { type: string; values: string[] } }
  ) => Promise<AxeResults>;
};

export interface InjectedError {
  id: string;
  wcagCriterion: string;
  axeRuleId?: string;
  selector: string;
  description: string;
  severity?: 'critical' | 'serious' | 'moderate' | 'minor';
  category: string;
}

export interface DetectedError {
  injectedError: InjectedError;
  violation: AxeResults['violations'][0];
  matched: boolean;
}

export const AXE_RULE_TO_CATEGORY: Record<string, string> = {
  'image-alt': 'missing-alt',
  'label': 'missing-label',
  'color-contrast': 'contrast',
  'color-contrast-enhanced': 'contrast',
  'table-caption': 'table-structure',
  'td-has-header': 'table-structure',
  'th-has-data-cells': 'table-structure',
  'fieldset': 'form-structure',
  'button-name': 'missing-accessible-name',
  'video-caption': 'missing-captions',
  'heading-order': 'non-descriptive-heading',
  'link-name': 'ambiguous-link-text',
  'skip-link': 'missing-skip-link',
  'html-has-lang': 'lang-attr',
  'document-title': 'page-title',
  'landmark-one-main': 'missing-main',
  'page-has-heading-one': 'missing-h1',
  'region': 'landmark-region',
  'presentation-role-conflict': 'presentation-conflict',
  'html-xml-lang-mismatch': 'lang-mismatch'
};

export function matchInjectedToViolations(
  injected: InjectedError[],
  violations: AxeResults['violations']
): { detected: DetectedError[]; missed: InjectedError[]; falsePositives: AxeResults['violations'] } {
  const detected: DetectedError[] = [];
  const matchedViolations = new Set<string>();
  const missed: InjectedError[] = [];

  for (const error of injected) {
    let matched = false;

    for (const violation of violations) {
      const violationId = `${violation.id}-${violation.nodes[0]?.target.join(',')}`;

      const mappedCategory = AXE_RULE_TO_CATEGORY[violation.id];
      const ruleMatch = mappedCategory && mappedCategory === error.category;

      const selectorMatch = violation.nodes.some(node =>
        node.target.some(selector => {
          const selectorText = typeof selector === 'string' ? selector : JSON.stringify(selector);
          const cleanSelector = error.selector.replace(/[[\]'"\s:]/g, '');
          return selectorText.includes(cleanSelector) || cleanSelector.includes(selectorText.replace(/[[\]'"\s:]/g, ''));
        })
      );

      const wcagMatch = violation.tags.some(tag =>
        tag.includes(error.wcagCriterion.replace('.', ''))
      );

      if (ruleMatch || selectorMatch || wcagMatch) {
        detected.push({
          injectedError: error,
          violation,
          matched: true
        });
        matchedViolations.add(violationId);
        matched = true;
        break;
      }
    }

    if (!matched) {
      missed.push(error);
    }
  }

  const falsePositives = violations.filter(violation => {
    const vid = `${violation.id}-${violation.nodes[0]?.target.join(',')}`;
    return !matchedViolations.has(vid);
  });

  return { detected, missed, falsePositives };
}

export async function executeAxe(page: Page): Promise<AxeResults> {
  const results = await page.evaluate(() => {
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa', 'wcag2aaa', 'best-practice'] } });
  });

  return results;
}

export async function runAxeOnHtmlContent(page: Page, html: string): Promise<AxeResults> {
  const dataUrl = 'data:text/html,' + encodeURIComponent(html);
  await page.goto(dataUrl, { waitUntil: 'networkidle' });

  // Inject axe-core script
  await page.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.8.4/axe.min.js' });

  return executeAxe(page);
}

export function writeEvalResults(outputDir: string, prefix: string, data: unknown): string {
  mkdirSync(outputDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filepath = join(outputDir, `${prefix}-${timestamp}.json`);
  writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8');
  return filepath;
}
