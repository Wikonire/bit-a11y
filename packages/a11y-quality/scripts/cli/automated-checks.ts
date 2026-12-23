import { resolve } from 'path';
/**
 * @bit-a11y/a11y-quality – automated-checks.ts
 * Core library for automated accessibility checks
 * Used by run-checks.ts CLI and tests
 */

import { execSync } from 'child_process';
import { randomUUID } from 'crypto';
import type { TestRun, TestMode } from '../../src/types.js';
import type { ToolResult } from './record-earl.js';
import { recordEARLReport, createAssertionsFromToolResults } from './record-earl.js';
import { printOkay, printError, printWarning } from './accessible-output.js';

export interface RunChecksOptions {
  url: string;
  viewport?: { width: number; height: number };
  mode?: TestMode;
  screenreader?: 'nvda' | 'voiceover';
  outputDir?: string;
  failOnViolations?: boolean;
  tags?: string[];
}

export interface AxeResult {
  violations: Array<{
    id: string;
    impact: 'minor' | 'moderate' | 'serious' | 'critical';
    nodes: Array<{
      target: string[];
      html: string;
      failureSummary: string;
    }>;
    description: string;
    help: string;
    helpUrl: string;
  }>;
  passes: Array<{ id: string }>;
  incomplete: Array<{ id: string }>;
  inapplicable: Array<{ id: string }>;
  timestamp: string;
  url: string;
  toolOptions: object;
}

export function getGitInfo(): Promise<{ commit: string; branch: string }> {
  try {
    const commit = execSync('git rev-parse HEAD', { encoding: 'utf-8' }).trim();
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf-8' }).trim();
    return Promise.resolve({ commit, branch });
  } catch {
    return Promise.resolve({ commit: 'unknown', branch: 'unknown' });
  }
}

export async function getToolVersions(): Promise<Record<string, string>> {
  const versions: Record<string, string> = {};
  try {
    const pkg = JSON.parse(await import('fs/promises').then(fs => fs.readFile(resolve(process.cwd(), 'package.json'), 'utf-8'))) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      if (['axe-core', 'playwright', '@guidepup/playwright', '@guidepup/virtual-screen-reader', 'earl.js'].includes(name)) {
        versions[name] = version;
      }
    }
  } catch {
    // Ignore errors reading package.json
  }
  return versions;
}

/**
 * Core function to run axe checks against a URL using the real Playwright axe runner.
 * Can be overridden via `AutomatedChecksCore` for tests.
 */
export async function runAxeChecks(
  url: string,
  tags: string[] = ['wcag2aa'],
  viewport?: { width: number; height: number }
): Promise<AxeResult> {
  try {
    const { runAxeOnUrl } = await import('./axe-runner.js');
    return await runAxeOnUrl(url, tags, viewport);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`not_run: axe-core checks could not be executed for ${url}: ${reason}`);
  }
}

export function mapAxeRuleToWCAG(axeRuleId: string): string {
  const mapping: Record<string, string> = {
    'color-contrast': '1.4.3',
    'label': '3.3.2',
    'button-name': '4.1.2',
    'link-name': '2.4.4',
    'image-alt': '1.1.1',
    'keyboard': '2.1.1',
    'focus-order': '2.4.3',
    'aria-allowed-attr': '4.1.2',
    'aria-required-attr': '4.1.2',
    'aria-valid-attr-value': '4.1.2',
    'document-title': '2.4.2',
    'html-has-lang': '3.1.1',
    'landmark-one-main': '1.3.1',
    'region': '1.3.1',
    'bypass': '2.4.1',
    'heading-order': '1.3.1',
    'list': '1.3.1',
    'listitem': '1.3.1',
    'table-header': '1.3.1',
    'td-has-header': '1.3.1',
    'th-has-data-cells': '1.3.1',
    'frame-title': '2.4.1',
    'iframe-title': '2.4.1',
    'object-alt': '1.1.1',
    'area-alt': '1.1.1',
    'input-image-alt': '1.1.1',
    'form-field-multiple-labels': '3.3.2',
    'label-title-only': '3.3.2',
    'duplicate-id': '4.1.1',
    'duplicate-id-active': '4.1.1',
    'duplicate-id-aria': '4.1.1',
    'meta-refresh': '2.2.2',
    'meta-viewport': '1.4.10',
    'scrollable-region-focusable': '2.1.1',
    'skip-link': '2.4.1',
    'landmark-unique': '1.3.1',
    'main-landmark': '1.3.1',
    'page-has-heading-one': '1.3.1',
    'table-fake-caption': '1.3.1',
    'td-headers-attr': '1.3.1',
    'html-lang-valid': '3.1.1',
    'text-spacing': '1.4.12',
    'link-in-text-block': '2.4.4',
    'target-size': '2.5.8',
    'focus-visible': '2.4.7',
    'focus-order-semantics': '2.4.3',
    'heading-role': '1.3.1',
    'section-heading': '1.3.1',
    'select-name': '4.1.2',
    'valid-lang': '3.1.1',
  };

  return mapping[axeRuleId] || 'unknown';
}

