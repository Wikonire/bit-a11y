/**
 * @bit-a11y/accessible-cli-output
 * MCP Skill for accessible CLI output formatting and validation
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import {
  formatFinding,
  formatProgress,
  formatSummary,
  generateJSONReport,
  generateHTMLReport,
  getOutputSchema,
  getAllOutputSchemas,
  getOutputSchemaList,
  type OutputSchemaKey,
} from './core/formatter.js';

import {
  getColorPreferences,
  isTTY,
} from './types.js';

import type {
  ValidationResult,
  ValidationRuleId,
  ValidationViolation,
} from './types.js';

// Shared validation engine
import {
  createValidationEngine,
  formatFlatOutput,
  type Violation,
  type ValidateOutput as SharedValidateOutput,
  type OutputFormat,
} from '@bit-a11y/a11y-quality-shared/validation';

// ============================================
// Zod Schemas for Input Validation
// ============================================

const FindingSchema = z.object({
  rule: z.string().min(1),
  wcag: z.string().regex(/^\d+\.\d+\.\d+$/),
  level: z.enum(['A', 'AA', 'AAA']),
  element: z.string().min(1),
  url: z.string().url(),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  message: z.string().optional(),
  nextStep: z.string().optional(),
});

const ProgressSchema = z.object({
  current: z.number().int().positive(),
  total: z.number().int().positive(),
  url: z.string().url(),
  label: z.string().optional(),
});

const SummarySchema = z.object({
  total: z.number().int().nonnegative(),
  critical: z.number().int().nonnegative(),
  high: z.number().int().nonnegative(),
  medium: z.number().int().nonnegative(),
  low: z.number().int().nonnegative(),
  info: z.number().int().nonnegative(),
  reportPath: z.string().optional(),
});

const ConfigSchema = z.object({
  screenReaderMode: z.boolean().optional(),
  forceTextOnly: z.boolean().optional(),
  iconMode: z.enum(['none', 'text']).optional(),
  labels: z.object({
    error: z.string(),
    warning: z.string(),
    ok: z.string(),
    info: z.string(),
  }).optional(),
  progressTemplate: z.string().optional(),
  summaryTemplate: z.string().optional(),
  useColor: z.boolean().optional(),
});

const ValidateOutputInputSchema = z.object({
  text: z.string(),
  config: ConfigSchema.optional(),
});

const FormatFindingInputSchema = z.object({
  finding: FindingSchema,
  config: ConfigSchema.optional(),
});

const FormatProgressInputSchema = z.object({
  progress: ProgressSchema,
  config: ConfigSchema.optional(),
});

const FormatSummaryInputSchema = z.object({
  summary: SummarySchema,
  config: ConfigSchema.optional(),
});

const GenerateJSONReportInputSchema = z.object({
  findings: z.array(FindingSchema),
  summary: SummarySchema,
  tool: z.string().optional(),
  version: z.string().optional(),
});

const GenerateHTMLReportInputSchema = z.object({
  findings: z.array(FindingSchema),
  summary: SummarySchema,
  options: z.object({
    title: z.string().optional(),
    lang: z.string().optional(),
    includeStyles: z.boolean().optional(),
  }).optional(),
});

// ============================================
// Skill Class
// ============================================

export class AccessibleCLIOutputSkill {
  public readonly name = 'accessible-cli-output';
  public readonly version = '0.1.0';
  public readonly description = 'Formats and validates screenreader-accessible CLI output (linear, flat text stream)';

  async validateCliOutputTool(args: unknown): Promise<CallToolResult> {
    const input = ValidateOutputInputSchema.parse(args);
    
    // Use shared validation engine with CLI-specific rules
    const engine = createValidationEngine();
    const sharedResult = await engine.validate({
      content: input.text,
      format: 'flat', // CLI mode uses flat output
    });
    
    // Convert shared result to skill-specific format
    // Filter out 'off' severity and map to local types
    const violations: ValidationViolation[] = [];
    for (const v of sharedResult.violations) {
      if (v.severity === 'off') continue;
      violations.push({
        rule: v.ruleId as ValidationRuleId,
        line: v.line ?? 1,
        column: v.column,
        message: v.message,
        severity: v.severity === 'info' ? 'info' : (v.severity as 'error' | 'warning' | 'info'),
        suggestion: v.fixable ? `Auto-fixable: ${v.replacement}` : undefined,
      });
    }
    
    const errors = violations.filter(violation => violation.severity === 'error').length;
    const warnings = violations.filter(violation => violation.severity === 'warning').length;
    
    const result: ValidationResult = {
      passed: sharedResult.passed,
      violations,
      summary: { errors, warnings },
    };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: format_finding
  // ============================================

  async formatFindingTool(args: unknown): Promise<CallToolResult> {
    const input = FormatFindingInputSchema.parse(args);
    const result = formatFinding(input.finding, input.config);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: format_progress
  // ============================================

  async formatProgressTool(args: unknown): Promise<CallToolResult> {
    const input = FormatProgressInputSchema.parse(args);
    const result = formatProgress(input.progress, input.config);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: format_summary
  // ============================================

  async formatSummaryTool(args: unknown): Promise<CallToolResult> {
    const input = FormatSummaryInputSchema.parse(args);
    const result = formatSummary(input.summary, input.config);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: detect_tty
  // ============================================

  async detectTTYTool(_args: unknown): Promise<CallToolResult> {
    const result = {
      isTTY: isTTY(),
      colorPrefs: getColorPreferences(),
    };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: get_env_color_prefs
  // ============================================

  async getEnvColorPrefsTool(_args: unknown): Promise<CallToolResult> {
    const result = getColorPreferences();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: generate_json_report
  // ============================================

  async generateJSONReportTool(args: unknown): Promise<CallToolResult> {
    const input = GenerateJSONReportInputSchema.parse(args);
    const result = generateJSONReport(input.findings, input.summary, input.tool, input.version);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool: generate_html_report
  // ============================================

  async generateHTMLReportTool(args: unknown): Promise<CallToolResult> {
    const input = GenerateHTMLReportInputSchema.parse(args);
    const result = generateHTMLReport(input.findings, input.summary, input.options);

    return {
      content: [{
        type: 'text',
        text: result,
      }],
    };
  }

  // ============================================
  // MCP Tool: get_output_schema
  // ============================================

  async getOutputSchemaTool(args: unknown): Promise<CallToolResult> {
    const input = z.object({
      schema: z.enum(getOutputSchemaList() as [string, ...string[]]).optional(),
    }).parse(args);

    if (input.schema) {
      const schema = getOutputSchema(input.schema as OutputSchemaKey);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(schema, null, 2),
        }],
      };
    }

    const allSchemas = getAllOutputSchemas();
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(allSchemas, null, 2),
      }],
    };
  }

  // ============================================
  // Console Output Formatting
  // ============================================

  formatValidationResult(result: ValidationResult): string {
    const lines: string[] = [];

    lines.push('Accessible CLI Output Validation');
    lines.push('='.repeat(50));
    lines.push('');

    if (result.passed) {
      lines.push('Status: PASSED');
    } else {
      lines.push('Status: FAILED');
    }
    lines.push(`Errors: ${result.summary.errors} | Warnings: ${result.summary.warnings}`);
    lines.push('');

    if (result.violations.length > 0) {
      lines.push('Violations:');
      lines.push('-'.repeat(30));
      for (const v of result.violations) {
        lines.push(`  [${v.severity.toUpperCase()}] Line ${v.line}: ${v.message}`);
        if (v.suggestion) {
          lines.push(`    Suggestion: ${v.suggestion}`);
        }
      }
    }

    return lines.join('\n');
  }
}

// ============================================
// Factory Function
// ============================================

export function createAccessibleCLIOutputSkill(): AccessibleCLIOutputSkill {
  return new AccessibleCLIOutputSkill();
}

// ============================================
// Export Types
// ============================================

export type {
  AccessibleCLIConfig,
  Finding,
  ProgressInfo,
  SummaryInfo,
  FormattedOutput,
  ValidationResult,
  ValidationViolation,
  ValidationRuleId,
  JSONReport,
  HTMLReportOptions,
  ColorPreferences,
} from './types.js';

// Export Zod schemas for MCP server
export {
  FindingSchema,
  ProgressSchema,
  SummarySchema,
  ConfigSchema,
  ValidateOutputInputSchema,
  FormatFindingInputSchema,
  FormatProgressInputSchema,
  FormatSummaryInputSchema,
  GenerateJSONReportInputSchema,
  GenerateHTMLReportInputSchema,
};