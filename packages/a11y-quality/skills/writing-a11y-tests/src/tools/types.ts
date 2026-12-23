/**
 * Tool Handler Types
 * Shared types for MCP tool handlers in writing-a11y-tests
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import type { JourneyStep } from '../types.js';

/**
 * Tool handler function signature
 */
export type ToolHandler<TArgs = unknown> = (
  this: WritingA11yTestsSkill,
  args: TArgs
) => Promise<CallToolResult>;

/**
 * Tool definition for MCP
 */
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: object;
  handler: ToolHandler;
}

/**
 * Common result formatting helpers
 */
export function formatJsonOutput(data: unknown): CallToolResult {
  return {
    content: [{
      type: 'text',
      text: JSON.stringify(data, null, 2),
    }],
  };
}

export function formatTextOutput(text: string): CallToolResult {
  return {
    content: [{
      type: 'text',
      text,
    }],
  };
}
export interface ActionInputStep {
  action: string;
  target?: string;
  value?: string;
  expected?: string;
}

export function convertInputSteps(steps?: ActionInputStep[]): JourneyStep[] | undefined {
  if (!steps) return undefined;
  return steps.map(step => ({
    step: step.action,
    action: step.action,
    target: step.target,
    value: step.value,
    expected: step.expected,
  }));
}
