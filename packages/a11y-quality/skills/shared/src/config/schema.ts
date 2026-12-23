/**
 * Configuration Schema for a11y-quality Skills
 * Uses Zod for validation
 */

import { z } from 'zod';
import { DEFAULT_WCAG22_AA_TAGS } from '../wcag/axe-tags.js';

/**
 * Selector heuristic configuration
 */
export const SelectorHeuristicSchema = z.object({
  pattern: z.string().describe('Regex pattern as string'),
  priority: z.number().int().min(0).describe('Lower = higher priority'),
  description: z.string(),
});

export type SelectorHeuristic = z.infer<typeof SelectorHeuristicSchema>;

/**
 * VSR (Virtual Screen Reader) configuration
 */
export const VSRConfigSchema = z.object({
  enabled: z.boolean().default(true).describe('Enable VSR for journey tests'),
  separateFile: z.boolean().default(true).describe('Generate separate .vsr.spec.ts file'),
  inlineSteps: z.boolean().default(true).describe('Include VSR steps inline in journey tests'),
  screenreader: z.enum(['vsr', 'nvda', 'voiceover']).default('vsr').describe('Screenreader to use'),
});

export type VSRConfig = z.infer<typeof VSRConfigSchema>;

/**
 * ARIA Snapshot configuration
 */
export const SnapshotConfigSchema = z.object({
  enabled: z.boolean().default(true).describe('Generate ARIA snapshots'),
  requireApproval: z.boolean().default(true).describe('Require manual approval before saving baseline'),
  directory: z.string().default('snapshots/aria').describe('Snapshot output directory'),
});

export type SnapshotConfig = z.infer<typeof SnapshotConfigSchema>;

/**
 * Axe-core configuration
 */
export const AxeConfigSchema = z.object({
  tags: z.array(z.string()).default(DEFAULT_WCAG22_AA_TAGS).describe('Axe tags to run'),
  rules: z.record(z.string(), z.enum(['enabled', 'disabled'])).optional().describe('Specific rule overrides'),
  runOnly: z
    .object({
      type: z.enum(['tag', 'rule']),
      values: z.array(z.string()),
    })
    .optional()
    .describe('Run only specific tags or rules'),
});

export type AxeConfig = z.infer<typeof AxeConfigSchema>;

/**
 * Project-specific customizations
 */
export const ProjectConfigSchema = z.object({
  customHeuristics: z.array(SelectorHeuristicSchema).optional().describe('Additional selector heuristics'),
  customAxeRules: z.array(z.string()).optional().describe('Additional axe rules to enable'),
  customWcagMapping: z.record(z.string(), z.array(z.string())).optional().describe('Custom WCAG criterion to axe tags mapping'),
  selectorOverrides: z.record(z.string(), z.string()).optional().describe('Selector mapping overrides'),
  componentLibrary: z.string().optional().describe('Component library in use (e.g., angular-material, bootstrap)'),
  verifiedComponents: z.array(z.string()).optional().describe('List of already verified components'),
});

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;

/**
 * Skill output directory configuration
 */
export const SkillOutputDirsConfigSchema = z.object({
  baseDir: z.string().default('tests/a11y').describe('Base output directory'),
  testsDir: z.string().default('tests').describe('Generated tests directory'),
  snapshotsDir: z.string().default('snapshots').describe('ARIA snapshots directory'),
  journeysDir: z.string().default('journeys').describe('Journey tests directory'),
  vsrDir: z.string().default('vsr').describe('VSR test files directory'),
  guidepupDir: z.string().default('guidepup').describe('Guidepup test files directory'),
  earlDir: z.string().default('earl-reports').describe('EARL reports directory'),
});

export type SkillOutputDirsConfig = z.infer<typeof SkillOutputDirsConfigSchema>;

/**
 * Main Skill Configuration
 */
export const ViewportSchema = z.object({
  name: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const SkillConfigSchema = z.object({
  output: SkillOutputDirsConfigSchema.prefault({}),
  vsr: VSRConfigSchema.prefault({}),
  snapshot: SnapshotConfigSchema.prefault({}),
  axe: AxeConfigSchema.prefault({}),
  project: ProjectConfigSchema.prefault({}),
  // Viewports to test
  viewports: z
    .array(ViewportSchema)
    .default([
      { name: 'desktop', width: 1280, height: 720 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 375, height: 667 },
    ])
    .describe('Viewports to test'),
  // WCAG version and level
  wcag: z
    .object({
      version: z.enum(['2.1', '2.2']).default('2.2'),
      level: z.enum(['A', 'AA', 'AAA']).default('AA'),
    })
    .default({ version: '2.2', level: 'AA' }),
  // CI/CD integration
  ci: z
    .object({
      failOnViolations: z.boolean().default(false).describe('Fail CI on automatic violations'),
      failOnNewViolations: z.boolean().default(true).describe('Fail CI on new violations (ratchet)'),
      baselineFile: z.string().optional().describe('Baseline EARL file for comparison'),
    })
    .prefault({}),
});

export type SkillConfig = z.infer<typeof SkillConfigSchema>;

/**
 * Default configuration
 */
export const DEFAULT_SKILL_CONFIG: SkillConfig = SkillConfigSchema.parse({});

/**
 * Code input for test generation
 */
export const CodeInputSchema = z.object({
  type: z.literal('code'),
  component: z.string().describe('Component name (e.g., "LoginForm", "Navigation")'),
  selectors: z.array(z.string()).min(1).describe('CSS selectors to test'),
  wcagCriteria: z.array(z.string()).optional().describe('Specific WCAG criteria to target'),
  customChecks: z.array(z.string()).optional().describe('Additional Playwright expect statements'),
  url: z.string().optional().describe('Page URL for context'),
});

export type CodeInput = z.infer<typeof CodeInputSchema>;

/**
 * Journey input for test generation
 */
export const JourneyInputSchema = z.object({
  type: z.literal('journey'),
  name: z.string().describe('Journey name (e.g., "Newsletter Signup")'),
  description: z.string().describe('Natural language description of the user journey'),
  wcagCriteria: z.array(z.string()).optional().describe('Specific WCAG criteria to target'),
  screenreader: z.enum(['vsr', 'nvda', 'voiceover']).optional().describe('Screenreader for VSR steps'),
  url: z.string().optional().describe('Starting URL for the journey'),
});

export type JourneyInput = z.infer<typeof JourneyInputSchema>;

/**
 * Union of all input types
 */
export const GenerationInputSchema = z.discriminatedUnion('type', [CodeInputSchema, JourneyInputSchema]);

export type GenerationInput = z.infer<typeof GenerationInputSchema>;