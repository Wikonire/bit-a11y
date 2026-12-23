#!/usr/bin/env node
/**
 * status-report.ts — package A2
 * Generates STATUS.md from vitest JSON output with requirement-ID mapping.
 * Usage: npx tsx scripts/ci/status-report.ts [--output STATUS.md]
 */

import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface VitestResult {
  numTotalTestSuites: number;
  numPassedTestSuites: number;
  numFailedTestSuites: number;
  numTotalTests: number;
  numPassedTests: number;
  numFailedTests: number;
  testResults: TestSuiteResult[];
}

interface TestSuiteResult {
  name: string;
  status: 'passed' | 'failed';
  assertionResults: AssertionResult[];
}

interface AssertionResult {
  fullName: string;
  title: string;
  status: 'passed' | 'failed' | 'pending' | 'todo';
  duration: number;
  failureMessages: string[];
  ancestorTitles: string[];
}

// Requirement IDs aus SKILL_CAPABILITY_CARDS.md
const REQUIREMENT_MAP: Record<string, string> = {
  // Skill 1: writing-a11y-tests (B1, B5)
  'B1': 'writing-a11y-tests → B1 analyzing-components',
  'B5-01': 'writing-a11y-tests → B5-01 generates tests for criteria',
  'B5-02': 'writing-a11y-tests → B5-02 without test-needs.json uses wcagCriteria',
  'B5-03': 'writing-a11y-tests → B5-03 generated tests valid syntax',
  'B5-04': 'writing-a11y-tests → B5-04 invalid input throws error',

  // Skill 2: checking-screen-reader-support (B4)
  'B4': 'checking-screen-reader-support → B4 screenreader-regression',

  // Skill 3: writing-manual-sr-scripts (B7)
  'B7': 'writing-manual-sr-scripts → B7 generating-manual-sr-scripts',

  // Skill 4: recording-a11y-results (B8, B9)
  'B8': 'recording-a11y-results → B8 comparing-runs',
  'B9': 'recording-a11y-results → B9 showing-coverage',

  // Skill 5: explaining-a11y-results (B10)
  'B10': 'explaining-a11y-results → B10 explaining-reporting',

  // Skill 6: validating-a11y-output (Q-01..Q-07)
  'Q-01': 'validating-a11y-output → Q-01 WCAG criterion metadata',
  'Q-02': 'validating-a11y-output → Q-02 Legal statement citation',
  'Q-03': 'validating-a11y-output → Q-03 Automated not found ≠ conformant',
  'Q-04': 'validating-a11y-output → Q-04 Missing input aborts with file+field',
  'Q-05': 'validating-a11y-output → Q-05 CLI output accessible',
  'Q-06': 'validating-a11y-output → Q-06 Accessibility statement always generated',
  'Q-07': 'validating-a11y-output → Q-07 Unverified claims marked as assumption',

  // Skill 7: advising-a11y-obligations (B11)
  'B11': 'advising-a11y-obligations → B11 advising-obligations',

  // Skill 8: auditing-accessibility (B3, B13)
  'B3': 'auditing-accessibility → B3 automated-testing',
  'B13': 'auditing-accessibility → B13 merging-story-component',

  // Skill 9: fetching-wcag-source (Q-01, Q-02 cross-cutting)
  'Q-01-01': 'fetching-wcag-source → Q-01-01 fetchCriterion returns SC with level',
  'Q-01-02': 'fetching-wcag-source → Q-01-02 verify toolkit criteria matches W3C',
  'Q-01-03': 'fetching-wcag-source → Q-01-03 4.1.1 removedIn 2.2',
  'Q-01-04': 'fetching-wcag-source → Q-01-04 2.4.12/2.4.13 are AAA',
  'Q-01-05': 'fetching-wcag-source → Q-01-05 3.3.7/3.3.8 in wcag22-aa',
  'Q-02-01': 'fetching-wcag-source → Q-02-01 fetchAllCriteriaTool returns 55 criteria',
  'Q-02-02': 'fetching-wcag-source → Q-02-02 fetchUnderstandingTool returns sections',
  'Q-02-03': 'fetching-wcag-source → Q-02-03 checkUpdatesTool returns hasUpdates',
  'Q-02-04': 'fetching-wcag-source → Q-02-04 getCacheStatusTool returns metrics',
  'Q-02-05': 'fetching-wcag-source → Q-02-05 unknown criterion throws error',

  // Skill 10: accessible-cli-output (Q-05)
  'Q-05-01': 'accessible-cli-output → Q-05-01 formatFinding screenreader text',
  'Q-05-02': 'accessible-cli-output → Q-05-02 formatProgress flat text',
  'Q-05-03': 'accessible-cli-output → Q-05-03 validateOutput detects violations',
  'Q-05-04': 'accessible-cli-output → Q-05-04 detect-tty/env-color-prefs',
  'Q-05-05': 'accessible-cli-output → Q-05-05 negative fixture produces violations',
  'Q-05-06': 'accessible-cli-output → Q-05-06 empty file handled gracefully',

  // Skill 11: accessible-story-writer (B2)
  'B2-01': 'accessible-story-writer → B2-01 review missing ACs all 4 tiers',
  'B2-02': 'accessible-story-writer → B2-02 fix weak AC makes testable',
  'B2-03': 'accessible-story-writer → B2-03 ACs for all 4 tiers → validate passes',
  'B2-04': 'accessible-story-writer → B2-04 output validation 0 violations',
  'B2-05': 'accessible-story-writer → B2-05 invalid input throws error',
};

