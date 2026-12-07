/**
 * @bit-a11y/a11y-quality – run-checks.ts
 * Orchestrates all accessibility checks and produces EARL report
 * Runs in CI (every commit) and locally
 */

import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { formatSummary } from '@bit-a11y/accessible-cli-output';
import type { RunChecksOptions} from './automated-checks.js';
import { runChecksCore, automatedChecksCore } from './automated-checks.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/cli/run-checks.ts --url <url> [options]

Options:
  --url <url>              Target URL to test (required)
  --viewport <wxh>         Viewport size (default: 1280x720)
  --mode <mode>            automatic | manual | screenreader | semiAuto (default: automatic)
  --screenreader <sr>      nvda | voiceover (for regression tests)
  --output-dir <dir>       Output directory for EARL reports
  --fail-on-violations     Exit code 1 if violations found
  --tags <tags>            axe-core tags (comma-separated, default: wcag2aa)
  --help, -h               Show this help
`);
    return;
  }

  const options: RunChecksOptions = {};
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--url':
        options.url = args[++i];
        break;
      case '--viewport': {
        const [w, h] = args[++i].split('x').map(Number);
        options.viewport = { width: w, height: h };
        break;
      }
      case '--mode':
        options.mode = args[++i] as RunChecksOptions['mode'];
        break;
      case '--screenreader':
        options.screenreader = args[++i] as RunChecksOptions['screenreader'];
        break;
      case '--output-dir':
        options.outputDir = args[++i];
        break;
      case '--fail-on-violations':
        options.failOnViolations = true;
        break;
      case '--tags':
        options.tags = args[++i].split(',');
        break;
    }
  }

  if (!options.url) {
    console.error('Error: --url is required');
    process.exit(1);
  }

  options.outputDir = options.outputDir || join(PROJECT_ROOT, 'earl-reports');

  const run = await runChecksCore(options, automatedChecksCore);

  const violations = run.assertions.filter(a => a.outcome === 'failed').length;
  const passed = run.assertions.filter(a => a.outcome === 'passed').length;
  const cantTell = run.assertions.filter(a => a.outcome === 'cantTell').length;

  const summaryLine = formatSummary({
    total: violations + passed + cantTell,
    critical: violations,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    reportPath: ''
  });
  console.log('');
  console.log(summaryLine.lines[0]);
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { runChecksCore, automatedChecksCore, RunChecksOptions } from './automated-checks.js';
export type { AxeResult } from './automated-checks.js';