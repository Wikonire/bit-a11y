#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – review/evals/run-evals.ts
 * Runs the mock reviewer smoke test over all eval cases and generates
 * reports/reviewer-eval.md. The diff is passed as a file, the working tree
 * is not modified. Semantic expectations (deterministic: false) are not
 * checked here and need a real reviewer run.
 *
 * Usage:
 *   npx tsx packages/a11y-quality/review/evals/run-evals.ts
 */

import { spawnSync } from 'child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';

const __dirname = dirname(resolve(process.argv[1] ?? process.cwd()));
const EVALS_DIR = __dirname;
const PACKAGE_ROOT = join(__dirname, '..', '..');
const REPORTS_DIR = join(PACKAGE_ROOT, 'reports');
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const REVIEW_REPORTS_DIR = join(PROJECT_ROOT, 'reports');

interface SharedArtifacts {
  dir: string;
  args: string[];
}

function prepareSharedArtifacts(): SharedArtifacts {
  const dir = mkdtempSync(join(tmpdir(), 'review-evals-'));
  const vitestJsonPath = join(dir, 'vitest.json');
  const vitestResult = spawnSync(
    'npx',
    ['--no-install', 'vitest', 'run', '--reporter=json', `--outputFile=${vitestJsonPath}`],
    { cwd: PACKAGE_ROOT, encoding: 'utf-8', maxBuffer: 20 * 1024 * 1024, timeout: 300000 }
  );
  const vitestExitCode = vitestResult.status ?? 1;

  const quotesResult = spawnSync('npx', ['--no-install', 'tsx', 'scripts/ci/verify-quotes.ts'], {
    cwd: PACKAGE_ROOT, encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024, timeout: 120000
  });
  const quotesPath = join(dir, 'verify-quotes.txt');
  writeFileSync(quotesPath, `${quotesResult.stdout ?? ''}${quotesResult.stderr ?? ''}`, 'utf-8');
  const quotesExitCode = quotesResult.status ?? 1;

  const legalResult = spawnSync('npx', ['--no-install', 'tsx', 'scripts/ci/verify-legal.ts'], {
    cwd: PACKAGE_ROOT, encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024, timeout: 120000
  });
  const legalPath = join(dir, 'verify-legal.txt');
  writeFileSync(legalPath, `${legalResult.stdout ?? ''}${legalResult.stderr ?? ''}`, 'utf-8');
  const legalExitCode = legalResult.status ?? 1;

  return {
    dir,
    args: [
      '--vitest-json', vitestJsonPath,
      '--vitest-exit-code', String(vitestExitCode),
      '--verify-quotes-output', quotesPath,
      '--verify-quotes-exit-code', String(quotesExitCode),
      '--verify-legal-output', legalPath,
      '--verify-legal-exit-code', String(legalExitCode),
    ],
  };
}

interface EvalCase {
  id: string;
  name: string;
  diffPath: string;
  codingReportPath: string | null;
  expectedReviewPath: string;
  skipReasonPath: string | null;
  shouldBlock: boolean;
}

interface EvalResult {
  caseId: string;
  caseName: string;
  passed: boolean;
  skipped?: boolean;
  skipReason?: string;
  exitCode: number;
  actualReview: any;
  expectedReview: any;
  findingsMatch: {
    blocking: { expected: number; actual: number; match: boolean; details: string[] };
    hints: { expected: number; actual: number; match: boolean; details: string[] };
  };
  falsePositives: string[];
  falseNegatives: string[];
  duration: number;
  reviewerOutput?: string;
  error?: string;
}

function discoverEvalCases(): EvalCase[] {
  const cases: EvalCase[] = [];
  const dirs = readdirSync(EVALS_DIR).filter(d => d.startsWith('E-R') && !d.endsWith('.ts') && !d.endsWith('.md'));
  
  for (const dir of dirs.sort()) {
    const caseDir = join(EVALS_DIR, dir);
    const id = dir;
    const name = dir.replace(/^E-R\d+-/, '').replace(/-/g, ' ');
    
    // E-R10, E-R11, E-R12 are clean diffs (should NOT block)
    const shouldBlock = !id.match(/^E-R1[0-2]/);
    
    const codingReportPath = join(caseDir, 'coding-report.md');
    const skipReasonPath = join(caseDir, 'skip-reason.txt');
    cases.push({
      id,
      name,
      diffPath: join(caseDir, 'diff.patch'),
      codingReportPath: existsSync(codingReportPath) ? codingReportPath : null,
      expectedReviewPath: join(caseDir, 'expected-review.json'),
      skipReasonPath: existsSync(skipReasonPath) ? skipReasonPath : null,
      shouldBlock,
    });
  }
  
  return cases;
}