// Map test names to requirement IDs
function mapTestToRequirement(testName: string, ancestorTitles: string[]): string | null {
  const fullContext = [...ancestorTitles, testName].join(' ').toLowerCase();

  // Direct requirement ID matches (e.g., "B5-01:", "Q-05-01:")
  const reqIdMatch = fullContext.match(/\b([BQ]-\d+(?:-\d+)?)\b/);
  if (reqIdMatch?.[1]) {
    const reqId = reqIdMatch[1].toUpperCase();
    if (REQUIREMENT_MAP[reqId]) return reqId;
  }

  // Skill-based mapping from suite name or ancestor titles
  const suiteName = ancestorTitles[ancestorTitles.length - 1] || '';

  if (suiteName.includes('accessible-cli-output') || fullContext.includes('accessible-cli-output')) {
    if (fullContext.includes('formatfinding')) return 'Q-05-01';
    if (fullContext.includes('formatprogress')) return 'Q-05-02';
    if (fullContext.includes('formatsummary')) return 'Q-05-02';
    if (fullContext.includes('validateoutput') && fullContext.includes('violation')) return 'Q-05-03';
    if (fullContext.includes('validateoutput') && fullContext.includes('clean')) return 'Q-05-02';
    if (fullContext.includes('generatejsonreport')) return 'Q-05-01';
    if (fullContext.includes('getoutputschemalist')) return 'Q-05-04';
    if (fullContext.includes('q-05-01')) return 'Q-05-01';
    if (fullContext.includes('q-05-02')) return 'Q-05-02';
    if (fullContext.includes('q-05-03')) return 'Q-05-03';
    if (fullContext.includes('q-05-04')) return 'Q-05-04';
    if (fullContext.includes('q-05-05')) return 'Q-05-05';
    if (fullContext.includes('q-05-06')) return 'Q-05-06';
    return 'Q-05';
  }

  if (suiteName.includes('accessible-story-writer') || fullContext.includes('accessible-story-writer')) {
    if (fullContext.includes('b2-01') || fullContext.includes('review missing')) return 'B2-01';
    if (fullContext.includes('b2-02') || fullContext.includes('weak ac')) return 'B2-02';
    if (fullContext.includes('b2-03') || fullContext.includes('all 4 tiers')) return 'B2-03';
    if (fullContext.includes('b2-04') || fullContext.includes('output validation')) return 'B2-04';
    if (fullContext.includes('b2-05') || fullContext.includes('empty story')) return 'B2-05';
    if (fullContext.includes('extendstory')) return 'B2-01';
    if (fullContext.includes('fixstory')) return 'B2-02';
    if (fullContext.includes('reviewstory')) return 'B2-01';
    if (fullContext.includes('validatestory')) return 'B2-03';
    return 'B2';
  }

  if (suiteName.includes('advising-a11y-obligations') || fullContext.includes('advising-a11y-obligations')) {
    return 'B11';
  }

  if (suiteName.includes('fetching-wcag-source') || fullContext.includes('fetching-wcag-source')) {
    if (fullContext.includes('q-01-01') || fullContext.includes('fetchcriterion') && fullContext.includes('level')) return 'Q-01-01';
    if (fullContext.includes('q-01-02') || fullContext.includes('verify toolkit') || fullContext.includes('wcag-criteria.ts')) return 'Q-01-02';
    if (fullContext.includes('q-01-03') || fullContext.includes('4.1.1') && fullContext.includes('removed')) return 'Q-01-03';
    if (fullContext.includes('q-01-04') || fullContext.includes('2.4.12') || fullContext.includes('2.4.13')) return 'Q-01-04';
    if (fullContext.includes('q-01-05') || fullContext.includes('3.3.7') || fullContext.includes('3.3.8')) return 'Q-01-05';
    if (fullContext.includes('q-02-01') || fullContext.includes('fetchallcriteriatool') && fullContext.includes('55')) return 'Q-02-01';
    if (fullContext.includes('q-02-02') || fullContext.includes('fetchunderstandingtool')) return 'Q-02-02';
    if (fullContext.includes('q-02-03') || fullContext.includes('checkupdatestool')) return 'Q-02-03';
    if (fullContext.includes('q-02-04') || fullContext.includes('getcachestatustool')) return 'Q-02-04';
    if (fullContext.includes('q-02-05') || fullContext.includes('9.9.9') || fullContext.includes('unknown criterion')) return 'Q-02-05';
    if (fullContext.includes('soll-level-a') || fullContext.includes('1.1.1') && fullContext.includes('level="a"')) return 'Q-01-01';
    if (fullContext.includes('soll-level-aa') || fullContext.includes('1.4.3') && fullContext.includes('level="aa"')) return 'Q-01-01';
    if (fullContext.includes('soll-level-aaa') || fullContext.includes('2.3.2') && fullContext.includes('level="aaa"')) return 'Q-01-01';
    if (fullContext.includes('soll-unknown-criterion')) return 'Q-02-05';
    if (fullContext.includes('soll-network-error')) return 'Q-02-05';
    if (fullContext.includes('soll-version-2.1-4.1.1')) return 'Q-01-03';
    if (fullContext.includes('soll-version-2.1-2.5.8')) return 'Q-01-05';
    if (fullContext.includes('soll-version-2.2-4.1.1')) return 'Q-01-03';
    return 'Q-01';
  }

  if (suiteName.includes('derive-test-needs') || fullContext.includes('derivetestneeds')) {
    return 'B1';
  }

  if (suiteName.includes('writing-a11y-tests') || fullContext.includes('generating-tests-from-code')) {
    if (fullContext.includes('b5-01')) return 'B5-01';
    if (fullContext.includes('b5-02')) return 'B5-02';
    if (fullContext.includes('b5-03')) return 'B5-03';
    if (fullContext.includes('b5-04')) return 'B5-04';
    return 'B5';
  }

  if (suiteName.includes('checking-screen-reader-support')) {
    return 'B4';
  }

  if (suiteName.includes('writing-manual-sr-scripts')) {
    return 'B7';
  }

  if (suiteName.includes('recording-a11y-results')) {
    return 'B8';
  }

  if (suiteName.includes('explaining-a11y-results')) {
    return 'B10';
  }

  if (suiteName.includes('validating-a11y-output')) {
    if (fullContext.includes('q-01')) return 'Q-01';
    if (fullContext.includes('q-02')) return 'Q-02';
    if (fullContext.includes('q-03')) return 'Q-03';
    if (fullContext.includes('q-04')) return 'Q-04';
    if (fullContext.includes('q-05')) return 'Q-05';
    if (fullContext.includes('q-06')) return 'Q-06';
    if (fullContext.includes('q-07')) return 'Q-07';
    return 'Q-01';
  }

  if (suiteName.includes('auditing-accessibility')) {
    return 'B3';
  }

  // Fallback: try to extract from test name patterns
  const patterns: [RegExp, string][] = [
    [/B5[-_]?0[1-4]/i, 'B5'],
    [/B2[-_]?0[1-5]/i, 'B2'],
    [/Q-05[-_]?0[1-6]/i, 'Q-05'],
    [/Q-01[-_]?0[1-5]/i, 'Q-01'],
    [/Q-02[-_]?0[1-5]/i, 'Q-02'],
  ];

  for (const [pattern, fallback] of patterns) {
    if (pattern.test(fullContext)) return fallback;
  }

  return null;
}

