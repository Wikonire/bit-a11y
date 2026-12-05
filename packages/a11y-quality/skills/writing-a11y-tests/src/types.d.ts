/**
 * Type definitions for writing-a11y-tests skill
 */
import type { SkillConfig, VSRConfig, SelectorHeuristic } from '@bit-a11y/a11y-quality-shared';
export type { SelectorHeuristic } from '@bit-a11y/a11y-quality-shared';
/**
 * Input for generating tests from component code/selectors
 */
export interface CodeInput {
    type: 'code';
    component: string;
    selectors: string[];
    wcagCriteria?: string[];
    customChecks?: string[];
    url?: string;
}
/**
 * Input for generating tests from user journey description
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
 * Union of all input types
 */
export type GenerationInput = CodeInput | JourneyInput;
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
 * Journey step for test generation
 */
export interface JourneyStep {
    step: string;
    action: string;
    selector?: string;
    expectedPhrase?: string;
    wcagCriterion?: string;
}
/**
 * Parsed journey with structured steps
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
 * Selector validation result
 */
export interface SelectorValidationResult {
    selector: string;
    valid: boolean;
    heuristic: SelectorHeuristic | null;
    warnings: string[];
    suggestions: string[];
}
//# sourceMappingURL=types.d.ts.map