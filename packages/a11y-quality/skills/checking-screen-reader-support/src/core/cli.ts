/**
 * CLI for running screenreader checks
 * Usage: npx tsx run-sr-checks.ts --urls=https://example.com --selectors=button.primary
 */

import { Command } from 'commander';
import { mergeSRCheckConfig, generateMatrixCombinations } from '../config.js';
import type { SRMatrixConfig } from '../types.js';

interface CliOptions {
  urls: string[];
  selectors: string[];
  matrix: string;
  baselineDir: string;
  resultsDir: string;
  earlDir: string;
  projectRoot: string;
  tccCheck: boolean;
  approval: boolean;
  dryRun: boolean;
  screenReader: boolean;
  color: boolean;
}

const program = new Command();

program
  .name('run-sr-checks')
  .description('Run real screenreader regression tests (NVDA, VoiceOver via Guidepup)')
  .version('0.1.0')
  .option('-u, --urls <urls...>', 'URLs to test', ['https://localhost:3000'])
  .option('-s, --selectors <selectors...>', 'CSS selectors to test', ['button.primary', 'nav a', 'input[type="text"]'])
  .option('--matrix <json>', 'Custom test matrix as JSON', '')
  .option('--baseline-dir <dir>', 'Baseline snapshots directory', 'sr-snapshots')
  .option('--results-dir <dir>', 'Results directory', 'sr-results')
  .option('--earl-dir <dir>', 'EARL reports directory', 'earl-reports')
  .option('--project-root <path>', 'Project root directory', process.cwd())
  .option('--no-tcc-check', 'Disable TCC/SIP check on macOS')
  .option('--no-approval', 'Disable approval requirement for baseline updates')
  .option('--dry-run', 'Print configuration without running')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false);

program.parse();

const options = program.opts<CliOptions>();

function main() {
  const config = mergeSRCheckConfig({
    baselineDir: options.baselineDir,
    resultsDir: options.resultsDir,
    earlDir: options.earlDir,
    matrix: options.matrix ? JSON.parse(options.matrix) as SRMatrixConfig : undefined,
    tccCheckEnabled: options.tccCheck,
    approvalRequired: options.approval,
  });

  if (options.dryRun) {
    console.log('Configuration:');
    console.log(JSON.stringify(config, null, 2));
    console.log('\nMatrix combinations:');
    const combos = generateMatrixCombinations(config.matrix);
    console.log(JSON.stringify(combos, null, 2));
  }

  console.log('State: not_run');
  console.log('Reason: Screenreader checks require a Playwright test context with Guidepup fixtures');
  console.log(`URLs: ${options.urls.join(', ')}`);
  console.log(`Selectors: ${options.selectors.join(', ')}`);
  process.exitCode = 1;
}

main();