/**
 * @bit-a11y/accessible-story-writer — Main Entry Point
 * MCP Skill for accessible user story processing
 */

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
  ValidationEvidence
} from './types.js';

/**
 * AccessibleStoryWriter — Main class for programmatic usage
 */
export class AccessibleStoryWriter {
  /**
   * Extend a story with accessibility ACs, WCAG mapping, Three-Tier plan
   */
  async extend(input: StoryInput): Promise<ExtendedStory> {
    const { extendStory } = await import('./extend.js');
    return extendStory(input);
  }

  /**
   * Review a story for accessibility gaps
   */
  async review(input: StoryInput): Promise<ReviewResult> {
    const { reviewStory } = await import('./review.js');
    return reviewStory(input);
  }

  /**
   * Fix a story with justifications
   */
  async fix(input: StoryInput): Promise<FixResult> {
    const { fixStory } = await import('./fix.js');
    return fixStory(input);
  }

  /**
   * Validate a story against DoD with evidence
   */
  async validate(
    input: StoryInput,
    evidence: ValidationEvidence[],
    dod: { automatedTestGeneration: boolean; regressionATTests: boolean; manualDevTests: boolean; manualATTests: boolean }
  ): Promise<ValidationResult> {
    const { validateStory } = await import('./validate.js');
    return validateStory(input, evidence, dod);
  }
}

/**
 * MCP Skill Definition
 */
export const skillDefinition = {
  name: 'accessible-story-writer',
  version: '0.1.0',
  description: 'Embed accessibility into user stories from the start (shift-left). Extends, reviews, fixes, and validates stories for the eCH-0059 V3 profile (default) or WCAG 2.2 AA with Three-Tier test coverage.',
  tools: [
    {
      name: 'extend_story',
      description: 'Add accessibility ACs, WCAG mapping, Three-Tier plan to existing story',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string', description: 'Raw story markdown/text' },
          demandCoverage: { 
            type: 'array', 
            items: { type: 'string', enum: ['screen_reader_navigation', 'keyboard_navigation', 'zoom_reflow', 'high_contrast', 'reduced_motion', 'voice_control', 'switch_control', 'cognitive_load', 'captions_transcripts', 'color_independent'] },
            description: 'WCAG 2.2 AA Demand Coverage Areas (all mandatory, default: all 10 areas). Not personas - no opt-in/out.'
          },
          wcagLevel: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'], default: 'wcag22-aa' },
          projectContext: { type: 'string', description: 'e.g., BIT/FOITT, Oblique components' },
          existingACs: { type: 'array', description: 'Existing acceptance criteria' }
        },
        required: ['story']
      }
    },
    {
      name: 'review_story',
      description: 'Gap analysis: missing ACs, missing WCAG criteria, weak testability',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string' },
          demandCoverage: { type: 'array', items: { type: 'string' } },
          wcagLevel: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
          projectContext: { type: 'string' },
          existingACs: { type: 'array' }
        },
        required: ['story']
      }
    },
    {
      name: 'fix_story',
      description: 'Correct story with diff and justifications (WCAG + Three-Tier)',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string' },
          demandCoverage: { type: 'array', items: { type: 'string' } },
          wcagLevel: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
          projectContext: { type: 'string' },
          existingACs: { type: 'array' }
        },
        required: ['story']
      }
    },
    {
      name: 'validate_story',
      description: 'Validate story against DoD with evidence',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string' },
          existingACs: { type: 'array' },
          evidence: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                acId: { type: 'string' },
                source: { type: 'string', enum: ['axe', 'guidepup', 'manual-dev', 'manual-expert', 'unknown'] },
                details: { type: 'string' },
                passed: { type: 'boolean' }
              },
              required: ['acId', 'source', 'details', 'passed']
            }
          },
          dod: {
            type: 'object',
            properties: {
              automatedTestGeneration: { type: 'boolean' },
              regressionATTests: { type: 'boolean' },
              manualDevTests: { type: 'boolean' },
              manualATTests: { type: 'boolean' }
            },
            required: ['automatedTestGeneration', 'regressionATTests', 'manualDevTests', 'manualATTests']
          }
        },
        required: ['story', 'evidence', 'dod']
      }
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