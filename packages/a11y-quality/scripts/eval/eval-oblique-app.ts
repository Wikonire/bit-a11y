/**
 * @bit-a11y/a11y-quality – eval-oblique-app.ts
 * Evaluates the Oblique test app (default: http://localhost:4200/a11y-test)
 * Override the target with: --url <url>
 */

import { chromium, type Page } from 'playwright';
import type { AxeResults } from 'axe-core';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const OUTPUT_DIR = join(PROJECT_ROOT, 'eval-results');

interface InjectedError {
  id: string;
  wcagCriterion: string;
  category: string;
  selector: string;
  axeRuleId?: string;
  description: string;
}

interface DetectedError {
  injectedError: InjectedError;
  violation: AxeResults['violations'][0];
  matched: boolean;
}

const INJECTED_ERRORS: InjectedError[] = [
  { id: 'missing-alt', wcagCriterion: '1.1.1', category: 'missing-alt', selector: 'img[src*="logo"]', axeRuleId: 'image-alt', description: 'Missing alt on informative image' },
  { id: 'missing-label-email', wcagCriterion: '1.3.1', category: 'missing-label', selector: 'input[name="email"]', axeRuleId: 'label', description: 'Email input missing label' },
  { id: 'color-contrast-btn', wcagCriterion: '1.4.3', category: 'contrast', selector: 'button[style*="color: #666"]', axeRuleId: 'color-contrast', description: 'Low contrast button text' },
  { id: 'table-structure', wcagCriterion: '1.3.1', category: 'table-structure', selector: 'table[mat-table]', axeRuleId: 'table-caption', description: 'Table missing caption' },
  { id: 'form-structure', wcagCriterion: '1.3.1', category: 'form-structure', selector: 'input[name="taxYear"]', axeRuleId: 'fieldset', description: 'Radio group missing fieldset/legend' },
  { id: 'missing-accessible-name', wcagCriterion: '4.1.2', category: 'missing-accessible-name', selector: 'button[mat-icon-button]:not([aria-label])', axeRuleId: 'button-name', description: 'Icon button without accessible name' },
  { id: 'missing-captions', wcagCriterion: '1.2.2', category: 'missing-captions', selector: 'video', axeRuleId: 'video-caption', description: 'Video without captions' },
  { id: 'non-descriptive-heading', wcagCriterion: '2.4.6', category: 'non-descriptive-heading', selector: 'mat-card-title', axeRuleId: 'heading-order', description: 'Non-descriptive heading "Section"' },
  { id: 'ambiguous-link-text', wcagCriterion: '2.4.4', category: 'ambiguous-link-text', selector: 'a[mat-button]', axeRuleId: 'link-name', description: 'Ambiguous link text "Read more"' },
  // Skip link is PRESENT in the test app - not an injected error
];

