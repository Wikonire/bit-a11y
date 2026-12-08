/**
 * Writing A11y Tests Skill
 * MCP Skill for generating accessibility tests from code or journey descriptions
 * 
 * Bausteine:
 * - B1: analyzing-components → b1-analyze.ts (analyze_component tool)
 * - B5: generating-tests-from-code → b5-generate.ts (generate_tests tool, code path)
 * - B6: journey-file-to-tests → journey-file-to-tests.ts (generate_tests_from_journey_file tool)
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import type {
  GenerationInput,
  CodeInput,
  JourneyInput,
  JourneyFileInput,
  WritingTestsSkillConfig,
  GeneratedTestFile,
  ParsedJourney,
} from './types.js';
import { mergeWritingTestsConfig, validateWritingTestsConfig, generateExampleConfig } from './config.js';
import { createJourneyToTestsGenerator } from './generators/journey-to-tests.js';
import { createJourneyFileToTestsGenerator } from './generators/journey-file-to-tests.js';
import { createAriaSnapshotGenerator } from './generators/aria-snapshot.js';
import { createSelectorValidator } from './validators/selector-validator.js';
import { JourneyParser } from './generators/journey-to-tests.js';
import { writeFile, ensureDir, resolveOutputPaths } from '@bit-a11y/a11y-quality-shared';
import { getMessage } from '@bit-a11y/a11y-quality-shared';

// B1 and B5 are separate modules to enforce independence (P-06)
import { createB1Analyzer, B1ComponentAnalyzer } from './b1-analyze.js';
import { createB5Generator, B5CodeToTestsGenerator } from './b5-generate.js';

/**
 * Skill configuration schema for MCP
 */
const SkillConfigSchema = z.object({
  output: z.object({
    baseDir: z.string().default('tests/a11y'),
    testsDir: z.string().default('tests'),
    snapshotsDir: z.string().default('snapshots'),
    journeysDir: z.string().default('journeys'),
    vsrDir: z.string().default('vsr'),
    earlDir: z.string().default('earl-reports'),
  }).optional(),
  vsr: z.object({
    enabled: z.boolean().default(true),
    separateFile: z.boolean().default(true),
    inlineSteps: z.boolean().default(true),
    screenreader: z.enum(['vsr', 'nvda', 'voiceover']).default('vsr'),
    generateJourneyVSR: z.boolean().default(true),
    generateSeparateVSRFile: z.boolean().default(true),
    includePhraseAssertions: z.boolean().default(true),
  }).optional(),
  generator: z.object({
    includeFocusOrderTest: z.boolean().default(true),
    includeReflowTest: z.boolean().default(true),
    includeFocusVisibleTest: z.boolean().default(true),
    includeAriaSnapshotTest: z.boolean().default(true),
    testTimeout: z.number().default(30000),
  }).optional(),
  selectorValidation: z.object({
    enabled: z.boolean().default(true),
    failOnInvalid: z.boolean().default(false),
    runtimeCheck: z.boolean().default(true),
    customHeuristics: z.array(z.object({
      pattern: z.string(),
      priority: z.number(),
      description: z.string(),
    })).optional(),
  }).optional(),
  project: z.object({
    componentLibrary: z.string().optional(),
    verifiedComponents: z.array(z.string()).optional(),
  }).optional(),
  viewports: z.array(z.object({
    name: z.string(),
    width: z.number(),
    height: z.number(),
  })).optional(),
  wcag: z.object({
    version: z.enum(['2.1', '2.2']).default('2.2'),
    level: z.enum(['A', 'AA', 'AAA']).default('AA'),
  }).optional(),
  ci: z.object({
    failOnViolations: z.boolean().default(false),
    failOnNewViolations: z.boolean().default(true),
    baselineFile: z.string().optional(),
  }).optional(),
});

/**
 * Code input schema (B5: generating-tests-from-code)
 * Accepts optional testbedarf.json to focus test generation
 */
const CodeInputSchema = z.object({
  type: z.literal('code'),
  component: z.string(),
  selectors: z.array(z.string()).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  customChecks: z.array(z.string()).optional(),
  url: z.string().optional(),
  // Optional: testbedarf from B1 (analyzing-components)
  testbedarf: z.object({
    version: z.literal('1.0'),
    component: z.object({
      name: z.string(),
      role: z.string(),
      filePath: z.string().optional(),
    }),
    testNeeds: z.array(z.object({
      criterion: z.string(),
      title: z.string(),
      level: z.enum(['A', 'AA', 'AAA']),
      profile: z.enum(['ech0059-v3', 'wcag22-aa', 'wcag22-aaa', 'both']),
      testTypes: z.array(z.enum(['automatisch', 'screenreader', 'manuell', 'nicht-pruefbar'])),
      navigationModes: z.array(z.enum(['tab', 'virtual-cursor', 'screenreader-cursor', 'touch-swipe'])),
      automatable: z.enum(['full', 'partial', 'manual']),
      componentTypes: z.array(z.string()),
    })),
    generatedAt: z.string(),
    profile: z.enum(['ech0059-v3', 'wcag22-aa', 'wcag22-aaa']),
  }).optional(),
});

