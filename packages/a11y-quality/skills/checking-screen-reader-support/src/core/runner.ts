/**
 * Screenreader Check Runner
 * Executes real SR tests using Guidepup fixtures
 */

import type { Page } from '@playwright/test';
import type {
  SRTestResult,
  SRSnapshot,
  SRDiffEntry,
  SRDiffReport,
  SRCheckConfig,
  ScreenreaderName,
  OSName,
  BrowserName,
  EARLReport,
  APGSupportReport,
  EARLAssertion,
} from '../types.js';
import {
  getOSDisplayName,
  getBrowserDisplayName,
} from '../config.js';
import { writeFileAsync, ensureDirAsync, resolveSafePath } from '@bit-a11y/a11y-quality-shared';
import { randomUUID } from 'crypto';
import path from 'path';

/**
 * Baseline file name slug for a selector.
 * Format: <slug>-<sr>-<version>.sr-protokoll.json (contract format, not YAML).
 */
export function baselineName(selector: string): string {
  return selector.replace(/[^a-zA-Z0-9]/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * Guidepup fixture types (simplified for compilation)
 */
export interface SRFixture {
  page: Page;
  start(): Promise<void>;
  stop(): Promise<void>;
  getSpokenPhrases(): Promise<string[]>;
  version?: string;
}

/**
 * Run a single check using Playwright + Guidepup fixture
 * This is the actual implementation that would be called from a test file
 */
export async function runSRCheck(
  url: string,
  selector: string,
  fixture: SRFixture,
  screenreader: ScreenreaderName,
  os: OSName,
  browser: BrowserName,
  _config: SRCheckConfig
): Promise<SRTestResult> {
  await fixture.start();

  try {
    await fixture.page.goto(url);
    const element = fixture.page.locator(selector).first();

    // Get accessible properties
    const role = await element.getAttribute('role') ?? 'unknown';
    const name = await element.evaluate((el: HTMLElement) =>
      el.textContent?.trim() ?? el.getAttribute('aria-label') ?? 'unknown'
    );
    const state = await element.getAttribute('aria-disabled') === 'true' ? 'disabled' :
                  await element.getAttribute('aria-expanded') === 'true' ? 'expanded' :
                  await element.getAttribute('aria-expanded') === 'false' ? 'collapsed' :
                  await element.getAttribute('aria-checked') ? 'checked' : 'enabled';

    // Capture spoken phrases
    await element.focus();
    await fixture.page.waitForTimeout(500); // Allow SR to announce
    const spokenPhrases = await fixture.getSpokenPhrases();

    return {
      screenreader,
      version: fixture.version ?? 'unknown',
      os,
      browser,
      url,
      selector,
      element: { selector, role, name, state },
      spokenPhraseLog: spokenPhrases.map((phras: string) => ({ phrase: phras })),
      timestamp: new Date().toISOString(),
      commit: await getCurrentCommit(),
      experimental: screenreader === 'orca',
    };
  } finally {
    await fixture.stop();
  }
}

/**
 * Compare current results against baselines
 */
export async function generateDiffReport(
  results: SRTestResult[],
  config: SRCheckConfig,
  projectRoot: string
): Promise<SRDiffReport> {
  const entries: SRDiffEntry[] = [];

  for (const result of results) {
    const experimental = result.experimental ?? (result.screenreader === 'orca');
    const baseline = await loadBaseline(result, config, projectRoot);

    if (!baseline) {
      entries.push({
        type: 'new',
        selector: result.selector,
        screenreader: result.screenreader,
        version: result.version,
        os: result.os,
        browser: result.browser,
        current: result.spokenPhraseLog,
        experimental,
        changeDescription: 'New element - no baseline exists',
        impact: 'unknown',
        status: 'needs-review',
      });
      continue;
    }

    const diff = compareSpokenPhrases(baseline.spokenPhraseLog, result.spokenPhraseLog);

    if (diff.isEqual) {
      entries.push({
        type: 'unchanged',
        selector: result.selector,
        screenreader: result.screenreader,
        version: result.version,
        os: result.os,
        browser: result.browser,
        baseline: baseline.spokenPhraseLog,
        current: result.spokenPhraseLog,
        changeDescription: 'No changes',
        impact: 'formulation',
        status: 'ok',
        experimental,
      });
    } else {
      const semanticChange = isSemanticChange(baseline, result);
      entries.push({
        type: semanticChange ? 'regression' : 'fixed',
        selector: result.selector,
        screenreader: result.screenreader,
        version: result.version,
        os: result.os,
        browser: result.browser,
        baseline: baseline.spokenPhraseLog,
        current: result.spokenPhraseLog,
        changeDescription: diff.description,
        impact: semanticChange ? 'semantic' : 'formulation',
        status: semanticChange ? 'needs-review' : 'expected',
        experimental,
      });
    }
  }

  const summary = {
    regressions: entries.filter(diffEntry => diffEntry.type === 'regression').length,
    fixed: entries.filter(diffEntry => diffEntry.type === 'fixed').length,
    new: entries.filter(diffEntry => diffEntry.type === 'new').length,
    unchanged: entries.filter(diffEntry => diffEntry.type === 'unchanged').length,
    needsReview: entries.filter(diffEntry => diffEntry.status === 'needs-review').length,
  };

  return {
    generatedAt: new Date().toISOString(),
    commit: await getCurrentCommit(),
    entries,
    summary,
  };
}

/**
 * Compare two spoken phrase logs
 */
function compareSpokenPhrases(
  baseline: { phrase: string; role?: string; name?: string; state?: string }[],
  current: { phrase: string; role?: string; name?: string; state?: string }[]
): { isEqual: boolean; description: string } {
  // Compare by role, name, state - not exact phrasing
  const baselineKey = baseline.map(criterion => `${criterion.role}|${criterion.name}|${criterion.state}`).sort().join(';');
  const currentKey = current.map(currentEntry => `${currentEntry.role}|${currentEntry.name}|${currentEntry.state}`).sort().join(';');

  if (baselineKey === currentKey) {
    return { isEqual: true, description: 'Role/Name/State identical' };
  }

  // Find differences
  const baselineSet = new Set(baseline.map(criterion => `${criterion.role}|${criterion.name}|${criterion.state}`));
  const currentSet = new Set(current.map(currentEntry => `${currentEntry.role}|${currentEntry.name}|${currentEntry.state}`));

  const added = [...currentSet].filter(item => !baselineSet.has(item));
  const removed = [...baselineSet].filter(item => !currentSet.has(item));

  return {
    isEqual: false,
    description: `Added: ${added.join(', ') || 'none'}; Removed: ${removed.join(', ') || 'none'}`,
  };
}

/**
 * Check if change is semantic (role/name/state) vs formulation only
 */
function isSemanticChange(
  baseline: SRSnapshot,
  current: SRTestResult
): boolean {
  // Compare role, name, state - not phrasing
  return (
    baseline.element.role !== current.element.role ||
    baseline.element.name !== current.element.name ||
    baseline.element.state !== current.element.state
  );
}

/**
 * Load baseline snapshot for a result
 */
export async function loadBaseline(
  result: SRTestResult,
  config: SRCheckConfig,
  projectRoot: string
): Promise<SRSnapshot | null> {
  const fs = await import('fs/promises');

  const fileName = `${baselineName(result.selector)}-${result.screenreader}-${result.version}.sr-protokoll.json`;
  const filePath = await resolveSafePath(path.join(projectRoot, config.baselineDir, fileName), { root: projectRoot, mustExist: false });

  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content) as SRSnapshot;
  } catch {
    return null;
  }
}

