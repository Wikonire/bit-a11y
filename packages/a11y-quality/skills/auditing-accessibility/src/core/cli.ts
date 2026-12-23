/**
 * @bit-a11y/auditing-accessibility
 * CLI entry point for the auditing-accessibility skill
 */

import { Command } from 'commander';
import { createAuditingAccessibilitySkill } from '../index.js';
import type { AuditConfig, OrganizationType, ProjectType, ProjectScope, OutputFormat, Priority, AuditStatus } from '../types.js';

interface RunOptions {
  orgType: string;
  orgName: string;
  canton?: string;
  legalForm?: string;
  projectType: string;
  scope: string;
  urls?: string[];
  tiers?: string[];
  outputFormats?: string[];
  executiveSummary?: boolean;
  technicalReport?: boolean;
  accessibilityStatement?: boolean;
  remediationRoadmap?: boolean;
}

interface StatusOptions {
  auditId: string;
}

interface ResultsOptions {
  auditId: string;
  format: string;
}

interface GapsOptions {
  auditId: string;
  severity?: string[];
}

interface ReportOptions {
  auditId: string;
  type: string;
  format: string;
}

interface ListOptions {
  status?: string;
  organization?: string;
  limit: string;
  offset: string;
}

interface CancelOptions {
  auditId: string;
}

const program = new Command();

program
  .name('auditing-accessibility')
  .description('Orchestrate full accessibility audits using all a11y skills')
  .version('0.1.0');

program
  .command('run')
  .description('Run a full accessibility audit')
  .requiredOption('--org-type <type>', 'Organization type', 'bund')
  .requiredOption('--org-name <name>', 'Organization name')
  .option('--canton <canton>', 'Canton code (for kanton/gemeinde)')
  .option('--legal-form <form>', 'Legal form')
  .option('--project-type <type>', 'Project type', 'new')
  .option('--scope <scope>', 'Project scope', 'website')
  .option('--urls <urls>', 'Comma-separated URLs to audit', (val: string) => val.split(',').map(part => part.trim()))
  .option('--tiers <tiers>', 'Comma-separated tiers to run (automated,screenReader,manual)', (val: string) => val.split(',').map(part => part.trim()))
  .option('--output-formats <formats>', 'Comma-separated output formats', (val: string) => val.split(',').map(part => part.trim()))
  .option('--executive-summary', 'Generate executive summary', true)
  .option('--technical-report', 'Generate technical report', true)
  .option('--accessibility-statement', 'Generate accessibility statement', true)
  .option('--remediation-roadmap', 'Generate remediation roadmap', true)
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: RunOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const config: AuditConfig = {
      organization: {
        type: options.orgType as OrganizationType,
        name: options.orgName,
        canton: options.canton,
        legalForm: options.legalForm,
      },
      project: {
        type: options.projectType as ProjectType,
        scope: options.scope as ProjectScope,
        wcagTarget: '2.2-aa',
        urls: options.urls || [],
      },
      tiers: {
        automated: options.tiers?.includes('automated') ?? true,
        screenReader: options.tiers?.includes('screenReader') ?? true,
        manual: options.tiers?.includes('manual') ?? true,
      },
      output: {
        formats: (options.outputFormats as OutputFormat[]) || ['html', 'json', 'earl'],
        executiveSummary: options.executiveSummary ?? true,
        technicalReport: options.technicalReport ?? true,
        accessibilityStatement: options.accessibilityStatement ?? true,
        remediationRoadmap: options.remediationRoadmap ?? true,
      },
    };

    const result = await skill.runAuditTool({ config });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('status')
  .description('Get audit status')
  .requiredOption('--audit-id <id>', 'Audit ID')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: StatusOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const result = await skill.getAuditStatusTool({ auditId: options.auditId });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('results')
  .description('Get audit results')
  .requiredOption('--audit-id <id>', 'Audit ID')
  .option('--format <format>', 'Output format', 'json')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ResultsOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const result = await skill.getAuditResultsTool({ auditId: options.auditId, format: options.format as 'json' | 'summary' });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('gaps')
  .description('Get identified gaps')
  .requiredOption('--audit-id <id>', 'Audit ID')
  .option('--severity <severity>', 'Filter by severity (comma-separated)', (val: string) => val.split(',').map(part => part.trim()))
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: GapsOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const result = await skill.getGapsTool({ auditId: options.auditId, severity: options.severity as Priority[] | undefined });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('report')
  .description('Generate a specific report')
  .requiredOption('--audit-id <id>', 'Audit ID')
  .requiredOption('--type <type>', 'Report type', 'executive')
  .option('--format <format>', 'Output format', 'html')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ReportOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const result = await skill.generateReportTool({
      auditId: options.auditId,
      type: options.type as 'executive' | 'technical' | 'accessibility-statement' | 'remediation' | 'all',
      format: options.format as OutputFormat,
    });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('list')
  .description('List all audits')
  .option('--status <status>', 'Filter by status')
  .option('--organization <org>', 'Filter by organization name')
  .option('--limit <limit>', 'Limit results', '50')
  .option('--offset <offset>', 'Offset for pagination', '0')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ListOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const result = await skill.listAuditsTool({
      status: options.status as AuditStatus,
      organization: options.organization,
      limit: parseInt(options.limit, 10),
      offset: parseInt(options.offset, 10),
    });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('cancel')
  .description('Cancel a running audit')
  .requiredOption('--audit-id <id>', 'Audit ID')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: CancelOptions) => {
    const skill = createAuditingAccessibilitySkill();

    const result = await skill.cancelAuditTool({ auditId: options.auditId });
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program.parse();