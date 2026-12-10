/**
 * Journey Processing Tools
 * MCP Tools: parse_journey, validate_selectors
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import { formatJsonOutput } from './types.js';

// Zod schemas
export const JourneyInputSchema = z.object({
  type: z.literal('journey'),
  name: z.string().min(1),
  description: z.string().min(1),
  steps: z.array(z.object({
    action: z.enum(['navigate', 'click', 'fill', 'select', 'wait', 'assert']),
    target: z.string().optional(),
    value: z.string().optional(),
    expected: z.string().optional(),
  })).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
  screenreader: z.enum(['vsr', 'nvda', 'voiceover', 'orca']).optional(),
  url: z.string().optional(),
});

export const ValidateSelectorsInputSchema = z.object({
  selectors: z.array(z.string()).min(1),
  url: z.string().optional(),
});

/**
 * MCP Tool: parse_journey
 * Parses a natural language journey into structured test steps
 */
export async function parseJourneyTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = JourneyInputSchema.parse(args);
  const parsed = this.parseJourney(input);
  return formatJsonOutput(parsed);
}

/**
 * MCP Tool: validate_selectors
 * Validates CSS selectors against a live page for robustness
 */
export async function validateSelectorsTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { selectors, url } = ValidateSelectorsInputSchema.parse(args);

  return formatJsonOutput({
    selectors,
    note: 'Runtime validation requires a Playwright page instance. Call from within a test.',
    url,
  });
}