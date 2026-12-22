/**
 * @bit-a11y/a11y-quality – run-checks.ts
 * Orchestrates all accessibility checks and produces EARL report
 * Runs in CI (every commit) and locally
 */

import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { printError, printSummary, type SummaryInfo } from './accessible-output.js';
import type { RunChecksOptions} from './automated-checks.js';
import { runChecksCore, automatedChecksCore } from './automated-checks.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');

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
    console.log('  --tags <tags>            axe-core tags (comma-separated, default: wcag2aa)');
    console.log('  --help, -h               Show this help');
    return;
  }

  const options: RunChecksOptions = {};
  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    switch (args[argIndex]) {
      case '--url':
        options.url = args[++argIndex];
        break;
      case '--viewport': {
        const [width, height] = args[++argIndex].split('x').map(Number);
        options.viewport = { width: width, height: height };
        break;
      }
      case '--mode':
        options.mode = args[++argIndex] as RunChecksOptions['mode'];
        break;
      case '--screenreader':
        options.screenreader = args[++argIndex] as RunChecksOptions['screenreader'];
        break;
      case '--output-dir':
        options.outputDir = args[++argIndex];
        break;
      case '--fail-on-violations':
        options.failOnViolations = true;
        break;
      case '--tags':
        options.tags = args[++argIndex].split(',');
        break;
    }
  }

  if (!options.url) {
    printError('--url is required');
    process.exit(1);
  }

  options.outputDir = options.outputDir || join(PROJECT_ROOT, 'earl-reports');

  const run = await runChecksCore(options, automatedChecksCore);

  const violations = run.assertions.filter(assertion => assertion.outcome === 'failed').length;
  const passed = run.assertions.filter(assertion => assertion.outcome === 'passed').length;
  const cantTell = run.assertions.filter(assertion => assertion.outcome === 'cantTell').length;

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
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { runChecksCore, automatedChecksCore, RunChecksOptions } from './automated-checks.js';
export type { AxeResult } from './automated-checks.js';