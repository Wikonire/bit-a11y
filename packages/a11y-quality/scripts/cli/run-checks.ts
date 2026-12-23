/**
 * @bit-a11y/a11y-quality – run-checks.ts
 * Orchestrates all accessibility checks and produces EARL report
 * Runs in CI (every commit) and locally
 */

import { join, dirname, resolve } from 'path';
import { printError, printSummary, type SummaryInfo } from './accessible-output.js';
import type { RunChecksOptions} from './automated-checks.js';
import { runChecksCore, automatedChecksCore } from './automated-checks.js';
import { DEFAULT_WCAG22_AA_TAGS } from '../../skills/shared/src/wcag/axe-tags.js';

const __dirname = dirname(resolve(process.argv[1] ?? process.cwd()));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const MODES: NonNullable<RunChecksOptions['mode']>[] = ['automatic', 'manual', 'screenreader', 'semiAuto'];
const SCREENREADERS: NonNullable<RunChecksOptions['screenreader']>[] = ['nvda', 'voiceover'];

function requireOptionValue(args: string[], index: number, option: string): string {
  const value = args[index];
  if (!value || value.startsWith('--')) {
    printError(`${option} requires a value`);
    process.exit(1);
  }
  return value;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage:');
    console.log('  tsx scripts/cli/run-checks.ts --url <url> [options]');
    console.log('');
    console.log('Options:');
    console.log('  --url <url>              Target URL to test (required)');
    console.log('  --viewport <wxh>         Viewport size (default: 1280x720)');
    console.log('  --mode <mode>            automatic | manual | screenreader | semiAuto (default: automatic)');
    console.log('  --screenreader <sr>      nvda | voiceover (for regression tests)');
    console.log('  --output-dir <dir>       Output directory for EARL reports');
    console.log('  --fail-on-violations     Exit code 1 if violations found');
    console.log(`  --tags <tags>            axe-core tags (comma-separated, default: ${DEFAULT_WCAG22_AA_TAGS.join(', ')})`);
    console.log('  --help, -h               Show this help');
    return;
  }

  const options: Partial<RunChecksOptions> = {};
  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    switch (args[argIndex]) {
      case '--url':
        options.url = requireOptionValue(args, ++argIndex, '--url');
        break;
      case '--viewport': {
        const viewportArg = requireOptionValue(args, ++argIndex, '--viewport');
        const match = /^(\d+)x(\d+)$/.exec(viewportArg);
        if (!match || !match[1] || !match[2]) {
          printError(`Invalid --viewport value: ${viewportArg}. Expected <width>x<height>`);
          process.exit(1);
        }
        const width = Number(match[1]);
        const height = Number(match[2]);
        if (width <= 0 || height <= 0) {
          printError(`Invalid --viewport value: ${viewportArg}. Width and height must be positive`);
          process.exit(1);
        }
        options.viewport = { width, height };
        break;
      }
      case '--mode': {
        const mode = requireOptionValue(args, ++argIndex, '--mode');
        if (!MODES.includes(mode as NonNullable<RunChecksOptions['mode']>)) {
          printError(`Invalid --mode value: ${mode}. Expected one of: ${MODES.join(', ')}`);
          process.exit(1);
        }
        options.mode = mode as RunChecksOptions['mode'];
        break;
      }
      case '--screenreader': {
        const screenreader = requireOptionValue(args, ++argIndex, '--screenreader');
        if (!SCREENREADERS.includes(screenreader as NonNullable<RunChecksOptions['screenreader']>)) {
          printError(`Invalid --screenreader value: ${screenreader}. Expected one of: ${SCREENREADERS.join(', ')}`);
          process.exit(1);
        }
        options.screenreader = screenreader as RunChecksOptions['screenreader'];
        break;
      }
      case '--output-dir':
        options.outputDir = requireOptionValue(args, ++argIndex, '--output-dir');
        break;
      case '--fail-on-violations':
        options.failOnViolations = true;
        break;
      case '--tags': {
        const tags = requireOptionValue(args, ++argIndex, '--tags').split(',').filter(tag => tag.length > 0);
        if (tags.length === 0) {
          printError('Invalid --tags value: at least one tag is required');
          process.exit(1);
        }
        options.tags = tags;
        break;
      }
    }
  }

  if (!options.url) {
    printError('--url is required');
    process.exit(1);
  }

  const runOptions: RunChecksOptions = {
    ...options,
    url: options.url,
    outputDir: options.outputDir || join(PROJECT_ROOT, 'earl-reports'),
  };

  const run = await runChecksCore(runOptions, automatedChecksCore);

  const violations = run.assertions.filter(assertion => assertion.result.outcome === 'failed').length;
  const passed = run.assertions.filter(assertion => assertion.result.outcome === 'passed').length;
  const cantTell = run.assertions.filter(assertion => assertion.result.outcome === 'cantTell').length;

  const summary: SummaryInfo = {
    total: violations + passed + cantTell,
    critical: violations,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    reportPath: ''
  };
  printSummary(summary);
}

// Only run main when executed directly (not imported)
if (process.argv[1]?.endsWith('/run-checks.ts') === true) {
  main().catch(error => {
    printError(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}

export { runChecksCore, automatedChecksCore } from './automated-checks.js';
export type { RunChecksOptions, AxeResult } from './automated-checks.js';