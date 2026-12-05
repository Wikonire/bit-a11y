/**
 * Code to Tests Generator
 * Generates Playwright accessibility tests from component code/selectors
 */
import type { GenerationInput, GeneratedTestFile, WritingTestsSkillConfig } from '../types.js';
/**
 * Generates test files from CodeInput
 */
export declare class CodeToTestsGenerator {
    private config;
    private validator;
    constructor(config: WritingTestsSkillConfig);
    /**
     * Generates test files for a component
     */
    generate(input: GenerationInput, page?: any): Promise<GeneratedTestFile[]>;
    /**
     * Generates a VSR-specific test file for component
     */
    private generateVSRTestFile;
    /**
     * Ranks selectors by quality for reporting
     */
    rankSelectors(selectors: string[]): {
        selector: string;
        score: number;
        heuristic: import("@bit-a11y/a11y-quality-shared").SelectorHeuristic | null;
    }[];
    /**
     * Gets best selector recommendation
     */
    getBestSelector(selectors: string[]): string | null;
}
/**
 * Creates a code-to-tests generator instance
 */
export declare function createCodeToTestsGenerator(config: WritingTestsSkillConfig): CodeToTestsGenerator;
//# sourceMappingURL=code-to-tests.d.ts.map