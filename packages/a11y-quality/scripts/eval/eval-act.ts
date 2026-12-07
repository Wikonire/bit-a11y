/**
 * @bit-a11y/a11y-quality – eval-act.ts
 * Evaluates toolkit against W3C ACT Rules test cases
 * Measures precision, recall, F1 per rule
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium, type Browser, type Page } from 'playwright';
import type { AxeResults } from 'axe-core';
import { EvalResult, EvalDetail, EARLReport, EARLAssertion, EARLOutcome } from '../../src/types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const ACT_DIR = join(PROJECT_ROOT, 'evals', 'act-cases');
const OUTPUT_DIR = join(PROJECT_ROOT, 'eval-results');

interface ACTTestCase {
  ruleId: string;
  testCaseId: string;
  html: string;
  expected: 'passed' | 'failed' | 'inapplicable';
  description: string;
  wcagCriterion: string;
}

interface ACTRuleSuite {
  ruleId: string;
  wcagCriterion: string;
  testCases: ACTTestCase[];
}

function loadACTCases(): ACTRuleSuite[] {
  if (!existsSync(ACT_DIR)) {
    console.warn(`ACT directory not found: ${ACT_DIR}`);
    return [];
  }

  const suitesMap = new Map<string, ACTRuleSuite>();

  function scanDir(dir: string): void {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(fullPath);
      } else if (entry.name.endsWith('.json')) {
        try {
          const content = readFileSync(fullPath, 'utf-8');
          const data = JSON.parse(content);
          if (data.ruleId && data.testCaseId && data.html) {
            const key = data.ruleId;
            if (!suitesMap.has(key)) {
              suitesMap.set(key, {
                ruleId: data.ruleId,
                wcagCriterion: data.wcagCriterion,
                testCases: []
              });
            }
            suitesMap.get(key)!.testCases.push(data as ACTTestCase);
          }
        } catch (e) {
          console.warn(`Failed to parse ${fullPath}:`, e);
        }
      }
    }
  }

  scanDir(ACT_DIR);
  return Array.from(suitesMap.values());
}

async function runAxeOnHTML(page: Page, html: string): Promise<AxeResults> {
  const dataUrl = 'data:text/html,' + encodeURIComponent(html);
  await page.goto(dataUrl, { waitUntil: 'networkidle' });

  // Inject axe-core script
  await page.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.8.4/axe.min.js' });

  // Run axe directly in the page context
  const results = await page.evaluate(() => {
    // @ts-ignore - axe is injected globally
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa', 'wcag2aaa', 'best-practice'] } });
  });

  return results as AxeResults;
}

function mapAxeResultToOutcome(axeResults: AxeResults, expectedRule: string): EARLOutcome {
  // Map axe violations to ACT outcomes
  // This is a simplified mapping - real implementation would need rule-specific logic
  if (axeResults.violations.length === 0) {
    return 'passed';
  }

  // Check if any violation matches the expected rule
  const hasMatchingViolation = axeResults.violations.some(v =>
    v.id === expectedRule ||
    v.tags.some(t => t === expectedRule.replace(/[^a-z]/g, '')) ||
    v.description.toLowerCase().includes(expectedRule.toLowerCase())
  );

  return hasMatchingViolation ? 'failed' : 'passed';
}

function evaluateRule(ruleSuite: ACTRuleSuite, toolResults: Map<string, EARLOutcome>): EvalResult {
  const details: EvalDetail[] = [];
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  let trueNegatives = 0;

  for (const tc of ruleSuite.testCases) {
    const actual = toolResults.get(tc.testCaseId) || 'cantTell';
    const expected = tc.expected;

    const correct = actual === expected ||
      (expected === 'inapplicable' && actual === 'cantTell') ||
      (expected === 'passed' && actual === 'passed') ||
      (expected === 'failed' && actual === 'failed');

    if (expected === 'passed' && actual === 'passed') truePositives++;
    else if (expected === 'failed' && actual === 'failed') trueNegatives++;
    else if (expected === 'passed' && actual === 'failed') falseNegatives++;
    else if (expected === 'failed' && actual === 'passed') falsePositives++;
    else if (expected === 'inapplicable' && actual === 'cantTell') trueNegatives++;
    else if (expected === 'inapplicable' && actual !== 'cantTell') falsePositives++;

    details.push({
      ruleId: tc.ruleId,
      expected,
      actual,
      correct
    });
  }

  const precision = truePositives / (truePositives + falsePositives) || 0;
  const recall = truePositives / (truePositives + falseNegatives) || 0;
  const f1 = precision + recall > 0 ? 2 * precision * recall / (precision + recall) : 0;

  return {
    scenarioId: ruleSuite.ruleId,
    model: 'toolkit',
    skill: 'writing-a11y-tests',
    timestamp: new Date().toISOString(),
    passed: falsePositives === 0 && falseNegatives === 0,
    metrics: { precision, recall, f1, falsePositives, falseNegatives },
    details
  };
}

async function runACTEvaluation(): Promise<EvalResult[]> {
  const suites = loadACTCases();
  console.log(`Loaded ${suites.length} ACT rule suites`);

  const browser = await chromium.launch();
  const page = await browser.newPage();

  const results: EvalResult[] = [];

  for (const suite of suites) {
    console.log(`Evaluating ${suite.ruleId} (${suite.testCases.length} test cases)...`);

    const toolResults = new Map<string, EARLOutcome>();

    for (const tc of suite.testCases) {
      try {
        const axeResults = await runAxeOnHTML(page, tc.html);
        const outcome = mapAxeResultToOutcome(axeResults, suite.ruleId);
        toolResults.set(tc.testCaseId, outcome);
      } catch (e) {
        console.warn(`  Error testing ${tc.testCaseId}:`, e);
        toolResults.set(tc.testCaseId, 'cantTell');
      }
    }

    const result = evaluateRule(suite, toolResults);
    results.push(result);

    console.log(`  Precision: ${(result.metrics.precision * 100).toFixed(1)}%`);
    console.log(`  Recall:    ${(result.metrics.recall * 100).toFixed(1)}%`);
    console.log(`  F1:        ${(result.metrics.f1 * 100).toFixed(1)}%`);
  }

  await browser.close();
  return results;
}

function writeResults(results: EvalResult[], outputDir: string = OUTPUT_DIR): string {
  mkdirSync(outputDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filepath = join(outputDir, `act-eval-${timestamp}.json`);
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
  tsx scripts/eval/eval-act.ts [options]

Options:
  --act-dir <dir>     ACT test cases directory (default: evals/act-cases/)
  --output-dir <dir>  Output directory (default: eval-results/)
  --help, -h          Show this help
`);
    return;
  }

  console.log('Running ACT rules evaluation...\n');

  const results = await runACTEvaluation();
  const filepath = writeResults(results);

  // Summary
  const totalRules = results.length;
  const passedRules = results.filter(r => r.passed).length;
  const avgPrecision = results.reduce((sum, r) => sum + r.metrics.precision, 0) / (results.length || 1);
  const avgRecall = results.reduce((sum, r) => sum + r.metrics.recall, 0) / (results.length || 1);
  const avgF1 = results.reduce((sum, r) => sum + r.metrics.f1, 0) / (results.length || 1);

  console.log(`\nACT Evaluation Summary:`);
  console.log(`   Rules evaluated: ${totalRules}`);
  console.log(`   Perfect rules: ${passedRules}/${totalRules}`);
  console.log(`   Avg Precision: ${(avgPrecision * 100).toFixed(1)}%`);
  console.log(`   Avg Recall:    ${(avgRecall * 100).toFixed(1)}%`);
  console.log(`   Avg F1:        ${(avgF1 * 100).toFixed(1)}%`);
  console.log(`\nOkay: Results written to: ${filepath}`);
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}