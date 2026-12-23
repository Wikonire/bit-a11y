/**
 * Core Test Generation Tools
 * MCP Tools: generate_tests, generate_tests_unified, generate_tests_from_journey_file
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import type { GenerationInput } from '../types.js';
import { formatJsonOutput, convertInputSteps } from './types.js';
import { ViewportSchema } from '@bit-a11y/a11y-quality-shared/config';
import { DEFAULT_WCAG22_AA_TAGS } from '@bit-a11y/a11y-quality-shared';

// Zod schemas (duplicated from index.ts to avoid circular deps)
export const CodeInputSchema = z.object({
  type: z.literal('code'),
  component: z.string().min(1),
  selectors: z.array(z.string()).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  // testNeeds is not included in schema - it's added internally
});

const JourneyStepInputSchema = z.object({
    action: z.enum(['navigate', 'click', 'fill', 'select', 'wait', 'assert']),
    target: z.string().optional(),
    value: z.string().optional(),
    expected: z.string().optional(),
  });

export const JourneyInputSchema = z.object({
  type: z.literal('journey'),
  name: z.string().min(1),
  description: z.string().min(1),
  steps: z.array(JourneyStepInputSchema).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
  screenreader: z.enum(['vsr', 'nvda', 'voiceover', 'orca']).optional(),
  url: z.string().optional(),
});

export const GenerationInputSchema = z.union([CodeInputSchema, JourneyInputSchema]);

const ExecutionOptionsFields = {
  outputDir: z.string().optional(),
  includeGuidepup: z.boolean().optional(),
  includeVSR: z.boolean().optional(),
  testTimeout: z.number().optional(),
};

export const GenerateTestsInputSchema = z.object({
  source: z.enum(['component', 'journey', 'journey-file']),
  component: z.string().optional(),
  selectors: z.array(z.string()).optional(),
  journeyFile: z.string().optional(),
  name: z.string().optional(),
  description: z.string().optional(),
  steps: z.array(JourneyStepInputSchema).optional(),
  wcagCriteria: z.array(z.string()).optional(),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
  screenreader: z.enum(['vsr', 'nvda', 'voiceover', 'orca']).optional(),
  url: z.string().optional(),
  ...ExecutionOptionsFields,
});

export const JourneyFileInputSchema = z.object({
  type: z.literal('journey-file'),
  filePath: z.string().min(1),
  ...ExecutionOptionsFields,
});

export const AnalyzeComponentInputSchema = z.object({
  component: z.string().min(1),
  selectors: z.array(z.string()).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
  testNeeds: z.record(z.string(), z.unknown()).optional(),
});

// SkillConfigSchema for MCP server registration
export const SkillConfigSchema = z.object({
  output: z.object({
    baseDir: z.string().default('tests/a11y'),
    testsDir: z.string().default('tests'),
    snapshotsDir: z.string().default('snapshots'),
    journeysDir: z.string().default('journeys'),
    vsrDir: z.string().default('vsr'),
    guidepupDir: z.string().default('guidepup'),
    earlDir: z.string().default('earl-reports'),
  }).optional(),
  vsr: z.object({
    enabled: z.boolean().default(true),
    separateFile: z.boolean().default(true),
    inlineSteps: z.boolean().default(true),
    screenreader: z.enum(['vsr', 'nvda', 'voiceover']).default('vsr'),
    generateJourneyVSR: z.boolean().default(true),
    generateSeparateVSRFile: z.boolean().default(true),
    includePhraseAssertions: z.boolean().default(true),
  }).optional(),
  snapshot: z.object({
    enabled: z.boolean().default(true),
    requireApproval: z.boolean().default(true),
    directory: z.string().default('snapshots/aria'),
  }).optional(),
  axe: z.object({
    tags: z.array(z.string()).default(DEFAULT_WCAG22_AA_TAGS),
  }).optional(),
  project: z.object({
    componentLibrary: z.string().optional(),
  }).optional(),
  viewports: z.array(ViewportSchema).optional(),
  wcag: z.object({
    version: z.enum(['2.1', '2.2']).default('2.2'),
    level: z.enum(['A', 'AA', 'AAA']).default('AA'),
  }).optional(),
  ci: z.object({
    failOnViolations: z.boolean().default(false),
    failOnNewViolations: z.boolean().default(true),
  }).optional(),
});

/**
 * MCP Tool: generate_tests
 * Generates accessibility tests from code or journey input
 */
export async function generateTestsTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = GenerationInputSchema.parse(args);
  // Convert to proper GenerationInput type
  const genInput: GenerationInput = input.type === 'code'
    ? { type: 'code', component: input.component, selectors: input.selectors, wcagCriteria: input.wcagCriteria }
    : { type: 'journey', name: input.name, description: input.description, wcagCriteria: input.wcagCriteria, screenreader: input.screenreader, url: input.url };
  const result = await this.generateTests(genInput);
  return formatJsonOutput(result);
}

/**
 * MCP Tool: generate_tests_unified
 * Single entry point for all test generation
 */
export async function generateTestsUnifiedTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = GenerateTestsInputSchema.parse(args);
  const unifiedInput = {
    ...input,
    steps: convertInputSteps(input.steps),
  };
  const result = await this.generateTestsUnified(unifiedInput);
  return formatJsonOutput(result);
}

/**
 * MCP Tool: generate_tests_from_journey_file
 * Generates Playwright + Guidepup tests from journey.json
 */
export async function generateTestsFromJourneyFileTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = JourneyFileInputSchema.parse(args);
  const result = await this.generateFromJourneyFile(input);

  return formatJsonOutput({
    files: result.files,
    guidepup: result.guidepup,
    warnings: result.warnings,
  });
}