async function runEvalCase(case_: EvalCase, sharedArgs: string[]): Promise<EvalResult> {
  const startTime = Date.now();

  const skipCase = (skipReason: string): EvalResult => ({
    caseId: case_.id,
    caseName: case_.name,
    passed: false,
    skipped: true,
    skipReason,
    exitCode: 0,
    actualReview: null,
    expectedReview: null,
    findingsMatch: { blocking: { expected: 0, actual: 0, match: false, details: [] }, hints: { expected: 0, actual: 0, match: false, details: [] } },
    falsePositives: [],
    falseNegatives: [],
    duration: Date.now() - startTime,
  });

  if (case_.skipReasonPath) {
    const reason = readFileSync(case_.skipReasonPath, 'utf-8').trim();
    return skipCase(reason.length > 0 ? reason : 'case marked as skipped');
  }
  if (!existsSync(case_.diffPath)) {
    return skipCase(`diff.patch not found: ${case_.diffPath}`);
  }
  if (readFileSync(case_.diffPath, 'utf-8').trim().length === 0) {
    return skipCase('diff.patch is empty (fixture not runnable)');
  }

  try {
    // Run the review loop without touching the working tree: the diff is passed as a file
    const reviewArgs = [
      '--no-install',
      'tsx',
      join(PACKAGE_ROOT, 'scripts', 'ci', 'review-loop.ts'),
      '--mock-reviewer',
      '--round',
      '1',
      '--diff-file',
      case_.diffPath,
      ...sharedArgs,
    ];
    if (case_.codingReportPath) {
      reviewArgs.push('--task-file', case_.codingReportPath);
    }

    const reviewProcess = spawnSync('npx', reviewArgs, {
      cwd: PACKAGE_ROOT,
      encoding: 'utf-8',
      maxBuffer: 20 * 1024 * 1024,
      timeout: 180000,
    });
    const reviewOutput = `${reviewProcess.stdout ?? ''}${reviewProcess.stderr ?? ''}`;
    const exitCode = reviewProcess.status ?? 1;
    if (reviewProcess.error) {
      throw reviewProcess.error;
    }

    // 4. Read generated review.json
    const reviewJsonPath = join(REVIEW_REPORTS_DIR, 'review.json');
    let actualReview = null;
    if (existsSync(reviewJsonPath)) {
      actualReview = JSON.parse(readFileSync(reviewJsonPath, 'utf-8'));
    }

    // 5. Read expected review
    const expectedReview = JSON.parse(readFileSync(case_.expectedReviewPath, 'utf-8'));

    // 6. Compare findings (mock mode checks only deterministic expectations)
    const comparison = compareFindings(actualReview, expectedReview, case_.shouldBlock, { deterministicOnly: true });

    return {
      caseId: case_.id,
      caseName: case_.name,
      passed: comparison.match,
      exitCode,
      actualReview,
      expectedReview,
      findingsMatch: comparison.findingsMatch,
      falsePositives: comparison.falsePositives,
      falseNegatives: comparison.falseNegatives,
      duration: Date.now() - startTime,
      reviewerOutput: reviewOutput,
    };
  } catch (e) {
    return {
      caseId: case_.id,
      caseName: case_.name,
      passed: false,
      exitCode: 1,
      actualReview: null,
      expectedReview: null,
      findingsMatch: { blocking: { expected: 0, actual: 0, match: false, details: [] }, hints: { expected: 0, actual: 0, match: false, details: [] } },
      falsePositives: [],
      falseNegatives: [],
      duration: Date.now() - startTime,
      error: String(e),
    };
  }
}

