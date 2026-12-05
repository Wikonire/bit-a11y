/**
 * @bit-a11y/accessible-story-writer — Types
 * Type definitions for story accessibility processing
 */

export type Persona = 
  | 'screen_reader_user'
  | 'keyboard_only_user'
  | 'low_vision_user'
  | 'cognitive_disability_user'
  | 'motor_impairment_user'
  | 'deaf_hoh_user';

export type WCAGLevel = '2.1 AA' | '2.2 AA';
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