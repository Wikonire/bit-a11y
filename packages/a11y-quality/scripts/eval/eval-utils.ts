/**
 * @bit-a11y/a11y-quality – eval-utils.ts
 * Shared helpers for evaluation scripts (matching, results writing, axe runs)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from 'playwright';
import type { AxeResults } from 'axe-core';
import { DEFAULT_WCAG22_AA_TAGS, ENABLED_AXE_RULES } from '../../skills/shared/src/wcag/axe-tags.js';

const AXE_SCRIPT_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'node_modules',
  'axe-core',
  'axe.min.js'
);

export interface AxeRunOptions {
  type: 'tag' | 'rule';
  values: string[];
  rules?: Record<string, { enabled: boolean }>;
}

const DEFAULT_AXE_RUN_OPTIONS: AxeRunOptions = {
  type: 'tag',
  values: [...DEFAULT_WCAG22_AA_TAGS, 'best-practice'],
  rules: ENABLED_AXE_RULES,
};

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

export async function executeAxe(page: Page, runOptions: AxeRunOptions = DEFAULT_AXE_RUN_OPTIONS): Promise<AxeResults> {
  const results = await page.evaluate((options) => {
    const axeOptions: { runOnly: { type: 'tag' | 'rule'; values: string[] }; rules?: Record<string, { enabled: boolean }> } = {
      runOnly: { type: options.type, values: options.values },
    };
    if (options.rules) {
      axeOptions.rules = options.rules;
    }
    return axe.run(document, axeOptions);
  }, runOptions);

  return results;
}

export async function runAxeOnHtmlContent(page: Page, html: string, runOptions: AxeRunOptions = DEFAULT_AXE_RUN_OPTIONS): Promise<AxeResults> {
  const dataUrl = 'data:text/html,' + encodeURIComponent(html);
  const axeSource = readFileSync(AXE_SCRIPT_PATH, 'utf-8');

  await page.route('**/*', route => {
    const requestUrl = route.request().url();
    if (requestUrl.startsWith('data:') || requestUrl.startsWith('about:')) {
      return route.continue();
    }
    return route.abort();
  });

  try {
    await page.goto(dataUrl, { waitUntil: 'load' });
    await page.addScriptTag({ content: axeSource });
    return await executeAxe(page, runOptions);
  } finally {
    await page.unroute('**/*');
  }
}

export function writeEvalResults(outputDir: string, prefix: string, data: unknown): string {
  mkdirSync(outputDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filepath = join(outputDir, `${prefix}-${timestamp}.json`);
  writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8');
  return filepath;
}