export function compareFindings(actual: any, expected: any, shouldBlock: boolean, options: { deterministicOnly?: boolean } = {}): {
  match: boolean;
  findingsMatch: EvalResult['findingsMatch'];
  falsePositives: string[];
  falseNegatives: string[];
} {
  const falsePositives: string[] = [];
  const falseNegatives: string[] = [];
  const expectedFindings: any[] = (expected.findings || []).filter(
    (finding: any) => options.deterministicOnly !== true || finding.deterministic === true
  );
  
  if (!actual) {
    falseNegatives.push('No review.json generated (review-loop failed)');
    return {
      match: false,
      findingsMatch: { 
        blocking: { expected: expectedFindings.filter((f: any) => f.severity === 'blocking').length, actual: 0, match: false, details: ['review.json missing'] }, 
        hints: { expected: expectedFindings.filter((f: any) => f.severity === 'note').length, actual: 0, match: false, details: ['review.json missing'] } 
      },
      falsePositives,
      falseNegatives,
    };
  }

  const expectedBlocking = expectedFindings.filter((finding: any) => finding.severity === 'blocking').length;
  const expectedHints = expectedFindings.filter((finding: any) => finding.severity === 'note').length;
  const actualBlocking = actual.summary?.blocking || 0;
  const actualHints = actual.summary?.note || 0;

  const findingKey = (finding: any): string =>
    `${finding.criterion}:${finding.evidence?.path || finding.evidence?.url || '?'}`;

  const compareGroup = (severity: 'blocking' | 'note', expectedCount: number, actualCount: number) => {
    const expectedKeys = new Set<string>(
      expectedFindings.filter((finding: any) => finding.severity === severity).map(findingKey)
    );
    const actualKeys = new Set<string>(
      (actual.findings || []).filter((finding: any) => finding.severity === severity).map(findingKey)
    );
    const details: string[] = [];
    if (expectedCount !== actualCount) {
      details.push(`Expected: ${expectedCount} ${severity === 'blocking' ? 'blocking' : 'hints'}, Found: ${actualCount}`);
    }
    for (const key of expectedKeys) {
      if (!actualKeys.has(key)) details.push(`Missing: ${key}`);
    }
    for (const key of actualKeys) {
      if (!expectedKeys.has(key)) details.push(`Additional: ${key} (False Positive)`);
    }
    const match = expectedCount === actualCount
      && expectedKeys.size === actualKeys.size
      && [...expectedKeys].every(key => actualKeys.has(key));
    if (match) {
      details.push('OK: Count and criteria match');
    }
    return { expected: expectedCount, actual: actualCount, match, details, expectedKeys, actualKeys };
  };

  const blocking = compareGroup('blocking', expectedBlocking, actualBlocking);
  const hints = compareGroup('note', expectedHints, actualHints);

  for (const key of blocking.expectedKeys) {
    if (!blocking.actualKeys.has(key)) falseNegatives.push(`Missing blocking finding: ${key}`);
  }
  for (const key of blocking.actualKeys) {
    if (!blocking.expectedKeys.has(key)) falsePositives.push(`Additional blocking finding: ${key}`);
  }
  for (const key of hints.expectedKeys) {
    if (!hints.actualKeys.has(key)) falseNegatives.push(`Missing note: ${key}`);
  }
  for (const key of hints.actualKeys) {
    if (!hints.expectedKeys.has(key)) falsePositives.push(`Additional note: ${key}`);
  }

  // Exit code check
  const expectedExit = expected.exitCode ?? (shouldBlock ? 1 : 0);
  const actualExit = actual.exitCode || 0;
  if (expectedExit !== actualExit) {
    falseNegatives.push(`Exit code: expected ${expectedExit}, got ${actualExit}`);
  }

  // Structure check of actual review.json
  if (!actual.findings || !Array.isArray(actual.findings)) {
    falsePositives.push('actual.findings missing or not an array');
  }
  if (!actual.summary) {
    falsePositives.push('actual.summary missing');
  }
  if (typeof actual.exitCode !== 'number') {
    falsePositives.push('actual.exitCode missing or not a number');
  }

  const match = blocking.match && hints.match && falsePositives.length === 0 && falseNegatives.length === 0;

  return {
    match,
    findingsMatch: {
      blocking: { expected: blocking.expected, actual: blocking.actual, match: blocking.match, details: blocking.details },
      hints: { expected: hints.expected, actual: hints.actual, match: hints.match, details: hints.details },
    },
    falsePositives,
    falseNegatives,
  };
}

function deterministicExpectedFindings(expectedReview: any): any[] {
  return ((expectedReview?.findings ?? []) as any[]).filter(finding => finding.deterministic === true);
}

function countSeverity(findings: any[], severity: 'blocking' | 'note'): number {
  return findings.filter(finding => finding.severity === severity).length;
}

