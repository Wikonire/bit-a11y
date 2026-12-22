/**
 * @bit-a11y/accessible-story-writer — Types
 * Type definitions for story accessibility processing
 */

import { z } from 'zod';
import type { CheckResult, CheckState, MandatoryTestTier } from '@bit-a11y/a11y-quality-shared';

export type { CheckResult, CheckState, MandatoryTestTier } from '@bit-a11y/a11y-quality-shared';

// Demand Coverage Areas (need-based, WCAG 2.2 AA mandatory).
// All 10 areas are mandatory for WCAG 2.2 AA compliance.
// Not "personas" - no opt-in/out. Full coverage required.
export type DemandCoverage =
  | 'screen_reader_navigation'
  | 'keyboard_navigation'
  | 'zoom_reflow'
  | 'high_contrast'
  | 'reduced_motion'
  | 'voice_control'
  | 'switch_control'
  | 'cognitive_load'
  | 'captions_transcripts'
  | 'color_independent';

/** All 10 demand coverage areas (mandatory for WCAG 2.2 AA). */
export const ALL_DEMAND_COVERAGE: DemandCoverage[] = [
  'screen_reader_navigation',
  'keyboard_navigation',
  'zoom_reflow',
  'high_contrast',
  'reduced_motion',
  'voice_control',
  'switch_control',
  'cognitive_load',
  'captions_transcripts',
  'color_independent',
];

/**
 * Demand Coverage Areas -> WCAG criteria.
 * All areas mandatory for WCAG 2.2 AA. No opt-in/out.
 */
export function getDemandCoverageCriteria(areas: DemandCoverage[]): string[] {
  const coverageMap: Record<DemandCoverage, string[]> = {
    screen_reader_navigation: ['1.1.1', '1.3.1', '2.4.1', '2.4.3', '2.4.4', '2.4.6', '3.3.1', '3.3.2', '4.1.2', '4.1.3'],
    keyboard_navigation: ['2.1.1', '2.1.2', '2.4.1', '2.4.3', '2.4.7', '2.4.11', '2.5.1', '2.5.8'],
    zoom_reflow: ['1.4.4', '1.4.10', '1.4.12', '2.4.3', '2.4.7'],
    high_contrast: ['1.4.3', '1.4.11'],
    reduced_motion: ['2.2.2', '2.3.3'],
    voice_control: ['2.1.1', '2.5.1', '2.5.3', '4.1.2'],
    switch_control: ['2.1.1', '2.1.2', '2.1.4', '2.4.3', '2.5.1'],
    cognitive_load: ['3.2.1', '3.2.2', '3.3.1', '3.3.2', '3.3.3', '3.3.4'],
    captions_transcripts: ['1.2.1', '1.2.2', '1.2.4', '1.2.5'],
    color_independent: ['1.4.1'],
  };
  return areas.flatMap(demandCoverage => coverageMap[demandCoverage] ?? []);
}

export type WCAGLevel = 'ech0059-v3' | 'wcag22-aa';

/** Default profile: WCAG 2.2 AA (covers WCAG 2.1 AA + 6 new criteria). */
export const DEFAULT_WCAG_LEVEL: WCAGLevel = 'wcag22-aa';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type ValidationStatus = CheckState;
export type DoDStatus = CheckState;
export type DiffType = 'added' | 'modified' | 'removed';

export interface TierCoverage {
  automatedTestGeneration: boolean;
  regressionATTests: boolean;
  manualDevTests: boolean;
  manualATTests: boolean;
}

export interface AcceptanceCriterion {
  id: string;
  text: string;
  wcagCriteria?: string[];
  testable?: boolean;
  tierCoverage?: TierCoverage;
}

export interface AccessibilityAC {
  id: string;
  text: string;
  wcagCriteria: string[];
  severity: Severity;
  rationale: string;
  tierCoverage: TierCoverage;
  obliqueComponent?: string;
}

export interface WCAGCriterionRef {
  id: string;
  title: string;
  level: 'A' | 'AA' | 'AAA';
  principle: 'perceivable' | 'operable' | 'understandable' | 'robust';
}

export interface WCAGMapping {
  acId: string;
  wcagCriteria: WCAGCriterionRef[];
}

export interface TierTestPlan {
  tool: string;
  coveredACs: string[];
  testApproach: string;
  automationLevel: 'full' | 'partial' | 'manual';
}

export interface ThreeTierPlan {
  automatedTestGeneration: TierTestPlan;
  regressionATTests: TierTestPlan;
  manualDevTests: TierTestPlan;
  manualATTests: TierTestPlan;
}

export interface DoDChecklist {
  automatedTestGeneration: boolean;
  regressionATTests: boolean;
  manualDevTests: boolean;
  manualATTests: boolean;
}

