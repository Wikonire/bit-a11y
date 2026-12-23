/**
 * @bit-a11y/a11y-quality – eval-act.ts
 * Evaluates the toolkit against the official W3C ACT Rules test cases
 * Measures precision, recall, F1 per rule and fails below a minimum accuracy
 */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from 'playwright';
import axe from 'axe-core';
import type { AxeResults } from 'axe-core';
import type { EvalResult, EvalDetail, EARLOutcome } from '../../src/types.js';
import { runAxeOnHtmlContent, writeEvalResults } from './eval-utils.js';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(SCRIPT_DIR, '..', '..', '..', '..');
const PACKAGE_ROOT = join(SCRIPT_DIR, '..', '..');
const ACT_DIR = join(PROJECT_ROOT, 'evals', 'act-cases');
const ACT_SNAPSHOT = join(ACT_DIR, 'w3c-act-testcases.json');
const OUTPUT_DIR = join(PACKAGE_ROOT, 'eval-results');
const DEFAULT_MIN_ACCURACY = 0.7;

export interface ACTTestCase {
  ruleId: string;
  ruleName: string;
  testcaseId: string;
  testcaseTitle: string;
  html: string;
  expected: 'passed' | 'failed' | 'inapplicable';
  url: string;
  axeRuleIds: string[];
}

export interface ACTSnapshot {
  source: string;
  commit: string;
  license: string;
  retrievedAt: string;
  testcases: ACTTestCase[];
}

export interface ACTRuleSuite {
  ruleId: string;
  ruleName: string;
  testCases: ACTTestCase[];
}

export function loadACTCases(snapshotPath: string = ACT_SNAPSHOT): ACTRuleSuite[] {
  if (!existsSync(snapshotPath)) {
    throw new Error(`ACT test case snapshot not found: ${snapshotPath}`);
  }

  const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf-8')) as ACTSnapshot;
  if (!Array.isArray(snapshot.testcases) || snapshot.testcases.length === 0) {
    throw new Error(`ACT test case snapshot is empty: ${snapshotPath}`);
  }

  const suitesMap = new Map<string, ACTRuleSuite>();
  for (const testCase of snapshot.testcases) {
    let suite = suitesMap.get(testCase.ruleId);
    if (!suite) {
      suite = {
        ruleId: testCase.ruleId,
        ruleName: testCase.ruleName,
        testCases: [],
      };
      suitesMap.set(testCase.ruleId, suite);
    }
    suite.testCases.push(testCase);
  }

  return Array.from(suitesMap.values());
}

export function mapAxeResultToOutcome(axeResults: AxeResults, axeRuleIds: string[]): EARLOutcome {
  const ruleIdSet = new Set(axeRuleIds);
  const hasRule = (result: { id: string }): boolean => ruleIdSet.has(result.id);

  if (axeResults.violations.some(hasRule)) {
    return 'failed';
  }
  if (axeResults.passes.some(hasRule)) {
    return 'passed';
  }
  if (axeResults.incomplete.some(hasRule)) {
    return 'cantTell';
  }
  if (axeResults.inapplicable.some(hasRule)) {
    return 'inapplicable';
  }
  return 'cantTell';
}

function buildAxeActMapping(): Map<string, string[]> {
  const mapping = new Map<string, string[]>();
  for (const rule of axe.getRules()) {
    for (const actId of rule.actIds ?? []) {
      const existing = mapping.get(actId) ?? [];
      existing.push(rule.ruleId);
      mapping.set(actId, existing);
    }
  }
  return mapping;
}