/**
 * Analyze component input schema (B1: analyzing-components)
 * Takes component code and returns testbedarf.json
 * Accepts componentPath OR sourceCode (at least one required)
 */
const AnalyzeComponentInputSchema = z.object({
  componentPath: z.string().optional(),
  sourceCode: z.string().optional(),
  profile: z.enum(['ech0059-v3', 'wcag22-aa']).default('ech0059-v3'),
  designSystemDoc: z.string().optional(),
}).refine(data => data.componentPath || data.sourceCode, {
  message: 'Either componentPath or sourceCode is required',
});

/**
 * Journey input schema
 */
const JourneyInputSchema = z.object({
  type: z.literal('journey'),
  name: z.string(),
  description: z.string(),
  wcagCriteria: z.array(z.string()).optional(),
  screenreader: z.enum(['vsr', 'nvda', 'voiceover']).optional(),
  url: z.string().optional(),
});

/**
 * Journey file input schema (reads journey.json)
 */
const JourneyFileInputSchema = z.object({
  type: z.literal('journey-file'),
  filePath: z.string(),
});

/**
 * Generation input schema (union)
 */
const GenerationInputSchema = z.discriminatedUnion('type', [CodeInputSchema, JourneyInputSchema, JourneyFileInputSchema]);

/**
 * Writing A11y Tests Skill Class
 * Composes B1, B5, B6 as independent modules
 */
export class WritingA11yTestsSkill {
  public readonly name = 'writing-a11y-tests';
  public readonly version = '0.1.0';
  public readonly description = 'Generates accessibility tests from component code, user journey descriptions, or journey.json files';

  private config: WritingTestsSkillConfig;

  // B1: analyzing-components (independent module)
  private b1Analyzer: B1ComponentAnalyzer;

  // B5: generating-tests-from-code (independent module)
  private b5Generator: B5CodeToTestsGenerator;

  // B6: journey-file-to-tests
  private journeyFileGenerator: ReturnType<typeof createJourneyFileToTestsGenerator>;
  private journeyGenerator: ReturnType<typeof createJourneyToTestsGenerator>;
  private snapshotGenerator: ReturnType<typeof createAriaSnapshotGenerator>;
  private selectorValidator: ReturnType<typeof createSelectorValidator>;
  private journeyParser: JourneyParser;

  constructor(config: Partial<WritingTestsSkillConfig> = {}) {
    // Validate and merge config
    this.config = validateWritingTestsConfig(config);

    // Initialize independent B1 and B5 modules
    this.b1Analyzer = createB1Analyzer(this.config);
    this.b5Generator = createB5Generator(this.config);

    // Other generators (B6, VSR, snapshots, selectors)
    this.journeyGenerator = createJourneyToTestsGenerator(this.config);
    this.journeyFileGenerator = createJourneyFileToTestsGenerator(this.config);
    this.snapshotGenerator = createAriaSnapshotGenerator(this.config);
    this.selectorValidator = createSelectorValidator(this.config);
    this.journeyParser = new JourneyParser();
  }

  /**
   * Gets the skill configuration
   */
  getConfig(): WritingTestsSkillConfig {
    return this.config;
  }

  /**
   * Updates the skill configuration - propagates to all modules
   */
  updateConfig(config: Partial<WritingTestsSkillConfig>): void {
    this.config = validateWritingTestsConfig({ ...this.config, ...config });

    // Propagate to independent B1 and B5 modules
    this.b1Analyzer.updateConfig(this.config);
    this.b5Generator.updateConfig(this.config);

    // Other generators
    this.journeyGenerator = createJourneyToTestsGenerator(this.config);
    this.journeyFileGenerator = createJourneyFileToTestsGenerator(this.config);
    this.snapshotGenerator = createAriaSnapshotGenerator(this.config);
    this.selectorValidator = createSelectorValidator(this.config);
  }

  // ============================================
  // B1: analyzing-components (delegated to b1-analyze.ts)
  // ============================================

