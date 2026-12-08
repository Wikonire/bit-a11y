/**
 * CLI for explaining accessibility test results
 */

import { Command } from 'commander';
import { generateExplanations, explainAssertion } from './explainer.js';
import { writeFile, ensureDir } from '@bit-a11y/a11y-quality-shared';
import * as path from 'path';

const program = new Command();

program
  .name('explain-a11y')
  .description('Generate fact-checked explanations from EARL accessibility test results')
  .version('0.1.0');

const explainCmd = program
  .command('explain')
  .description('Generate explanations from EARL report(s)')
  .requiredOption('-r, --reports <paths...>', 'EARL report file paths')
  .requiredOption('-a, --audience <developer|product-owner|executive|screenreader-user>', 'Target audience')
  .option('-l, --language <de|fr|it|en>', 'Language', 'de')
  .option('--include-passes', 'Include passed assertions', false)
  .option('--no-suppressed', 'Exclude suppressed assertions')
  .option('-o, --output <file>', 'Output file (default: stdout)')
  .option('--max-length <number>', 'Maximum token length for LLM consumption')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options) => {
    try {
      const input = {
        earlReportPaths: options.reports,
        audience: options.audience,
        language: options.language,
        includePasses: options.includePasses,
        includeSuppressed: !options.noSuppressed,
        maxLength: options.maxLength ? parseInt(options.maxLength, 10) : undefined,
      };

      console.log('Generating explanations...');
      console.log(`Audience: ${options.audience}`);
      console.log(`Language: ${options.language}`);
      console.log(`Reports: ${options.reports.join(', ')}`);

      const result = await generateExplanations(input);

      const output = JSON.stringify(result, null, 2);

      if (options.output) {
        await ensureDir(path.dirname(options.output));
        await writeFile(options.output, output);
        console.log(`Explanations written to: ${options.output}`);
      } else {
        console.log(output);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

const explainAssertionCmd = program
  .command('explain-assertion')
  .description('Explain a single assertion by ID')
  .requiredOption('-i, --assertion-id <id>', 'Assertion ID')
  .requiredOption('-r, --report <path>', 'EARL report path')
  .requiredOption('-a, --audience <developer|product-owner|executive|screenreader-user>', 'Target audience')
  .option('-l, --language <de|fr|it|en>', 'Language', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options) => {
    try {
      const explanation = await explainAssertion(
        options.assertionId,
        options.report,
        options.audience,
        options.language
      );

      if (explanation) {
        console.log(JSON.stringify(explanation, null, 2));
      } else {
        console.error(`Assertion ${options.assertionId} not found in ${options.report}`);
        process.exit(1);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('templates')
  .description('List available explanation templates')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async () => {
    try {
      const { DEFAULT_TEMPLATES } = await import('../types.js');
      console.log(JSON.stringify(DEFAULT_TEMPLATES.map(t => ({
        id: t.id,
        name: t.name,
        audience: t.audience,
        language: t.language,
        type: t.type,
      })), null, 2));
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();