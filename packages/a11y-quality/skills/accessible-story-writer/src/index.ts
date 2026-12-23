/**
 * @bit-a11y/accessible-story-writer — Main Entry Point
 * MCP Skill for accessible user story processing
 */

import { zodToJsonSchema } from 'zod-to-json-schema';
import type { ZodObject, ZodTypeAny } from 'zod';

export { extendStory } from './extend.js';
export { reviewStory } from './review.js';
export { fixStory } from './fix.js';
export { validateStory, generateEvidenceFromTestResults } from './validate.js';
export { 
  WCAG_CRITERIA, 
  WCAG_TIER_COVERAGE, 
  WCAG_SEVERITY, 
  getTierCoverage, 
  getSeverity, 
  getCriterion, 
  getCriteriaByLevel,
  getCriteriaByPrinciple,
  getCriteriaByProfile,
  WCAG_22_AA_BASELINE,
  ECH0059_V3_BASELINE,
  WCAG_22_AA_CRITERIA,
  WCAG_22_ACTIVE_CRITERIA
} from '@bit-a11y/a11y-quality-shared';
export { OBLIQUE_PATTERNS, getPattern, getPatternsForCriteria, getAllPatterns } from './oblique-patterns.js';

// Types
export type {
  StoryInput,
  DemandCoverage,
  WCAGLevel,
  Severity,
  ValidationStatus,
  DoDStatus,
  DiffType,
  TierCoverage,
  AcceptanceCriterion,
  AccessibilityAC,
  WCAGCriterionRef,
  WCAGMapping,
  TierTestPlan,
  ThreeTierPlan,
  DoDChecklist,
  ExtendedStory,
  ReviewResult,
  ReviewItem,
  MissingAC,
  WeakAC,
  TierGap,
  FixResult,
  DiffItem,
  Justification,
  ValidationResult,
  ValidationItem,
  DoDVerdict,
  ValidationEvidence,
  CheckState,
  CheckResult,
  MandatoryTestTier
} from './types.js';

// Import Zod schemas (single source of truth)
import {
  StoryInputSchema,
  ValidateStoryInputSchema,
} from './types.js';

// Generate JSON schemas from Zod schemas (single source of truth)
function generateInputSchema(zodSchema: ZodObject<Record<string, ZodTypeAny>>): object {
  return zodToJsonSchema(zodSchema, { target: 'jsonSchema7' }) as object;
}

/**
 * AccessibleStoryWriter — Main class for programmatic usage
 */
export class AccessibleStoryWriter {
  /**
   * Extend a story with accessibility ACs, WCAG mapping, Three-Tier plan
   */
  async extend(input: StoryInput): Promise<ExtendedStory> {
    const validatedInput = StoryInputSchema.parse(input);
    const { extendStory } = await import('./extend.js');
    return extendStory(validatedInput);
  }

  /**
   * Review a story for accessibility gaps
   */
  async review(input: StoryInput): Promise<ReviewResult> {
    const validatedInput = StoryInputSchema.parse(input);
    const { reviewStory } = await import('./review.js');
    return reviewStory(validatedInput);
  }

  /**
   * Fix a story with justifications
   */
  async fix(input: StoryInput): Promise<FixResult> {
    const validatedInput = StoryInputSchema.parse(input);
    const { fixStory } = await import('./fix.js');
    return fixStory(validatedInput);
  }

  /**
   * Validate a story against DoD with evidence
   */
  async validate(
    input: StoryInput,
    evidence: ValidationEvidence[],
    dod: { automatedTestGeneration: boolean; regressionATTests: boolean; manualDevTests: boolean; manualATTests: boolean }
  ): Promise<ValidationResult> {
    const validated = ValidateStoryInputSchema.parse({ ...input, evidence, dod });
    const { validateStory } = await import('./validate.js');
    return validateStory(validated, validated.evidence, validated.dod);
  }
}

/**
 * MCP Skill Definition
 * JSON schemas generated from Zod schemas (single source of truth)
 */
export const skillDefinition = {
  name: 'accessible-story-writer',
  version: '0.1.0',
  description: 'Embed accessibility into user stories from the start (shift-left). Extends, reviews, fixes, and validates stories for the eCH-0059 V3 profile (default) or WCAG 2.2 AA with Three-Tier test coverage.',
  tools: [
    {
      name: 'extend_story',
      description: 'Add accessibility ACs, WCAG mapping, Three-Tier plan to existing story',
      inputSchema: generateInputSchema(StoryInputSchema),
    },
    {
      name: 'review_story',
      description: 'Gap analysis: missing ACs, missing WCAG criteria, weak testability',
      inputSchema: generateInputSchema(StoryInputSchema),
    },
    {
      name: 'fix_story',
      description: 'Correct story with diff and justifications (WCAG + Three-Tier)',
      inputSchema: generateInputSchema(StoryInputSchema),
    },
    {
      name: 'validate_story',
      description: 'Validate story against DoD with evidence',
      inputSchema: generateInputSchema(ValidateStoryInputSchema),
    }
  ]
};

// Type imports for skillDefinition
import type { StoryInput, ReviewResult, FixResult, ValidationResult, ValidationEvidence, ExtendedStory } from './types.js';

/**
 * Factory function to create AccessibleStoryWriterSkill instance
 */
export function createAccessibleStoryWriterSkill(): AccessibleStoryWriter {
  return new AccessibleStoryWriter();
}