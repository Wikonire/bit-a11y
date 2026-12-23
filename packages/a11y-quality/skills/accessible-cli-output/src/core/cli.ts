/**
 * @bit-a11y/accessible-cli-output
 * CLI entry point for accessible CLI output skill
 */

import { Command } from 'commander';
import { createAccessibleCLIOutputSkill } from '../index.js';
import { isTTY } from '../types.js';
import type {
  Finding,
  FormattedOutput,
  ProgressInfo,
  SummaryInfo,
  ValidationResult,
} from '../types.js';

interface CliOutputOptions {
  iconFriendly?: boolean;
  screenReader?: boolean;
  srMode?: boolean;
  noColor?: boolean;
}

interface ValidateCommandOptions {
  file?: string;
  srMode?: boolean;
  screenReader?: boolean;
  noColor?: boolean;
}

interface FormatFindingCommandOptions {
  rule: string;
  wcag: string;
  level: string;
  element: string;
  url: string;
  severity: string;
  message?: string;
  nextStep?: string;
  iconFriendly?: boolean;
  screenReader?: boolean;
  noColor?: boolean;
}

interface FormatProgressCommandOptions {
  current: string;
  total: string;
  url: string;
  label?: string;
  iconFriendly?: boolean;
  screenReader?: boolean;
  noColor?: boolean;
}

interface FormatSummaryCommandOptions {
  total: string;
  critical: string;
  high: string;
  medium: string;
  low: string;
  info: string;
  report?: string;
  iconFriendly?: boolean;
  screenReader?: boolean;
  noColor?: boolean;
}

interface ReportCommandOptions {
  input: string;
  output?: string;
  screenReader?: boolean;
  noColor?: boolean;
}

interface JsonCommandOptions extends ReportCommandOptions {
  tool: string;
  version: string;
}

interface HtmlCommandOptions extends ReportCommandOptions {
  title: string;
  lang: string;
}

interface OutputSchemaCommandOptions {
  schema?: string;
  list?: boolean;
  screenReader?: boolean;
  noColor?: boolean;
}
import { readFileAsync, writeFileAsync, resolveSafePath } from '@bit-a11y/a11y-quality-shared';

function buildConfig(options: CliOutputOptions) {
  const config: { iconMode?: 'text'; screenReaderMode?: boolean; useColor?: boolean } = {};
  if (options.iconFriendly) {
    if (!isTTY()) {
      console.warn('Warning: icon mode only makes sense in an interactive terminal');
    }
    config.iconMode = 'text';
  }
  if (options.screenReader || options.srMode) config.screenReaderMode = true;
  if (options.noColor) config.useColor = false;
  return Object.keys(config).length > 0 ? config : undefined;
}

const program = new Command();

program
  .name('accessible-cli-output')
  .description('Format and validate screenreader-accessible CLI output')
  .version('0.1.0');

program
  .command('validate')
  .description('Validate CLI output against accessibility rules')
  .option('--file <path>', 'File to validate (default: stdin)')
  .option('--sr-mode', 'Alias for --screen-reader', false)
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ValidateCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    let text = '';
    if (options.file) {
      text = await readFileAsync(await resolveSafePath(options.file), 'utf-8');
    } else {
      // Read from stdin
      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
        chunks.push(chunk);
      }
      text = Buffer.concat(chunks).toString('utf-8');
    }

    const result = await skill.validateCliOutputTool({ text, config: buildConfig(options) });
    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text) as ValidationResult;
      console.log(skill.formatValidationResult(data));
    }
  });

program
  .command('format-finding')
  .description('Format a single finding as accessible line')
  .requiredOption('--rule <name>', 'Rule name (e.g., color-contrast)')
  .requiredOption('--wcag <criterion>', 'WCAG criterion (e.g., 1.4.3)')
  .requiredOption('--level <level>', 'Conformance level', 'AA')
  .requiredOption('--element <selector>', 'Element selector (e.g., #submit)')
  .requiredOption('--url <url>', 'Page URL')
  .requiredOption('--severity <level>', 'Severity', 'critical')
  .option('--message <msg>', 'Additional message')
  .option('--next-step <step>', 'Next step for remediation')
  .option('--icon-friendly', 'Enable icon-friendly output (text icons like [Pass], [Fail])', false)
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: FormatFindingCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    const finding: Finding = {
      rule: options.rule,
      wcag: options.wcag,
      level: options.level as Finding['level'],
      element: options.element,
      url: options.url,
      severity: options.severity as Finding['severity'],
      message: options.message,
      nextStep: options.nextStep,
    };

    const result = await skill.formatFindingTool({ finding, config: buildConfig(options) });
    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text) as FormattedOutput;
      for (const line of data.lines) {
        console.log(line);
      }
    }
  });

program
  .command('format-progress')
  .description('Format progress line')
  .requiredOption('--current <n>', 'Current step', '1')
  .requiredOption('--total <n>', 'Total steps', '10')
  .requiredOption('--url <url>', 'Current URL')
  .option('--label <label>', 'Optional label')
  .option('--icon-friendly', 'Enable icon-friendly output (text icons like [Pass], [Fail])', false)
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: FormatProgressCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    const progress: ProgressInfo = {
      current: parseInt(options.current, 10),
      total: parseInt(options.total, 10),
      url: options.url,
      label: options.label,
    };

    const result = await skill.formatProgressTool({ progress, config: buildConfig(options) });
    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text) as FormattedOutput;
      for (const line of data.lines) {
        console.log(line);
      }
    }
  });

