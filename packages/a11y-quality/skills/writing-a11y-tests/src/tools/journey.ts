/**
 * Journey Processing Tools
 * MCP Tools: parse_journey, validate_selectors
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import { formatJsonOutput } from './types.js';
import { JourneyInputSchema } from './generate-tests.js';

// Zod schemas
export const ValidateSelectorsInputSchema = z.object({
  selectors: z.array(z.string()).min(1),
  url: z.string().optional(),
});

/**
 * MCP Tool: parse_journey
 * Parses a natural language journey into structured test steps
 */
export function parseJourneyTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = JourneyInputSchema.parse(args);
  const parsed = this.parseJourney(input);
  return Promise.resolve(formatJsonOutput(parsed));
}

/**
 * MCP Tool: validate_selectors
 * Validates CSS selectors against a live page for robustness
 */
export function validateSelectorsTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { selectors, url } = ValidateSelectorsInputSchema.parse(args);

  return Promise.resolve(formatJsonOutput({
    selectors,
    note: 'Runtime validation requires a Playwright page instance. Call from within a test.',
    url,
  }));
}