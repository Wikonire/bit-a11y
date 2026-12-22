/**
 * @bit-a11y/a11y-quality – eval-seeded.ts
 * Evaluates toolkit against seeded error pages (GOV.UK style)
 * Known errors injected, measures detection rate
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium, type Page } from 'playwright';
import type { AxeResults } from 'axe-core';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const SEEDED_DIR = join(PROJECT_ROOT, 'evals', 'seeded-pages');
const OUTPUT_DIR = join(PROJECT_ROOT, 'eval-results');

interface SeededPage {
  id: string;
  name: string;
  description: string;
  htmlFile: string;
  injectedErrors: InjectedError[];
}

interface InjectedError {
  id: string;
  wcagCriterion: string;
  axeRuleId?: string;
  selector: string;
  description: string;
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  category: string;
}

interface SeededEvalResult {
  pageId: string;
  pageName: string;
  totalInjected: number;
  detected: DetectedError[];
  missed: InjectedError[];
  falsePositives: AxeResults['violations'];
  detectionRate: number;
  timestamp: string;
}

interface DetectedError {
  injectedError: InjectedError;
  violation: AxeResults['violations'][0];
  matched: boolean;
}

async function loadSeededPages(): Promise<SeededPage[]> {
  if (!existsSync(SEEDED_DIR)) {
    console.warn(`Seeded pages directory not found: ${SEEDED_DIR}`);
    return [];
  }

  const pages: SeededPage[] = [];
  const files = readdirSync(SEEDED_DIR).filter(file => file.endsWith('.json'));

  for (const file of files) {
    try {
      const content = readFileSync(join(SEEDED_DIR, file), 'utf-8');
      const data = JSON.parse(content);
      pages.push(data as SeededPage);
    } catch (error) {
      console.warn(`Failed to parse ${file}:`, error);
    }
  }

  return pages;
}

async function runAxeOnHTMLFile(page: Page, htmlFilePath: string): Promise<AxeResults> {
  const html = readFileSync(htmlFilePath, 'utf-8');
  const dataUrl = 'data:text/html,' + encodeURIComponent(html);
  await page.goto(dataUrl, { waitUntil: 'networkidle' });

  // Inject axe-core script
  await page.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.8.4/axe.min.js' });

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

  // Map axe rule IDs to our categories
  const axeRuleToCategory: Record<string, string> = {
    'image-alt': 'missing-alt',
    'label': 'missing-label',
    'color-contrast': 'contrast',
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

      // Match by axe rule ID mapping to category
      const mappedCategory = axeRuleToCategory[violation.id];
      const ruleMatch = mappedCategory && mappedCategory === error.category;

      // Match by selector pattern (more flexible)
      const selectorMatch = violation.nodes.some(node =>
        node.target.some(selector => {
          const cleanSelector = error.selector.replace(/[[\]'"\s:]/g, '');
          return selector.includes(cleanSelector) || cleanSelector.includes(selector.replace(/[[\]'"\s:]/g, ''));
        })
      );

      // Match by WCAG criterion in violation tags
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

async function evaluateSeededPages(): Promise<SeededEvalResult[]> {
  const pages = await loadSeededPages();
  console.log(`Loaded ${pages.length} seeded pages`);

  const browser = await chromium.launch();
  const page = await browser.newPage();

  const results: SeededEvalResult[] = [];

  for (const seededPage of pages) {
    console.log(`Evaluating ${seededPage.name} (${seededPage.injectedErrors.length} injected errors)...`);

    const htmlFilePath = join(SEEDED_DIR, seededPage.htmlFile);
    if (!existsSync(htmlFilePath)) {
      console.warn(`  HTML file not found: ${htmlFilePath}`);
      continue;
    }

    const axeResults = await runAxeOnHTMLFile(page, htmlFilePath);
    const { detected, missed, falsePositives } = matchInjectedToViolations(seededPage.injectedErrors, axeResults.violations);

    const detectionRate = seededPage.injectedErrors.length > 0
      ? detected.length / seededPage.injectedErrors.length
      : 1;

    const result: SeededEvalResult = {
      pageId: seededPage.id,
      pageName: seededPage.name,
      totalInjected: seededPage.injectedErrors.length,
      detected,
      missed,
      falsePositives,
      detectionRate,
      timestamp: new Date().toISOString()
    };

    results.push(result);

    console.log(`  Detection rate: ${(detectionRate * 100).toFixed(1)}%`);
    console.log(`  Detected: ${detected.length}/${seededPage.injectedErrors.length}`);
    console.log(`  Missed: ${missed.length}`);
    console.log(`  False positives: ${falsePositives.length}`);

    if (missed.length > 0) {
      console.log('  Missed errors:');
      for (const injectedError of missed) {
        console.log(`    - ${injectedError.wcagCriterion} (${injectedError.category}) @ ${injectedError.selector}`);
      }
    }
  }

  await browser.close();
  return results;
}

function writeResults(results: SeededEvalResult[], outputDir: string): string {
  mkdirSync(outputDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filepath = join(outputDir, `seeded-eval-${timestamp}.json`);
  writeFileSync(filepath, JSON.stringify(results, null, 2), 'utf-8');
  return filepath;
}

// ============================================
// CLI
// ============================================

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/eval/eval-seeded.ts [options]

Options:
  --seeded-dir <dir>  Seeded pages directory (default: evals/seeded-pages/)
  --help, -h          Show this help
`);
    return;
  }

  console.log('Running Seeded Pages Evaluation (GOV.UK style)...\n');

  const results = await evaluateSeededPages();
  const filepath = writeResults(results, OUTPUT_DIR);

  // Overall summary
  const totalInjected = results.reduce((sum, evalResult) => sum + evalResult.totalInjected, 0);
  const totalDetected = results.reduce((sum, evalResult) => sum + evalResult.detected.length, 0);
  const totalMissed = results.reduce((sum, evalResult) => sum + evalResult.missed.length, 0);
  const totalFalsePositives = results.reduce((sum, evalResult) => sum + evalResult.falsePositives.length, 0);
  const overallDetectionRate = totalInjected > 0 ? totalDetected / totalInjected : 1;

  console.log(`\nSeeded Evaluation Summary:`);
  console.log(`   Pages evaluated: ${results.length}`);
  console.log(`   Total injected errors: ${totalInjected}`);
  console.log(`   Detected: ${totalDetected} (${(overallDetectionRate * 100).toFixed(1)}%)`);
  console.log(`   Missed: ${totalMissed}`);
  console.log(`   False positives: ${totalFalsePositives}`);
  console.log(`\nOkay: Results written to: ${filepath}`);

  // Per-category breakdown
  console.log('\nBy Category:');
  const categoryStats: Record<string, { injected: number; detected: number }> = {};

  for (const evalResult of results) {
    for (const detectedError of evalResult.detected) {
      const cat = detectedError.injectedError.category;
      if (!categoryStats[cat]) categoryStats[cat] = { injected: 0, detected: 0 };
      categoryStats[cat].detected++;
    }
    for (const injectedError of evalResult.missed) {
      const cat = injectedError.category;
      if (!categoryStats[cat]) categoryStats[cat] = { injected: 0, detected: 0 };
      categoryStats[cat].injected++;
    }
  }

  for (const [cat, stats] of Object.entries(categoryStats)) {
    const rate = stats.injected > 0 ? (stats.detected / stats.injected * 100).toFixed(1) : 'N/A';
    console.log(`   ${cat}: ${stats.detected}/${stats.injected} (${rate}%)`);
  }
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}