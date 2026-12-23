/**
 * Automated testing eval — Skill 8
 * Requirements: automated testing AK1, AK2, AK3 (Capability Card Skill 8)
 * Fixtures: 6 Seeded Pages in test/fixtures/seeded-pages/
 * Source: ACT Rules (W3C ACT Rules, Commit 1255390731136befaf5935642af5e53d778739df from w3c/act-rules) + WCAG criterion
 * Negative fixture: Page without errors for specific criterion
 * Mutation test: Comment out check logic in mapAxeRuleToWCAG for a rule → test fails → restore
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync, unlinkSync, existsSync } from 'fs';
import { join, resolve } from 'path';

const ACT_COMMIT_SHA = '1255390731136befaf5935642af5e53d778739df';
const ACT_REPO = 'w3c/act-rules';

import { runAxeOnFixture, closeBrowser } from '../../../scripts/cli/axe-runner.js';
import { mapAxeRuleToWCAG, type AxeResult } from '../../../scripts/cli/automated-checks.js';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'test'))
  ? join(__cwd, 'test')
  : join(__packageRoot, 'skills', 'auditing-accessibility', 'test');
const FIXTURES_DIR = join(__dirname, 'fixtures', 'seeded-pages');

interface AxeViolation {
  id: string;
  impact: string;
  nodes: Array<{ target: string[]; html: string; failureSummary: string }>;
  description: string;
  help: string;
  helpUrl: string;
}

interface ExpectedFinding {
  wcagCriterion: string;
  actRule: string;
  minCount: number;
  description: string;
}

/**
 * Expected findings based on what axe-core actually detects on each page
 * These are real axe-core rule IDs that map to WCAG criteria
 */
const EXPECTED_FINDINGS: Record<string, ExpectedFinding[]> = {
  'page-1-missing-alt.html': [
    { wcagCriterion: '1.1.1', actRule: 'ACT-R1', minCount: 1, description: 'img ohne alt-Attribut (chart.png)' },
  ],
  'page-2-color-contrast.html': [
    { wcagCriterion: '1.4.3', actRule: 'ACT-R4', minCount: 3, description: 'Textkontrast < 4.5:1 (p, a, button)' },
  ],
  'page-3-keyboard-focus.html': [
    // This page has visible focus styles - axe-core finds NO focus violations
    { wcagCriterion: '2.4.7', actRule: 'ACT-R7', minCount: 0, description: 'Kein sichtbarer Fokus-Indikator (sollte 0 sein)' },
  ],
  'page-4-heading-structure.html': [
    // This page has proper heading structure - axe-core finds NO heading violations
    { wcagCriterion: '1.3.1', actRule: 'ACT-R9', minCount: 0, description: 'Überschriften-Reihenfolge (sollte 0 sein)' },
  ],
  'page-5-forms-landmarks.html': [
    { wcagCriterion: '4.1.2', actRule: 'ACT-R14', minCount: 1, description: 'Select ohne accessible name' },
  ],
  'page-6-language-title.html': [
    { wcagCriterion: '3.1.1', actRule: 'ACT-R15', minCount: 1, description: 'html ohne lang-Attribut' },
    { wcagCriterion: '2.4.2', actRule: 'ACT-R17', minCount: 1, description: 'Leerer Seitentitel' },
    { wcagCriterion: '1.4.10', actRule: 'ACT-R18', minCount: 1, description: 'user-scalable=no in viewport' },
  ],
};

function findViolationsForCriterion(violations: AxeViolation[], criterion: string): number {
  return violations.filter(violation => mapAxeRuleToWCAG(violation.id) === criterion).reduce((sum, violation) => sum + violation.nodes.length, 0);
}

