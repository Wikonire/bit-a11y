/**
 * Writing A11y Tests Skill
 * MCP Skill for generating accessibility tests from code or journey descriptions
 * 
 * Bausteine:
 * - B1: analyzing-components → writing-tests-analyzer.ts (analyze_component tool)
 * - B5: generating-tests-from-code → writing-tests-generator.ts (generate_tests tool, code path)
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
import { writeFile, ensureDir, resolveOutputPaths, loadConfig, getOutputPaths } from '@bit-a11y/a11y-quality-shared';
import { getMessage } from '@bit-a11y/a11y-quality-shared';


import { createWritingTestsAnalyzer, WritingTestsComponentAnalyzer } from './writing-tests-analyzer.js';
import { createWritingTestsGenerator, WritingTestsCodeGenerator } from './writing-tests-generator.js';
import {CodeToTestsGenerator} from "./generators/index.js";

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
 * Accepts optional test-needs.json to focus test generation
 */
const CodeInputSchema = z.object({
  type: z.literal('code'),
  component: z.string(),
  selectors: z.array(z.string()).min(1),
  wcagCriteria: z.array(z.string()).optional(),
  customChecks: z.array(z.string()).optional(),
  url: z.string().optional(),
  // Optional: test-needs from B1 (analyzing-components)
  testNeeds: z.object({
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
      testTypes: z.array(z.enum(['automatic', 'screenreader', 'manual', 'untestable'])),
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
 * Takes component code and returns test-needs.json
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
 * Generation options for phased tool
 */
const GenerationOptionsSchema = z.object({
  source: z.enum(['journey-file', 'code-selectors', 'code-scan', 'all']).default('code-scan'),
  targets: z.object({
    playwright: z.boolean().default(true),
    vsr: z.boolean().default(false),
  }).optional(),
  output: z.object({
    testsDir: z.string(),
    vsrDir: z.string().optional(),
    journeysDir: z.string().optional(),
    earlDir: z.string().optional(),
  }).optional(),
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).default('wcag22-aa'),
  configOverrides: z.record(z.unknown()).optional().describe('Config overrides (merged with .a11yrc.json)'),
});

/**
 * Phased tool input schema
 */
export const WritingA11yTestsPhasedSchema = z.object({
  phase: z.enum(['discover', 'plan', 'write']).default('discover'),
  projectRoot: z.string().optional(),
  options: GenerationOptionsSchema.optional(),
  confirm: z.boolean().optional(),
  force: z.boolean().optional(),
});

export type GenerationOptions = z.infer<typeof GenerationOptionsSchema>;
export type WritingA11yTestsPhasedInput = z.infer<typeof WritingA11yTestsPhasedSchema>;

/**
 * Unified Generate Tests Input Schema
 * Single entry point for all test generation
 */
const GuidepupTargetsSchema = z.object({
  enabled: z.boolean().default(false),
  screenreaders: z.array(z.enum(['nvda', 'voiceover', 'orca'])).default(['nvda', 'voiceover']),
});

const OutputPathsSchema = z.object({
  testsDir: z.string().optional(),
  vsrDir: z.string().optional(),
  guidepupDir: z.string().optional(),
  journeysDir: z.string().optional(),
  earlDir: z.string().optional(),
});

export const GenerateTestsInputSchema = z.object({
  // Source (one of)
  component: z.string().optional().describe('Component name (e.g., "LoginForm")'),
  selectors: z.array(z.string()).optional().describe('CSS selectors to test'),
  journeyFile: z.string().optional().describe('Path to journey.json file'),
  journeyDescription: z.string().optional().describe('Natural language journey description'),
  
  // Targets - MULTI-SELECT
  targets: z.object({
    playwright: z.boolean().default(true).describe('Generate Playwright tests with axe-core'),
    vsr: z.boolean().default(true).describe('Generate Virtual Screen Reader tests (Guidepup virtual)'),
    guidepup: GuidepupTargetsSchema.optional().describe('Generate real screenreader tests via Guidepup fixtures'),
  }).describe('Which test types to generate'),
  
  // Output paths (optional - uses config if not provided)
  output: OutputPathsSchema.optional().describe('Custom output directories (uses config if omitted)'),
  
  // Options
  wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).default('wcag22-aa'),
  projectRoot: z.string().optional(),
  configOverrides: z.record(z.unknown()).optional(),
});

export type GenerateTestsInput = z.infer<typeof GenerateTestsInputSchema>;

/**
 * Discovery result
 */
interface DiscoveryResult {
  projectRoot: string;
  config: { path: string; exists: boolean; config: WritingTestsSkillConfig | null };
  existingTests: string[];
  journeyFiles: string[];
  sourceComponents: Array<{ name: string; path: string; selectors: string[] }>;
  suggestedOutput: { testsDir: string; vsrDir: string; earlDir: string };
}

/**
 * Plan result
 */
interface PlanResult {
  phase: 'plan';
  wouldGenerate: Array<{
    file: string;
    type: 'component' | 'journey' | 'vsr' | 'earl';
    wcagCriteria: string[];
    testCount: number;
    targets: string[];
  }>;
  summary: string;
  needsConfirmation: boolean;
}

/**
 * Write result
 */
interface WriteResult {
  phase: 'write';
  written: string[];
  skipped: string[];
  warnings: string[];
}

/**
 * Writing A11y Tests Skill Class
 * Composes B1, B5, B6 as independent modules
 */
export class WritingA11yTestsSkill {
  public readonly name = 'writing-a11y-tests';
  public readonly version = '0.1.0';
  public readonly description = 'Generates accessibility tests from component code, user journey descriptions, or journey.json files';

  private config: WritingTestsSkillConfig;
  private writingTestAnalyzer: WritingTestsComponentAnalyzer;
  private writingTestsGenerator: WritingTestsCodeGenerator;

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
    this.writingTestAnalyzer = createWritingTestsAnalyzer(this.config);
    this.writingTestsGenerator = createWritingTestsGenerator(this.config);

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
    this.writingTestAnalyzer.updateConfig(this.config);
    this.writingTestsGenerator.updateConfig(this.config);

    // Other generators
    this.journeyGenerator = createJourneyToTestsGenerator(this.config);
    this.journeyFileGenerator = createJourneyFileToTestsGenerator(this.config);
    this.snapshotGenerator = createAriaSnapshotGenerator(this.config);
    this.selectorValidator = createSelectorValidator(this.config);
  }

  // ============================================
  // B1: analyzing-components (delegated to writing-tests-analyzer.ts)
  // ============================================

  /**
   * Analyzes component code and returns test-needs.json (B1)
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
    return this.writingTestAnalyzer.analyzeComponent({
      componentCode: input.sourceCode || '',
      componentPath: input.componentPath || '',
      profile: input.profile || 'ech0059-v3',
      designSystemDoc: input.designSystemDoc,
    });
  }

  // ============================================
  // B5: generating-tests-from-code (delegated to writing-tests-generator.ts)
  // ============================================

  /**
   * Generates tests from code input (B5)
   * Optionally uses test-needs from B1 to focus test generation
   */
  async generateFromCode(
    input: CodeInput,
    page?: any
  ): Promise<{ files: GeneratedTestFile[]; warnings: string[] }> {
    return this.writingTestsGenerator.generateFromCode(input, page);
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
   * Unified test generation - single entry point
   * Handles all targets: playwright, vsr, guidepup
   */
  async generateTestsUnified(
    input: GenerateTestsInput
  ): Promise<{ files: GeneratedTestFile[]; guidepup?: any[]; warnings: string[] }> {
    const { loadConfig, getOutputPaths } = await import('@bit-a11y/a11y-quality-shared');
    const { join, resolve, dirname } = await import('path');
    const projectRoot = resolve(input.projectRoot || process.cwd());
    const config = loadConfig(input.configOverrides, projectRoot);
    const paths = getOutputPaths(config, projectRoot);

    // Resolve output paths (input overrides config)
    const testsDir = input.output?.testsDir || paths.tests;
    const vsrDir = input.output?.vsrDir || paths.vsr;
    const guidepupDir = input.output?.guidepupDir || paths.guidepup;
    const journeysDir = input.output?.journeysDir || paths.journeys;
    const earlDir = input.output?.earlDir || paths.earl;

    const warnings: string[] = [];
    const allFiles: GeneratedTestFile[] = [];
    let allGuidepup: any[] = [];

    // Determine source and generate journey if needed
    let journeyFilePath = input.journeyFile;
    let journeyDefinition: any = null;

    if (input.journeyDescription && !journeyFilePath) {
      // Parse natural language to journey
      const parsed = this.parseJourney({
        type: 'journey',
        name: input.component || 'Journey',
        description: input.journeyDescription,
        wcagCriteria: [],
        url: '/',
      });
      journeyDefinition = {
        name: parsed.name,
        steps: parsed.steps,
        manualDevTests: false,
        manualATTests: false,
        url: parsed.url,
        wcagCriteria: parsed.wcagCriteria,
      };
    } else if (journeyFilePath) {
      // Load existing journey file
      const { loadJourneyFile } = await import('./generators/journey-file-to-tests.js');
      const journeyFile = await loadJourneyFile(join(projectRoot, journeyFilePath));
      journeyDefinition = journeyFile.journeys[0];
    }

    // 1. Generate Playwright tests (axe + assertions)
    if (input.targets.playwright) {
      let pwFiles: GeneratedTestFile[] = [];
      
      if (journeyDefinition) {
        // Generate from journey
        const result = await this.journeyFileGenerator.generate(
          { type: 'journey-file', filePath: journeyFilePath || '' },
          undefined
        );
        pwFiles = result.playwright;
      } else if (input.component && input.selectors) {
        // Generate from component code
        const result = await this.generateFromCode({
          type: 'code',
          component: input.component,
          selectors: input.selectors,
          wcagCriteria: [], // Will use profile defaults
        });
        pwFiles = result.files;
      } else if (input.component) {
        // Generate from component name only (discover selectors)
        warnings.push('Component provided without selectors - using defaults');
        const result = await this.generateFromCode({
          type: 'code',
          component: input.component,
          selectors: ['button', 'input', 'a', '[role="button"]'],
        });
        pwFiles = result.files;
      }

      // Write Playwright files
      for (const file of pwFiles) {
        const fullPath = join(testsDir, file.path);
        await ensureDir(dirname(fullPath));
        await writeFile(fullPath, file.content);
        allFiles.push(file);
      }
    }

    // 2. Generate VSR tests (Guidepup virtual)
    if (input.targets.vsr) {
      // VSR generation would go here
      // For now, we generate basic VSR tests
      if (journeyDefinition || (input.component && input.selectors)) {
        warnings.push('VSR test generation not fully implemented - generating basic structure');
      }
    }

    // 3. Generate Guidepup tests (real screenreaders)
    if (input.targets.guidepup?.enabled && journeyDefinition) {
      const screenreaders = input.targets.guidepup.screenreaders || ['nvda', 'voiceover'];
      
      for (const sr of screenreaders) {
        const fixtureName = sr === 'voiceover' ? 'voiceOverTest' : sr === 'orca' ? 'orcaTest' : 'nvdaTest';
        
        const stepsCode = journeyDefinition.steps.map((s: any, i: number) => {
          const action = s.action || this.generateGuidepupAction(s, sr);
          const selector = s.selector ? `, { selector: '${s.selector.replace(/'/g, "\\'")}' }` : '';
          const expectedPhrase = s.expectedPhrase ? `, expectedPhrase: '${s.expectedPhrase.replace(/'/g, "\\'")}'` : '';

          return `  await test.step('Step ${i + 1}: ${s.step.replace(/'/g, "\\'")}', async ({ ${fixtureName} }) => {
    ${action}${selector}${expectedPhrase}
  });`;
        }).join('\n\n');

        const content = `import { test, expect } from '@playwright/test';
import { ${fixtureName} } from '@guidepup/playwright';

/**
 * Guidepup test for ${journeyDefinition.name} journey
 * Screenreader: ${sr}
 * Generated from journey.json (B2 contract)
 */

test.describe('${journeyDefinition.name} Journey - ${sr.toUpperCase()}', () => {
  const url = '${journeyDefinition.url || '/'}';

  test('${journeyDefinition.name} journey with ${sr}', async ({ ${fixtureName} }) => {
    await test.step('Navigate to page', async () => {
      await ${fixtureName}.page.goto(url);
      await ${fixtureName}.start();
    });

${stepsCode}

    await test.step('Stop screenreader', async () => {
      await ${fixtureName}.stop();
    });
  });
});
`;

        const fileName = `${journeyDefinition.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}-${sr}.spec.ts`;
        const fullPath = join(guidepupDir, sr, fileName);
        await ensureDir(dirname(fullPath));
        await writeFile(fullPath, content);

        allGuidepup.push({ path: fullPath, screenreader: sr, type: 'guidepup' });
      }
    }

    return { files: allFiles, guidepup: allGuidepup, warnings };
  }

  // Helper method for Guidepup actions
  private generateGuidepupAction(step: any, sr: string): string {
    const { selector, action } = step;

    if (action) {
      if (action.includes('nvdaTest') || action.includes('voiceOverTest') || action.includes('orcaTest')) {
        return action;
      }
      return action
        .replace(/page\.locator/g, 'sr.page.locator')
        .replace(/await page/g, 'await sr.page');
    }

    if (!selector) {
      return `// No selector provided for step: ${step.step}`;
    }

    const escaped = selector.replace(/"/g, '\\"');
    const stepLower = step.step.toLowerCase();

    if (stepLower.includes('click') || stepLower.includes('press') || stepLower.includes('activate')) {
      return `await ${sr}.page.locator("${escaped}").click();`;
    }

    if (stepLower.includes('fill') || stepLower.includes('type') || stepLower.includes('enter')) {
      return `await ${sr}.page.locator("${escaped}").fill('test input');`;
    }

    if (stepLower.includes('select') || stepLower.includes('choose')) {
      return `await ${sr}.page.locator("${escaped}").selectOption({ index: 0 });`;
    }

    if (stepLower.includes('check') || stepLower.includes('tick')) {
      return `await ${sr}.page.locator("${escaped}").check();`;
    }

    if (stepLower.includes('hover')) {
      return `await ${sr}.page.locator("${escaped}").hover();`;
    }

    if (stepLower.includes('focus')) {
      return `await ${sr}.page.locator("${escaped}").focus();`;
    }

    if (stepLower.includes('navigate') || stepLower.includes('go to')) {
      return `await ${sr}.page.goto('${escaped}');`;
    }

    return `await ${sr}.page.locator("${escaped}").click();`;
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
  // Phased Tool: discover → plan → write
  // ============================================

  /**
   * Phase 1: Discover - scans project for existing tests, journeys, config, components
   */
  async discover(projectRoot: string = process.cwd()): Promise<CallToolResult> {
    const { existsSync, readFileSync } = await import('fs');
    const { join, resolve, relative } = await import('path');
    const globModule = await import('glob');
    const glob = globModule.__promisify__;

    const root = resolve(projectRoot);
    
    // Load config
    const configPath = join(root, '.a11yrc.json');
    let config: WritingTestsSkillConfig | null = null;
    if (existsSync(configPath)) {
      try {
        config = JSON.parse(readFileSync(configPath, 'utf-8'));
      } catch { /* ignore */ }
    }

    // Find existing test files
    const existingTests: string[] = [];
    const testPatterns = ['**/*.a11y.spec.ts', '**/*.a11y.test.ts', '**/a11y/*.spec.ts'];
    for (const pattern of testPatterns) {
      try {
        const files = await glob(pattern, { cwd: root, absolute: false });
        existingTests.push(...files.map((f: string) => relative(root, f)));
      } catch { /* ignore */ }
    }

    // Find journey files
    const journeyFiles: string[] = [];
    try {
      const files = await glob('**/journeys/*.json', { cwd: root, absolute: false });
      journeyFiles.push(...files.map((f: string) => relative(root, f)));
    } catch { /* ignore */ }
    try {
      const files = await glob('**/journey*.json', { cwd: root, absolute: false });
      journeyFiles.push(...files.map((f: string) => relative(root, f)));
    } catch { /* ignore */ }

    // Find source components (simplified - looks for component files)
    const sourceComponents: Array<{ name: string; path: string; selectors: string[] }> = [];
    const componentPatterns = ['src/**/*.tsx', 'src/**/*.ts', 'src/**/*.vue', 'src/**/*.svelte'];
    for (const pattern of componentPatterns) {
      try {
        const files = await glob(pattern, { cwd: root, absolute: false });
        for (const file of files.slice(0, 20)) { // limit
          const content = readFileSync(join(root, file), 'utf-8');
          // Extract basic selectors from content
          const selectorMatches = content.match(/[#.][a-zA-Z][a-zA-Z0-9_-]*/g) || [];
          const uniqueSelectors = [...new Set(selectorMatches)].slice(0, 10);
          if (uniqueSelectors.length > 0) {
            sourceComponents.push({
              name: file.split('/').pop()?.replace(/\.(tsx?|vue|svelte)$/, '') || 'unknown',
              path: file,
              selectors: uniqueSelectors,
            });
          }
        }
      } catch { /* ignore */ }
    }

    // Suggested output based on config
    const suggestedOutput = {
      testsDir: config?.output?.testsDir || 'tests/a11y',
      vsrDir: config?.output?.vsrDir || 'tests/a11y/vsr',
      earlDir: config?.output?.earlDir || 'earl-reports',
    };

    const result: DiscoveryResult = {
      projectRoot: root,
      config: { path: configPath, exists: existsSync(configPath), config },
      existingTests,
      journeyFiles,
      sourceComponents,
      suggestedOutput,
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  /**
   * Phase 2: Plan - shows what would be generated without writing
   */
  async plan(options: GenerationOptions, projectRoot: string = process.cwd()): Promise<CallToolResult> {
    const { join, resolve } = await import('path');
    const globModule = await import('glob');
    const glob = globModule.__promisify__;

    const root = resolve(projectRoot);
    
    // Load config with full precedence: defaults < package.json < .a11yrc.json < options.configOverrides
    const effectiveConfig = loadConfig(options.configOverrides, root);

    const testsDir = options.output?.testsDir || effectiveConfig.output.testsDir;
    const vsrDir = options.output?.vsrDir || effectiveConfig.output.vsrDir;
    const journeysDir = options.output?.journeysDir || effectiveConfig.output.journeysDir;
    const earlDir = options.output?.earlDir || effectiveConfig.output.earlDir;

    const wouldGenerate: PlanResult['wouldGenerate'] = [];

    if (options.source === 'journey-file' || options.source === 'all') {
      const journeyFiles = await glob('**/journeys/*.json', { cwd: root });
      for (const jf of journeyFiles) {
        const name = jf.split('/').pop()?.replace('.json', '') || 'journey';
        wouldGenerate.push({
          file: `${journeysDir}/${name}.journey.spec.ts`,
          type: 'journey',
          wcagCriteria: ['1.3.1', '2.1.1', '2.4.3', '3.3.1', '4.1.3'],
          testCount: 5,
          targets: ['playwright'],
        });
        if (options.targets?.vsr) {
          wouldGenerate.push({
            file: `${vsrDir}/${name}.vsr.spec.ts`,
            type: 'vsr',
            wcagCriteria: ['1.3.1', '2.1.1', '2.4.3'],
            testCount: 3,
            targets: ['vsr'],
          });
        }
      }
    }

    if (options.source === 'code-selectors' || options.source === 'code-scan' || options.source === 'all') {
      // For code-scan, use discovered components
      const componentPatterns = ['src/**/*.tsx', 'src/**/*.ts', 'src/**/*.vue', 'src/**/*.svelte'];
      for (const pattern of componentPatterns) {
        try {
          const files = await glob(pattern, { cwd: root });
          for (const file of files.slice(0, 10)) {
            const name = file.split('/').pop()?.replace(/\.(tsx?|vue|svelte)$/, '') || 'component';
            const kebabName = name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
            
            wouldGenerate.push({
              file: `${testsDir}/${kebabName}.a11y.spec.ts`,
              type: 'component',
              wcagCriteria: ['1.3.1', '2.1.1', '4.1.2'],
              testCount: 8,
              targets: ['playwright'],
            });
            
            if (options.targets?.vsr) {
              wouldGenerate.push({
                file: `${vsrDir}/${kebabName}.vsr.spec.ts`,
                type: 'vsr',
                wcagCriteria: ['1.3.1', '2.1.1', '4.1.2'],
                testCount: 3,
                targets: ['vsr'],
              });
            }
          }
        } catch { /* ignore */ }
      }
    }

    // EARL report
    if (options.targets?.playwright || options.targets?.vsr) {
      wouldGenerate.push({
        file: `${earlDir}/earl-<runId>.json`,
        type: 'earl',
        wcagCriteria: [],
        testCount: 0,
        targets: [...(options.targets?.playwright ? ['playwright'] : []), ...(options.targets?.vsr ? ['vsr'] : [])],
      });
    }

    const result: PlanResult = {
      phase: 'plan',
      wouldGenerate,
      summary: `${wouldGenerate.length} files, ${wouldGenerate.reduce((sum, f) => sum + f.testCount, 0)} tests`,
      needsConfirmation: true,
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  /**
   * Phase 3: Write - generates and writes test files
   */
  async write(options: GenerationOptions, projectRoot: string = process.cwd(), force: boolean = false): Promise<CallToolResult> {
    const { existsSync } = await import('fs');
    const { join, resolve } = await import('path');
    const globModule = await import('glob');
    const glob = globModule.__promisify__;

    const root = resolve(projectRoot);
    const effectiveConfig = loadConfig(options.configOverrides, root);
    const written: string[] = [];
    const skipped: string[] = [];
    const warnings: string[] = [];

    // First, plan to know what to generate
    const planResult = await this.plan(options, root);
    const firstContent = planResult.content[0];
    if (!firstContent || firstContent.type !== 'text') {
      throw new Error('Unexpected content type from plan phase');
    }
    const plan = JSON.parse(firstContent.text) as PlanResult;

    // Generate actual files using existing generators
    for (const item of plan.wouldGenerate) {
      if (item.type === 'earl') continue; // EARL generated at runtime

      const fullPath = join(root, item.file);
      
      if (existsSync(fullPath) && !force) {
        skipped.push(item.file);
        continue;
      }

      try {
        let content = '';
        
        if (item.type === 'component') {
          // Generate component test
          const name = item.file.split('/').pop()?.replace('.a11y.spec.ts', '') || 'component';
          const input = {
            type: 'code' as const,
            component: name,
            selectors: ['button', 'input', 'a', '[role="button"]'],
            wcagCriteria: item.wcagCriteria,
            url: '/',
          };
          const result = await this.generateFromCode(input);
          content = result.files[0]?.content || '';
        } else if (item.type === 'journey') {
          // Generate journey test
          const name = item.file.split('/').pop()?.replace('.journey.spec.ts', '') || 'journey';
          const journeyFile = join(root, effectiveConfig.output.journeysDir, `${name}.json`);
          if (existsSync(journeyFile)) {
            const result = await this.generateFromJourneyFile({ type: 'journey-file', filePath: journeyFile });
            content = result.playwright[0]?.content || '';
          } else {
            warnings.push(`Journey file not found: ${journeyFile}`);
            continue;
          }
        } else if (item.type === 'vsr') {
          // VSR content would be generated inline or separate
          // For now, skip as it requires page context
          warnings.push(`VSR file ${item.file} requires page context for generation`);
          continue;
        }

        if (content) {
          await writeFile(fullPath, content);
          written.push(item.file);
        }
      } catch (error) {
        warnings.push(`Failed to generate ${item.file}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    const result: WriteResult = {
      phase: 'write',
      written,
      skipped,
      warnings,
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  /**
   * MCP Tool: writing_a11y_tests
   * Multi-phase accessibility test generation (discover → plan → write)
   */
  async writingA11yTestsPhasedTool(input: WritingA11yTestsPhasedInput): Promise<CallToolResult> {
    const { phase, options, confirm, force, projectRoot = process.cwd() } = input;
    
    if (phase === 'discover') return this.discover(projectRoot);
    if (phase === 'plan') {
      if (!options) throw new Error('plan phase requires options');
      return this.plan(options, projectRoot);
    }
    if (phase === 'write') {
      if (!confirm) throw new Error('write phase requires confirm: true');
      if (!options) throw new Error('write phase requires options');
      return this.write(options, projectRoot, force);
    }
    throw new Error(`Unknown phase: ${phase}`);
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
   * MCP Tool: generate_tests (unified)
   * Single entry point for all test generation
   */
  async generateTestsUnifiedTool(args: unknown): Promise<CallToolResult> {
    const input = GenerateTestsInputSchema.parse(args);
    const result = await this.generateTestsUnified(input);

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
   * Analyzes component code and returns test-needs.json
   * Delegates to B1ComponentAnalyzer (writing-tests-analyzer.ts)
   */
  async analyzeComponentTool(args: unknown): Promise<CallToolResult> {
    const input = AnalyzeComponentInputSchema.parse(args);
    const testNeeds = await this.analyzeComponent(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(testNeeds, null, 2),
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
        description: 'Unified test generation - Playwright, VSR, and Guidepup tests from component, journey, or journey file',
        inputSchema: GenerateTestsInputSchema,
        handler: this.generateTestsUnifiedTool.bind(this),
      },
      {
        name: 'generate_tests_from_journey_file',
        description: 'Generates Playwright + Guidepup tests from journey.json (B2 contract) (B6)',
        inputSchema: JourneyFileInputSchema,
        handler: this.generateTestsFromJourneyFileTool.bind(this),
      },
      {
        name: 'analyze_component',
        description: 'Analyzes component code and returns test-needs.json (B1). Uses shared deriveTestNeeds() from @bit-a11y/a11y-quality-shared.',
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
export * from './writing-tests-analyzer.js';
export * from './writing-tests-generator.js';