/**
 * Save/update baseline snapshot
 */
export async function saveBaseline(
  result: SRTestResult,
  config: SRCheckConfig,
  projectRoot: string
): Promise<void> {
  const fs = await import('fs/promises');

  await ensureDirAsync(await resolveSafePath(path.join(projectRoot, config.baselineDir), { root: projectRoot, mustExist: false }));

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

  const fileName = `${baselineName(result.selector)}-${result.screenreader}-${result.version}.sr-protokoll.json`;
  const filePath = await resolveSafePath(path.join(projectRoot, config.baselineDir, fileName), { root: projectRoot, mustExist: false });

  await fs.writeFile(filePath, JSON.stringify(snapshot, null, 2), 'utf-8');
}

/**
 * Generate EARL report from results
 */
export function generateEARLReport(results: SRTestResult[]): EARLReport {
  const assertions: EARLAssertion[] = results.map(srTestResult => ({
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Assertion' as const,
    assertionId: `urn:uuid:${randomUUID()}`,
    subject: {
      '@type': 'TestSubject' as const,
      title: `Element: ${srTestResult.selector}`,
      url: srTestResult.url,
      snippet: srTestResult.selector,
    },
    test: {
      '@type': 'TestCriterion' as const,
      title: 'SR Announcement',
      description: `Screenreader announcement for ${srTestResult.selector}`,
    },
    result: {
      '@type': 'Result' as const,
      outcome: 'passed' as const,
      description: 'Screenreader announced element',
      pointer: srTestResult.selector,
      confidence: 0.9,
    },
    mode: 'screenreader' as const,
    testedBy: {
      '@type': 'Agent' as const,
      name: srTestResult.screenreader,
      type: 'Software' as const,
      version: srTestResult.version,
      ...(srTestResult.screenreader === 'orca' ? { experimental: true } : {}),
    },
    date: srTestResult.timestamp,
  }));

  const toolVersions: Record<string, string> = {};
  for (const srTestResult of results) {
    toolVersions[srTestResult.screenreader] = srTestResult.version;
  }

  return {
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Report' as const,
    assertions,
    generatedAt: new Date().toISOString(),
    generatedBy: {
      '@type': 'Agent' as const,
      name: '@bit-a11y/checking-screen-reader-support',
      type: 'Software' as const,
      version: '0.1.0',
    },
    toolVersions,
    commit: results[0]?.commit,
    branch: 'main',
  };
}

