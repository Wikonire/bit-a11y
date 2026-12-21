/**
 * Recording Accessibility Results Skill
 * MCP Skill for recording and aggregating accessibility test results into EARL 1.0
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { resolveSafePath, logWriteAccess } from '@bit-a11y/a11y-quality-shared';
import { z } from 'zod';

import type {
  EARLReport,
  RecordingInput,
  CoverageMatrix,
} from './types.js';
import {
  createEARLReport,
  mergeEARLReports,
  loadEARLReport,
  listEARLReports,
  generateCoverageMatrix,
  processSuppressions,
} from './core/recorder.js';
export {
  diffReports,
  writeDiffOutput,
  loadReport,
  assertionKey,
  normalizeLocation,
} from './core/diff.js';
export type { DiffChange, DiffResult } from '@bit-a11y/a11y-quality-shared';
import { validateRecordingInput, validateMergeOptions } from './config.js';

// Re-export types for consumers
export type {
  EARLReport,
  RecordingInput,
  CoverageMatrix,
  SuppressionEntry,
  SuppressionReportEntry,
  SuppressionEvaluationState,
  EARLAssertion,
  EARLOutcome,
  TestMode,
  AgentType,
  TestSubject,
  TestCriterion,
  Result,
  Agent,
  TestEnvironment,
  CoverageSummary,
} from './types.js';

const RecordingInputSchema = z.object({
  source: z.enum(['axe', 'playwright', 'vsr', 'nvda', 'voiceover', 'orca', 'manual', 'merged']),
  rawResults: z.any(),
  context: z.object({
    url: z.string().url(),
    commit: z.string(),
    branch: z.string(),
    toolVersions: z.record(z.string(), z.string()),
    environment: z.object({
      os: z.string(),
      browser: z.string(),
      screenreader: z.string().optional(),
      screenreaderVersion: z.string().optional(),
    }),
    wcagBaseline: z.array(z.string()),
  }),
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
});

const SuppressionEntrySchema = z.object({
  id: z.string(),
  ruleId: z.string(),
  tool: z.string(),
  selector: z.string(),
  justification: z.string(),
  responsible: z.string(),
  createdAt: z.string(),
  expiresAt: z.string().optional(),
  status: z.enum(['active', 'expired', 'revoked']),
});

export class RecordingA11yResultsSkill {
  public readonly name = 'recording-a11y-results';
  public readonly version = '0.1.0';
  public readonly description = 'Records and aggregates accessibility test results into EARL 1.0 JSON-LD';

  /**
   * Create EARL report from raw results
   */
  async createReport(input: RecordingInput): Promise<{ report: EARLReport; filepath: string }> {
    const validatedInput = validateRecordingInput(input);
    return createEARLReport({ input: validatedInput });
  }

  /**
   * Merge multiple EARL reports
   */
  async mergeReports(reportPaths: string[], options?: { deduplicate?: boolean; strategy?: 'newest' | 'strict' | 'manual'; outputPath?: string }): Promise<{ report: EARLReport; filepath: string }> {
    const validatedOptions = validateMergeOptions(options ?? {});
    return mergeEARLReports(reportPaths, validatedOptions);
  }

  /**
   * Load and validate EARL report
   */
  async loadReport(filepath: string): Promise<EARLReport> {
    return loadEARLReport(filepath);
  }

  /**
   * List available EARL reports
   */
  async listReports(dir?: string): Promise<string[]> {
    return listEARLReports(dir ?? 'earl-reports');
  }

  /**
   * Generate coverage matrix from EARL reports
   */
  async generateCoverageMatrix(reportPaths: string[], wcagBaseline: string[], outputPath?: string): Promise<{ matrix: CoverageMatrix; filepath: string }> {
    return generateCoverageMatrix({ earlReports: reportPaths, wcagBaseline, outputPath });
  }

  /**
   * MCP Tool: create_earl_report
   * Creates EARL report from raw results
   */
  async createEarlReportTool(args: unknown): Promise<CallToolResult> {
    const input = RecordingInputSchema.parse(args);
    const { report, filepath } = await this.createReport(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          filepath,
          assertions: report.assertions.length,
          coverageSummary: report.coverageSummary,
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: merge_earl_reports
   * Merges multiple EARL reports
   */
  async mergeEarlReportsTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      reportPaths: z.array(z.string()).min(2),
      deduplicate: z.boolean().default(true),
      strategy: z.enum(['newest', 'strict', 'manual']).default('newest'),
      outputPath: z.string().optional(),
    });
    const { reportPaths, deduplicate, strategy, outputPath } = schema.parse(args);

    const { report, filepath } = await this.mergeReports(reportPaths, { deduplicate, strategy, outputPath });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          filepath,
          assertions: report.assertions.length,
          coverageSummary: report.coverageSummary,
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: load_earl_report
   * Loads and validates an EARL report
   */
  async loadEarlReportTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({ filepath: z.string() });
    const { filepath } = schema.parse(args);

    const report = await this.loadReport(filepath);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          filepath,
          assertions: report.assertions.length,
          generatedAt: report.generatedAt,
          commit: report.commit,
          branch: report.branch,
          coverageSummary: report.coverageSummary,
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: list_earl_reports
   * Lists available EARL reports
   */
  async listEarlReportsTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({ dir: z.string().optional() });
    const { dir } = schema.parse(args);

    const reports = await this.listReports(dir);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(reports, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: generate_coverage_matrix
   * Generates coverage matrix from EARL reports
   */
  async generateCoverageMatrixTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      reportPaths: z.array(z.string()).min(1),
      wcagBaseline: z.array(z.string()),
      outputPath: z.string().optional(),
    });
    const { reportPaths, wcagBaseline, outputPath } = schema.parse(args);

    const { matrix, filepath } = await this.generateCoverageMatrix(reportPaths, wcagBaseline, outputPath);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          filepath,
          totalAssertions: matrix.totalAssertions,
          summary: matrix.summary,
          matrix: matrix.matrix,
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: add_suppression
   * Adds entry to suppression register (returns updated report)
   */
  async addSuppressionTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      reportPath: z.string(),
      suppression: SuppressionEntrySchema,
    });
    const { reportPath, suppression } = schema.parse(args);
    const safeReportPath = await resolveSafePath(reportPath);

    const report = await this.loadReport(safeReportPath);

    processSuppressions(report, [suppression]);
    const evaluation = report.suppressionReport?.find(entry => entry.id === suppression.id);

    // Save updated report
    const { writeFile } = await import('fs/promises');
    await writeFile(safeReportPath, JSON.stringify(report, null, 2));
    logWriteAccess('recording-a11y-results:add_suppression', safeReportPath);

    const state = evaluation?.state ?? 'invalid';
    const payload = {
      reportPath,
      suppressionId: suppression.id,
      state,
      reason: evaluation?.reason,
      matchedAssertions: evaluation?.assertionIds.length ?? 0,
    };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(payload, null, 2),
      }],
      ...(state === 'invalid' ? { isError: true } : {}),
    };
  }

  /**
   * Get MCP tool definitions
   */
  getTools() {
    return [
      {
        name: 'create_earl_report',
        description: 'Creates EARL 1.0 report from raw test results (axe, Playwright, VSR, SR, manual)',
        inputSchema: RecordingInputSchema,
        handler: this.createEarlReportTool.bind(this),
      },
      {
        name: 'merge_earl_reports',
        description: 'Merges multiple EARL reports into one with deduplication',
        inputSchema: z.object({
          reportPaths: z.array(z.string()).min(2),
          deduplicate: z.boolean().default(true),
          strategy: z.enum(['newest', 'strict', 'manual']).default('newest'),
          outputPath: z.string().optional(),
        }),
        handler: this.mergeEarlReportsTool.bind(this),
      },
      {
        name: 'load_earl_report',
        description: 'Loads and validates an EARL report',
        inputSchema: z.object({ filepath: z.string() }),
        handler: this.loadEarlReportTool.bind(this),
      },
      {
        name: 'list_earl_reports',
        description: 'Lists available EARL reports in directory',
        inputSchema: z.object({ dir: z.string().optional() }),
        handler: this.listEarlReportsTool.bind(this),
      },
      {
        name: 'generate_coverage_matrix',
        description: 'Generates WCAG coverage matrix from EARL reports',
        inputSchema: z.object({
          reportPaths: z.array(z.string()).min(1),
          wcagBaseline: z.array(z.string()),
          outputPath: z.string().optional(),
        }),
        handler: this.generateCoverageMatrixTool.bind(this),
      },
      {
        name: 'add_suppression',
        description: 'Adds suppression entry to an EARL report',
        inputSchema: z.object({
          reportPath: z.string(),
          suppression: SuppressionEntrySchema,
        }),
        handler: this.addSuppressionTool.bind(this),
      },
    ];
  }
}

export function createRecordingA11yResultsSkill(): RecordingA11yResultsSkill {
  return new RecordingA11yResultsSkill();
}

export * from './types.js';
export * from './config.js';
export * from './core/index.js';