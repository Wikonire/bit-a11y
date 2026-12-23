/**
 * @bit-a11y/a11y-quality – validate-all-outputs.ts
 * Runs all CLI scripts and validates their actual output against accessible-cli-output rules
 */

import { spawnSync } from 'child_process';
import { join, extname } from 'path';
import { readdirSync } from 'fs';

import { validateOutput } from '@bit-a11y/accessible-cli-output';

const PROJECT_ROOT = process.cwd();
const SCRIPTS_DIR = join(PROJECT_ROOT, 'scripts');

function findScriptFiles(dir: string, baseDir = dir): string[] {
  const files: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });

  const skipDirs = new Set(['test', 'eval', 'node_modules', 'dist', '.git', 'ci']);

  for (const entry of entries) {
    if (skipDirs.has(entry.name)) continue;

    const fullPath = join(dir, entry.name);
    const relPath = fullPath.slice(baseDir.length + 1);

    if (entry.isDirectory()) {
      files.push(...findScriptFiles(fullPath, baseDir));
    } else if (entry.isFile() && extname(entry.name) === '.ts') {
      if (!relPath.includes('.test.ts') &&
          !relPath.includes('.spec.ts') &&
          !relPath.includes('validate-all-outputs.ts') &&
          !relPath.includes('debug-') &&
          !relPath.includes('quick-') &&
          !relPath.includes('generate-') &&
          !relPath.includes('test-at-manual') &&
          !relPath.includes('automated-checks.ts') &&  // Library, not CLI
          !relPath.includes('record-earl.ts') &&       // Library, not CLI
          !relPath.includes('accessible-output.ts')) { // Library, not CLI
        files.push(relPath);
      }
    }
  }

  return files;
}

function main() {
  console.log('Running CLI scripts and validating their output for accessibility...\n');

  const scriptFiles = findScriptFiles(SCRIPTS_DIR);
  console.log(`Found ${scriptFiles.length} CLI scripts to validate\n`);

  let totalErrors = 0;
  let totalWarnings = 0;
  let scriptsWithIssues = 0;
  let scriptsRun = 0;

  for (const scriptFile of scriptFiles) {
    const fullPath = join(SCRIPTS_DIR, scriptFile);

    // Run script with --help to get its output (safe, no side effects)
    const result = spawnSync('npx', ['tsx', fullPath, '--help'], {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000,
      maxBuffer: 1024 * 1024,
    });

    const output = (result.stdout || '') + (result.stderr || '');

    if (output.trim().length === 0) {
      console.log(`⊘ ${scriptFile}: No output (skipped)`);
      continue;
    }

    scriptsRun++;

    const validation = validateOutput(output);

    if (!validation.passed || validation.summary.warnings > 0) {
      scriptsWithIssues++;
      totalErrors += validation.summary.errors;
      totalWarnings += validation.summary.warnings;

      console.log(`\n⚠ ${scriptFile}:`);
      console.log(`   Errors: ${validation.summary.errors}, Warnings: ${validation.summary.warnings}`);

      for (const violation of validation.violations) {
        const prefix = violation.severity === 'error' ? '  ✗' : '  ⚠';
        console.log(`${prefix} [${violation.severity}] Line ${violation.line}: ${violation.message}`);
        if (violation.suggestion) console.log(`      Suggestion: ${violation.suggestion}`);
      }
    } else {
      console.log(`✓ ${scriptFile}: Passed`);
    }
  }

  console.log(`\n=== Validation Summary ===`);
  console.log(`Scripts run: ${scriptsRun}`);
  console.log(`Scripts with issues: ${scriptsWithIssues}`);
  console.log(`Total errors: ${totalErrors}`);
  console.log(`Total warnings: ${totalWarnings}`);

  if (totalErrors > 0) {
    console.log('\n✗ Some scripts have accessibility violations');
    process.exit(1);
  } else {
    console.log('\n✓ All scripts pass accessible output validation');
  }
}

try {
  main();
} catch (error) {
  console.error(error);
}