/**
 * Component Analysis & Phased Generation Tools
 * MCP Tools: analyze_component, writing_a11y_tests (phased)
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import type { JourneyStep } from '../types.js';
import { formatJsonOutput } from './types.js';

// Zod schemas
const AnalyzeComponentInputSchema = z.object({
  component: z.string().min(1),
  selectors: z.array(z.string()).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
  testNeeds: z.record(z.string(), z.unknown()).optional(),
});

const PhasedInputSchema = z.object({
  phase: z.enum(['discover', 'plan', 'write']),
  options: z.object({
    source: z.enum(['component', 'journey', 'journey-file']),
    component: z.string().optional(),
    selectors: z.array(z.string()).optional(),
    journeyFile: z.string().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
    steps: z.array(z.object({
      action: z.enum(['navigate', 'click', 'fill', 'select', 'wait', 'assert']),
      target: z.string().optional(),
      value: z.string().optional(),
      expected: z.string().optional(),
    })).optional(),
    wcagCriteria: z.array(z.string()).optional(),
    wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
    screenreader: z.enum(['vsr', 'nvda', 'voiceover', 'orca']).optional(),
    url: z.string().optional(),
    outputDir: z.string().optional(),
    includeGuidepup: z.boolean().optional(),
    includeVSR: z.boolean().optional(),
    testTimeout: z.number().optional(),
  }).optional(),
  confirm: z.boolean().optional(),
  force: z.boolean().optional(),
  projectRoot: z.string().optional(),
});

/**
 * MCP Tool: analyze_component
 * Analyzes component code and returns test-needs.json
 * Delegates to component analyzer (writing-tests-analyzer.ts)
 */
export async function analyzeComponentTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const input = AnalyzeComponentInputSchema.parse(args);
  const testNeeds = await this.analyzeComponent({
    type: 'code',
    component: input.component,
    selectors: input.selectors,
    wcagCriteria: input.wcagCriteria,
  });
  return formatJsonOutput(testNeeds);
}

/**
 * MCP Tool: writing_a11y_tests
 * Multi-phase accessibility test generation (discover → plan → write)
 */
export async function writingA11yTestsPhasedTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { phase, options, confirm, force, projectRoot = process.cwd() } = PhasedInputSchema.parse(args);

  // Convert steps from action-based to step-based format
  type InputStep = { action: string; target?: string; value?: string; expected?: string };
  const convertSteps = (steps?: InputStep[]): JourneyStep[] | undefined => {
    if (!steps) return undefined;
    return steps.map(step => ({
      step: step.action,
      action: step.action,
      target: step.target,
      value: step.value,
      expected: step.expected,
    }));
  };

  if (phase === 'discover') return this.discover(projectRoot);
  if (phase === 'plan') {
    if (!options) throw new Error('plan phase requires options');
    const planOptions = {
      ...options,
      steps: convertSteps(options.steps as InputStep[]),
    };
    return this.plan(planOptions, projectRoot);
  }
  if (phase === 'write') {
    if (!confirm) throw new Error('write phase requires confirm: true');
    if (!options) throw new Error('write phase requires options');
    const writeOptions = {
      ...options,
      steps: convertSteps(options.steps as InputStep[]),
    };
    return this.write(writeOptions, projectRoot, force);
  }
  throw new Error(`Unknown phase: ${phase}`);
}