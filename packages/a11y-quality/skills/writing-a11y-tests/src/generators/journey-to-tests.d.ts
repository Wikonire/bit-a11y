/**
 * Journey to Tests Generator
 * Generates Playwright accessibility tests from natural language journey descriptions
 */
import type { GenerationInput, JourneyInput, ParsedJourney, GeneratedTestFile, WritingTestsSkillConfig } from '../types.js';
/**
 * Parses natural language journey into structured steps
 */
export declare class JourneyParser {
    /**
     * Parses a journey description into structured steps
     * This is a simple heuristic-based parser - can be extended with NLP
     */
    parse(input: JourneyInput): ParsedJourney;
    /**
     * Parses description text into journey steps
     */
    private parseDescription;
    /**
     * Parses a single sentence into a journey step
     */
    private parseSentence;
    /**
     * Extracts target element from sentence
     */
    private extractTarget;
}
/**
 * Generates test files from JourneyInput
 */
export declare class JourneyToTestsGenerator {
    private config;
    private parser;
    private validator;
    constructor(config: WritingTestsSkillConfig);
    /**
     * Generates test files for a journey
     */
    generate(input: GenerationInput, page?: any): Promise<GeneratedTestFile[]>;
    /**
     * Gets the parser for direct use
     */
    getParser(): JourneyParser;
}
/**
 * Creates a journey-to-tests generator instance
 */
export declare function createJourneyToTestsGenerator(config: WritingTestsSkillConfig): JourneyToTestsGenerator;
//# sourceMappingURL=journey-to-tests.d.ts.map