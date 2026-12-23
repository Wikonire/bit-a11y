/**
 * Writing A11y Tests Skill
 * MCP Skill for generating accessibility tests from code or journey descriptions
 * 
 * Modules:
 * - Component analysis → writing-tests-analyzer.ts (analyze_component tool)
 * - Test generation from code → writing-tests-generator.ts (generate_tests tool, code path)
 * - Journey file to tests → journey-file-to-tests.ts (generate_tests_from_journey_file tool)
 * - MCP Tools → tools/*.ts
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

// CI/CD Configuration Types
interface CiTierAutomated {
  failOnViolations?: boolean;
  failOnNewViolations?: boolean;
  tools?: string[];
}

interface CiTierScreenReader {
  schedule?: string;
  timezone?: string;
  matrix?: Array<{ screenreader: string; os: string; browser: string }>;
  failOnViolations?: boolean;
  failOnNewViolations?: boolean;
}

interface CiTierManual {
  testers?: Array<{ role: string; count: number }>;
  compensation?: { expertHourlyRate: number; currency: string; equalPayForDevelopers: boolean };
  devicePolicy?: string;
  flexibleScheduling?: boolean;
}

interface CiTiers {
  automated?: CiTierAutomated;
  screenReader?: CiTierScreenReader;
  manual?: CiTierManual;
}

interface CiOptions {
  ciSystem?: string;
  projectName?: string;
  outputDir?: string;
  tiers?: CiTiers;
  artifacts?: { retentionDays?: number };
}

interface AccessibilityStatementOptions {
  organizationName?: string;
  projectName?: string;
  contactEmail?: string;
  contactUrl?: string;
  wcagVersion?: string;
  wcagLevel?: string;
  status?: string;
  lastAuditDate?: string;
  auditor?: string;
  knownIssues?: string[];
  remediationTimeline?: string;
  testingMethodology?: string;
  technologies?: string[];
  supportedEnvironments?: string[];
}

import type {
  GenerationInput,
  CodeInput,
  JourneyInput,
  JourneyFileInput,
  WritingTestsSkillConfig,
  GeneratedTestFile,
  JourneyDefinition,
  JourneyStep,
  GuidepupTestFile,
} from './types.js';
import { validateWritingTestsConfig, generateExampleConfig } from './config.js';
import { createJourneyToTestsGenerator } from './generators/journey-to-tests.js';
import { createJourneyFileToTestsGenerator } from './generators/journey-file-to-tests.js';
import { createAriaSnapshotGenerator } from './generators/aria-snapshot.js';
import { createSelectorValidator } from './validators/selector-validator.js';
import { JourneyParser } from './generators/journey-to-tests.js';
import { writeFileAsync, ensureDirAsync, resolveOutputPaths, loadConfig, resolveSafePath, logWriteAccess } from '@bit-a11y/a11y-quality-shared';
import type { TestNeeds } from '@bit-a11y/a11y-quality-shared';

import { createWritingTestsAnalyzer, type WritingTestsComponentAnalyzer } from './writing-tests-analyzer.js';
import { createWritingTestsGenerator, type WritingTestsCodeGenerator } from './writing-tests-generator.js';

// Import MCP tool handlers
import {
  generateTestsUnifiedTool,
  generateTestsFromJourneyFileTool,
  parseJourneyTool,
  validateSelectorsTool,
  generateSkillsConfigTool,
  generateConfigTool,
  generateCiConfigTool,
  generateAccessibilityStatementTool,
  generateGuidepupTestsTool,
  generateTestCasesTool,
  analyzeComponentTool,
  getConfigSchemaTool,
  writingA11yTestsPhasedTool,
} from './tools/index.js';

// Import Zod schemas for tool registration
import {
  SkillConfigSchema,
  CodeInputSchema,
  JourneyInputSchema,
  JourneyFileInputSchema,
  GenerationInputSchema,
  GenerateTestsInputSchema,
  AnalyzeComponentInputSchema,
} from './tools/index.js';

/**
 * Main skill class
 */
export class WritingA11yTestsSkill {
  public readonly name = 'writing-a11y-tests';
  public readonly version = '0.1.0';
  public readonly description = 'Generates accessibility tests from component code or user journey descriptions';