export function evaluateRule(ruleSuite: ACTRuleSuite, toolResults: Map<string, EARLOutcome>): EvalResult {
  const details: EvalDetail[] = [];
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;

  for (const testCase of ruleSuite.testCases) {
    const actual = toolResults.get(testCase.testcaseId) || 'cantTell';
    const expected = testCase.expected;
    // W3C ACT data treats passed and inapplicable as the same
    // "further testing needed" bucket; both count as matching non-failed expectations.
    const nonFailure = (outcome: string): boolean => outcome === 'passed' || outcome === 'inapplicable';
    const correct = expected === 'failed'
      ? actual === 'failed'
      : actual === expected || (nonFailure(expected) && nonFailure(actual));

    if (expected === 'failed' && actual === 'failed') truePositives++;
    else if (expected === 'failed' && actual !== 'failed') falseNegatives++;
    else if (expected !== 'failed' && actual === 'failed') falsePositives++;

    details.push({
      ruleId: testCase.ruleId,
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
    passed: details.every(detail => detail.correct),
    metrics: { precision, recall, f1, falsePositives, falseNegatives },
    details
  };
}

async function runAxeOnHTML(page: Page, html: string, axeRuleIds: string[]): Promise<AxeResults> {
  const rules = Object.fromEntries(axeRuleIds.map(ruleId => [ruleId, { enabled: true }]));
  return runAxeOnHtmlContent(page, html, { type: 'rule', values: axeRuleIds, rules });
}

export async function runACTEvaluation(snapshotPath: string = ACT_SNAPSHOT): Promise<EvalResult[]> {
  const suites = loadACTCases(snapshotPath);
  const axeActMapping = buildAxeActMapping();
  console.log(`Loaded ${suites.length} official W3C ACT rule suites (${suites.reduce((sum, suite) => sum + suite.testCases.length, 0)} test cases)`);

  const browser = await chromium.launch();
  const page = await browser.newPage();

  const results: EvalResult[] = [];

  try {
    for (const suite of suites) {
      console.log(`Evaluating ${suite.ruleId} ${suite.ruleName} (${suite.testCases.length} test cases)...`);

      const toolResults = new Map<string, EARLOutcome>();

      for (const testCase of suite.testCases) {
        const axeRuleIds = axeActMapping.get(suite.ruleId) ?? testCase.axeRuleIds;
        try {
          const axeResults = await runAxeOnHTML(page, testCase.html, axeRuleIds);
          const outcome = mapAxeResultToOutcome(axeResults, axeRuleIds);
          toolResults.set(testCase.testcaseId, outcome);
        } catch (error) {
          console.warn(`  Error testing ${testCase.testcaseId}:`, error);
          toolResults.set(testCase.testcaseId, 'cantTell');
        }
      }

      const result = evaluateRule(suite, toolResults);
      results.push(result);

      console.log(`  Precision: ${(result.metrics.precision * 100).toFixed(1)}%`);
      console.log(`  Recall:    ${(result.metrics.recall * 100).toFixed(1)}%`);
      console.log(`  F1:        ${(result.metrics.f1 * 100).toFixed(1)}%`);
    }
  } finally {
    await browser.close();
  }

  return results;
}

function writeResults(results: EvalResult[], outputDir: string = OUTPUT_DIR): string {
  return writeEvalResults(outputDir, 'act-eval', results);
}

function computeAccuracy(results: EvalResult[]): number {
  const details = results.flatMap(result => result.details);
  if (details.length === 0) return 0;
  return details.filter(detail => detail.correct).length / details.length;
}

// ============================================
// CLI
// ============================================

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let snapshotPath = ACT_SNAPSHOT;
  let minAccuracy = DEFAULT_MIN_ACCURACY;

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/eval/eval-act.ts [options]

Options:
  --cases <file>       Official ACT test cases snapshot (default: evals/act-cases/w3c-act-testcases.json)
  --min-accuracy <n>   Minimum overall accuracy between 0 and 1 (default: ${DEFAULT_MIN_ACCURACY})
  --help, -h           Show this help
`);
    return;
  }

  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    if (args[argIndex] === '--cases') {
      const value = args[++argIndex];
      if (!value) throw new Error('--cases requires a file path');
      snapshotPath = resolve(value);
    } else if (args[argIndex] === '--min-accuracy') {
      const value = args[++argIndex];
      if (!value) throw new Error('--min-accuracy requires a number');
      minAccuracy = Number(value);
      if (Number.isNaN(minAccuracy) || minAccuracy < 0 || minAccuracy > 1) {
        throw new Error('--min-accuracy must be a number between 0 and 1');
      }
    }
  }

  console.log('Running ACT rules evaluation...\n');

  const results = await runACTEvaluation(snapshotPath);
  const filepath = writeResults(results);

  const totalRules = results.length;
  const passedRules = results.filter(evalResult => evalResult.passed).length;
  const accuracy = computeAccuracy(results);
  const avgPrecision = results.reduce((sum, evalResult) => sum + evalResult.metrics.precision, 0) / (results.length || 1);
  const avgRecall = results.reduce((sum, evalResult) => sum + evalResult.metrics.recall, 0) / (results.length || 1);
  const avgF1 = results.reduce((sum, evalResult) => sum + evalResult.metrics.f1, 0) / (results.length || 1);

  console.log(`\nACT Evaluation Summary:`);
  console.log(`   Rules evaluated: ${totalRules}`);
  console.log(`   Perfect rules: ${passedRules}/${totalRules}`);
  console.log(`   Accuracy: ${(accuracy * 100).toFixed(1)}%`);
  console.log(`   Avg Precision: ${(avgPrecision * 100).toFixed(1)}%`);
  console.log(`   Avg Recall:    ${(avgRecall * 100).toFixed(1)}%`);
  console.log(`   Avg F1:        ${(avgF1 * 100).toFixed(1)}%`);
  console.log(`\nOkay: Results written to: ${filepath}`);

  if (accuracy < minAccuracy) {
    throw new Error(`ACT evaluation accuracy ${(accuracy * 100).toFixed(1)}% is below minimum ${(minAccuracy * 100).toFixed(1)}%`);
  }
}

// Only run main when executed directly (not imported)
if (process.argv[1]?.endsWith('/eval-act.ts') === true) {
  main().catch(error => {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
