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

// Import Zod schemas from types.ts (single source of truth)
import {
  ValidateOutputInputSchema,
  FormatFindingInputSchema,
  FormatProgressInputSchema,
  FormatSummaryInputSchema,
  GenerateJSONReportInputSchema,
  GenerateHTMLReportInputSchema,
} from './types.js';

// Shared validation engine
import { createValidationEngine } from '@bit-a11y/a11y-quality-shared/validation';

// ============================================
// Skill Class
// ============================================

function toToolResult(build: () => CallToolResult): Promise<CallToolResult> {
  return new Promise((resolve) => resolve(build()));
}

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
    for (const violation of sharedResult.violations) {
      if (violation.severity === 'off') continue;
      violations.push({
        rule: violation.ruleId as ValidationRuleId,
        line: violation.line ?? 1,
        column: violation.column,
        message: violation.message,
        severity: violation.severity === 'info' ? 'info' : violation.severity,
        suggestion: violation.fixable ? `Auto-fixable: ${violation.replacement}` : undefined,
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

  formatFindingTool(args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
      const input = FormatFindingInputSchema.parse(args);
      const result = formatFinding(input.finding, input.config);

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    });
  }

  // ============================================
  // MCP Tool: format_progress
  // ============================================

  formatProgressTool(args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
      const input = FormatProgressInputSchema.parse(args);
      const result = formatProgress(input.progress, input.config);

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    });
  }

  // ============================================
  // MCP Tool: format_summary
  // ============================================

  formatSummaryTool(args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
      const input = FormatSummaryInputSchema.parse(args);
      const result = formatSummary(input.summary, input.config);

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    });
  }

  // ============================================
  // MCP Tool: detect_tty
  // ============================================

  detectTTYTool(_args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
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
    });
  }

  // ============================================
  // MCP Tool: get_env_color_prefs
  // ============================================

  getEnvColorPrefsTool(_args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
      const result = getColorPreferences();

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    });
  }

  // ============================================
  // MCP Tool: generate_json_report
  // ============================================

  generateJSONReportTool(args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
      const input = GenerateJSONReportInputSchema.parse(args);
      const result = generateJSONReport(input.findings, input.summary, input.tool, input.version);

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    });
  }

  // ============================================
  // MCP Tool: generate_html_report
  // ============================================

  generateHTMLReportTool(args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
      const input = GenerateHTMLReportInputSchema.parse(args);
      const result = generateHTMLReport(input.findings, input.summary, input.options);

      return {
        content: [{
          type: 'text',
          text: result,
        }],
      };
    });
  }

  // ============================================
  // MCP Tool: get_output_schema
  // ============================================

  getOutputSchemaTool(args: unknown): Promise<CallToolResult> {
    return toToolResult(() => {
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
    });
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
      for (const violation of result.violations) {
        lines.push(`  [${violation.severity.toUpperCase()}] Line ${violation.line}: ${violation.message}`);
        if (violation.suggestion) {
          lines.push(`    Suggestion: ${violation.suggestion}`);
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

// Export Zod schemas for MCP server (re-export from types.ts)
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
} from './types.js';

// Re-export formatter functions for external use
export {
  formatFinding,
  formatProgress,
  formatSummary,
  generateJSONReport,
  generateHTMLReport,
  getOutputSchema,
  getAllOutputSchemas,
  getOutputSchemaList,
  validateOutput,
  autoFixOutput,
} from './core/formatter.js';