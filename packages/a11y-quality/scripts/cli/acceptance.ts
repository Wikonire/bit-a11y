// packages/a11y-quality/scripts/cli/acceptance.ts
// Usage (in the folder packages/a11y-quality): npm run acceptance -- <skill>
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// This file is in packages/a11y-quality/scripts, ROOT is packages/a11y-quality
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPORT = join(ROOT, 'vitest-skill.json');
const results: { name: string; code: number }[] = [];

function run(name: string, args: string[]): void {
  const result = spawnSync('npx', args, { cwd: ROOT, encoding: 'utf-8', maxBuffer: 20 * 1024 * 1024 });
  const code = result.status ?? 1;
  console.log(`=== ${name} (exit ${code}) ===`);
  if (result.stdout) console.log(result.stdout);
  if (result.stderr) console.log(result.stderr);
  if (result.error) console.log(`Start error: ${result.error.message}`);
  results.push({ name, code });
}

const skill = process.argv[2];
if (!skill) {
  console.log('Usage: npm run acceptance -- <skill>');
  process.exit(1);
}
const skillDir = join(ROOT, 'skills', skill);
if (!existsSync(skillDir)) {
  console.log(`Skill not found: ${skillDir}`);
  process.exit(1);
}

// 1. Tests, delete old results first
rmSync(REPORT, { force: true });
run('vitest', ['vitest', 'run', '--reporter=json', `--outputFile=${REPORT}`, `skills/${skill}/test`]);

console.log('=== vitest results ===');
if (!existsSync(REPORT)) {
  console.log('no results');
  results.push({ name: 'vitest-results', code: 1 });
} else {
  const data = JSON.parse(readFileSync(REPORT, 'utf-8')) as {
    numTotalTests: number;
    numPassedTests: number;
    numFailedTests: number;
    testResults?: Array<{
      assertionResults?: Array<{
        status: string;
        fullName: string;
        failureMessages?: string[];
      }>;
    }>;
  };
  console.log(`Tests total: ${data.numTotalTests}`);
  console.log(`passed: ${data.numPassedTests}`);
  console.log(`failed: ${data.numFailedTests}`);
  for (const file of data.testResults ?? []) {
    for (const assertionResult of file.assertionResults ?? []) {
      console.log(`${assertionResult.status}: ${assertionResult.fullName}`);
      for (const msg of assertionResult.failureMessages ?? []) console.log(`  ${msg.split('\n')[0] ?? ''}`);
    }
  }
  if (!data.numTotalTests) results.push({ name: 'vitest-count-zero', code: 1 });
}

// 2. Protection and legal
run('check-protected', ['tsx', 'scripts/ci/check-protected.ts']);
run('verify-legal', ['tsx', 'scripts/ci/verify-legal.ts']);

// 3. Lint
run('lint-src', ['eslint', `skills/${skill}/src`, '--ext', '.ts']);
run('lint-test', ['eslint', `skills/${skill}/test`, '--ext', '.ts']);

console.log('=== EXIT CODES ===');
for (const result of results) console.log(`${result.name}: ${result.code}`);
process.exit(results.some((result) => result.code !== 0) ? 1 : 0);
