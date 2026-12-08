/**
 * @bit-a11y/accessible-story-writer — Types
 * Type definitions for story accessibility processing
 */

// Demand groups (need-based), not disability-based personas.
// Mapping to WCAG criteria in wcag-mapping.ts (project decision, not a standard).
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

/** Default: all 10 demand groups (B2). */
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

/**
 * Demand groups -> WCAG criteria.
 * Need-based, not disability-based (SKILL_CAPABILITY_CARDS.md, B2 rule).
 * Project decision; not a standard. Unknown groups return no criteria.
 */
export function getPersonaCriteria(personas: Persona[]): string[] {
  const personaMap: Record<Persona, string[]> = {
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
  return personas.flatMap(p => personaMap[p] ?? []);
}

export type WCAGLevel = 'ech0059-v3' | 'wcag22-aa';

/** Default profile: WCAG 2.2 AA (covers WCAG 2.1 AA + 6 new criteria). */
export const DEFAULT_WCAG_LEVEL: WCAGLevel = 'wcag22-aa';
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