  /**
   * Analyzes component code and returns testbedarf.json (B1)
   * Uses shared deriveTestNeeds() function from @bit-a11y/a11y-quality-shared
   */
  async analyzeComponent(input: {
    componentPath?: string;
    sourceCode?: string;
    profile?: 'ech0059-v3' | 'wcag22-aa';
    designSystemDoc?: string;
  }): Promise<any> {
    if (!input.componentPath && !input.sourceCode) {
      throw new Error('Either componentPath or sourceCode is required');
    }
    return this.b1Analyzer.analyzeComponent({
      componentCode: input.sourceCode || '',
      componentPath: input.componentPath || '',
      profile: input.profile || 'ech0059-v3',
      designSystemDoc: input.designSystemDoc,
    });
  }

  // ============================================
  // B5: generating-tests-from-code (delegated to b5-generate.ts)
  // ============================================

  /**
   * Generates tests from code input (B5)
   * Optionally uses testbedarf from B1 to focus test generation
   */
  async generateFromCode(
    input: CodeInput,
    page?: any
  ): Promise<{ files: GeneratedTestFile[]; warnings: string[] }> {
    return this.b5Generator.generateFromCode(input, page);
  }

  // ============================================
  // Other generators (B6, journey, snapshots)
  // ============================================

  /**
   * Generates tests from journey input (natural language)
   */
  async generateFromJourney(
    input: JourneyInput,
    page?: any
  ): Promise<{ files: GeneratedTestFile[]; warnings: string[] }> {
    const files = await this.journeyGenerator.generate(input, page);
    return { files, warnings: [] };
  }

  /**
   * Generates tests from journey.json file (B2 contract)
   * Returns both Playwright and Guidepup tests
   */
  async generateFromJourneyFile(
    input: JourneyFileInput,
    page?: any
  ): Promise<{ playwright: GeneratedTestFile[]; guidepup: any[]; warnings: string[] }> {
    return this.journeyFileGenerator.generate(input, page);
  }

  /**
   * Generates tests from any input type
   */
  async generateTests(
    input: GenerationInput,
    page?: any
  ): Promise<{ files: GeneratedTestFile[]; guidepup?: any[]; warnings: string[] }> {
    if (input.type === 'code') {
      const result = await this.generateFromCode(input, page);
      return { files: result.files, warnings: result.warnings };
    }
    if (input.type === 'journey-file') {
      const result = await this.generateFromJourneyFile(input, page);
      return { files: result.playwright, guidepup: result.guidepup, warnings: result.warnings };
    }
    const result = await this.generateFromJourney(input, page);
    return { files: result.files, warnings: result.warnings };
  }

  /**
   * Writes generated test files to disk
   */
  async writeTestFiles(files: GeneratedTestFile[], projectRoot: string = process.cwd()): Promise<void> {
    const paths = resolveOutputPaths(this.config, projectRoot);

    // Ensure all directories exist
    await Promise.all([
      ensureDir(paths.tests),
      ensureDir(paths.snapshots),
      ensureDir(paths.journeys),
      ensureDir(paths.vsr),
    ]);

    // Write each file
    for (const file of files) {
      const fullPath = `${projectRoot}/${this.config.output.baseDir}/${file.path}`;
      await writeFile(fullPath, file.content);
    }
  }