program
  .command('format-summary')
  .description('Format summary line')
  .requiredOption('--total <n>', 'Total findings', '0')
  .requiredOption('--critical <n>', 'Critical count', '0')
  .requiredOption('--high <n>', 'High count', '0')
  .requiredOption('--medium <n>', 'Medium count', '0')
  .requiredOption('--low <n>', 'Low count', '0')
  .option('--info <n>', 'Info count', '0')
  .option('--report <path>', 'Report file path')
  .option('--icon-friendly', 'Enable icon-friendly output (text icons like [Pass], [Fail])', false)
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: FormatSummaryCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    const summary: SummaryInfo = {
      total: parseInt(options.total, 10),
      critical: parseInt(options.critical, 10),
      high: parseInt(options.high, 10),
      medium: parseInt(options.medium, 10),
      low: parseInt(options.low, 10),
      info: parseInt(options.info, 10),
      reportPath: options.report,
    };

    const result = await skill.formatSummaryTool({ summary, config: buildConfig(options) });
    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text) as FormattedOutput;
      for (const line of data.lines) {
        console.log(line);
      }
    }
  });

program
  .command('json')
  .description('Generate JSON report from findings')
  .requiredOption('--input <file>', 'Input findings JSON file')
  .option('--output <file>', 'Output JSON file (default: stdout)')
  .option('--tool <name>', 'Tool name', 'bit-a11y')
  .option('--version <ver>', 'Tool version', '0.1.0')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: JsonCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    const input = JSON.parse(await readFileAsync(await resolveSafePath(options.input), 'utf-8')) as Finding[] & {
      findings?: Finding[];
      summary?: SummaryInfo;
    };
    const findings: Finding[] = input.findings || input;
    const summary: SummaryInfo = input.summary || {
      total: findings.length,
      critical: findings.filter((finding: Finding) => finding.severity === 'critical').length,
      high: findings.filter((finding: Finding) => finding.severity === 'high').length,
      medium: findings.filter((finding: Finding) => finding.severity === 'medium').length,
      low: findings.filter((finding: Finding) => finding.severity === 'low').length,
      info: findings.filter((finding: Finding) => finding.severity === 'info').length,
    };

    const result = await skill.generateJSONReportTool({ findings, summary, tool: options.tool, version: options.version });
    const content = result.content[0];
    if (content && 'text' in content) {
      const json = content.text;
      if (options.output) {
        await writeFileAsync(await resolveSafePath(options.output, { mustExist: false }), json);
        console.log(`JSON report written to ${options.output}`);
      } else {
        console.log(json);
      }
    }
  });

program
  .command('html')
  .description('Generate accessible HTML report from findings')
  .requiredOption('--input <file>', 'Input findings JSON file')
  .option('--output <file>', 'Output HTML file (default: stdout)')
  .option('--title <title>', 'Report title', 'Accessibility Report')
  .option('--lang <code>', 'Language code', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: HtmlCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    const input = JSON.parse(await readFileAsync(await resolveSafePath(options.input), 'utf-8')) as Finding[] & {
      findings?: Finding[];
      summary?: SummaryInfo;
    };
    const findings: Finding[] = input.findings || input;
    const summary: SummaryInfo = input.summary || {
      total: findings.length,
      critical: findings.filter((finding: Finding) => finding.severity === 'critical').length,
      high: findings.filter((finding: Finding) => finding.severity === 'high').length,
      medium: findings.filter((finding: Finding) => finding.severity === 'medium').length,
      low: findings.filter((finding: Finding) => finding.severity === 'low').length,
      info: findings.filter((finding: Finding) => finding.severity === 'info').length,
    };

    const result = await skill.generateHTMLReportTool({
      findings,
      summary,
      options: { title: options.title, lang: options.lang },
    });
    const content = result.content[0];
    if (content && 'text' in content) {
      const html = content.text;
      if (options.output) {
        await writeFileAsync(await resolveSafePath(options.output, { mustExist: false }), html);
        console.log(`HTML report written to ${options.output}`);
      } else {
        console.log(html);
      }
    }
  });

program
  .command('detect-tty')
  .description('Detect TTY and color preferences')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async () => {
    const skill = createAccessibleCLIOutputSkill();

    const result = await skill.detectTTYTool({});
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('env-color-prefs')
  .description('Get environment color preferences')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async () => {
    const skill = createAccessibleCLIOutputSkill();

    const result = await skill.getEnvColorPrefsTool({});
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('output-schema')
  .description('Get JSON Schema for output structures (Recommendation 3: Document output structure)')
  .option('--schema <name>', 'Schema name (finding, progress, summary, jsonReport, validationResult)')
  .option('--list', 'List available schemas')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: OutputSchemaCommandOptions) => {
    const skill = createAccessibleCLIOutputSkill();

    if (options.list) {
      const result = await skill.getOutputSchemaTool({});
      const content = result.content[0];
      if (content && 'text' in content) {
        const schemas = JSON.parse(content.text) as Record<string, unknown>;
        console.log('Available output schemas:');
        for (const name of Object.keys(schemas)) {
          console.log(`  ${name}`);
        }
      }
      return;
    }

    const result = await skill.getOutputSchemaTool({ schema: options.schema });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program.parse();