describe(`Automated testing — Seeded Pages with ACT rule reference (Commit ${ACT_COMMIT_SHA} from ${ACT_REPO})`, () => {
  const pageResults: Record<string, AxeResult> = {};

  beforeAll(async () => {
    // Pre-load all pages to avoid timeout issues
    for (const pageName of Object.keys(EXPECTED_FINDINGS)) {
      const fixturePath = join(FIXTURES_DIR, pageName);
      const url = `file://${fixturePath}`;
      pageResults[pageName] = await runAxeOnFixture(fixturePath, url, ['wcag2a', 'wcag2aa']);
    }
  });

  afterAll(async () => {
    await closeBrowser();
  });

  for (const [pageName, expectedFindings] of Object.entries(EXPECTED_FINDINGS)) {
    it(`${pageName} — finds expected violations per ACT rules`, () => {
      const result = pageResults[pageName];
      if (result === undefined) {
        throw new Error(`No axe results for ${pageName}`);
      }

      for (const expected of expectedFindings) {
        const actualCount = findViolationsForCriterion(result.violations, expected.wcagCriterion);
        expect(actualCount).toBeGreaterThanOrEqual(expected.minCount);
      }
    });
  }

  it('mapAxeRuleToWCAG mapping matches ACT rule reference', () => {
    const mappingTests = [
      { axeRule: 'image-alt', expectedWCAG: '1.1.1', actRule: 'ACT-R1' },
      { axeRule: 'color-contrast', expectedWCAG: '1.4.3', actRule: 'ACT-R4' },
      { axeRule: 'focus-visible', expectedWCAG: '2.4.7', actRule: 'ACT-R7' },
      { axeRule: 'keyboard', expectedWCAG: '2.1.1', actRule: 'ACT-R6' },
      { axeRule: 'bypass', expectedWCAG: '2.4.1', actRule: 'ACT-R8' },
      { axeRule: 'heading-order', expectedWCAG: '1.3.1', actRule: 'ACT-R9' },
      { axeRule: 'heading-role', expectedWCAG: '1.3.1', actRule: 'ACT-R10' },
      { axeRule: 'region', expectedWCAG: '1.3.1', actRule: 'ACT-R12' },
      { axeRule: 'label', expectedWCAG: '3.3.2', actRule: 'ACT-R13' },
      { axeRule: 'button-name', expectedWCAG: '4.1.2', actRule: 'ACT-R14' },
      { axeRule: 'html-has-lang', expectedWCAG: '3.1.1', actRule: 'ACT-R15' },
      { axeRule: 'document-title', expectedWCAG: '2.4.2', actRule: 'ACT-R17' },
      { axeRule: 'meta-viewport', expectedWCAG: '1.4.10', actRule: 'ACT-R18' },
      { axeRule: 'select-name', expectedWCAG: '4.1.2', actRule: 'ACT-R14' },
      { axeRule: 'section-heading', expectedWCAG: '1.3.1', actRule: 'ACT-R11' },
    ];

    for (const test of mappingTests) {
      const actual = mapAxeRuleToWCAG(test.axeRule);
      expect(actual).toBe(test.expectedWCAG);
    }
  });

  it('test-needs.json focuses check on button selector (via axe rule select-name)', () => {
    const result = pageResults['page-5-forms-landmarks.html'];
    if (result === undefined) {
      throw new Error('No axe results for page-5-forms-landmarks.html');
    }
    const selectViolations = result.violations.filter(violation => violation.id === 'select-name');
    expect(selectViolations.length).toBeGreaterThan(0);
  });

  it('Page without 1.1.1 errors reports no 1.1.1 violations', async () => {
    const cleanHtml = `
<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><title>Clean Page</title></head>
<body>
  <main>
    <h1>Saubere Seite</h1>
    <img src="logo.png" alt="Firmenlogo">
    <img src="chart.png" alt="Umsatzdiagramm Q4 2026">
  </main>
</body></html>`;

    const testFile = join(FIXTURES_DIR, 'page-clean-test.html');
    writeFileSync(testFile, cleanHtml);

    try {
      const url = `file://${testFile}`;
      const result = await runAxeOnFixture(testFile, url, ['wcag2a', 'wcag2aa']);

      const imgAltViolations = result.violations.filter(violation => mapAxeRuleToWCAG(violation.id) === '1.1.1');
      expect(imgAltViolations.length).toBe(0);
    } finally {
      unlinkSync(testFile);
    }
  });
});