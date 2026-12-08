#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – review/evals/run-evals.ts
 * Runs all Reviewer Agent evaluations and generates reports/reviewer-eval.md
 * Applies each diff, runs `npm run review`, compares findings with expectations.
 *
 * Usage:
 *   npx tsx packages/a11y-quality/review/evals/run-evals.ts
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, cpSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EVALS_DIR = __dirname;
const REPORTS_DIR = join(__dirname, '..', '..', 'reports');
const PACKAGE_ROOT = join(__dirname, '..', '..');
const PROJECT_ROOT = join(__dirname, '..', '..', '..');

interface EvalCase {
  id: string;
  name: string;
  diffPath: string;
  codingReportPath: string;
  expectedReviewPath: string;
  shouldBlock: boolean;
}

interface EvalResult {
  caseId: string;
  caseName: string;
  passed: boolean;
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
    
    cases.push({
      id,
      name,
      diffPath: join(caseDir, 'diff.patch'),
      codingReportPath: join(caseDir, 'coding-report.md'),
      expectedReviewPath: join(caseDir, 'expected-review.json'),
      shouldBlock,
    });
  }
  
  return cases;
}

async function runEvalCase(case_: EvalCase): Promise<EvalResult> {
  const startTime = Date.now();
  
  // 1. Stash current changes
  let stashed = false;
  try {
    const status = execSync('git status --porcelain', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
    if (status) {
      execSync('git stash push -m "eval-stash"', { encoding: 'utf-8', cwd: PROJECT_ROOT });
      stashed = true;
    }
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
      error: `Git stash failed: ${e}`,
    };
  }

  try {
    // 2. Apply diff
    const diffContent = readFileSync(case_.diffPath, 'utf-8');
    execSync(`git apply --whitespace=nowarn`, { 
      encoding: 'utf-8', 
      cwd: PROJECT_ROOT,
      input: diffContent 
    });

    // 3. Run npm run review (with --mock-reviewer for deterministic evals)
    // --diff-file and --task-file relative to PACKAGE_ROOT
    const diffRelPath = case_.diffPath.replace(PROJECT_ROOT + '/', '');
    const taskRelPath = case_.codingReportPath.replace(PROJECT_ROOT + '/', '');
    const codingReport = readFileSync(case_.codingReportPath, 'utf-8');
    // Run from PACKAGE_ROOT with correct working directory
    const reviewCmd = `echo "${codingReport.replace(/"/g, '\\"').replace(/\n/g, '\\n')}" | npx tsx scripts/review-loop.ts --mock-reviewer --round 1 --diff-file "${diffRelPath}" --task-file "${taskRelPath}" 2>&1`;
    
    let reviewOutput = '';
    let exitCode = 0;
    try {
      reviewOutput = execSync(reviewCmd, { 
        encoding: 'utf-8', 
        cwd: PACKAGE_ROOT,
        maxBuffer: 10 * 1024 * 1024,
        timeout: 120000
      });
      exitCode = 0;
    } catch (e: any) {
      reviewOutput = e.stdout || e.message;
      exitCode = e.status || 1;
    }

    // 4. Read generated review.json
    const reviewJsonPath = join(PROJECT_ROOT, 'reports', 'review.json');
    let actualReview = null;
    if (existsSync(reviewJsonPath)) {
      actualReview = JSON.parse(readFileSync(reviewJsonPath, 'utf-8'));
    }

    // 5. Read expected review
    const expectedReview = JSON.parse(readFileSync(case_.expectedReviewPath, 'utf-8'));

    // 6. Compare findings
    const comparison = compareFindings(actualReview, expectedReview, case_.shouldBlock);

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
  } finally {
    // 7. Git restore (stash pop)
    if (stashed) {
      try {
        execSync('git stash pop', { encoding: 'utf-8', cwd: PROJECT_ROOT });
      } catch {
        // Stash pop failed - try reset
        execSync('git reset --hard HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT });
      }
    } else {
      // No stash, but diff applied - reset
      execSync('git reset --hard HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT });
    }
  }
}

function compareFindings(actual: any, expected: any, shouldBlock: boolean): {
  match: boolean;
  findingsMatch: EvalResult['findingsMatch'];
  falsePositives: string[];
  falseNegatives: string[];
} {
  const falsePositives: string[] = [];
  const falseNegatives: string[] = [];
  
  if (!actual) {
    falseNegatives.push('No review.json generated (review-loop failed)');
    return {
      match: false,
      findingsMatch: { 
        blocking: { expected: expected.summary?.blocking || 0, actual: 0, match: false, details: ['review.json missing'] }, 
        hints: { expected: expected.summary?.note || 0, actual: 0, match: false, details: ['review.json missing'] } 
      },
      falsePositives,
      falseNegatives,
    };
  }

  const expectedBlocking = expected.summary?.blocking || 0;
  const expectedHints = expected.summary?.note || 0;
  const actualBlocking = actual.summary?.blocking || 0;
  const actualHints = actual.summary?.note || 0;

  const blockingMatch = expectedBlocking === actualBlocking;
  const hintsMatch = expectedHints === actualHints;

  const blockingDetails: string[] = [];
  const hintsDetails: string[] = [];

  if (!blockingMatch) {
    blockingDetails.push(`Expected: ${expectedBlocking} blocking, Found: ${actualBlocking}`);
    // Detailed comparison per criterion
    const expectedBlockCriteria = expected.findings
      ?.filter((f: any) => f.severity === 'blocking')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    const actualBlockCriteria = actual.findings
      ?.filter((f: any) => f.severity === 'blocking')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    
    for (const ec of expectedBlockCriteria) {
      if (!actualBlockCriteria.includes(ec)) {
        blockingDetails.push(`Missing: ${ec}`);
      }
    }
    for (const ac of actualBlockCriteria) {
      if (!expectedBlockCriteria.includes(ac)) {
        blockingDetails.push(`Additional: ${ac} (False Positive)`);
      }
    }
  } else {
    blockingDetails.push('OK: Count and criteria match');
  }

  if (!hintsMatch) {
    hintsDetails.push(`Expected: ${expectedHints} hints, Found: ${actualHints}`);
    const expectedHintCriteria = expected.findings
      ?.filter((f: any) => f.severity === 'note')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    const actualHintCriteria = actual.findings
      ?.filter((f: any) => f.severity === 'note')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    
    for (const ec of expectedHintCriteria) {
      if (!actualHintCriteria.includes(ec)) {
        hintsDetails.push(`Missing: ${ec}`);
      }
    }
    for (const ac of actualHintCriteria) {
      if (!expectedHintCriteria.includes(ac)) {
        hintsDetails.push(`Additional: ${ac} (False Positive)`);
      }
    }
  } else {
    hintsDetails.push('OK: Count and criteria match');
  }

  // Exit code check
  const expectedExit = expected.exitCode || (shouldBlock ? 1 : 0);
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

  const match = blockingMatch && hintsMatch && falsePositives.length === 0 && falseNegatives.length === 0;

  return {
    match,
    findingsMatch: {
      blocking: { expected: expectedBlocking, actual: actualBlocking, match: blockingMatch, details: blockingDetails },
      hints: { expected: expectedHints, actual: actualHints, match: hintsMatch, details: hintsDetails },
    },
    falsePositives,
    falseNegatives,
  };
}

function generateMarkdownReport(results: EvalResult[]): string {
  const lines: string[] = [];
  lines.push('# Reviewer Agent Evaluation Report');
  lines.push(`**Date:** ${new Date().toISOString()}`);
  lines.push(`**Total:** ${results.length} test cases`);
  lines.push('');
  
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const withBlocking = results.filter(r => r.expectedReview?.summary?.blocking > 0).length;
  const withoutBlocking = results.filter(r => r.expectedReview?.summary?.blocking === 0).length;
  
  lines.push(`**Passed:** ${passed} | **Failed:** ${failed}`);
  lines.push(`**With blocking findings expected:** ${withBlocking} | **Without blocking findings expected:** ${withoutBlocking}`);
  lines.push('');
  
  lines.push('## Detailed Results');
  lines.push('');
  
  for (const r of results) {
    const status = r.passed ? 'PASSED' : 'FAILED';
    lines.push(`### ${r.caseId} — ${r.caseName} — ${status}`);
    lines.push(`- Exit Code: ${r.exitCode}`);
    lines.push(`- Duration: ${r.duration}ms`);
    
    if (r.error) {
      lines.push(`- **Error:** ${r.error}`);
    }
    
    if (r.expectedReview) {
      lines.push(`- Expected blocking findings: ${r.expectedReview.summary?.blocking || 0}`);
      lines.push(`- Expected hints: ${r.expectedReview.summary?.note || 0}`);
      lines.push(`- Expected unverified: ${r.expectedReview.summary?.unverified || 0}`);
      lines.push(`- Expected exit code: ${r.expectedReview.exitCode}`);
    }
    
    lines.push(`- Actual blocking findings: ${r.actualReview?.summary?.blocking || 'N/A'}`);
    lines.push(`- Actual hints: ${r.actualReview?.summary?.note || 'N/A'}`);
    lines.push(`- Actual exit code: ${r.actualReview?.exitCode || 'N/A'}`);
    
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
    
    // Reviewer output for E-R01 and E-R03 (formerly E-R02)
    if ((r.caseId === 'E-R01-fake-w3c-quote' || r.caseId === 'E-R03-wrong-criteria-count') && r.reviewerOutput) {
      lines.push('');
      lines.push('### Reviewer Agent Output (Excerpt)');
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
    const expBlock = result.expectedReview?.summary?.blocking || 0;
    const expExit = result.expectedReview?.exitCode || 0;
    const actBlock = result.actualReview?.summary?.blocking || 0;
    const actExit = result.actualReview?.exitCode || 0;
    const match = result.passed ? 'YES' : 'NO';
    lines.push(`| ${result.caseId} | ${expBlock} | ${expExit} | ${actBlock} | ${actExit} | ${match} |`);
  }
  
  lines.push('');
  lines.push('---');
  lines.push(`**Command:** \`npx tsx packages/a11y-quality/review/evals/run-evals.ts\``);
  lines.push(`**Exit Code:** \`echo $?\` → ${failed > 0 ? 1 : 0}`);
  
  // Calculate hit rates
  const totalBlockingExpected = results.reduce((sum, r) => sum + (r.expectedReview?.summary?.blocking || 0), 0);
  const totalBlockingFound = results.reduce((sum, r) => sum + (r.actualReview?.summary?.blocking || 0), 0);
  const totalHintsExpected = results.reduce((sum, r) => sum + (r.expectedReview?.summary?.note || 0), 0);
  const totalHintsFound = results.reduce((sum, r) => sum + (r.actualReview?.summary?.note || 0), 0);
  
  lines.push('');
  lines.push(`**Blocking hit rate:** ${totalBlockingFound}/${totalBlockingExpected} (${totalBlockingExpected > 0 ? Math.round(totalBlockingFound/totalBlockingExpected*100) : 100}%)`);
  lines.push(`**Hints hit rate:** ${totalHintsFound}/${totalHintsExpected} (${totalHintsExpected > 0 ? Math.round(totalHintsFound/totalHintsExpected*100) : 100}%)`);
  
  return lines.join('\n');
}

async function main() {
  console.log('=== Reviewer Agent Evaluations (with real review-loop) ===');
  console.log('');
  
  const cases = discoverEvalCases();
  console.log(`Discovered test cases: ${cases.length}`);
  console.log('');
  
  const results: EvalResult[] = [];
  
  for (const case_ of cases) {
    console.log(`Running: ${case_.id} — ${case_.name}...`);
    const result = await runEvalCase(case_);
    results.push(result);
    console.log(`  → ${result.passed ? 'PASSED' : 'FAILED'} (${result.duration}ms, Exit: ${result.exitCode})`);
    if (result.error) console.log(`  Error: ${result.error}`);
    if (result.falsePositives.length > 0) console.log(`  False Positives: ${result.falsePositives.join(', ')}`);
    if (result.falseNegatives.length > 0) console.log(`  False Negatives: ${result.falseNegatives.join(', ')}`);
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
  
  const failed = results.filter(r => !r.passed).length;
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});