  /**
   * Validates selectors against a page
   */
  async validateSelectors(selectors: string[], page: any): Promise<CallToolResult> {
    const results = await this.selectorValidator.validateSelectors(selectors, page);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(results, null, 2),
      }],
    };
  }

  /**
   * Parses a journey description without generating tests
   */
  parseJourney(input: JourneyInput): ParsedJourney {
    return this.journeyParser.parse(input);
  }

  /**
   * Gets the journey parser for direct use
   */
  getJourneyParser(): JourneyParser {
    return this.journeyParser;
  }

  /**
   * Gets the selector validator
   */
  getSelectorValidator() {
    return this.selectorValidator;
  }

  /**
   * Generates example configuration file
   */
  generateExampleConfig(): string {
    return generateExampleConfig();
  }

  /**
   * Generates .a11yrc.json file
   */
  async generateConfigFile(projectRoot: string = process.cwd()): Promise<void> {
    const configContent = this.generateExampleConfig();
    const configPath = `${projectRoot}/.a11yrc.json`;
    await writeFile(configPath, configContent);
  }

  // ============================================
  // MCP Tools
  // ============================================

  /**
   * MCP Tool: generate_tests
   * Generates accessibility tests from code or journey input
   */
  async generateTestsTool(args: unknown): Promise<CallToolResult> {
    const input = GenerationInputSchema.parse(args) as GenerationInput;
    const result = await this.generateTests(input);

    const output: any = {
      files: result.files.map(f => ({ path: f.path, type: f.type })),
      warnings: result.warnings,
    };

    if (result.guidepup) {
      output.guidepup = result.guidepup.map(f => ({ path: f.path, screenreader: f.screenreader, type: f.type }));
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(output, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: generate_tests_from_journey_file
   * Generates Playwright + Guidepup tests from journey.json (B2 contract) (B6)
   */
  async generateTestsFromJourneyFileTool(args: unknown): Promise<CallToolResult> {
    const input = JourneyFileInputSchema.parse(args);
    const result = await this.generateFromJourneyFile(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          playwright: result.playwright.map(f => ({ path: f.path, type: f.type })),
          guidepup: result.guidepup.map(f => ({ path: f.path, screenreader: f.screenreader, type: f.type })),
          warnings: result.warnings,
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: validate_selectors
   * Validates selectors against a live page
   */
  async validateSelectorsTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      selectors: z.array(z.string()).min(1),
      url: z.string().optional(),
    });
    const { selectors, url } = schema.parse(args);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          selectors,
          note: 'Runtime validation requires a Playwright page instance. Call from within a test.',
          url,
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: parse_journey
   * Parses a natural language journey into structured test steps
   */
  async parseJourneyTool(args: unknown): Promise<CallToolResult> {
    const input = JourneyInputSchema.parse(args);
    const parsed = this.parseJourney(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(parsed, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: generate_config
   * Generates .a11yrc.json configuration file
   */
  async generateConfigTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      projectRoot: z.string().optional(),
    });
    const { projectRoot = process.cwd() } = schema.parse(args);

    await this.generateConfigFile(projectRoot);

    return {
      content: [{
        type: 'text',
        text: getMessage('testsGenerated', 'en', { path: `${projectRoot}/.a11yrc.json` }),
      }],
    };
  }

  /**
   * MCP Tool: analyze_component (B1)
   * Analyzes component code and returns testbedarf.json
   * Delegates to B1ComponentAnalyzer (b1-analyze.ts)
   */
  async analyzeComponentTool(args: unknown): Promise<CallToolResult> {
    const input = AnalyzeComponentInputSchema.parse(args);
    const testbedarf = await this.analyzeComponent(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(testbedarf, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: get_config_schema
   * Returns the JSON schema for skill configuration
   */
  async getConfigSchemaTool(): Promise<CallToolResult> {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(SkillConfigSchema.shape, null, 2),
      }],
    };
  }

  /**
   * Gets the MCP tool definitions for this skill
   */
  getTools() {
    return [
      {
        name: 'generate_tests',
        description: 'Generates accessibility tests from component code or user journey description (B5)',
        inputSchema: GenerationInputSchema,
        handler: this.generateTestsTool.bind(this),
      },
      {
        name: 'generate_tests_from_journey_file',
        description: 'Generates Playwright + Guidepup tests from journey.json (B2 contract) (B6)',
        inputSchema: JourneyFileInputSchema,
        handler: this.generateTestsFromJourneyFileTool.bind(this),
      },
      {
        name: 'analyze_component',
        description: 'Analyzes component code and returns testbedarf.json (B1). Uses shared deriveTestNeeds() from @bit-a11y/a11y-quality-shared.',
        inputSchema: AnalyzeComponentInputSchema,
        handler: this.analyzeComponentTool.bind(this),
      },
      {
        name: 'validate_selectors',
        description: 'Validates CSS selectors against a live page for robustness',
        inputSchema: z.object({
          selectors: z.array(z.string()).min(1),
          url: z.string().optional(),
        }),
        handler: this.validateSelectorsTool.bind(this),
      },
      {
        name: 'parse_journey',
        description: 'Parses a natural language journey description into structured test steps',
        inputSchema: JourneyInputSchema,
        handler: this.parseJourneyTool.bind(this),
      },
      {
        name: 'generate_config',
        description: 'Generates .a11yrc.json configuration file with defaults',
        inputSchema: z.object({
          projectRoot: z.string().optional(),
        }),
        handler: this.generateConfigTool.bind(this),
      },
      {
        name: 'get_config_schema',
        description: 'Returns the JSON schema for skill configuration',
        inputSchema: z.object({}),
        handler: this.getConfigSchemaTool.bind(this),
      },
    ];
  }
}

/**
 * Creates a WritingA11yTestsSkill instance
 */
export function createWritingA11yTestsSkill(config?: Partial<WritingTestsSkillConfig>): WritingA11yTestsSkill {
  return new WritingA11yTestsSkill(config);
}

// Export Zod schemas for MCP server
export {
  SkillConfigSchema,
  CodeInputSchema,
  JourneyInputSchema,
  JourneyFileInputSchema,
  GenerationInputSchema,
  AnalyzeComponentInputSchema,
};

// Re-export types and utilities
export * from './types.js';
export * from './config.js';
export * from './generators/index.js';
export * from './templates/index.js';
export * from './validators/index.js';
export * from './b1-analyze.js';
export * from './b5-generate.js';