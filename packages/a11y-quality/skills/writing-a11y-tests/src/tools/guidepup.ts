/**
 * Guidepup & Test Case Generation Tools
 * MCP Tools: generate_guidepup_tests, generate_test_cases
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import { formatJsonOutput } from './types.js';
import { generateTestCases, DEFAULT_OPTIONS } from '../generators/test-case-generator/index.js';

// Zod schemas
const GuidepupTestsSchema = z.object({
  journeyFile: z.string(),
  outputDir: z.string().optional(),
  screenreaders: z.array(z.enum(['nvda', 'voiceover', 'orca'])).optional(),
  includeOrca: z.boolean().optional(),
  includeBaselineComparison: z.boolean().optional(),
  projectType: z.enum(['angular', 'react', 'vue', 'vanilla', 'svelte']).optional(),
  wcagLevel: z.enum(['A', 'AA', 'AAA']).optional(),
  wcagVersion: z.enum(['2.1', '2.2']).optional(),
  executionStrategy: z.enum(['playwright-sr-tree', 'guidepup-core', 'guidepup-mcp', 'real-screenreader', 'act-strategies']).optional(),
  mcpServerPath: z.string().optional(),
  screenReader: z.enum(['nvda', 'voiceover', 'orca']).optional(),
  generateAllStrategies: z.boolean().optional(),
  actStrategies: z.boolean().optional(),
  actSource: z.enum(['github', 'local']).optional(),
  actLocalPath: z.string().optional(),
});

const TestCaseGenerationInputSchema = z.object({
  proseRequirements: z.string().min(1),
  codeArtifacts: z.array(z.object({
    tagName: z.string().min(1),
    attributes: z.record(z.string(), z.string()).optional(),
    className: z.string().optional(),
    cssSelectors: z.array(z.string()).optional(),
    imports: z.array(z.string()).optional(),
    componentType: z.string().optional(),
    role: z.string().optional(),
  })).min(1),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']),
  options: z.object({
    includeAPG: z.boolean().optional(),
    includeESLintRules: z.boolean().optional(),
    lintFramework: z.enum(['angular', 'react', 'vue']).optional(),
    tier: z.enum(['P1', 'P2', 'P3']).optional(),
    includeSourceMapping: z.boolean().optional(),
  }).optional(),
});

/**
 * MCP Tool: generate_guidepup_tests
 * Generates Guidepup test files from journey.json for NVDA, VoiceOver, Orca
 */
export async function generateGuidepupTestsTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { journeyFile } = GuidepupTestsSchema.parse(args);

  // Use the existing generateFromJourneyFile which already supports guidepup
  const result = await this.generateFromJourneyFile({ type: 'journey-file', filePath: journeyFile });

  return formatJsonOutput({
    files: result.files,
    guidepup: result.guidepup,
    warnings: result.warnings,
  });
}

/**
 * MCP Tool: generate_test_cases
 * Generates deterministic test case definitions from prose requirements + code artifacts
 */
export function generateTestCasesTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = TestCaseGenerationInputSchema.parse(args);
  const options = input.options || {};
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
  const result = generateTestCases(input, mergedOptions);

  return Promise.resolve(formatJsonOutput(result));
}