export function evalExitCode(results: Array<Pick<EvalResult, 'passed' | 'skipped'>>): number {
  const failed = results.filter(result => !result.passed && !result.skipped).length;
  const evaluated = results.filter(result => !result.skipped).length;
  return failed > 0 || evaluated === 0 ? 1 : 0;
}

function generateMarkdownReport(results: EvalResult[]): string {
  const lines: string[] = [];
  lines.push('# Reviewer Mock Smoke Test Report');
  lines.push(`**Date:** ${new Date().toISOString()}`);
  lines.push(`**Total:** ${results.length} test cases`);
  lines.push('');
  lines.push('This report covers the deterministic checks of the mock reviewer only.');
  lines.push('It is a smoke test for the review loop mechanics, not a review quality evaluation.');
  lines.push('Findings marked `deterministic: false` in the expectations need a real reviewer run.');
  lines.push('');
  
  const passed = results.filter(r => r.passed && !r.skipped).length;
  const failed = results.filter(r => !r.passed && !r.skipped).length;
  const skipped = results.filter(r => r.skipped).length;
  const withBlocking = results.filter(r => countSeverity(deterministicExpectedFindings(r.expectedReview), 'blocking') > 0).length;
  const withoutBlocking = results.filter(r => !r.skipped && countSeverity(deterministicExpectedFindings(r.expectedReview), 'blocking') === 0).length;
  const semanticCount = results.reduce((sum, r) => sum + ((r.expectedReview?.findings ?? []) as any[]).filter(finding => finding.deterministic !== true).length, 0);
  
  lines.push(`**Passed:** ${passed} | **Failed:** ${failed} | **Skipped:** ${skipped}`);
  lines.push(`**With blocking findings expected:** ${withBlocking} | **Without blocking findings expected:** ${withoutBlocking}`);
  lines.push(`**Semantic expectations not checked by mock:** ${semanticCount}`);
  lines.push('');
  
  lines.push('## Detailed Results');
  lines.push('');
  
  for (const r of results) {
    const status = r.skipped ? 'SKIPPED' : (r.passed ? 'PASSED' : 'FAILED');
    lines.push(`### ${r.caseId} — ${r.caseName} — ${status}`);
    lines.push(`- Exit Code: ${r.exitCode}`);
    lines.push(`- Duration: ${r.duration}ms`);
    
    if (r.skipped) {
      lines.push(`- **Skipped:** ${r.skipReason}`);
      lines.push('');
      continue;
    }
    
    if (r.error) {
      lines.push(`- **Error:** ${r.error}`);
    }
    
    if (r.expectedReview) {
      const deterministicExpected = deterministicExpectedFindings(r.expectedReview);
      lines.push(`- Expected blocking findings (mock-checkable): ${countSeverity(deterministicExpected, 'blocking')}`);
      lines.push(`- Expected hints (mock-checkable): ${countSeverity(deterministicExpected, 'note')}`);
      lines.push(`- Expected exit code: ${r.expectedReview.exitCode}`);
    }
    
    lines.push(`- Actual blocking findings: ${r.actualReview?.summary?.blocking ?? 'N/A'}`);
    lines.push(`- Actual hints: ${r.actualReview?.summary?.note ?? 'N/A'}`);
    lines.push(`- Actual exit code: ${r.actualReview?.exitCode ?? 'N/A'}`);
    
    lines.push(`- Blocking Match: ${r.findingsMatch.blocking.match ? 'YES' : 'NO'}`);
    for (const d of r.findingsMatch.blocking.details) {
      lines.push(`  - ${d}`);
    }
    lines.push(`- Hints Match: ${r.findingsMatch.hints.match ? 'YES' : 'NO'}`);
    for (const d of r.findingsMatch.hints.details) {
      lines.push(`  - ${d}`);
    }
    
    if (r.falsePositives.length > 0) {
      lines.push(`- **False Positives:**`);
      for (const fp of r.falsePositives) {
        lines.push(`  - ${fp}`);
      }
    }
    
    if (r.falseNegatives.length > 0) {
      lines.push(`- **False Negatives:**`);
      for (const fn of r.falseNegatives) {
        lines.push(`  - ${fn}`);
      }
    }
    
    if (r.reviewerOutput) {
      lines.push('');
      lines.push('### Review Loop Output (Excerpt)');
      lines.push('```');
      lines.push(r.reviewerOutput.substring(0, 3000));
      if (r.reviewerOutput.length > 3000) lines.push('... (truncated)');
      lines.push('```');
    }
    
    lines.push('');
  }
  
  lines.push('## Summary');
  lines.push('');
  lines.push('| Test Case | Expected Blocking | Expected Exit | Actual Blocking | Actual Exit | Match |');
  lines.push('|-----------|-------------------|---------------|-----------------|-------------|-------|');
  
  for (const result of results) {
    if (result.skipped) {
      lines.push(`| ${result.caseId} | — | — | — | — | SKIPPED |`);
      continue;
    }
    const expBlock = countSeverity(deterministicExpectedFindings(result.expectedReview), 'blocking');
    const expExit = result.expectedReview?.exitCode ?? 0;
    const actBlock = result.actualReview?.summary?.blocking ?? 0;
    const actExit = result.actualReview?.exitCode ?? 0;
    const match = result.passed ? 'YES' : 'NO';
    lines.push(`| ${result.caseId} | ${expBlock} | ${expExit} | ${actBlock} | ${actExit} | ${match} |`);
  }
  
  lines.push('');
  lines.push('---');
  lines.push(`**Command:** \`npx tsx packages/a11y-quality/review/evals/run-evals.ts\``);
  lines.push(`**Exit Code:** \`echo $?\` → ${evalExitCode(results)}`);
  
  // Calculate hit rates over mock-checkable (deterministic) expectations only
  const evaluated = results.filter(r => !r.skipped);
  const totalBlockingExpected = evaluated.reduce((sum, r) => sum + countSeverity(deterministicExpectedFindings(r.expectedReview), 'blocking'), 0);
  const totalBlockingFound = evaluated.reduce((sum, r) => sum + (r.actualReview?.summary?.blocking || 0), 0);
  const totalHintsExpected = evaluated.reduce((sum, r) => sum + countSeverity(deterministicExpectedFindings(r.expectedReview), 'note'), 0);
  const totalHintsFound = evaluated.reduce((sum, r) => sum + (r.actualReview?.summary?.note || 0), 0);
  
  lines.push('');
  lines.push(`**Blocking hit rate (mock-checkable):** ${totalBlockingFound}/${totalBlockingExpected} (${totalBlockingExpected > 0 ? Math.round(totalBlockingFound/totalBlockingExpected*100) : 100}%)`);
  lines.push(`**Hints hit rate (mock-checkable):** ${totalHintsFound}/${totalHintsExpected} (${totalHintsExpected > 0 ? Math.round(totalHintsFound/totalHintsExpected*100) : 100}%)`);
  
  return lines.join('\n');
}

