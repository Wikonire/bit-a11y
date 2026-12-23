/**
 * CLI for explaining accessibility test results
 */

import { Command } from 'commander';
import { generateExplanations, explainAssertion } from './explainer.js';
import { writeFile, ensureDir } from '@bit-a11y/a11y-quality-shared';
import * as path from 'path';
import type { Audience, Language } from '../types.js';

interface ExplainOptions {
  reports: string[];
  audience: Audience;
  language: Language;
  includePasses: boolean;
  noSuppressed?: boolean;
  output?: string;
  maxLength?: string;
  screenReader: boolean;
  color: boolean;
}

interface ExplainAssertionOptions {
  assertionId: string;
  report: string;
  audience: Audience;
  language: Language;
  screenReader: boolean;
  color: boolean;
}

const program = new Command();

program
  .name('explain-a11y')
  .description('Generate fact-checked explanations from EARL accessibility test results')
  .version('0.1.0');

program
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
  .action(async (options: ExplainOptions) => {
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
        ensureDir(path.dirname(options.output));
        writeFile(options.output, output);
        console.log(`Explanations written to: ${options.output}`);
      } else {
        console.log(output);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('explain-assertion')
  .description('Explain a single assertion by ID')
  .requiredOption('-i, --assertion-id <id>', 'Assertion ID')
  .requiredOption('-r, --report <path>', 'EARL report path')
  .requiredOption('-a, --audience <developer|product-owner|executive|screenreader-user>', 'Target audience')
  .option('-l, --language <de|fr|it|en>', 'Language', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ExplainAssertionOptions) => {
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
      console.log(JSON.stringify(DEFAULT_TEMPLATES.map(template => ({
        id: template.id,
        name: template.name,
        audience: template.audience,
        language: template.language,
        type: template.type,
      })), null, 2));
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();