/**
 * @bit-a11y/a11y-quality-shared — Unified Skill Interface
 * Common interface for all a11y-quality skills to enable aggregator pattern.
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

/**
 * Standard skill metadata
 */
export interface SkillMetadata {
  name: string;
  version: string;
  description: string;
}

/**
 * Standard tool definition for MCP (loose type to accommodate variations)
 */
export interface SkillTool {
  name: string;
  description: string;
  inputSchema: object;
  handler: (args: unknown) => Promise<{
    content: Array<{ type: string; text: string }>;
    isError?: boolean;
  }>;
}

/**
 * Unified skill interface - all skills should implement this
 */
export interface A11ySkill extends SkillMetadata {
  /** Get all MCP tools exposed by this skill */
  getTools(): SkillTool[];
}

/**
 * Factory function type for creating skills
 */
export type SkillFactory<T extends A11ySkill = A11ySkill> = (...args: unknown[]) => T;

/**
 * Skill registry entry
 */
export interface SkillRegistryEntry {
  namespace: string;
  factory: SkillFactory;
  metadata: SkillMetadata;
}

/**
 * Base skill class with common functionality
 */
export abstract class BaseA11ySkill implements A11ySkill {
  public abstract readonly name: string;
  public abstract readonly version: string;
  public abstract readonly description: string;

  abstract getTools(): SkillTool[];

  /**
   * Format result as text (for console output)
   */
  protected formatResult(data: unknown): CallToolResult {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(data, null, 2),
      }],
    };
  }

  /**
   * Format error result
   */
  protected formatError(message: string): CallToolResult {
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
}

/**
 * Type guard to check if an object is a skill
 */
export function isA11ySkill(obj: unknown): obj is A11ySkill {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'name' in obj &&
    'version' in obj &&
    'description' in obj &&
    'getTools' in obj &&
    typeof (obj as A11ySkill).getTools === 'function'
  );
}

/**
 * Validate skill metadata
 */
export function validateSkillMetadata(skill: A11ySkill): void {
  if (!skill.name || typeof skill.name !== 'string') {
    throw new Error('Skill must have a name string');
  }
  if (!skill.version || typeof skill.version !== 'string') {
    throw new Error('Skill must have a version string');
  }
  if (!skill.description || typeof skill.description !== 'string') {
    throw new Error('Skill must have a description string');
  }
  if (typeof skill.getTools !== 'function') {
    throw new Error('Skill must have a getTools() method');
  }
}