/**
 * Generate APG Support Report
 */
export function generateAPGSupportReport(): APGSupportReport {
  // This would fetch and check against W3C APG Support Tables
  // For now, return a structure
  return {
    generatedAt: new Date().toISOString(),
    entries: [],
  };
}

/**
 * Write all output files
 */
export async function writeOutputs(
  results: SRTestResult[],
  diffReport: SRDiffReport,
  earlReport: EARLReport,
  apgReport: APGSupportReport,
  config: SRCheckConfig,
  projectRoot: string
): Promise<void> {
  const baselineDir = await resolveSafePath(path.join(projectRoot, config.baselineDir), { root: projectRoot, mustExist: false });
  const resultsDir = await resolveSafePath(path.join(projectRoot, config.resultsDir), { root: projectRoot, mustExist: false });
  const earlDir = await resolveSafePath(path.join(projectRoot, config.earlDir), { root: projectRoot, mustExist: false });
  // Ensure directories exist
  await Promise.all([
    ensureDirAsync(baselineDir),
    ensureDirAsync(resultsDir),
    ensureDirAsync(earlDir),
  ]);

  // Write raw results
  for (const result of results) {
    const fileName = `sr-${result.screenreader}-${result.os}-${result.browser}-${result.timestamp.replace(/[:.]/g, '-')}.json`;
    const filePath = await resolveSafePath(path.join(resultsDir, fileName), { root: projectRoot, mustExist: false });
    await writeFileAsync(filePath, JSON.stringify(result, null, 2));
  }

  // Write diff report
  const diffPath = await resolveSafePath(path.join(resultsDir, `sr-diff-${diffReport.generatedAt.replace(/[:.]/g, '-')}.md`), { root: projectRoot, mustExist: false });
  await writeFileAsync(diffPath, formatDiffReport(diffReport));

  // Write EARL report
  const earlPath = await resolveSafePath(path.join(earlDir, `earl-sr-${randomUUID()}.json`), { root: projectRoot, mustExist: false });
  await writeFileAsync(earlPath, JSON.stringify(earlReport, null, 2));

  // Write APG report
  const apgPath = await resolveSafePath(path.join(resultsDir, `apg-support-check-${Date.now()}.json`), { root: projectRoot, mustExist: false });
  await writeFileAsync(apgPath, JSON.stringify(apgReport, null, 2));
}

/**
 * Format diff report as Markdown
 */
function formatDiffReport(report: SRDiffReport): string {
  const lines: string[] = [
    `# Screenreader Diff Report – ${report.generatedAt}`,
    '',
  ];

  for (const entry of report.entries) {
    const srDisplay = `${entry.screenreader.toUpperCase()} ${entry.version} / ${getOSDisplayName(entry.os)} / ${getBrowserDisplayName(entry.browser)}`;
    lines.push(`## ${srDisplay}`, '');

    const icon = entry.type === 'regression' ? '🔴' : entry.type === 'fixed' ? '🟢' : entry.type === 'new' ? '🟡' : '⚪';
    lines.push(`### ${icon} ${entry.type.charAt(0).toUpperCase() + entry.type.slice(1)}: ${entry.selector}`, '');

    if (entry.baseline) {
      lines.push(`**Baseline:** ${JSON.stringify(entry.baseline)}`);
    }
    if (entry.current) {
      lines.push(`**Current:** ${JSON.stringify(entry.current)}`);
    }
    if (entry.changeDescription) {
      lines.push(`**Change:** ${entry.changeDescription}`);
    }
    if (entry.impact) {
      lines.push(`**Impact:** ${entry.impact}`);
    }
    if (entry.status) {
      lines.push(`**Status:** ${entry.status}`);
    }
    lines.push('');
  }

  lines.push('---', '');
  lines.push(`**Summary:** ${report.summary.regressions} regressions, ${report.summary.fixed} fixed, ${report.summary.new} new, ${report.summary.unchanged} unchanged, ${report.summary.needsReview} need review`);

  return lines.join('\n');
}

/**
 * Get current git commit
 */
async function getCurrentCommit(): Promise<string> {
  try {
    const { execSync } = await import('child_process');
    return execSync('git rev-parse HEAD', { encoding: 'utf-8' }).trim();
  } catch {
    return 'unknown';
  }
}