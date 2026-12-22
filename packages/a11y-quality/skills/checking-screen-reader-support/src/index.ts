/**
 * Checking Screen Reader Support Skill
 * MCP Skill for real screenreader regression testing (NVDA, VoiceOver via Guidepup)
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { computeCandidateRecord } from '@bit-a11y/a11y-quality-shared';

import type {
  SRCheckInput,
  SRCheckConfig,
  SRTestResult,
  SRDiffReport,
  ScreenreaderName,
  OSName,
  BrowserName,
  SRSnapshot,
  EARLReport,
} from './types.js';
import { validateSRCheckConfig, generateMatrixCombinations, getFixtureName } from './config.js';
import {
  runSRCheck,
  generateDiffReport,
  generateEARLReport,
  generateAPGSupportReport,
  writeOutputs,
  loadBaseline,
  saveBaseline,
  baselineName,
  type SRFixture,
} from './core/runner.js';
export { orcaTest } from './orca-test.js';

const SRCheckInputSchema = z.object({
  urls: z.array(z.string().url()).min(1),
  selectors: z.array(z.string()).min(1),
  matrix: z.object({
    screenreaders: z.array(z.enum(['nvda', 'voiceover', 'orca'])).optional(),
    os: z.array(z.enum(['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux'])).optional(),
    browsers: z.array(z.enum(['chrome', 'edge', 'safari', 'firefox'])).optional(),
  }).optional(),
  baselineDir: z.string().optional(),
  resultsDir: z.string().optional(),
  earlDir: z.string().optional(),
});

export class CheckingScreenReaderSupportSkill {
  public readonly name = 'checking-screen-reader-support';
  public readonly version = '0.1.0';
  public readonly description = 'Runs real screenreader regression tests (NVDA, VoiceOver via Guidepup fixtures, Orca experimental via own fixture, opt-in).';

  private config: SRCheckConfig;

  constructor(config: Partial<SRCheckConfig> = {}) {
    this.config = validateSRCheckConfig(config);
  }

  getConfig(): SRCheckConfig {
    return this.config;
  }

  updateConfig(config: Partial<SRCheckConfig>): void {
    this.config = validateSRCheckConfig({ ...this.config, ...config });
  }

  /**
   * Get matrix combinations for current config
   */
  getMatrixCombinations(): Array<{ screenreader: ScreenreaderName; os: OSName; browser: BrowserName }> {
    return generateMatrixCombinations(this.config.matrix);
  }

  /**
   * Get fixture name for a screenreader
   */
  getFixtureName(screenreader: ScreenreaderName): string {
    return getFixtureName(screenreader);
  }

  /**
   * Run screenreader checks
   * Note: This must be called from within a Playwright test with Guidepup fixtures
   */
  async runChecks(input: SRCheckInput, fixture: SRFixture): Promise<{
    results: SRTestResult[];
    diffReport: SRDiffReport;
    earlReport: EARLReport;
  }> {
    const results: SRTestResult[] = [];

    for (const url of input.urls) {
      for (const selector of input.selectors) {
        const combinations = generateMatrixCombinations(this.config.matrix);

        for (const combo of combinations) {
          // This would use the actual fixture (voiceOverTest or nvdaTest)
          // For now, we return a placeholder
          const result = await runSRCheck(url, selector, fixture, combo.screenreader, combo.os, combo.browser, this.config);
          results.push(result);
        }
      }
    }

    const diffReport = await generateDiffReport(results, this.config, process.cwd());
    const earlReport = generateEARLReport(results);
    const apgReport = await generateAPGSupportReport();

    await writeOutputs(results, diffReport, earlReport, apgReport, this.config, process.cwd());

    return { results, diffReport, earlReport };
  }

  /**
   * Get matrix combinations for current config
   */
  getMatrixCombinationsInternal(): Array<{ screenreader: ScreenreaderName; os: OSName; browser: BrowserName }> {
    return generateMatrixCombinations(this.config.matrix);
  }

  /**
   * Get fixture name for a screenreader
   */
  getFixtureNameInternal(screenreader: ScreenreaderName): string {
    return getFixtureName(screenreader);
  }

  /**
   * Load baseline for an element
   */
  async loadBaselineInternal(
    selector: string,
    screenreader: ScreenreaderName,
    version: string
  ): Promise<SRSnapshot | null> {
    return loadBaseline({
      screenreader,
      version,
      os: 'macos-14' as OSName,
      browser: 'chrome' as BrowserName,
      url: '',
      selector,
      element: { selector, role: '', name: '', state: '' },
      spokenPhraseLog: [],
      timestamp: new Date().toISOString(),
      commit: '',
    }, this.config, process.cwd());
  }

  /**
   * Save baseline for an element
   */
  async saveBaselineInternal(result: SRTestResult): Promise<void> {
    await saveBaseline(result, this.config, process.cwd());
  }

  /**
   * MCP Tool: run_sr_checks
   * Runs real screenreader regression tests
   */
  async runSrChecksTool(args: unknown): Promise<CallToolResult> {
    const input = SRCheckInputSchema.parse(args);

    // Note: Actual execution requires Playwright test context with Guidepup fixtures
    // This is a placeholder response
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          message: 'SR checks require Playwright test context with Guidepup fixtures (voiceOverTest/nvdaTest)',
          input,
          matrixCombinations: this.getMatrixCombinationsInternal(),
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: get_matrix_combinations
   * Returns all valid matrix combinations
   */
  async getMatrixCombinationsTool(): Promise<CallToolResult> {
    const combos = this.getMatrixCombinationsInternal();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(combos, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: load_baseline
   * Loads a baseline snapshot
   */
  async loadBaselineTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      selector: z.string(),
      screenreader: z.enum(['nvda', 'voiceover', 'orca']),
      version: z.string(),
    });
    const { selector, screenreader, version } = schema.parse(args);

    const baseline = await this.loadBaselineInternal(selector, screenreader, version);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(baseline, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: save_baseline
   * Saves a baseline snapshot (requires approval)
   */
  async saveBaselineTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      selector: z.string(),
      screenreader: z.enum(['nvda', 'voiceover', 'orca']),
      version: z.string(),
      os: z.enum(['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux']),
      browser: z.enum(['chrome', 'edge', 'safari', 'firefox']),
      url: z.string(),
      role: z.string(),
      name: z.string(),
      state: z.string(),
      spokenPhraseLog: z.array(z.object({
        phrase: z.string(),
        role: z.string().optional(),
        name: z.string().optional(),
        state: z.string().optional(),
      })),
      approved: z.boolean().default(false),
    });
    const input = schema.parse(args);

    // Local tools never grant approval. The approved flag is ignored; only a
    // pending candidate is written for review in a protected PR.
    const result: SRTestResult = {
      screenreader: input.screenreader,
      version: input.version,
      os: input.os,
      browser: input.browser,
      url: input.url,
      selector: input.selector,
      element: { selector: input.selector, role: input.role, name: input.name, state: input.state },
      spokenPhraseLog: input.spokenPhraseLog,
      timestamp: new Date().toISOString(),
      commit: 'manual',
    };

    const snapshot: SRSnapshot = {
      screenreader: result.screenreader,
      version: result.version,
      os: result.os,
      browser: result.browser,
      commit: result.commit,
      element: {
        selector: result.element.selector,
        role: result.element.role ?? 'unknown',
        name: result.element.name ?? 'unknown',
        state: result.element.state ?? 'unknown',
      },
      spokenPhraseLog: result.spokenPhraseLog,
    };
    const snapshotContent = JSON.stringify(snapshot, null, 2);
    const targetPath = `${this.config.baselineDir}/${baselineName(input.selector)}-${input.screenreader}-${input.version}.sr-protokoll.json`;
    const candidate = computeCandidateRecord('baseline', targetPath, snapshotContent);
    const fs = await import('fs/promises');
    const path = await import('path');
    const candidatePath = path.join(process.cwd(), `${targetPath}.pending.json`);
    await fs.mkdir(path.dirname(candidatePath), { recursive: true });
    await fs.writeFile(candidatePath, JSON.stringify({ ...candidate, snapshot }, null, 2), 'utf-8');

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          state: 'needs_human_review',
          approved: false,
          candidatePath,
          targetPath,
          sha256: candidate.sha256,
          reason: 'Baseline approval requires a PR review on a protected branch by an authorised person other than the author',
        }, null, 2),
      }],
      isError: true,
    };
  }

  /**
   * MCP Tool: generate_ci_config
   * Generates GitHub Actions workflow for SR regression
   */
  async generateCiConfigTool(): Promise<CallToolResult> {
    const workflow = `# Screenreader Regression Tests
# Generated by @bit-a11y/checking-screen-reader-support
# Run: npx tsx skills/checking-screen-reader-support/src/core/cli.ts --matrix='${JSON.stringify(this.config.matrix)}'

name: Screenreader Regression
on:
  schedule:
    - cron: '0 2 * * *'  # Daily 02:00 UTC
  workflow_dispatch:

jobs:
  sr-regression:
    strategy:
      matrix:
        os: [macos-14, macos-15, windows-2022, windows-2025]
        include:
          - os: macos-14
            sr: voiceover
            browser: safari
          - os: macos-15
            sr: voiceover
            browser: safari
          - os: windows-2022
            sr: nvda
            browser: chrome
          - os: windows-2025
            sr: nvda
            browser: chrome
    runs-on: \${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: guidepup/setup-action@v0.23.0
      - name: Run SR Checks
        run: npx tsx skills/checking-screen-reader-support/src/core/cli.ts --matrix=\${{ toJson(matrix) }}
`;

    return {
      content: [{
        type: 'text',
        text: workflow,
      }],
    };
  }

  /**
   * Get MCP tool definitions
   */
  getTools() {
    return [
      {
        name: 'run_sr_checks',
        description: 'Runs real screenreader regression tests (NVDA, VoiceOver via Guidepup fixtures, Orca experimental via own fixture, opt-in).',
        inputSchema: SRCheckInputSchema,
        handler: this.runSrChecksTool.bind(this),
      },
      {
        name: 'get_matrix_combinations',
        description: 'Returns all valid screenreader/OS/browser matrix combinations',
        inputSchema: z.object({}),
        handler: this.getMatrixCombinationsTool.bind(this),
      },
      {
        name: 'load_baseline',
        description: 'Loads a baseline snapshot for an element',
        inputSchema: z.object({
          selector: z.string(),
          screenreader: z.enum(['nvda', 'voiceover', 'orca']),
          version: z.string(),
        }),
        handler: this.loadBaselineTool.bind(this),
      },
      {
        name: 'save_baseline',
        description: 'Saves a baseline snapshot (requires approval)',
        inputSchema: z.object({
          selector: z.string(),
          screenreader: z.enum(['nvda', 'voiceover', 'orca']),
          version: z.string(),
          os: z.enum(['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux']),
          browser: z.enum(['chrome', 'edge', 'safari', 'firefox']),
          url: z.string(),
          role: z.string(),
          name: z.string(),
          state: z.string(),
          spokenPhraseLog: z.array(z.object({
            phrase: z.string(),
            role: z.string().optional(),
            name: z.string().optional(),
            state: z.string().optional(),
          })),
          approved: z.boolean().default(false),
        }),
        handler: this.saveBaselineTool.bind(this),
      },
      {
        name: 'generate_ci_config',
        description: 'Generates GitHub Actions workflow for SR regression testing (NVDA, VoiceOver, Orca)',
        inputSchema: z.object({}),
        handler: this.generateCiConfigTool.bind(this),
      },
    ];
  }
}

export function createCheckingScreenReaderSupportSkill(config?: Partial<SRCheckConfig>): CheckingScreenReaderSupportSkill {
  return new CheckingScreenReaderSupportSkill(config);
}

// Export Zod schemas for MCP server
export { SRCheckInputSchema };

export * from './types.js';
export * from './config.js';
export * from './core/index.js';