/**
 * Writing A11y Tests Skill
 * MCP Skill for generating accessibility tests from code or journey descriptions
 */
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { GenerationInput, CodeInput, JourneyInput, WritingTestsSkillConfig, GeneratedTestFile, ParsedJourney } from './types.js';
import { JourneyParser } from './generators/journey-to-tests.js';
/**
 * Writing A11y Tests Skill Class
 * Provides MCP-compatible tools for generating accessibility tests
 */
export declare class WritingA11yTestsSkill {
    readonly name = "writing-a11y-tests";
    readonly version = "0.1.0";
    readonly description = "Generates accessibility tests from component code or user journey descriptions";
    private config;
    private codeGenerator;
    private journeyGenerator;
    private snapshotGenerator;
    private selectorValidator;
    private journeyParser;
    constructor(config?: Partial<WritingTestsSkillConfig>);
    /**
     * Gets the skill configuration
     */
    getConfig(): WritingTestsSkillConfig;
    /**
     * Updates the skill configuration
     */
    updateConfig(config: Partial<WritingTestsSkillConfig>): void;
    /**
     * Generates tests from code input
     */
    generateFromCode(input: CodeInput, page?: any): Promise<{
        files: GeneratedTestFile[];
        warnings: string[];
    }>;
    /**
     * Generates tests from journey input
     */
    generateFromJourney(input: JourneyInput, page?: any): Promise<{
        files: GeneratedTestFile[];
        warnings: string[];
    }>;
    /**
     * Generates tests from any input type
     */
    generateTests(input: GenerationInput, page?: any): Promise<{
        files: GeneratedTestFile[];
        warnings: string[];
    }>;
    /**
     * Writes generated test files to disk
     */
    writeTestFiles(files: GeneratedTestFile[], projectRoot?: string): Promise<void>;
    /**
     * Validates selectors against a page
     */
    validateSelectors(selectors: string[], page: any): Promise<CallToolResult>;
    /**
     * Parses a journey description without generating tests
     */
    parseJourney(input: JourneyInput): ParsedJourney;
    /**
     * Gets the journey parser for direct use
     */
    getJourneyParser(): JourneyParser;
    /**
     * Gets the selector validator
     */
    getSelectorValidator(): import("./validators/selector-validator.js").SelectorValidator;
    /**
     * Generates example configuration file
     */
    generateExampleConfig(): string;
    /**
     * Generates .a11yrc.json file
     */
    generateConfigFile(projectRoot?: string): Promise<void>;
    /**
     * MCP Tool: generate_tests
     * Generates accessibility tests from code or journey input
     */
    generateTestsTool(args: unknown): Promise<CallToolResult>;
    /**
     * MCP Tool: validate_selectors
     * Validates selectors against a live page
     */
    validateSelectorsTool(args: unknown): Promise<CallToolResult>;
    /**
     * MCP Tool: parse_journey
     * Parses a natural language journey into structured test steps
     */
    parseJourneyTool(args: unknown): Promise<CallToolResult>;
    /**
     * MCP Tool: generate_config
     * Generates .a11yrc.json configuration file
     */
    generateConfigTool(args: unknown): Promise<CallToolResult>;
    /**
     * MCP Tool: get_config_schema
     * Returns the JSON schema for skill configuration
     */
    getConfigSchemaTool(): Promise<CallToolResult>;
    /**
     * Gets the MCP tool definitions for this skill
     */
    getTools(): ({
        name: string;
        description: string;
        inputSchema: z.ZodDiscriminatedUnion<"type", [z.ZodObject<{
            type: z.ZodLiteral<"code">;
            component: z.ZodString;
            selectors: z.ZodArray<z.ZodString, "many">;
            wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            customChecks: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            url: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            type: "code";
            component: string;
            selectors: string[];
            wcagCriteria?: string[] | undefined;
            customChecks?: string[] | undefined;
            url?: string | undefined;
        }, {
            type: "code";
            component: string;
            selectors: string[];
            wcagCriteria?: string[] | undefined;
            customChecks?: string[] | undefined;
            url?: string | undefined;
        }>, z.ZodObject<{
            type: z.ZodLiteral<"journey">;
            name: z.ZodString;
            description: z.ZodString;
            wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            screenreader: z.ZodOptional<z.ZodEnum<["vsr", "nvda", "voiceover"]>>;
            url: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            description: string;
            type: "journey";
            name: string;
            screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
            wcagCriteria?: string[] | undefined;
            url?: string | undefined;
        }, {
            description: string;
            type: "journey";
            name: string;
            screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
            wcagCriteria?: string[] | undefined;
            url?: string | undefined;
        }>]>;
        handler: (args: unknown) => Promise<CallToolResult>;
    } | {
        name: string;
        description: string;
        inputSchema: z.ZodObject<{
            selectors: z.ZodArray<z.ZodString, "many">;
            url: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            selectors: string[];
            url?: string | undefined;
        }, {
            selectors: string[];
            url?: string | undefined;
        }>;
        handler: (args: unknown) => Promise<CallToolResult>;
    } | {
        name: string;
        description: string;
        inputSchema: z.ZodObject<{
            type: z.ZodLiteral<"journey">;
            name: z.ZodString;
            description: z.ZodString;
            wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            screenreader: z.ZodOptional<z.ZodEnum<["vsr", "nvda", "voiceover"]>>;
            url: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            description: string;
            type: "journey";
            name: string;
            screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
            wcagCriteria?: string[] | undefined;
            url?: string | undefined;
        }, {
            description: string;
            type: "journey";
            name: string;
            screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
            wcagCriteria?: string[] | undefined;
            url?: string | undefined;
        }>;
        handler: (args: unknown) => Promise<CallToolResult>;
    } | {
        name: string;
        description: string;
        inputSchema: z.ZodObject<{
            projectRoot: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            projectRoot?: string | undefined;
        }, {
            projectRoot?: string | undefined;
        }>;
        handler: (args: unknown) => Promise<CallToolResult>;
    } | {
        name: string;
        description: string;
        inputSchema: z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
        handler: () => Promise<CallToolResult>;
    })[];
}
/**
 * Creates a WritingA11yTestsSkill instance
 */
export declare function createWritingA11yTestsSkill(config?: Partial<WritingTestsSkillConfig>): WritingA11yTestsSkill;
export * from './types.js';
export * from './config.js';
export * from './generators/index.js';
export * from './templates/index.js';
export * from './validators/index.js';
//# sourceMappingURL=index.d.ts.map