function runVitestJson(): VitestResult {
  const cmd = 'npx vitest run --reporter=json 2>/dev/null';
  const output = execSync(cmd, { encoding: 'utf-8', cwd: join(__dirname, '..', '..'), maxBuffer: 10 * 1024 * 1024 });
  return JSON.parse(output) as VitestResult;
}

function generateStatusMarkdown(result: VitestResult): string {
  const lines: string[] = [];
  const now = new Date().toISOString().split('T')[0];

  lines.push(`# Test Status Report`);
  lines.push(``);
  lines.push(`**Date:** ${now}`);
  lines.push(`**Total tests:** ${result.numTotalTests}`);
  lines.push(`**Passed:** ${result.numPassedTests}`);
  lines.push(`**Failed:** ${result.numFailedTests}`);
  lines.push(`**Test suites:** ${result.numPassedTestSuites}/${result.numTotalTestSuites} passed`);
  lines.push(``);
  lines.push(`---`);
  lines.push(``);

  // Collect tests by requirement
  const byRequirement: Record<string, { passed: number; failed: number; tests: Array<{ name: string; status: string; suite: string }> }> = {};

  for (const suite of result.testResults) {
    for (const test of suite.assertionResults) {
      const reqId = mapTestToRequirement(test.title, suite.name ? [suite.name] : []);
      const key = reqId || 'UNMAPPED';

      if (!byRequirement[key]) {
        byRequirement[key] = { passed: 0, failed: 0, tests: [] };
      }

      if (test.status === 'passed') {
        byRequirement[key].passed++;
      } else if (test.status === 'failed') {
        byRequirement[key].failed++;
      }

      byRequirement[key].tests.push({
        name: test.title,
        status: test.status,
        suite: suite.name,
      });
    }
  }

  // Sort requirements: mapped first, then UNMAPPED
  const sortedReqs = Object.keys(byRequirement).sort((first, second) => {
    if (first === 'UNMAPPED') return 1;
    if (second === 'UNMAPPED') return -1;
    return first.localeCompare(second);
  });

  // Table header
  lines.push(`## Requirements`);
  lines.push(``);
  lines.push(`| Requirement | Skill / Description | Tests | Passed | Failed | Status |`);
  lines.push(`|-------------|----------------------|-------|-----------|----------------|--------|`);

  for (const reqId of sortedReqs) {
    const data = byRequirement[reqId];
    if (!data) continue;
    const total = data.passed + data.failed;
    const status = data.failed > 0 ? 'FAILED' : (total > 0 ? 'PASSED' : 'NO TESTS');
    const desc = REQUIREMENT_MAP[reqId] || (reqId === 'UNMAPPED' ? 'Unmapped' : 'Unknown');

    lines.push(`| ${reqId} | ${desc} | ${total} | ${data.passed} | ${data.failed} | ${status} |`);
  }

  lines.push(``);
  lines.push(`---`);
  lines.push(``);

  // Detail view for failed tests
  const failedTests = [];
  for (const suite of result.testResults) {
    for (const test of suite.assertionResults) {
      if (test.status === 'failed') {
        failedTests.push({ test, suite });
      }
    }
  }

  if (failedTests.length > 0) {
    lines.push(`## Failed tests (${failedTests.length})`);
    lines.push(``);
    for (const { test, suite } of failedTests) {
      lines.push(`### ${test.title}`);
      lines.push(`**Suite:** ${suite.name}`);
      lines.push(`**Duration:** ${test.duration}ms`);
      lines.push(`**Error messages:**`);
      for (const msg of test.failureMessages) {
        lines.push(`\`\`\``);
        lines.push(msg);
        lines.push(`\`\`\``);
      }
      lines.push(``);
    }
  } else {
    lines.push(`## All tests passed`);
    lines.push(``);
  }

  // Summary by skill
  lines.push(`## Summary by skill`);
  lines.push(``);

  const skillMap: Record<string, string> = {
    'accessible-cli-output': 'Skill 10: accessible-cli-output (Q-05)',
    'accessible-story-writer': 'Skill 11: accessible-story-writer (B2)',
    'advising-a11y-obligations': 'Skill 7: advising-a11y-obligations (B11)',
    'fetching-wcag-source': 'Skill 9: fetching-wcag-source (Q-01, Q-02)',
    'derive-test-needs': 'Skill 1 (shared): writing-a11y-tests (B1)',
    'writing-a11y-tests': 'Skill 1: writing-a11y-tests (B5)',
    'checking-screen-reader-support': 'Skill 2: checking-screen-reader-support (B4)',
    'writing-manual-sr-scripts': 'Skill 3: writing-manual-sr-scripts (B7)',
    'recording-a11y-results': 'Skill 4: recording-a11y-results (B8, B9)',
    'explaining-a11y-results': 'Skill 5: explaining-a11y-results (B10)',
    'validating-a11y-output': 'Skill 6: validating-a11y-output (Q-01..Q-07)',
    'auditing-accessibility': 'Skill 8: auditing-accessibility (B3, B13)',
  };

  const bySkill: Record<string, { passed: number; failed: number; total: number }> = {};

  for (const suite of result.testResults) {
    let skillKey = 'other';
    for (const key of Object.keys(skillMap)) {
      if (suite.name.includes(key)) {
        skillKey = key;
        break;
      }
    }

    const skillStats = bySkill[skillKey] ?? { passed: 0, failed: 0, total: 0 };
    bySkill[skillKey] = skillStats;

    for (const test of suite.assertionResults) {
      skillStats.total++;
      if (test.status === 'passed') skillStats.passed++;
      else if (test.status === 'failed') skillStats.failed++;
    }
  }

  lines.push(`| Skill | Tests | Passed | Failed | Rate |`);
  lines.push(`|-------|-------|-----------|----------------|-------|`);

  for (const [skillKey, data] of Object.entries(bySkill).sort()) {
    const label = skillMap[skillKey] || skillKey;
    const quote = data.total > 0 ? `${Math.round((data.passed / data.total) * 100)}%` : 'N/A';
    lines.push(`| ${label} | ${data.total} | ${data.passed} | ${data.failed} | ${quote} |`);
  }

  lines.push(``);
  lines.push(`---`);
  lines.push(``);
  lines.push(`*Generated by \`status-report.ts\` (package A2)*`);

  return lines.join('\n');
}

function main() {
  const args = process.argv.slice(2);
  let outputPath = join(__dirname, '..', '..', 'STATUS.md');
  const outputFlagIndex = args.indexOf('--output');
  if (outputFlagIndex !== -1) {
    const value = args[outputFlagIndex + 1];
    if (!value || value.startsWith('--')) {
      console.error('Error: --output requires a value');
      process.exit(1);
    }
    outputPath = value;
  }

  console.log('Running vitest with JSON reporter...');
  const result = runVitestJson();

  console.log(`Tests: ${result.numPassedTests}/${result.numTotalTests} passed`);
  console.log(`Suites: ${result.numPassedTestSuites}/${result.numTotalTestSuites} passed`);

  const markdown = generateStatusMarkdown(result);
  writeFileSync(outputPath, markdown, 'utf-8');

  console.log(`STATUS.md written to: ${outputPath}`);

  if (result.numFailedTests > 0) {
    process.exitCode = 1;
  }
}

main();