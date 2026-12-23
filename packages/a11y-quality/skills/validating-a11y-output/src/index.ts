/**
 * Validating A11y Output Skill
 * MCP Skill for validating accessibility of code, documentation, and CLI output
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import type {
  ValidateInput,
  ValidateOutput,
  Rule,
} from './types.js';
import { validateValidateInput } from './config.js';
import { validateOutput, formatConsoleOutput, getRules } from './core/index.js';

export class ValidatingA11yOutputSkill {
  public readonly name = 'validating-a11y-output';
  public readonly version = '0.1.0';
  public readonly description = 'Validates accessibility of code, documentation, and CLI output';

  /**
   * Validate files against accessibility rules
   */
  async validate(input: ValidateInput): Promise<ValidateOutput> {
    return validateOutput({ ...input, fix: false });
  }

  private async validateWithFix(input: ValidateInput): Promise<ValidateOutput> {
    return validateOutput({ ...input, fix: true });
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
    const input = validateValidateInput({ ...(args as Record<string, unknown>), fix: false });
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
    await Promise.resolve();
    const rules = this.getRules();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(rules.map(rule => ({
          id: rule.id,
          name: rule.name,
          description: rule.description,
          category: rule.category,
          defaultSeverity: rule.defaultSeverity,
        })), null, 2),
      }],
    };
  }

  /**
   * MCP Tool: fix_violations
   */
  async fixViolationsTool(args: unknown): Promise<CallToolResult> {
    const input = validateValidateInput({ ...(args as Record<string, unknown>), fix: true });
    const result = await this.validateWithFix(input);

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
    await Promise.resolve();
    const { command } = args as { command: string; args?: string[] };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          command,
          state: 'not_run',
          implemented: false,
          reason: 'CLI help validation is not implemented',
        }, null, 2),
      }],
      isError: true,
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