  private config: WritingTestsSkillConfig;
  private analyzer: WritingTestsComponentAnalyzer;
  private generator: WritingTestsCodeGenerator;
  private journeyToTestsGenerator: ReturnType<typeof createJourneyToTestsGenerator>;
  private journeyFileToTestsGenerator: ReturnType<typeof createJourneyFileToTestsGenerator>;
  private ariaSnapshotGenerator: ReturnType<typeof createAriaSnapshotGenerator>;
  private selectorValidator: ReturnType<typeof createSelectorValidator>;

  constructor(config?: Partial<WritingTestsSkillConfig>) {
    this.config = validateWritingTestsConfig(config ?? {});
    this.analyzer = createWritingTestsAnalyzer(this.config);
    this.generator = createWritingTestsGenerator(this.config);
    this.journeyToTestsGenerator = createJourneyToTestsGenerator(this.config);
    this.journeyFileToTestsGenerator = createJourneyFileToTestsGenerator(this.config);
    this.ariaSnapshotGenerator = createAriaSnapshotGenerator(this.config);
    this.selectorValidator = createSelectorValidator(this.config);
  }

  // ============================================
  // Core Methods
  // ============================================

  /**
   * Generate tests from component code or journey description
   */
  async generateTests(input: GenerationInput): Promise<{
    files: GeneratedTestFile[];
    guidepup?: GuidepupTestFile[];
    warnings: string[];
  }> {
    if (input.type === 'code') {
      return this.generator.generateFromCode(input);
    }
    if (input.type === 'journey') {
      return this.generateFromJourney(input);
    }
    throw new Error(`Unknown input type: ${String((input as { type?: string }).type)}`);
  }

  /**
   * Generate tests from journey description
   */
  async generateFromJourney(input: JourneyInput): Promise<{
    files: GeneratedTestFile[];
    guidepup?: GuidepupTestFile[];
    warnings: string[];
  }> {
    // Use the journey-to-tests generator for journey input
    const files = await this.journeyToTestsGenerator.generate(input);
    return { files, guidepup: undefined, warnings: [] };
  }

  /**
   * Unified test generation entry point
   */
  async generateTestsUnified(input: {
    source: 'component' | 'journey' | 'journey-file';
    component?: string;
    selectors?: string[];
    journeyFile?: string;
    name?: string;
    description?: string;
    steps?: JourneyStep[];
    wcagCriteria?: string[];
    wcagProfile?: 'wcag22-aa' | 'ech0059-v3';
    screenreader?: 'vsr' | 'nvda' | 'voiceover' | 'orca';
    url?: string;
    outputDir?: string;
    includeGuidepup?: boolean;
    includeVSR?: boolean;
    testTimeout?: number;
  }): Promise<{
    files: GeneratedTestFile[];
    guidepup?: GuidepupTestFile[];
    warnings: string[];
  }> {
    if (input.source === 'component') {
      if (!input.component || !input.selectors) {
        throw new Error('Component source requires component and selectors');
      }
      return this.generateTests({
        type: 'code',
        component: input.component,
        selectors: input.selectors,
        wcagCriteria: input.wcagCriteria,
      });
    }
    if (input.source === 'journey') {
      if (!input.name || !input.description) {
        throw new Error('Journey source requires name and description');
      }
      return this.generateTests({
        type: 'journey',
        name: input.name,
        description: input.description,
        wcagCriteria: input.wcagCriteria,
        screenreader: input.screenreader,
        url: input.url,
      });
    }
    if (input.source === 'journey-file') {
      if (!input.journeyFile) {
        throw new Error('Journey file source requires journeyFile path');
      }
      return this.generateFromJourneyFile({
        type: 'journey-file',
        filePath: input.journeyFile,
      });
    }
    throw new Error(`Unknown source: ${String((input as { source?: string }).source)}`);
  }

  /**
   * Generate tests from journey.json file
   */
  async generateFromJourneyFile(input: JourneyFileInput): Promise<{
    files: GeneratedTestFile[];
    guidepup?: GuidepupTestFile[];
    warnings: string[];
  }> {
    const result = await this.journeyFileToTestsGenerator.generate(input);
    return { files: result.playwright, guidepup: result.guidepup, warnings: result.warnings };
  }

  /**
   * Parse natural language journey into structured steps
   */
  parseJourney(input: JourneyInput): JourneyDefinition {
    const parser = new JourneyParser();
    return parser.parse(input);
  }

