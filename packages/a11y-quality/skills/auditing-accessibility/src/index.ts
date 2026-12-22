/**
 * @bit-a11y/auditing-accessibility
 * MCP Skill for orchestrating full accessibility audits
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import { AuditOrchestrator } from './core/audit-orchestrator.js';
import type {
  AuditRun,
  AuditOutput,
} from './types.js';

// Re-export types for consumers
export type {
  AuditRun,
  AuditOutput,
  AuditInput,
  AuditConfig,
  OrganizationInfo,
  ProjectInfo,
  JourneyDefinition,
  JourneyStep,
  TiersConfig,
  ScheduleConfig,
  AuditReportOutputConfig,
  OrganizationType,
  ProjectType,
  ProjectScope,
  WCAGTarget,
  AuditTier,
  OutputFormat,
  AuditStatus,
  PhaseStatus,
  AuditPhase,
  AuditPhaseResult,
  CoverageMatrix,
  CoverageCategory,
  Gap,
  Recommendation,
  Priority,
  Effort,
  RemediationItem,
  RemediationRoadmap,
  RunAuditInput,
  GetAuditStatusInput,
  GetAuditResultsInput,
  GetGapsInput,
  GenerateReportInput,
  ListAuditsInput,
  CancelAuditInput,
  CheckState,
  CheckResult,
} from './types.js';

// ============================================
// Zod Schemas for Input Validation
// ============================================

const OrganizationSchema = z.object({
  type: z.enum(['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat']).default('privat'),
  name: z.string().min(1),
  canton: z.string().optional(),
  legalForm: z.string().optional(),
});

const ProjectSchema = z.object({
  type: z.enum(['new', 'existing', 'redesign']).default('existing'),
  scope: z.enum(['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed']).default('website'),
  wcagTarget: z.literal('2.2-aa').default('2.2-aa'),
  urls: z.array(z.string().url()).min(1),
  components: z.array(z.string()).optional(),
  journeys: z.array(z.object({
    name: z.string(),
    description: z.string(),
    steps: z.array(z.object({
      action: z.enum(['navigate', 'click', 'fill', 'select', 'wait', 'assert']),
      target: z.string().optional(),
      value: z.string().optional(),
      expected: z.string().optional(),
    })),
  })).optional(),
});

const TiersSchema = z.object({
  automated: z.boolean().default(true),
  screenReader: z.boolean().default(true),
  manual: z.boolean().default(true),
});

const OutputSchema = z.object({
  formats: z.array(z.enum(['html', 'pdf', 'json', 'earl', 'sarif'])).default(['html', 'json', 'earl']),
  executiveSummary: z.boolean().default(true),
  technicalReport: z.boolean().default(true),
  accessibilityStatement: z.boolean().default(true),
  remediationRoadmap: z.boolean().default(true),
});

const AuditConfigSchema = z.object({
  organization: OrganizationSchema,
  project: ProjectSchema,
  tiers: TiersSchema.optional().default({ automated: true, screenReader: true, manual: true }),
  schedule: z.object({
    automatedFrequency: z.enum(['commit', 'daily', 'weekly']).optional(),
    screenReaderFrequency: z.enum(['nightly', 'weekly']).optional(),
    manualFrequency: z.enum(['pre-release', 'quarterly']).optional(),
  }).optional(),
  output: OutputSchema.optional().default({ 
    formats: ['html', 'json', 'earl'], 
    executiveSummary: true, 
    technicalReport: true, 
    accessibilityStatement: true, 
    remediationRoadmap: true 
  }),
});

const RunAuditInputSchema = z.object({
  config: AuditConfigSchema,
  allowedOrigins: z.array(z.string().url()).optional(),
  existingEarlReports: z.array(z.string()).optional(),
  suppressions: z.array(z.object({
    id: z.string(),
    ruleId: z.string(),
    tool: z.string(),
    selector: z.string(),
    justification: z.string(),
    responsible: z.string(),
    createdAt: z.string(),
    expiresAt: z.string().optional(),
    status: z.enum(['active', 'expired', 'revoked']),
  })).optional(),
  execute: z.boolean().optional(),
  executionOptions: z.object({
    timeout: z.number().optional(),
    headless: z.boolean().optional(),
    workers: z.number().optional(),
    retries: z.number().optional(),
  }).optional(),
});

const GetAuditStatusInputSchema = z.object({
  auditId: z.string().min(1),
});

const GetAuditResultsInputSchema = z.object({
  auditId: z.string().min(1),
  format: z.enum(['json', 'summary']).optional(),
});

const GetGapsInputSchema = z.object({
  auditId: z.string().min(1),
  severity: z.array(z.enum(['critical', 'high', 'medium', 'low'])).optional(),
});

const GenerateReportInputSchema = z.object({
  auditId: z.string().min(1),
  type: z.enum(['executive', 'technical', 'accessibility-statement', 'remediation', 'all']),
  format: z.enum(['html', 'pdf', 'json', 'earl', 'sarif']).optional(),
});

const ListAuditsInputSchema = z.object({
  status: z.enum(['running', 'completed', 'failed', 'partial', 'cancelled']).optional(),
  organization: z.string().optional(),
  limit: z.number().optional(),
  offset: z.number().optional(),
});

const CancelAuditInputSchema = z.object({
  auditId: z.string().min(1),
});

// ============================================
// Skill Class
// ============================================

export class AuditingAccessibilitySkill {
  public readonly name = 'auditing-accessibility';
  public readonly version = '0.1.0';
  public readonly description = 'Orchestrates full accessibility audits using all a11y skills';

  private orchestrator: AuditOrchestrator;

  constructor(reportsDir?: string) {
    this.orchestrator = new AuditOrchestrator(reportsDir);
  }

  // ============================================
  // MCP Tool: run_audit
  // ============================================

  async runAuditTool(args: unknown): Promise<CallToolResult> {
    const input = RunAuditInputSchema.parse(args);
    const result = await this.orchestrator.runAudit(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: get_audit_status
  // ============================================

  async getAuditStatusTool(args: unknown): Promise<CallToolResult> {
    const input = GetAuditStatusInputSchema.parse(args);
    const run = await this.orchestrator.getAuditStatus(input);

    if (!run) {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({ error: 'Audit not found' }, null, 2),
        }],
        isError: true,
      };
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { earlReports, suppressions, coverageMatrix, gaps, explanations, reports, error, ...status } = run;
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(status, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: get_audit_results
  // ============================================

  async getAuditResultsTool(args: unknown): Promise<CallToolResult> {
    const input = GetAuditResultsInputSchema.parse(args);
    const results = await this.orchestrator.getAuditResults(input);

    if (!results) {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({ error: 'Audit not found or not completed' }, null, 2),
        }],
        isError: true,
      };
    }

    if (input.format === 'summary') {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(this.createSummary(results), null, 2),
        }],
      };
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(results, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: get_gaps
  // ============================================

  async getGapsTool(args: unknown): Promise<CallToolResult> {
    const input = GetGapsInputSchema.parse(args);
    const gaps = await this.orchestrator.getGaps(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ gaps, count: gaps.length }, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: generate_report
  // ============================================

  async generateReportTool(args: unknown): Promise<CallToolResult> {
    const input = GenerateReportInputSchema.parse(args);
    const report = await this.orchestrator.generateReport(input);

    if (!report) {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({ error: 'Audit not found or not completed' }, null, 2),
        }],
        isError: true,
      };
    }

    return {
      content: [{
        type: 'text',
        text: report,
      }],
    };
  }

  // ============================================
  // MCP Tool: list_audits
  // ============================================

  async listAuditsTool(args: unknown): Promise<CallToolResult> {
    const input = ListAuditsInputSchema.parse(args);
    const audits = await this.orchestrator.listAudits(input);

    const summary = audits.map(audit => ({
      id: audit.id,
      organization: audit.config.organization.name,
      type: audit.config.organization.type,
      status: audit.status,
      startedAt: audit.startedAt,
      completedAt: audit.completedAt,
      currentPhase: audit.currentPhase,
    }));

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ audits: summary, total: summary.length }, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: cancel_audit
  // ============================================

  async cancelAuditTool(args: unknown): Promise<CallToolResult> {
    const input = CancelAuditInputSchema.parse(args);
    const cancelled = await this.orchestrator.cancelAudit(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ cancelled, auditId: input.auditId }, null, 2),
      }],
    };
  }

  // ============================================
  // Helper: Create Summary
  // ============================================

  private createSummary(results: AuditOutput): object {
    const criticalGaps = results.gaps.filter(gap => gap.severity === 'critical').length;
    const highGaps = results.gaps.filter(gap => gap.severity === 'high').length;

    return {
      auditId: results.auditId,
      organization: results.config.organization.name,
      status: results.status,
      overallState: results.overallState,
      missingMandatoryChecks: results.missingMandatoryChecks,
      startedAt: results.startedAt,
      completedAt: results.completedAt,
      coverage: {
        totalCriteria: results.coverageMatrix.summary.totalCriteria,
        tested: results.coverageMatrix.summary.totalTested,
        passed: results.coverageMatrix.summary.totalPassed,
        failed: results.coverageMatrix.summary.totalFailed,
        gaps: results.coverageMatrix.summary.totalGaps,
        coveragePercent: results.coverageMatrix.summary.coveragePercent,
      },
      gaps: {
        critical: criticalGaps,
        high: highGaps,
        medium: results.gaps.filter(gap => gap.severity === 'medium').length,
        low: results.gaps.filter(gap => gap.severity === 'low').length,
        total: results.gaps.length,
      },
      phases: results.phases.map(phaseResult => ({
        phase: phaseResult.phase,
        status: phaseResult.status,
        duration: phaseResult.completedAt ? new Date(phaseResult.completedAt).getTime() - new Date(phaseResult.startedAt).getTime() : null,
      })),
      reports: {
        executiveSummary: !!results.reports.executiveSummary,
        technicalReport: !!results.reports.technicalReport,
        accessibilityStatement: !!results.reports.accessibilityStatement,
        remediationRoadmap: !!results.reports.remediationRoadmap,
      },
    };
  }

  // ============================================
  // Helper: Format Console Output
  // ============================================

  formatConsoleOutput(run: AuditRun): string {
    const lines: string[] = [];

    lines.push('Accessibility Audit Status');
    lines.push('='.repeat(50));
    lines.push('');

    lines.push(`Audit ID: ${run.id}`);
    lines.push(`Organization: ${run.config.organization.name} (${run.config.organization.type})`);
    lines.push(`Project: ${run.config.project.type} ${run.config.project.scope} (WCAG ${run.config.project.wcagTarget})`);
    lines.push(`Status: ${run.status.toUpperCase()}`);
    lines.push(`Started: ${run.startedAt}`);
    if (run.completedAt) lines.push(`Completed: ${run.completedAt}`);
    lines.push('');

    lines.push('Phases:');
    lines.push('-'.repeat(30));
    for (const phase of run.phases) {
      const statusIcon = phase.status === 'completed' ? '[DONE]' :
                         phase.status === 'running' ? '[RUNNING]' :
                         phase.status === 'failed' ? '[FAILED]' :
                         phase.status === 'skipped' ? '[SKIPPED]' : '[PENDING]';
      lines.push(`  ${statusIcon} ${phase.phase}`);
      if (phase.errors && phase.errors.length > 0) {
        lines.push(`    Error: ${phase.errors.join(', ')}`);
      }
    }
    lines.push('');

    if (run.coverageMatrix) {
      lines.push('Coverage Summary:');
      lines.push('-'.repeat(30));
      lines.push(`  Total Criteria: ${run.coverageMatrix.summary.totalCriteria}`);
      lines.push(`  Tested: ${run.coverageMatrix.summary.totalTested}`);
      lines.push(`  Passed: ${run.coverageMatrix.summary.totalPassed}`);
      lines.push(`  Failed: ${run.coverageMatrix.summary.totalFailed}`);
      lines.push(`  Gaps: ${run.coverageMatrix.summary.totalGaps}`);
      lines.push(`  Coverage: ${run.coverageMatrix.summary.coveragePercent.toFixed(1)}%`);
      lines.push('');
    }

    if (run.gaps && run.gaps.length > 0) {
      const critical = run.gaps.filter(gap => gap.severity === 'critical').length;
      const high = run.gaps.filter(gap => gap.severity === 'high').length;
      lines.push(`Gaps: ${run.gaps.length} total (Critical: ${critical}, High: ${high})`);
    }

    return lines.join('\n');
  }
}

// ============================================
// Factory Function
// ============================================

export function createAuditingAccessibilitySkill(reportsDir?: string): AuditingAccessibilitySkill {
  return new AuditingAccessibilitySkill(reportsDir);
}

// Export Zod schemas for MCP server
export {
  RunAuditInputSchema,
  GetAuditStatusInputSchema,
  GetAuditResultsInputSchema,
  GetGapsInputSchema,
  GenerateReportInputSchema,
  ListAuditsInputSchema,
  CancelAuditInputSchema,
};