export interface ACTConsiderationRef {
  clause: string;
  alias: string;
  title: string;
  strategies: Array<{ id: string; mechanisms: string[]; reqs: string }>;
  interactionContexts: Array<{ id: string; uses_at: string[]; expects: string[] }>;
  checklist: string[];
}

export interface ExtendedStory {
  story: StoryInput;
  accessibilityACs: AccessibilityAC[];
  wcagMapping: WCAGMapping[];
  threeTierPlan: ThreeTierPlan;
  dod: DoDChecklist;
  actConsiderations: ACTConsiderationRef[];
}

// Review types
export interface ReviewItem {
  acId: string;
  wcagCriteria: string[];
  tierCoverage: TierCoverage;
}

export interface MissingAC {
  gap: string;
  wcagCriteria: string[];
  severity: Severity;
  suggestedAC: AccessibilityAC;
}

export interface WeakAC {
  originalAC: string;
  issue: string;
  suggestion: string;
}

export interface TierGap {
  tier: 'automatedTestGeneration' | 'regressionATTests' | 'manualDevTests' | 'manualATTests';
  current: number;
  target: number;
  gapACs: string[];
}

export interface ReviewResult {
  covered: ReviewItem[];
  missing: MissingAC[];
  weak: WeakAC[];
  threeTierGap: TierGap[];
  summary: string;
}

// Fix types
export interface DiffItem {
  type: DiffType;
  acId: string;
  oldText?: string;
  newText: string;
}

export interface Justification {
  acId: string;
  wcagCriterion: string;
  wcagTitle: string;
  rationale: string;
  tierImpact: TierCoverage;
  obliqueComponent?: string;
}

export interface FixResult {
  correctedStory: string;
  diff: DiffItem[];
  justifications: Justification[];
}

// Validate types
export interface ValidationEvidence {
  acId: string;
  source: 'axe' | 'guidepup' | 'manual-dev' | 'manual-expert' | 'unknown';
  details: string;
  passed: boolean;
}

export interface ValidationItem {
  acId: string;
  status: ValidationStatus;
  evidence: string;
  reason?: string;
  tierCoverage: TierCoverage;
}

export interface DoDVerdict {
  automatedTestGeneration: DoDStatus;
  regressionATTests: DoDStatus;
  manualDevTests: DoDStatus;
  manualATTests: DoDStatus;
}

export interface ValidationResult {
  results: ValidationItem[];
  dodVerdict: DoDVerdict;
  overallState: CheckState;
  overallPass: boolean;
  disabledTiers: MandatoryTestTier[];
  incompleteChecks: CheckResult[];
}

// ============================================
// Zod Schemas for MCP Input Validation
// ============================================

const DemandCoverageSchema = z.enum([
  'screen_reader_navigation',
  'keyboard_navigation',
  'zoom_reflow',
  'high_contrast',
  'reduced_motion',
  'voice_control',
  'switch_control',
  'cognitive_load',
  'captions_transcripts',
  'color_independent',
]);

const WCAGLevelSchema = z.enum(['ech0059-v3', 'wcag22-aa']);

const AcceptanceCriterionSchema = z.object({
  id: z.string(),
  text: z.string(),
  wcagCriteria: z.array(z.string()).optional(),
  testable: z.boolean().optional(),
  tierCoverage: z.object({
    automatedTestGeneration: z.boolean(),
    regressionATTests: z.boolean(),
    manualDevTests: z.boolean(),
    manualATTests: z.boolean(),
  }).optional(),
});

export const StoryInputSchema = z.object({
  story: z.string().min(1),
  demandCoverage: z.array(DemandCoverageSchema).optional(),
  wcagLevel: WCAGLevelSchema.default('wcag22-aa').optional(),
  projectContext: z.string().optional(),
  existingACs: z.array(AcceptanceCriterionSchema).optional(),
});

export type StoryInput = z.infer<typeof StoryInputSchema>;

const ValidationEvidenceSchema = z.object({
  acId: z.string(),
  source: z.enum(['axe', 'guidepup', 'manual-dev', 'manual-expert', 'unknown']),
  details: z.string(),
  passed: z.boolean(),
});

const DoDSchema = z.object({
  automatedTestGeneration: z.boolean(),
  regressionATTests: z.boolean(),
  manualDevTests: z.boolean(),
  manualATTests: z.boolean(),
});

export const ValidateStoryInputSchema = z.object({
  story: z.string().min(1),
  existingACs: z.array(AcceptanceCriterionSchema).optional(),
  evidence: z.array(ValidationEvidenceSchema),
  dod: DoDSchema,
});

export type ValidateStoryInput = z.infer<typeof ValidateStoryInputSchema>;