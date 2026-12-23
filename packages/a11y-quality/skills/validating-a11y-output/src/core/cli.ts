/**
 * CLI for validating accessibility output
 */

import { Command } from 'commander';
import type { RuleConfig } from '../types.js';
import { validateOutput, formatConsoleOutput, formatJsonOutput, formatSarifOutput, getRules } from './validator.js';

interface ValidateCliOptions {
  paths: string[];
  rules?: string;
  format: string;
  ignore?: string[];
  screenReader: boolean;
  color: boolean;
}

const program = new Command();

program
  .name('validate-a11y-output')
  .description('Validate accessibility of code, documentation, and CLI output')
  .version('0.1.0');

program
  .command('validate')
  .description('Validate files against accessibility rules')
  .requiredOption('-p, --paths <paths...>', 'Files or glob patterns to validate')
  .option('-r, --rules <json>', 'Rule overrides as JSON: [{"id":"rule-id","severity":"error"}]')
  .option('--format <console|json|sarif>', 'Output format', 'console')
  .option('--ignore <patterns...>', 'Glob patterns to ignore')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ValidateCliOptions) => {
    try {
      const rules = options.rules ? JSON.parse(options.rules) as RuleConfig[] : undefined;

      const input = {
        paths: options.paths,
        rules,
        fix: false,
        format: options.format as 'console' | 'json' | 'sarif',
        ignorePatterns: options.ignore,
      };

      console.log('Validating accessibility output...');
      console.log(`Paths: ${options.paths.join(', ')}`);

      const result = await validateOutput(input);

      let output: string;
      switch (options.format) {
        case 'json':
          output = formatJsonOutput(result);
          break;
        case 'sarif':
          output = formatSarifOutput(result);
          break;
        default:
          output = formatConsoleOutput(result);
      }

      console.log(output);

      if (result.summary.errors > 0) {
        process.exit(1);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('rules')
  .description('List all available validation rules')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(() => {
    const rules = getRules();
    console.log(JSON.stringify(rules.map(rule => ({
      id: rule.id,
      name: rule.name,
      description: rule.description,
      category: rule.category,
      defaultSeverity: rule.defaultSeverity,
    })), null, 2));
  });

program.parse();