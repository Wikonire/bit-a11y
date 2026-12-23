/**
 * CLI for recording accessibility test results
 */

import { Command } from 'commander';
import { createEARLReport, mergeEARLReports, listEARLReports, generateCoverageMatrix } from './recorder.js';
import type { RecordingInput } from '../types.js';

const program = new Command();

program
  .name('record-earl')
  .description('Record and aggregate accessibility test results into EARL 1.0')
  .version('0.1.0');

program
  .command('create')
  .description('Create EARL report from raw results')
  .requiredOption('-s, --source <axe|playwright|vsr|nvda|voiceover|orca|manual>', 'Source tool')
  .requiredOption('-i, --input <file>', 'Raw results JSON file')
  .requiredOption('-u, --url <url>', 'Tested URL')
  .requiredOption('--commit <hash>', 'Git commit hash')
  .requiredOption('--branch <name>', 'Git branch')
  .option('--tool-versions <json>', 'Tool versions as JSON', '{}')
  .option('--env-os <os>', 'OS', 'unknown')
  .option('--env-browser <browser>', 'Browser', 'unknown')
  .option('--env-sr <screenreader>', 'Screenreader')
  .option('--env-sr-version <version>', 'Screenreader version')
  .option('--wcag-baseline <criteria...>', 'WCAG baseline criteria', ['1.1.1', '1.3.1', '2.1.1', '2.4.3', '4.1.2'])
  .option('-o, --output <path>', 'Output file path')
  .option('--project-root <path>', 'Project root', process.cwd())
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false);

program
  .command('merge')
  .description('Merge multiple EARL reports')
  .requiredOption('-r, --reports <files...>', 'EARL report files to merge')
  .option('--strategy <newest|strict|manual>', 'Deduplication strategy', 'newest')
  .option('-o, --output <path>', 'Output file path')
  .option('--project-root <path>', 'Project root', process.cwd())
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false);

program
  .command('list')
  .description('List available EARL reports')
  .option('--dir <path>', 'Directory to search', 'earl-reports')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false);

program
  .command('coverage')
  .description('Generate coverage matrix from EARL reports')
  .requiredOption('-r, --reports <files...>', 'EARL report files')
  .option('--wcag-baseline <criteria...>', 'WCAG baseline criteria', ['1.1.1', '1.3.1', '2.1.1', '2.4.3', '4.1.2'])
  .option('-o, --output <path>', 'Output file path')
  .option('--project-root <path>', 'Project root', process.cwd())
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false);

type CliOptions = {
  source: RecordingInput['source'];
  input: string;
  url: string;
  commit: string;
  branch: string;
  toolVersions: string;
  envOs: string;
  envBrowser: string;
  envSr?: string;
  envSrVersion?: string;
  wcagBaseline: string[];
  output?: string;
  projectRoot: string;
  reports: string[];
  strategy: 'newest' | 'strict' | 'manual';
  dir: string;
  screenReader: boolean;
  color: boolean;
};

function parseToolVersions(value: string): Record<string, string> {
  const parsed = JSON.parse(value) as unknown;
  return parsed as Record<string, string>;
}

async function main() {
  program.parse();
  const options = program.opts<CliOptions>();
  const command = program.args[0];

  try {
    switch (command) {
      case 'create': {
        const fs = await import('fs/promises');
        const rawResults = JSON.parse(await fs.readFile(options.input, 'utf-8')) as unknown;

        const toolVersions = parseToolVersions(options.toolVersions);

        const input = {
          source: options.source,
          rawResults,
          context: {
            url: options.url,
            commit: options.commit,
            branch: options.branch,
            toolVersions,
            environment: {
              os: options.envOs,
              browser: options.envBrowser,
              screenreader: options.envSr,
              screenreaderVersion: options.envSrVersion,
            },
            wcagBaseline: options.wcagBaseline,
          },
        };

        const { filepath } = await createEARLReport({
          input,
          outputPath: options.output,
          projectRoot: options.projectRoot,
        });

        console.log(`✅ EARL report created: ${filepath}`);
        break;
      }

      case 'merge': {
        const { filepath } = await mergeEARLReports(options.reports, {
          strategy: options.strategy,
          outputPath: options.output,
        });

        console.log(`✅ Merged EARL report: ${filepath}`);
        break;
      }

      case 'list': {
        const reports = await listEARLReports(options.dir);
        if (reports.length === 0) {
          console.log('No EARL reports found');
        } else {
          console.log('EARL Reports:');
          for (const report of reports) {
            console.log(`  ${report}`);
          }
        }
        break;
      }

      case 'coverage': {
        const { filepath } = await generateCoverageMatrix({
          earlReports: options.reports,
          wcagBaseline: options.wcagBaseline,
          outputPath: options.output,
          projectRoot: options.projectRoot,
        });

        console.log(`✅ Coverage matrix: ${filepath}`);
        break;
      }

      default:
        console.log('Unknown command. Use --help for usage.');
        process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  void main();
}