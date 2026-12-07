/**
 * @bit-a11y/accessible-story-writer — Types
 * Type definitions for story accessibility processing
 */

// Bedarfsgruppen (bedarfsorientiert), keine Personas nach Behinderung.
// Mapping zu WCAG-Kriterien in wcag-mapping.ts (Projektentscheidung, kein Standard).
export type Persona =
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

/** Default: all 10 Bedarfsgruppen (B2). */
export const DEFAULT_PERSONAS: Persona[] = [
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

export type WCAGLevel = 'ech0059-v3' | 'wcag22-aa';

/** Default profile (K-08): eCH-0059 V3, rechtlich massgebend für Bund. */
export const DEFAULT_WCAG_LEVEL: WCAGLevel = 'ech0059-v3';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type ValidationStatus = 'pass' | 'fail' | 'partial';
export type DoDStatus = 'pass' | 'fail' | 'partial';
export type DiffType = 'added' | 'modified' | 'removed';

export interface TierCoverage {
  tier1: boolean;
  tier2: boolean;
  tier3a: boolean;
  tier3b: boolean;
}

export interface StoryInput {
  story: string;
  personas?: Persona[];
  wcagLevel?: WCAGLevel;
  projectContext?: string;
  existingACs?: AcceptanceCriterion[];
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
  tier1: TierTestPlan;
  tier2: TierTestPlan;
  tier3a: TierTestPlan;
  tier3b: TierTestPlan;
}

export interface DoDChecklist {
  tier1: boolean;
  tier2: boolean;
  tier3a: boolean;
  tier3b: boolean;
}

export interface ExtendedStory {
  story: StoryInput;
  accessibilityACs: AccessibilityAC[];
  wcagMapping: WCAGMapping[];
  threeTierPlan: ThreeTierPlan;
  dod: DoDChecklist;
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
  tier: '1' | '2' | '3a' | '3b';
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
  tierCoverage: TierCoverage;
}

export interface DoDVerdict {
  tier1: DoDStatus;
  tier2: DoDStatus;
  tier3a: DoDStatus;
  tier3b: DoDStatus;
}

export interface ValidationResult {
  results: ValidationItem[];
  dodVerdict: DoDVerdict;
  overallPass: boolean;
}