async function runAxeOnPage(page: Page): Promise<AxeResults> {
  // Inject axe-core script
  await page.addScriptTag({
    content: readFileSync(join(__dirname, '..', '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf-8')
  });

  // Run axe directly in the page context
  const results = await page.evaluate(() => {
    // @ts-expect-error - axe is injected globally
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa', 'wcag2aaa', 'best-practice'] } });
  });

  return results as AxeResults;
}

function matchInjectedToViolations(
  injected: InjectedError[],
  violations: AxeResults['violations']
): { detected: DetectedError[]; missed: InjectedError[]; falsePositives: AxeResults['violations'] } {
  const detected: DetectedError[] = [];
  const matchedViolations = new Set<string>();
  const missed: InjectedError[] = [];

  const axeRuleToCategory: Record<string, string> = {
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

  for (const error of injected) {
    let matched = false;

    for (const violation of violations) {
      const violationId = `${violation.id}-${violation.nodes[0]?.target.join(',')}`;

      const mappedCategory = axeRuleToCategory[violation.id];
      const ruleMatch = mappedCategory && mappedCategory === error.category;

      const selectorMatch = violation.nodes.some(node =>
        node.target.some(selector => {
          const cleanSelector = error.selector.replace(/[[\]'":]/g, '');
          return selector.includes(cleanSelector) || cleanSelector.includes(selector.replace(/[[\]'":]/g, ''));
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

async function main() {
  const args = process.argv.slice(2);
  const urlFlagIndex = args.indexOf('--url');
  const targetUrl = urlFlagIndex !== -1 && args[urlFlagIndex + 1]
    ? args[urlFlagIndex + 1]
    : 'http://localhost:4200/a11y-test';

  console.log('Running Oblique App Evaluation...');
  console.log(`Target: ${targetUrl}\n`);

  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Navigate to the a11y-test route
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    // Wait for Angular to bootstrap and render the component
    await page.waitForSelector('app-a11y-test', { timeout: 30000 });
    await page.waitForTimeout(3000); // Additional wait for rendering

    const results = await runAxeOnPage(page);

    console.log(`Violations found: ${results.violations.length}`);
    for (const violation of results.violations) {
      console.log(`  ${violation.id} | ${violation.description} | target: ${violation.nodes[0]?.target} | tags: ${violation.tags.join(', ')}`);
    }

    const { detected, missed, falsePositives } = matchInjectedToViolations(INJECTED_ERRORS, results.violations);

    console.log(`\nDetection Results:`);
    console.log(`  Injected errors: ${INJECTED_ERRORS.length}`);
    console.log(`  Detected: ${detected.length}`);
    console.log(`  Missed: ${missed.length}`);
    console.log(`  False positives: ${falsePositives.length}`);
    console.log(`  Detection rate: ${((detected.length / INJECTED_ERRORS.length) * 100).toFixed(1)}%`);

    if (detected.length > 0) {
      console.log(`\nDetected:`);
      for (const detectedError of detected) {
        console.log(`  ✓ ${detectedError.injectedError.category} (${detectedError.injectedError.wcagCriterion}) - ${detectedError.violation.id}`);
      }
    }

    if (missed.length > 0) {
      console.log(`\nMissed:`);
      for (const injectedError of missed) {
        console.log(`  ✗ ${injectedError.category} (${injectedError.wcagCriterion}) - ${injectedError.description} @ ${injectedError.selector}`);
      }
    }

    if (falsePositives.length > 0) {
      console.log(`\nFalse positives:`);
      for (const fp of falsePositives) {
        console.log(`  ! ${fp.id} | ${fp.description} @ ${fp.nodes[0]?.target}`);
      }
    }

    // Write results
    mkdirSync(OUTPUT_DIR, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filepath = join(OUTPUT_DIR, `oblique-app-eval-${timestamp}.json`);
    writeFileSync(filepath, JSON.stringify({
      timestamp: new Date().toISOString(),
      url: targetUrl,
      totalInjected: INJECTED_ERRORS.length,
      detected: detected.length,
      missed: missed.length,
      falsePositives: falsePositives.length,
      detectionRate: detected.length / INJECTED_ERRORS.length,
      violations: results.violations.map(violation => ({
        id: violation.id,
        description: violation.description,
        tags: violation.tags,
        target: violation.nodes[0]?.target
      })),
      detected: detected.map(detectedError => ({
        category: detectedError.injectedError.category,
        wcagCriterion: detectedError.injectedError.wcagCriterion,
        axeRule: detectedError.violation.id
      })),
      missed: missed.map(injectedError => ({
        category: injectedError.category,
        wcagCriterion: injectedError.wcagCriterion,
        selector: injectedError.selector,
        description: injectedError.description
      })),
      falsePositives: falsePositives.map(fp => ({
        id: fp.id,
        description: fp.description,
        target: fp.nodes[0]?.target
      }))
    }, null, 2), 'utf-8');

    console.log(`\nResults written to: ${filepath}`);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

main().catch(console.error);