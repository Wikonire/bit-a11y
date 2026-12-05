/**
 * Validating A11y Output Skill
 * MCP Skill for validating accessibility of code, documentation, and CLI output
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import type {
  ValidateInput,
  ValidateOutput,
  Violation,
  Rule,
  RuleConfig,
} from './types.js';
import { DEFAULT_RULES } from './types.js';
import { validateValidateInput, mergeRules, getEffectiveSeverity } from './config.js';
import { validateOutput, formatConsoleOutput, formatJsonOutput, formatSarifOutput, getRules } from './core/index.js';

export class ValidatingA11yOutputSkill {
  public readonly name = 'validating-a11y-output';
  public readonly version = '0.1.0';
  public readonly description = 'Validates accessibility of code, documentation, and CLI output';

  /**
   * Validate files against accessibility rules
   */
  async validate(input: ValidateInput): Promise<ValidateOutput> {
    return validateOutput(input);
  }

  /**
   * Get all available rules
   */
  getRules(): Rule[] {
    return getRules();
  }

  /**
   * MCP Tool: validate_output
   */
  async validateOutputTool(args: unknown): Promise<CallToolResult> {
    const input = validateValidateInput(args);
    const result = await this.validate(input);

    const formatted = formatConsoleOutput(result);

    return {
      content: [{
        type: 'text',
        text: formatted,
      }],
      isError: result.summary.errors > 0,
    };
  }

  /**
   * MCP Tool: get_rules
   */
  async getRulesTool(): Promise<CallToolResult> {
    const rules = this.getRules();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(rules.map(r => ({
          id: r.id,
          name: r.name,
          description: r.description,
          category: r.category,
          defaultSeverity: r.defaultSeverity,
        })), null, 2),
      }],
    };
  }

  /**
   * MCP Tool: fix_violations
   */
  async fixViolationsTool(args: unknown): Promise<CallToolResult> {
    const input = validateValidateInput({ ...(args as Record<string, unknown>), fix: true });
    const result = await this.validate(input);

    const formatted = formatConsoleOutput(result);

    return {
      content: [{
        type: 'text',
        text: formatted,
      }],
      isError: result.summary.errors > 0,
    };
  }

  /**
   * MCP Tool: validate_cli_help
   */
  async validateCliHelpTool(args: unknown): Promise<CallToolResult> {
    const { command, args: cliArgs } = args as { command: string; args?: string[] };

    // This would need to actually run the command
    // For now, return placeholder
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          command,
          message: 'CLI help validation not yet implemented - would spawn command and capture --help output',
        }, null, 2),
      }],
    };
  }
}

export function createValidatingA11yOutputSkill(): ValidatingA11yOutputSkill {
  return new ValidatingA11yOutputSkill();
}

export * from './types.js';
export * from './config.js';
export * from './rules/index.js';
export * from './core/index.js';