  /**
   * Analyzes component code and returns test-needs.json
   */
  async analyzeComponent(input: CodeInput): Promise<TestNeeds> {
    // Convert CodeInput to DeriveTestNeedsInput
    return this.analyzer.analyzeComponent({
      componentCode: input.component,
      componentPath: input.selectors[0] || '', // Use first selector as path hint
      profile: 'wcag22-aa',
    });
  }

  /**
   * Multi-phase generation (discover → plan → write)
   */
  async discover(projectRoot: string = process.cwd()): Promise<CallToolResult> {
    const skillConfig = await loadConfig({}, projectRoot);
    const paths = resolveOutputPaths(skillConfig, projectRoot);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          projectRoot,
          outputPaths: paths,
          existingConfig: true,
        }, null, 2),
      }],
    };
  }

  async plan(
    options: {
      source: 'component' | 'journey' | 'journey-file';
      component?: string;
      selectors?: string[];
      journeyFile?: string;
      name?: string;
      description?: string;
      steps?: JourneyStep[];
      wcagCriteria?: string[];
      wcagProfile?: 'wcag22-aa' | 'ech0059-v3';
      screenreader?: 'vsr' | 'nvda' | 'voiceover' | 'orca';
      url?: string;
      outputDir?: string;
      includeGuidepup?: boolean;
      includeVSR?: boolean;
      testTimeout?: number;
    },
    projectRoot: string = process.cwd()
  ): Promise<CallToolResult> {
    const skillConfig = await loadConfig({}, projectRoot);
    const paths = resolveOutputPaths(skillConfig, projectRoot);

    const plan = {
      source: options.source,
      outputDir: options.outputDir || paths.tests,
      estimatedFiles: 0,
      warnings: [] as string[],
    };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(plan, null, 2),
      }],
    };
  }

  async write(
    options: {
      source: 'component' | 'journey' | 'journey-file';
      component?: string;
      selectors?: string[];
      journeyFile?: string;
      name?: string;
      description?: string;
      steps?: JourneyStep[];
      wcagCriteria?: string[];
      wcagProfile?: 'wcag22-aa' | 'ech0059-v3';
      screenreader?: 'vsr' | 'nvda' | 'voiceover' | 'orca';
      url?: string;
      outputDir?: string;
      includeGuidepup?: boolean;
      includeVSR?: boolean;
      testTimeout?: number;
    },
    projectRoot: string = process.cwd(),
    force: boolean = false
  ): Promise<CallToolResult> {
    let result: { files: GeneratedTestFile[]; guidepup?: GuidepupTestFile[]; warnings: string[] };
    const outputDir = options.outputDir || resolveOutputPaths(await loadConfig({}, projectRoot), projectRoot).tests;

    if (options.source === 'component') {
      result = await this.generateTests({
        type: 'code',
        component: options.component!,
        selectors: options.selectors!,
        wcagCriteria: options.wcagCriteria,
      });
    } else if (options.source === 'journey') {
      result = await this.generateTests({
        type: 'journey',
        name: options.name!,
        description: options.description!,
        wcagCriteria: options.wcagCriteria,
        screenreader: options.screenreader,
        url: options.url,
      });
    } else if (options.source === 'journey-file') {
      result = await this.generateFromJourneyFile({
        type: 'journey-file',
        filePath: options.journeyFile!,
      });
    } else {
      throw new Error(`Unknown source: ${String((options as { source?: string }).source)}`);
    }

    const written: string[] = [];
    const skipped: string[] = [];
    const safeOutputDir = await resolveSafePath(outputDir, { mustExist: false });

    for (const file of result.files) {
      const fullPath = await resolveSafePath(`${safeOutputDir}/${file.path}`, { mustExist: false });
      if (!force) {
        // Check if file exists - would need fs access
      }
      await ensureDirAsync(fullPath.substring(0, fullPath.lastIndexOf('/')));
      await writeFileAsync(fullPath, file.content);
      logWriteAccess('writing-a11y-tests:write', fullPath);
      written.push(fullPath);
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          phase: 'write',
          written,
          skipped,
          warnings: result.warnings,
        }, null, 2),
      }],
    };
  }

  // ============================================
  // Config Helpers
  // ============================================

  generateExampleConfig(): string {
    return generateExampleConfig();
  }

  generateCiConfigFiles(options: CiOptions): Record<string, string> {
    const ciSystem = options.ciSystem || 'github-actions';
    const outputDir = options.outputDir || '.ci';

    const files: Record<string, string> = {};

    if (ciSystem === 'github-actions' || ciSystem === 'all') {
      files[`${outputDir}/github-actions/automated-a11y.yml`] = this.generateGitHubActionsAutomated(options);
      files[`${outputDir}/github-actions/screen-reader-a11y.yml`] = this.generateGitHubActionsScreenReader(options);
      files[`${outputDir}/github-actions/manual-a11y.yml`] = this.generateGitHubActionsManual(options);
    }
    if (ciSystem === 'gitlab-ci' || ciSystem === 'all') {
      files[`${outputDir}/.gitlab-ci.yml`] = this.generateGitLabCI(options);
    }
    if (ciSystem === 'jenkins' || ciSystem === 'all') {
      files[`${outputDir}/Jenkinsfile`] = this.generateJenkinsfile(options);
    }

    return files;
  }

  private generateGitHubActionsAutomated(options: CiOptions): string {
    const automated = options.tiers?.automated || {};
    const failOnViolations = automated.failOnViolations ?? false;
    const failOnNewViolations = automated.failOnNewViolations ?? true;
    const tools = automated.tools || ['axe-core', 'vsr'];
    const artifacts = options.artifacts || {};

    return `# Automated Accessibility Test Generation (Tier 1)
# Runs on every push/PR
name: Automated Accessibility Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  automated-a11y:
    runs-on: ubuntu-latest
    name: Automated Test Generation (axe-core + VSR)
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - name: Run automated accessibility tests
        run: |
          npx tsx scripts/cli/run-checks.ts \\
            --url \${{ secrets.A11Y_TEST_URL || 'http://localhost:3000' }} \\
            --tools ${tools.join(',')} \\
            --output earl-reports/automated-earl.json \\
            --fail-on-new-violations ${failOnNewViolations} \\
            --fail-on-violations ${failOnViolations}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: automated-earl-report
          path: earl-reports/automated-earl.json
          retention-days: ${artifacts.retentionDays || 30}
`;
  }

  private generateGitHubActionsScreenReader(options: CiOptions): string {
    const screenReader = options.tiers?.screenReader || {};
    const schedule = screenReader.schedule || '0 2 * * *';
    const matrix = screenReader.matrix || [
      { screenreader: 'nvda', os: 'windows-2022', browser: 'chrome' },
      { screenreader: 'nvda', os: 'windows-2022', browser: 'edge' },
      { screenreader: 'nvda', os: 'windows-2022', browser: 'firefox' },
      { screenreader: 'voiceover', os: 'macos-14', browser: 'chrome' },
      { screenreader: 'voiceover', os: 'macos-14', browser: 'safari' },
      { screenreader: 'orca', os: 'ubuntu-22.04', browser: 'chrome' },
      { screenreader: 'orca', os: 'ubuntu-22.04', browser: 'firefox' },
    ];
    const failOnViolations = screenReader.failOnViolations ?? false;
    const failOnNewViolations = screenReader.failOnNewViolations ?? true;
    const artifacts = options.artifacts || {};

    const matrixStr = matrix.map((entry) => `        - screenreader: ${entry.screenreader}\n          os: ${entry.os}\n          browser: ${entry.browser}`).join('\n');

    return `# Screen Reader Regression Tests (Tier 2)
# Runs nightly on schedule
name: Screen Reader Regression Tests

on:
  schedule:
    - cron: '${schedule}'
  workflow_dispatch:

jobs:
  screen-reader-tests:
    runs-on: \${{ matrix.os }}
    name: \${{ matrix.screenreader }} / \${{ matrix.os }} / \${{ matrix.browser }}
    strategy:
      matrix:
${matrixStr}
      fail-fast: false
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - name: Start test server
        run: npx serve -s dist -l 3000 &
      - name: Wait for server
        run: sleep 5
      - name: Run screen reader tests
        run: |
          npx tsx scripts/cli/run-checks.ts \\
            --screenreader \${{ matrix.screenreader }} \\
            --url http://localhost:3000 \\
            --output earl-reports/sr-\${{ matrix.screenreader }}-\${{ matrix.os }}-\${{ matrix.browser }}.json \\
            --fail-on-new-violations ${failOnNewViolations} \\
            --fail-on-violations ${failOnViolations}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: sr-earl-\${{ matrix.screenreader }}-\${{ matrix.os }}-\${{ matrix.browser }}
          path: earl-reports/sr-\${{ matrix.screenreader }}-\${{ matrix.os }}-\${{ matrix.browser }}.json
          retention-days: ${artifacts.retentionDays || 30}
`;
  }

  private generateGitHubActionsManual(options: CiOptions): string {
    const manual = options.tiers?.manual || {};
    const testers = manual.testers || [{ role: 'developer', count: 2 }, { role: 'expert', count: 2 }];
    const compensation = manual.compensation || { expertHourlyRate: 150, currency: 'CHF', equalPayForDevelopers: true };
    const devicePolicy = manual.devicePolicy || 'own';
    const flexibleScheduling = manual.flexibleScheduling ?? true;
    const artifacts = options.artifacts || {};

    const testersMd = testers.map(tester => `- ${tester.role}: ${tester.count}`).join('\n');

    return `# Manual AT Tests (Tier 3)
# Runs manually per feature/release
name: Manual Accessibility Testing

on:
  workflow_dispatch:

jobs:
  manual-a11y:
    runs-on: ubuntu-latest
    name: Manual Testing Coordination
    steps:
      - uses: actions/checkout@v4
      - name: Setup manual test coordination
        run: |
          echo "Testers: ${testersMd}"
          echo "Expert rate: ${compensation.expertHourlyRate} ${compensation.currency}/hr"
          echo "Device policy: ${devicePolicy}"
          echo "Flexible scheduling: ${flexibleScheduling}"
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: manual-test-plan
          path: manual-test-plan.md
          retention-days: ${artifacts.retentionDays || 30}
`;
  }

  private generateGitLabCI(options: CiOptions): string {
    const automated = options.tiers?.automated || {};
    const failOnViolations = automated.failOnViolations ?? false;
    const failOnNewViolations = automated.failOnNewViolations ?? true;
    const tools = automated.tools || ['axe-core', 'vsr'];

    return `# GitLab CI Accessibility Pipeline
stages:
  - build
  - automated-test

variables:
  NODE_VERSION: "20"

build:
  stage: build
  image: node:20
  script:
    - npm ci
    - npm run build
  artifacts:
    paths:
      - dist/
    expire_in: 1 hour

automated-a11y:
  stage: automated-test
  image: node:20
  script:
    - npm ci
    - npx tsx scripts/cli/run-checks.ts \\
        --url \${A11Y_TEST_URL:-"http://localhost:3000"} \\
        --tools ${tools.join(',')} \\
        --output earl-reports/automated-earl.json \\
        --fail-on-new-violations ${failOnNewViolations} \\
        --fail-on-violations ${failOnViolations}
  artifacts:
    when: always
    paths:
      - earl-reports/automated-earl.json
    expire_in: 30 days
`;
  }

  private generateJenkinsfile(options: CiOptions): string {
    const automated = options.tiers?.automated || {};
    const failOnViolations = automated.failOnViolations ?? false;
    const failOnNewViolations = automated.failOnNewViolations ?? true;
    const tools = automated.tools || ['axe-core', 'vsr'];

    return `pipeline {
    agent any
    tools {
        nodejs "NodeJS 20"
    }
    stages {
        stage('Build') {
            steps {
                sh 'npm ci'
                sh 'npm run build'
            }
        }
        stage('Automated Accessibility Tests') {
            steps {
                sh '''
                    npx tsx scripts/cli/run-checks.ts \\
                        --url \${A11Y_TEST_URL:-"http://localhost:3000"} \\
                        --tools ${tools.join(',')} \\
                        --output earl-reports/automated-earl.json \\
                        --fail-on-new-violations ${failOnNewViolations} \\
                        --fail-on-violations ${failOnViolations}
                '''
            }
        }
    }
    post {
        always {
            archiveArtifacts artifacts: 'earl-reports/automated-earl.json', fingerprint: true
        }
    }
}
`;
  }

  generateAccessibilityStatement(options: AccessibilityStatementOptions): string {
    const organizationName = options.organizationName || 'BIT/FOITT';
    const projectName = options.projectName || 'a11y-quality';
    const contactEmail = options.contactEmail || 'accessibility@bit.admin.ch';
    const contactUrl = options.contactUrl || 'https://www.bit.admin.ch/accessibility-feedback';
    const wcagVersion = options.wcagVersion || '2.2';
    const wcagLevel = options.wcagLevel || 'AA';
    const status = options.status || 'partial';
    const lastAuditDate = options.lastAuditDate || new Date().toISOString().split('T')[0];
    const auditor = options.auditor || 'Internal audit with paid disabled experts';
    const knownIssues = options.knownIssues || [
      'Some complex data visualizations lack full keyboard navigation',
      'Live region announcements may be inconsistent in dynamic content',
      'Third-party embedded content may not meet WCAG criteria',
    ];
    const remediationTimeline = options.remediationTimeline || 'Ongoing - fixes prioritized by user impact';
    const testingMethodology = options.testingMethodology || 'Three-tier: Automated (axe-core/VSR every commit), Screen readers (NVDA/VoiceOver/Orca nightly), Manual (paid disabled experts pre-release)';
    const technologies = options.technologies || ['HTML5', 'CSS3', 'JavaScript/TypeScript', 'WAI-ARIA 1.2'];
    const supportedEnvironments = options.supportedEnvironments || [
      'NVDA 2024+ with Firefox/Chrome on Windows 10/11',
      'VoiceOver with Safari on macOS 14+/iOS 17+',
      'Orca with Firefox on Ubuntu 22.04+/24.04+',
    ];

    const statusLabels: Record<string, string> = {
      'full': 'Fully conformant',
      'partial': 'Partially conformant',
      'non-conformant': 'Non-conformant',
    };

    const knownIssuesMd = knownIssues.map(issue => `- ${issue}`).join('\n');
    const technologiesMd = technologies.map(tech => `- ${tech}`).join('\n');
    const environmentsMd = supportedEnvironments.map(env => `- ${env}`).join('\n');

    return `# Accessibility Statement for ${projectName}

**Organization:** ${organizationName}  
**Date:** ${lastAuditDate}  
**Status:** ${statusLabels[status] || status}  
**WCAG Version:** ${wcagVersion} Level ${wcagLevel}  
**Auditor:** ${auditor}  

## Conformance

This ${projectName} aims to conform to WCAG ${wcagVersion} Level ${wcagLevel}.

Current conformance status: **${statusLabels[status] || status}**.

## Contact Information

If you experience accessibility barriers on this site, please contact us:

- **Email:** ${contactEmail}
- **Feedback Form:** ${contactUrl}

We aim to respond to accessibility feedback within 5 business days.

## Known Issues

${knownIssuesMd}

## Remediation Timeline

${remediationTimeline}

## Testing Methodology

${testingMethodology}

## Technologies Used

${technologiesMd}

## Supported Environments

This site has been tested with the following assistive technology and browser combinations:

${environmentsMd}

## Evaluation Methods
`;
  }

  // ============================================
  // Output Formatting
  // ============================================

  formatGenerationOutput(result: { files: GeneratedTestFile[]; guidepup?: GuidepupTestFile[]; warnings: string[] }): CallToolResult {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          files: result.files.map(file => ({ path: file.path, type: file.type })),
          guidepup: result.guidepup?.map(guidepupFile => ({ path: guidepupFile.path, type: guidepupFile.type })),
          warnings: result.warnings,
        }, null, 2),
      }],
    };
  }

  formatJsonOutput(data: unknown): CallToolResult {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(data, null, 2),
      }],
    };
  }

  // ============================================
  // MCP Tool Registration
  // ============================================

  /**
   * Gets the MCP tool definitions for this skill
   */
  getTools() {
    return [
      {
        name: 'generate_tests',
        description: 'Unified test generation - Playwright, VSR, and Guidepup tests from component, journey, or journey file',
        inputSchema: GenerateTestsInputSchema,
        handler: generateTestsUnifiedTool.bind(this),
      },
      {
        name: 'generate_tests_from_journey_file',
        description: 'Generates Playwright + Guidepup tests from journey.json',
        inputSchema: JourneyFileInputSchema,
        handler: generateTestsFromJourneyFileTool.bind(this),
      },
      {
        name: 'analyze_component',
        description: 'Analyzes component code and returns test-needs.json. Uses shared deriveTestNeeds() from @bit-a11y/a11y-quality-shared.',
        inputSchema: AnalyzeComponentInputSchema,
        handler: analyzeComponentTool.bind(this),
      },
      {
        name: 'validate_selectors',
        description: 'Validates CSS selectors against a live page for robustness',
        inputSchema: z.object({
          selectors: z.array(z.string()).min(1),
          url: z.string().optional(),
        }),
        handler: validateSelectorsTool.bind(this),
      },
      {
        name: 'parse_journey',
        description: 'Parses a natural language journey description into structured test steps',
        inputSchema: JourneyInputSchema,
        handler: parseJourneyTool.bind(this),
      },
      {
        name: 'generate_skills_config',
        description: 'Generates .a11yrc.json configuration file for ALL a11y-quality skills',
        inputSchema: z.object({
          projectRoot: z.string().optional(),
          outputDir: z.string().optional(),
          vsrSeparateFile: z.boolean().optional(),
          vsrInlineSteps: z.boolean().optional(),
          projectType: z.enum(['angular', 'react', 'vue', 'vanilla', 'svelte']).optional(),
          componentLibrary: z.string().optional(),
          axeTags: z.array(z.string()).optional(),
          wcagVersion: z.enum(['2.1', '2.2']).optional(),
          wcagLevel: z.enum(['A', 'AA', 'AAA']).optional(),
          failOnViolations: z.boolean().optional(),
          failOnNewViolations: z.boolean().optional(),
        }),
        handler: generateSkillsConfigTool.bind(this),
      },
      {
        name: 'generate_config',
        description: '[DEPRECATED] Use generate_skills_config instead. Generates .a11yrc.json configuration file.',
        inputSchema: z.object({
          projectRoot: z.string().optional(),
        }),
        handler: generateConfigTool.bind(this),
      },
      {
        name: 'generate_ci_config',
        description: 'Generates CI/CD pipeline configuration for three-tier accessibility testing (GitHub Actions, GitLab CI, Jenkins)',
        inputSchema: z.object({
          projectRoot: z.string().optional(),
          ciSystem: z.enum(['github-actions', 'gitlab-ci', 'jenkins', 'all']).optional(),
          outputDir: z.string().optional(),
          projectName: z.string().optional(),
          tiers: z.object({
            automated: z.object({
              enabled: z.boolean().optional(),
              trigger: z.enum(['push', 'pr', 'schedule']).optional(),
              tools: z.array(z.string()).optional(),
              failOnViolations: z.boolean().optional(),
              failOnNewViolations: z.boolean().optional(),
            }).optional(),
            screenReader: z.object({
              enabled: z.boolean().optional(),
              trigger: z.enum(['schedule', 'manual', 'pr']).optional(),
              schedule: z.string().optional(),
              timezone: z.string().optional(),
              matrix: z.array(z.object({
                screenreader: z.enum(['nvda', 'voiceover', 'orca']),
                os: z.string(),
                browser: z.string(),
              })).optional(),
              failOnViolations: z.boolean().optional(),
              failOnNewViolations: z.boolean().optional(),
            }).optional(),
            manual: z.object({
              enabled: z.boolean().optional(),
              trigger: z.enum(['manual', 'schedule', 'release']).optional(),
              schedule: z.string().optional(),
              testers: z.array(z.object({
                role: z.enum(['developer', 'expert']),
                count: z.number(),
              })).optional(),
              compensation: z.object({
                expertHourlyRate: z.number(),
                currency: z.string(),
                equalPayForDevelopers: z.boolean(),
              }).optional(),
              devicePolicy: z.enum(['own', 'provided']).optional(),
              flexibleScheduling: z.boolean().optional(),
            }).optional(),
          }).optional(),
          artifacts: z.object({
            retentionDays: z.number().optional(),
            includeEarl: z.boolean().optional(),
            includeHtmlReports: z.boolean().optional(),
            includeScreenshots: z.boolean().optional(),
            includeTraces: z.boolean().optional(),
          }).optional(),
          notifications: z.object({
            enabled: z.boolean().optional(),
            channels: z.array(z.enum(['email', 'slack', 'teams', 'mattermost', 'webhook'])).optional(),
            onFailureOnly: z.boolean().optional(),
            recipients: z.array(z.string()).optional(),
          }).optional(),
        }),
        handler: generateCiConfigTool.bind(this),
      },
      {
        name: 'generate_accessibility_statement',
        description: 'Generates ACCESSIBILITY.md for GitHub accessibility statements',
        inputSchema: z.object({
          projectRoot: z.string().optional(),
          organizationName: z.string().optional(),
          projectName: z.string().optional(),
          contactEmail: z.string().optional(),
          contactUrl: z.string().optional(),
          wcagVersion: z.enum(['2.1', '2.2']).optional(),
          wcagLevel: z.enum(['A', 'AA', 'AAA']).optional(),
          status: z.enum(['full', 'partial', 'non-conformant']).optional(),
          lastAuditDate: z.string().optional(),
          auditor: z.string().optional(),
          knownIssues: z.array(z.string()).optional(),
          remediationTimeline: z.string().optional(),
          testingMethodology: z.string().optional(),
          technologies: z.array(z.string()).optional(),
          supportedEnvironments: z.array(z.string()).optional(),
        }),
        handler: generateAccessibilityStatementTool.bind(this),
      },
      {
        name: 'generate_guidepup_tests',
        description: 'Generates Guidepup test files from journey.json for NVDA, VoiceOver, Orca',
        inputSchema: z.object({
          journeyFile: z.string(),
          outputDir: z.string().optional(),
          screenreaders: z.array(z.enum(['nvda', 'voiceover', 'orca'])).optional(),
          includeOrca: z.boolean().optional(),
          includeBaselineComparison: z.boolean().optional(),
          projectType: z.enum(['angular', 'react', 'vue', 'vanilla', 'svelte']).optional(),
          wcagLevel: z.enum(['A', 'AA', 'AAA']).optional(),
          wcagVersion: z.enum(['2.1', '2.2']).optional(),
          executionStrategy: z.enum(['playwright-sr-tree', 'guidepup-core', 'guidepup-mcp', 'real-screenreader', 'act-strategies']).optional(),
          mcpServerPath: z.string().optional(),
          screenReader: z.enum(['nvda', 'voiceover', 'orca']).optional(),
          generateAllStrategies: z.boolean().optional(),
          actStrategies: z.boolean().optional(),
          actSource: z.enum(['github', 'local']).optional(),
          actLocalPath: z.string().optional(),
        }),
        handler: generateGuidepupTestsTool.bind(this),
      },
      {
        name: 'generate_test_cases',
        description: 'Generates deterministic test case definitions from prose requirements + code artifacts',
        inputSchema: z.object({
          proseRequirements: z.string().min(1),
          codeArtifacts: z.array(z.object({
            tagName: z.string().min(1),
            attributes: z.record(z.string(), z.string()).optional(),
            className: z.string().optional(),
            cssSelectors: z.array(z.string()).optional(),
            imports: z.array(z.string()).optional(),
            componentType: z.string().optional(),
            role: z.string().optional(),
          })).min(1),
          wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
          options: z.object({
            includeAPG: z.boolean().optional(),
            includeESLintRules: z.boolean().optional(),
            lintFramework: z.enum(['angular', 'react', 'vue']).optional(),
            tier: z.enum(['P1', 'P2', 'P3']).optional(),
            includeSourceMapping: z.boolean().optional(),
          }).optional(),
        }),
        handler: generateTestCasesTool.bind(this),
      },
      {
        name: 'get_config_schema',
        description: 'Returns the JSON schema for skill configuration',
        inputSchema: z.object({}),
        handler: getConfigSchemaTool.bind(this),
      },
      {
        name: 'writing_a11y_tests',
        description: 'Multi-phase accessibility test generation (discover → plan → write)',
        inputSchema: z.object({
          phase: z.enum(['discover', 'plan', 'write']),
          options: z.object({
            source: z.enum(['component', 'journey', 'journey-file']),
            component: z.string().optional(),
            selectors: z.array(z.string()).optional(),
            journeyFile: z.string().optional(),
            name: z.string().optional(),
            description: z.string().optional(),
            steps: z.array(z.object({
              action: z.enum(['navigate', 'click', 'fill', 'select', 'wait', 'assert']),
              target: z.string().optional(),
              value: z.string().optional(),
              expected: z.string().optional(),
            })).optional(),
            wcagCriteria: z.array(z.string()).optional(),
            wcagProfile: z.enum(['wcag22-aa', 'ech0059-v3']).optional(),
            screenreader: z.enum(['vsr', 'nvda', 'voiceover', 'orca']).optional(),
            url: z.string().optional(),
            outputDir: z.string().optional(),
            includeGuidepup: z.boolean().optional(),
            includeVSR: z.boolean().optional(),
            testTimeout: z.number().optional(),
          }).optional(),
          confirm: z.boolean().optional(),
          force: z.boolean().optional(),
          projectRoot: z.string().optional(),
        }),
        handler: writingA11yTestsPhasedTool.bind(this),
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
  GenerateTestsInputSchema,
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
export * from './tools/index.js';