export function axeResultToToolResults(axeResult: AxeResult, toolVersion: string): ToolResult[] {
  const results: ToolResult[] = [];

  for (const violation of axeResult.violations) {
    for (const node of violation.nodes) {
      results.push({
        tool: 'axe-core',
        toolVersion,
        ruleId: violation.id,
        wcagCriterion: mapAxeRuleToWCAG(violation.id),
        selector: node.target.join(' '),
        outcome: 'failed',
        message: `${violation.impact}: ${violation.description}`,
        url: axeResult.url,
        mode: 'automatic'
      });
    }
  }

  for (const pass of axeResult.passes) {
    results.push({
      tool: 'axe-core',
      toolVersion,
      ruleId: pass.id,
      wcagCriterion: mapAxeRuleToWCAG(pass.id),
      selector: 'document',
      outcome: 'passed',
      url: axeResult.url,
      mode: 'automatic'
    });
  }

  for (const incomplete of axeResult.incomplete) {
    results.push({
      tool: 'axe-core',
      toolVersion,
      ruleId: incomplete.id,
      wcagCriterion: mapAxeRuleToWCAG(incomplete.id),
      selector: 'document',
      outcome: 'cantTell',
      url: axeResult.url,
      mode: 'automatic'
    });
  }

  return results;
}

export function runGuidepupVSR(url: string): Promise<ToolResult[]> {
  return Promise.reject(new Error(`not_run: Guidepup VSR checks are not implemented in run-checks.ts (${url}). Use checking-screen-reader-support with Guidepup fixtures.`));
}

export function runGuidepupRealSR(url: string, screenreader: 'nvda' | 'voiceover'): Promise<ToolResult[]> {
  return Promise.reject(new Error(`not_run: ${screenreader} screen reader checks require a Playwright test context with Guidepup fixtures (${url}).`));
}

export interface AutomatedChecksCore {
  runAxeChecks: typeof runAxeChecks;
  mapAxeRuleToWCAG: typeof mapAxeRuleToWCAG;
  axeResultToToolResults: typeof axeResultToToolResults;
  runGuidepupVSR: typeof runGuidepupVSR;
  runGuidepupRealSR: typeof runGuidepupRealSR;
}

export const automatedChecksCore: AutomatedChecksCore = {
  runAxeChecks,
  mapAxeRuleToWCAG,
  axeResultToToolResults,
  runGuidepupVSR,
  runGuidepupRealSR,
};

export async function runChecksCore(
  options: RunChecksOptions,
  core: AutomatedChecksCore = automatedChecksCore
): Promise<TestRun> {
  const {
    url,
    viewport = { width: 1280, height: 720 },
    mode = 'automatic',
    screenreader,
    outputDir = process.cwd(),
    failOnViolations = false,
    tags = ['wcag2aa']
  } = options;

  const { commit, branch } = await getGitInfo();
  const toolVersions = await getToolVersions();
  const runId = randomUUID();
  const timestamp = new Date().toISOString();

  console.log(`Check: ${url}`);
  console.log(`   Modus: ${mode}${screenreader ? ` (${screenreader})` : ''}`);
  console.log(`   Viewport: ${viewport.width}x${viewport.height}`);
  console.log(`   Tags: ${tags.join(', ')}`);

  const allToolResults: ToolResult[] = [];

  if (mode === 'automatic' || mode === 'semiAuto') {
    console.log('   Checking: axe-core...');
    const axeResult = await core.runAxeChecks(url, tags, viewport);
    const axeVersion = toolVersions['axe-core'] || 'unknown';
    allToolResults.push(...core.axeResultToToolResults(axeResult, axeVersion));
    console.log(`   axe-core: ${axeResult.violations.length} violations, ${axeResult.passes.length} passed`);
  }

  if (mode === 'automatic') {
    console.log('   Checking: Guidepup VSR...');
    try {
      const vsrResults = await core.runGuidepupVSR(url);
      allToolResults.push(...vsrResults);
    } catch (error) {
      printWarning(error instanceof Error ? error.message : String(error));
    }
  }

  if (screenreader) {
    console.log(`   Checking: Guidepup ${screenreader.toUpperCase()}...`);
    const srResults = await core.runGuidepupRealSR(url, screenreader);
    allToolResults.push(...srResults);
  }

  const run: TestRun = {
    id: runId,
    timestamp,
    commit,
    branch,
    toolVersions,
    browser: process.env['PLAYWRIGHT_BROWSER'] || 'chromium',
    os: process.platform,
    url,
    viewport,
    mode,
    screenreader: screenreader ? {
      name: screenreader,
      version: 'latest',
      os: process.platform,
      browser: process.env['PLAYWRIGHT_BROWSER'] || 'chromium'
    } : undefined,
    assertions: createAssertionsFromToolResults(allToolResults, {
      id: runId,
      timestamp,
      commit,
      branch,
      toolVersions,
      browser: process.env['PLAYWRIGHT_BROWSER'] || 'chromium',
      os: process.platform,
      url,
      viewport,
      mode,
      screenreader: screenreader ? {
        name: screenreader,
        version: 'latest',
        os: process.platform,
        browser: process.env['PLAYWRIGHT_BROWSER'] || 'chromium'
      } : undefined,
      assertions: []
    })
  };

  const filepath = await recordEARLReport({ run, outputDir });
  printOkay(`EARL report written: ${filepath}`);

  const violations = allToolResults.filter(toolResult => toolResult.outcome === 'failed').length;
  const passed = allToolResults.filter(toolResult => toolResult.outcome === 'passed').length;
  const cantTell = allToolResults.filter(toolResult => toolResult.outcome === 'cantTell').length;

  console.log('');
  console.log(`Result: ${violations} violations, ${passed} passed, ${cantTell} unclear`);

  if (failOnViolations && violations > 0) {
    printError(`Fail-on-violations active and ${violations} violations found`);
    process.exit(1);
  }

  return run;
}