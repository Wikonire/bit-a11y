#!/usr/bin/env tsx
/**
 * diff-runs.ts
 * Thin CLI wrapper around the diff logic in the recording-a11y-results skill.
 */

import { join } from 'path';
import { fileURLToPath } from 'url';
import {
  loadReport,
  diffReports,
  writeDiffOutput,
} from '../../skills/recording-a11y-results/src/core/diff.js';
import { printOkay, printWarning, printError } from './accessible-output.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h') || args.length < 2) {
    console.log(`
Usage:
  tsx scripts/cli/diff-runs.ts <earl-file-1> <earl-file-2> [--output <dir>]

Arguments:
  earl-file-1    Baseline EARL report (older)
  earl-file-2    New EARL report (newer)

Options:
  --output <dir>  Output directory (default: diff-reports/)
  --help, -h      Show this help
`);
    return;
  }

  const [file1, file2] = args.filter(arg => !arg.startsWith('--'));
  let outputDir = join(__dirname, '..', '..', '..', 'diff-reports');

  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    if (args[argIndex] === '--output') {
      const value = args[++argIndex];
      if (!value || value.startsWith('--')) {
        printError('--output requires a value');
        process.exit(1);
      }
      outputDir = value;
    }
  }

  if (!file1 || !file2) {
    console.error('Error: Two EARL files required');
    process.exit(1);
  }

  console.log(`Comparing EARL reports:`);
  console.log(`   Baseline: ${file1}`);
  console.log(`   New:      ${file2}`);

  const report1 = loadReport(file1);
  const report2 = loadReport(file2);

  const diff = diffReports(report1, report2);
  const filepath = writeDiffOutput(diff, outputDir);

  printOkay(`Diff written to: ${filepath}`);
  console.log(`\nSummary:`);
  console.log(`   Total assertions: ${diff.summary.totalBefore} to ${diff.summary.totalAfter}`);
  console.log(`   Passed: ${diff.summary.passedBefore} to ${diff.summary.passedAfter}`);
  console.log(`   Failed: ${diff.summary.failedBefore} to ${diff.summary.failedAfter}`);
  console.log(`   Changed: ${diff.summary.changed}`);
  console.log(`\nNew failures: ${diff.newFailures.length}`);
  console.log(`Fixed failures: ${diff.fixedFailures.length}`);
  console.log(`New passes: ${diff.newPasses.length}`);
  console.log(`Regressions: ${diff.regressions.length}`);
  console.log(`Flaky: ${diff.flaky.length}`);
  console.log(`Changed: ${diff.changed.length}`);

  if (diff.regressions.length > 0) {
    printWarning('Regressions detected:');
    for (const assertion of diff.regressions.slice(0, 5)) {
      const criterion = assertion.test.wcagCriterion || assertion.test.actRule;
      const selector = assertion.result.pointer || 'document';
      console.log(`   - ${criterion} @ ${selector}: passed to failed`);
    }
    if (diff.regressions.length > 5) console.log(`   ... and ${diff.regressions.length - 5} more`);
  }
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (error) {
    console.error(error);
  }
}
