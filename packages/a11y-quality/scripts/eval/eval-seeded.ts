/**
 * @bit-a11y/a11y-quality – eval-seeded.ts
 * Evaluates toolkit against seeded error pages (GOV.UK style)
 * Known errors injected, measures detection rate
 */

import { readFileSync, existsSync, readdirSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { chromium, type Page } from 'playwright';
import type { AxeResults } from 'axe-core';
import { matchInjectedToViolations, runAxeOnHtmlContent, writeEvalResults, type DetectedError, type InjectedError } from './eval-utils.js';

const __dirname = dirname(resolve(process.argv[1] ?? process.cwd()));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const PACKAGE_ROOT = join(__dirname, '..', '..');
const SEEDED_DIR = join(PROJECT_ROOT, 'evals', 'seeded-pages');
const OUTPUT_DIR = join(PACKAGE_ROOT, 'eval-results');

interface SeededPage {
  id: string;
  name: string;
  description: string;
  htmlFile: string;
  injectedErrors: InjectedError[];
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

function loadSeededPages(): SeededPage[] {
  if (!existsSync(SEEDED_DIR)) {
    console.warn(`Seeded pages directory not found: ${SEEDED_DIR}`);
    return [];
  }

  const pages: SeededPage[] = [];
  const files = readdirSync(SEEDED_DIR).filter(file => file.endsWith('.json'));

  for (const file of files) {
    try {
      const content = readFileSync(join(SEEDED_DIR, file), 'utf-8');
      const data = JSON.parse(content) as SeededPage;
      pages.push(data);
    } catch (error) {
      console.warn(`Failed to parse ${file}:`, error);
    }
  }

  return pages;
}

async function runAxeOnHTMLFile(page: Page, htmlFilePath: string): Promise<AxeResults> {
  return runAxeOnHtmlContent(page, readFileSync(htmlFilePath, 'utf-8'));
}

async function evaluateSeededPages(): Promise<SeededEvalResult[]> {
  const pages = loadSeededPages();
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
  return writeEvalResults(outputDir, 'seeded-eval', results);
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
if (process.argv[1]?.endsWith('/eval-seeded.ts') === true) {
  main().catch(console.error);
}