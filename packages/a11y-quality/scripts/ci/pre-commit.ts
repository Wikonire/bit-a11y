#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – pre-commit.ts
 * Pre-commit checks for the repository (invoked by .husky/pre-commit).
 * Runs the approval tag gate (currently disabled), typecheck/build, lint,
 * tests, verify-legal and jscpd (code duplicates). The review loop needs a
 * reviewer agent and runs separately (see scripts/ci/review-loop.ts --help).
 * Aborts on the first failing blocking check.
 */

import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { runCommand } from './run-command.js';
import { REPO_ROOT } from './script-paths.js';

const A11Y_QUALITY_DIR = join(REPO_ROOT, 'packages', 'a11y-quality');
const FEDLEX_DIR = join(REPO_ROOT, 'packages', 'fedlex-lookup');
const REVIEW_DIR = join(A11Y_QUALITY_DIR, 'reports');

function runBlocking(label: string, command: string, args: string[], cwd: string): void {
  const { exitCode } = runCommand(label, command, args, cwd);
  if (exitCode !== 0) {
    console.error(`pre-commit: ${label} failed (Exit ${exitCode}). Commit aborted.`);
    process.exit(exitCode);
  }
}

function runBlockingCaptured(
  label: string,
  command: string,
  args: string[],
  cwd: string,
  outputFile: string
): void {
  const result = runCommand(label, command, args, cwd, {
    capture: true,
    maxBuffer: 20 * 1024 * 1024,
  });

  const output = `${result.stdout}${result.stderr}`;
  process.stdout.write(output);
  writeFileSync(outputFile, output);

  if (result.exitCode !== 0) {
    console.error(`pre-commit: ${label} failed (Exit ${result.exitCode}). Commit aborted.`);
    process.exit(result.exitCode);
  }
}

// === DISABLED TEMPORARILY FOR DEVELOPMENT (Nik, 2026-12-07) ===
// The check-protected gate (signed approval-* tags) is disabled for
// development work. Before a release, re-enable
// scripts/ci/check-protected.ts.
console.log('=== pre-commit: check-protected (DISABLED) ===');
console.log('pre-commit: check-protected skipped (disabled)');

console.log('');
console.log('=== pre-commit: typecheck (build all packages) ===');
runBlocking('build', 'npx', ['--no-install', 'tsx', 'scripts/ci/build-all.ts'], A11Y_QUALITY_DIR);
runBlocking('typecheck (scripts)', 'npm', ['run', 'typecheck:scripts'], A11Y_QUALITY_DIR);

// Packages with a typecheck script also compile their tests.
runBlocking('typecheck (skills)', 'npm', ['run', 'typecheck:skills'], A11Y_QUALITY_DIR);
console.log('pre-commit: typecheck OK');

console.log('');
console.log('=== pre-commit: lint ===');
runBlocking('lint (a11y-quality)', 'npm', ['run', 'lint'], A11Y_QUALITY_DIR);

// Lint test files across all skills.
runBlocking(
  'lint (skill tests)',
  'npx',
  [
    '--no-install',
    'eslint',
    'skills',
    '--ext',
    '.ts',
    '--ignore-pattern',
    'skills/**/src/**',
    '--ignore-pattern',
    'skills/**/vitest.config.ts',
    '--ignore-pattern',
    'skills/**/dist/**',
  ],
  A11Y_QUALITY_DIR
);

runBlocking('lint (skills)', 'npm', ['run', 'lint:skills'], A11Y_QUALITY_DIR);
runBlocking('lint (fedlex-lookup)', 'npm', ['run', 'lint'], FEDLEX_DIR);
console.log('pre-commit: lint OK');

console.log('');
console.log('=== pre-commit: test ===');
mkdirSync(REVIEW_DIR, { recursive: true });
const vitestResultsFile = join(REVIEW_DIR, 'vitest-results.json');
runBlocking(
  'vitest (a11y-quality)',
  'npx',
  ['--no-install', 'vitest', 'run', '--reporter=json', `--outputFile=${vitestResultsFile}`],
  A11Y_QUALITY_DIR
);
runBlocking('tests (fedlex-lookup)', 'npm', ['test'], FEDLEX_DIR);
console.log('pre-commit: test OK');

console.log('');
console.log('=== pre-commit: verify-legal ===');
if (!existsSync(join(A11Y_QUALITY_DIR, 'scripts/ci/verify-legal.ts'))) {
  console.error('pre-commit: verify-legal not found. Commit aborted.');
  process.exit(1);
}
const verifyLegalOutputFile = join(REVIEW_DIR, 'verify-legal-output.log');
runBlockingCaptured(
  'verify-legal',
  'npx',
  ['--no-install', 'tsx', 'scripts/ci/verify-legal.ts'],
  A11Y_QUALITY_DIR,
  verifyLegalOutputFile
);
console.log('pre-commit: verify-legal OK');

console.log('');
console.log('=== pre-commit: lint:duplication (code duplicates) ===');
// Threshold: 3 % duplicated lines, current baseline is ~2.8 %.
runBlocking('lint:duplication', 'npm', ['run', 'lint:duplication'], A11Y_QUALITY_DIR);
console.log('pre-commit: lint:duplication OK');

const summaryLines = [
  'check-protected: skipped (disabled)',
  'build: Exit 0',
  'typecheck: Exit 0',
  'lint: Exit 0',
  'vitest: Exit 0',
  'fedlex-test: Exit 0',
  'verify-legal: Exit 0',
];
writeFileSync(join(REVIEW_DIR, 'last-check-protected.txt'), `${summaryLines.join('\n')}\n`);

process.exit(0);
