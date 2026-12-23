import { resolve } from 'path';
/**
 * @bit-a11y/a11y-quality – automated-checks.ts
 * Core library for automated accessibility checks
 * Used by run-checks.ts CLI and tests
 */

import { execSync } from 'child_process';
import { randomUUID } from 'crypto';
import axe from 'axe-core';
import { DEFAULT_WCAG22_AA_TAGS, getWcagCriterionFromAxeTags } from '../../skills/shared/src/wcag/axe-tags.js';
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
    tags?: string[];
  }>;
  passes: Array<{ id: string; tags?: string[] }>;
  incomplete: Array<{ id: string; tags?: string[] }>;
  inapplicable: Array<{ id: string; tags?: string[] }>;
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
  tags: string[] = DEFAULT_WCAG22_AA_TAGS,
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

let axeRuleTagsById: Map<string, string[]> | null = null;

function getAxeRuleTags(axeRuleId: string): string[] | undefined {
  if (!axeRuleTagsById) {
    axeRuleTagsById = new Map(axe.getRules().map(rule => [rule.ruleId, rule.tags]));
  }
  return axeRuleTagsById.get(axeRuleId);
}

/**
 * Maps an axe rule to its WCAG criterion using the axe rule tags.
 * Returns 'unknown' for best-practice rules without a WCAG tag.
 */
export function mapAxeRuleToWCAG(axeRuleId: string, axeTags?: string[]): string {
  const tags = axeTags && axeTags.length > 0 ? axeTags : getAxeRuleTags(axeRuleId) ?? [];
  return getWcagCriterionFromAxeTags(tags) ?? 'unknown';
}

export function axeResultToToolResults(axeResult: AxeResult, toolVersion: string): ToolResult[] {
  const results: ToolResult[] = [];

  for (const violation of axeResult.violations) {
    for (const node of violation.nodes) {
      results.push({
        tool: 'axe-core',
        toolVersion,
        ruleId: violation.id,
        wcagCriterion: mapAxeRuleToWCAG(violation.id, violation.tags),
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
      wcagCriterion: mapAxeRuleToWCAG(pass.id, pass.tags),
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
      wcagCriterion: mapAxeRuleToWCAG(incomplete.id, incomplete.tags),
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
    tags = DEFAULT_WCAG22_AA_TAGS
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
      const message = error instanceof Error ? error.message : String(error);
      printWarning(message);
      allToolResults.push({
        tool: 'guidepup-vsr',
        toolVersion: toolVersions['@guidepup/virtual-screen-reader'] || 'unknown',
        ruleId: 'guidepup-vsr',
        wcagCriterion: 'unknown',
        selector: 'document',
        outcome: 'cantTell',
        message,
        url,
        mode: 'screenreader',
      });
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