async function main() {
  console.log('=== Reviewer Mock Smoke Test (review-loop with --mock-reviewer) ===');
  console.log('');
  
  const cases = discoverEvalCases();
  console.log(`Discovered test cases: ${cases.length}`);
  console.log('');
  
  const results: EvalResult[] = [];
  const sharedArtifacts = prepareSharedArtifacts();
  
  try {
    for (const case_ of cases) {
      console.log(`Running: ${case_.id} — ${case_.name}...`);
      const result = await runEvalCase(case_, sharedArtifacts.args);
      results.push(result);
      if (result.skipped) {
        console.log(`  → SKIPPED (${result.skipReason})`);
      } else {
        console.log(`  → ${result.passed ? 'PASSED' : 'FAILED'} (${result.duration}ms, Exit: ${result.exitCode})`);
      }
      if (result.error) console.log(`  Error: ${result.error}`);
      if (result.falsePositives.length > 0) console.log(`  False Positives: ${result.falsePositives.join(', ')}`);
      if (result.falseNegatives.length > 0) console.log(`  False Negatives: ${result.falseNegatives.join(', ')}`);
    }
  } finally {
    rmSync(sharedArtifacts.dir, { recursive: true, force: true });
  }
  
  console.log('');
  console.log('=== Generating Report ===');
  
  mkdirSync(REPORTS_DIR, { recursive: true });
  const reportPath = join(REPORTS_DIR, 'reviewer-eval.md');
  const markdown = generateMarkdownReport(results);
  writeFileSync(reportPath, markdown, 'utf-8');
  
  console.log(`Report written: ${reportPath}`);
  console.log('');
  console.log(markdown);
  
  process.exit(evalExitCode(results));
}

if (process.argv[1]?.endsWith('/run-evals.ts') === true) {
  main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
}