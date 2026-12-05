/**
 * Selector Validator
 * Combines heuristic analysis with runtime validation for robust selectors
 */
import type { SelectorHeuristic } from '@bit-a11y/a11y-quality-shared';
import type { SelectorValidationResult, WritingTestsSkillConfig } from '../types.js';
/**
 * Validates selectors using heuristics and optional runtime check
 */
export declare class SelectorValidator {
    private config;
    constructor(config: WritingTestsSkillConfig);
    /**
     * Validates a single selector
     */
    validateSelector(selector: string, page?: any): Promise<SelectorValidationResult>;
    /**
     * Validates multiple selectors
     */
    validateSelectors(selectors: string[], page?: any): Promise<SelectorValidationResult[]>;
    /**
     * Analyzes selector against heuristics
     */
    private analyzeHeuristic;
    /**
     * Gets the best selector from a list
     */
    getBestSelector(selectors: string[]): string | null;
    /**
     * Ranks selectors by quality
     */
    rankSelectors(selectors: string[]): Array<{
        selector: string;
        score: number;
        heuristic: SelectorHeuristic | null;
    }>;
    /**
     * Generates runtime validation code for Playwright tests
     */
    generateValidationCode(selectors: string[]): string;
}
/**
 * Creates a selector validator instance
 */
export declare function createSelectorValidator(config: WritingTestsSkillConfig): SelectorValidator;
//# sourceMappingURL=selector-validator.d.ts.map