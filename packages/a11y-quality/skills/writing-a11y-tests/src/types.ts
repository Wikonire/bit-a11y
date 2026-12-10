/**
 * Type definitions for writing-a11y-tests skill
 */

import type { SkillConfig, VSRConfig, SelectorHeuristic } from '@bit-a11y/a11y-quality-shared';
import type { TestNeeds } from '@bit-a11y/a11y-quality-shared';

export type { SelectorHeuristic, TestNeeds } from '@bit-a11y/a11y-quality-shared';

/**
 * Input for generating tests from component code/selectors (B5)
 * Optional test-needs from B1 (analyzing-components) to focus test generation
 */
export interface CodeInput {
  type: 'code';
  component: string;
  selectors: string[];
  wcagCriteria?: string[];
  customChecks?: string[];
  url?: string;
  testNeeds?: TestNeeds;
}

/**
 * Input for generating tests from user journey description (natural language)
 */
export interface JourneyInput {
  type: 'journey';
  name: string;
  description: string;
  wcagCriteria?: string[];
  screenreader?: 'vsr' | 'nvda' | 'voiceover';
  url?: string;
}

/**
 * Structured journey file input (B2 contract: journey.json)
 * This is the output from accessible-story-writer (B2)
 */
export interface JourneyFileInput {
  type: 'journey-file';
  filePath: string;
}

/**
 * Journey file schema (B2 output contract)
 */
export interface JourneyFile {
  version: '1.0';
  journeys: JourneyDefinition[];
  criticalFlows: string[];
}

export interface JourneyDefinition {
  name: string;
  steps: JourneyStep[];
  manualDevTests: boolean;
  manualATTests: boolean;
  url?: string;
  wcagCriteria?: string[];
}

export interface JourneyStep {
  step: string;
  action?: string;
  selector?: string;
  expectedPhrase?: string;
  wcagCriterion?: string;
  navigationMode?: 'tab' | 'virtual-cursor' | 'screenreader-cursor' | 'touch-swipe';
  componentType?: string;
}

/**
 * Union of all input types
 */
export type GenerationInput = CodeInput | JourneyInput | JourneyFileInput;

/**
 * VSR-specific configuration extending shared config
 */
export interface WritingTestsVSRConfig extends VSRConfig {
  generateJourneyVSR?: boolean;
  generateSeparateVSRFile?: boolean;
  includePhraseAssertions?: boolean;
}

/**
 * Skill-specific configuration
 */
export interface WritingTestsSkillConfig extends SkillConfig {
  vsr: WritingTestsVSRConfig;
  generator: {
    includeFocusOrderTest: boolean;
    includeReflowTest: boolean;
    includeFocusVisibleTest: boolean;
    includeAriaSnapshotTest: boolean;
    testTimeout: number;
  };
  selectorValidation: {
    enabled: boolean;
    failOnInvalid: boolean;
    runtimeCheck: boolean;
    customHeuristics: SelectorHeuristic[];
  };
}

/**
 * Parsed journey with structured steps (legacy - used by natural language parser)
 * @deprecated Use JourneyFile + JourneyDefinition from B2 contract instead
 */
export interface ParsedJourney {
  name: string;
  description: string;
  steps: JourneyStep[];
  wcagCriteria: string[];
  screenreader: 'vsr' | 'nvda' | 'voiceover';
  url: string;
}

/**
 * Journey step for test generation (legacy - used by natural language parser)
 * @deprecated Use JourneyStep from B2 contract instead
 */
export interface LegacyJourneyStep {
  step: string;
  action: string;
  selector?: string;
  expectedPhrase?: string;
  wcagCriterion?: string;
}

/**
 * Generated test file output
 */
export interface GeneratedTestFile {
  path: string;
  content: string;
  type: 'component' | 'journey' | 'vsr';
}

/**
 * Result of test generation
 */
export interface GenerationResult {
  files: GeneratedTestFile[];
  config: WritingTestsSkillConfig;
  warnings: string[];
}

/**
 * Guidepup test file output
 */
export interface GuidepupTestFile {
  path: string;
  content: string;
  screenreader: 'nvda' | 'voiceover' | 'orca';
  type: 'guidepup';
}

/**
 * Selector validation result
 */
export interface SelectorValidationResult {
  selector: string;
  valid: boolean;
  heuristic: SelectorHeuristic | null;
  warnings: string[];
  suggestions: string[];
}