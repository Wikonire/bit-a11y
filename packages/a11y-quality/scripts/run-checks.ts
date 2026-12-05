/**
 * @bit-a11y/a11y-quality – run-checks.ts
 * Orchestrates all accessibility checks and produces EARL report
 * Runs in CI (every commit) and locally
 */

import { execSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { TestRun, ToolResult, EARLOutcome, TestMode } from '../src/types.js';
import { recordEARLReport, createAssertionsFromToolResults } from './record-earl.js';
import { formatProgress, formatSummary, generateJSONReport, generateHTMLReport } from '@bit-a11y/accessible-cli-output';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..');

interface RunChecksOptions {
  url: string;
  viewport?: { width: number; height: number };
  mode?: TestMode;
  screenreader?: 'nvda' | 'voiceover';
  outputDir?: string;
  failOnViolations?: boolean;
  tags?: string[]; // e.g., ['wcag2aa', 'best-practice']
}

interface AxeResult {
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

async function getGitInfo(): Promise<{ commit: string; branch: string }> {
  try {
    const commit = execSync('git rev-parse HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
    return { commit, branch };
  } catch {
    return { commit: 'unknown', branch: 'unknown' };
  }
}

async function getToolVersions(): Promise<Record<string, string>> {
  const versions: Record<string, string> = {};
  try {
    const pkg = JSON.parse(await import('fs/promises').then(fs => fs.readFile(join(PROJECT_ROOT, 'package.json'), 'utf-8')));
    for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      if (['axe-core', 'playwright', '@guidepup/playwright', '@guidepup/virtual-screen-reader', 'earl.js'].includes(name)) {
        versions[name] = version as string;
      }
    }
  } catch {}
  return versions;
}

async function runAxeChecks(url: string, tags: string[] = ['wcag2aa']): Promise<AxeResult> {
  // This would be implemented with Playwright + axe-core
  // For now, return mock structure
  const script = `
    const { test, expect } = require('@playwright/test');
    const AxeBuilder = require('@axe-core/playwright').default;

    test('axe accessibility check', async ({ page }) => {
      await page.goto('${url}');
      const results = await new AxeBuilder({ page })
        .withTags(${JSON.stringify(tags)})
        .analyze();
      console.log(JSON.stringify(results));
    });
  `;

  // In real implementation, this runs via Playwright
  // For scaffold, we return mock data
  return {
    violations: [],
    passes: [],
    incomplete: [],
    inapplicable: [],
    timestamp: new Date().toISOString(),
    url,
    toolOptions: { tags }
  };
}

function axeResultToToolResults(axeResult: AxeResult, toolVersion: string): ToolResult[] {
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
        message: violation.failureSummary,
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

function mapAxeRuleToWCAG(axeRuleId: string): string {
  const mapping: Record<string, string> = {
    'color-contrast': '1.4.3',
    'label': '1.3.1',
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
    'heading-order': '1.3.1',
    'table-fake-caption': '1.3.1',
    'td-headers-attr': '1.3.1',
    'th-has-data-cells': '1.3.1',
    'valid-lang': '3.1.1',
    'html-lang-valid': '3.1.1',
    'text-spacing': '1.4.12',
    'link-in-text-block': '2.4.4',
    'target-size': '2.5.8',
    'focus-visible': '2.4.7',
    'focus-order-semantics': '2.4.3'
  };

  return mapping[axeRuleId] || 'unknown';
}

async function runGuidepupVSR(url: string): Promise<ToolResult[]> {
  // Virtual Screen Reader checks
  // Returns ToolResult[] for VSR specific checks
  return [];
}

async function runGuidepupRealSR(url: string, sr: 'nvda' | 'voiceover'): Promise<ToolResult[]> {
  // Real Screenreader regression tests
  // Compares spokenPhraseLog against snapshot
  return [];
}

export async function runChecks(options: RunChecksOptions): Promise<TestRun> {
  const {
    url,
    viewport = { width: 1280, height: 720 },
    mode = 'automatic',
    screenreader,
    outputDir = join(PROJECT_ROOT, 'earl-reports'),
    failOnViolations = false,
    tags = ['wcag2aa']
  } = options;

  const { commit, branch } = await getGitInfo();
  const toolVersions = await getToolVersions();
  const runId = randomUUID();
  const timestamp = new Date().toISOString();

  console.log(`Prüfe: ${url}`);
  console.log(`   Modus: ${mode}${screenreader ? ` (${screenreader})` : ''}`);
  console.log(`   Viewport: ${viewport.width}x${viewport.height}`);
  console.log(`   Tags: ${tags.join(', ')}`);

  // Collect all tool results
  const allToolResults: ToolResult[] = [];

  // 1. axe-core automated checks
  if (mode === 'automatic' || mode === 'semiAuto') {
    console.log('   Prüfe: axe-core...');
    const axeResult = await runAxeChecks(url, tags);
    const axeVersion = toolVersions['axe-core'] || 'unknown';
    allToolResults.push(...axeResultToToolResults(axeResult, axeVersion));
    console.log(`   axe-core: ${axeResult.violations.length} Verstösse, ${axeResult.passes.length} bestanden`);
  }

  // 2. Guidepup VSR (if automatic)
  if (mode === 'automatic') {
    console.log('   Prüfe: Guidepup VSR...');
    const vsrResults = await runGuidepupVSR(url);
    allToolResults.push(...vsrResults);
  }

  // 3. Real Screenreader (if specified)
  if (screenreader) {
    console.log(`   Prüfe: Guidepup ${screenreader.toUpperCase()}...`);
    const srResults = await runGuidepupRealSR(url, screenreader);
    allToolResults.push(...srResults);
  }

  // Create TestRun
  const run: TestRun = {
    id: runId,
    timestamp,
    commit,
    branch,
    toolVersions,
    browser: process.env.PLAYWRIGHT_BROWSER || 'chromium',
    os: process.platform,
    url,
    viewport,
    mode,
    screenreader: screenreader ? {
      name: screenreader,
      version: 'latest',
      os: process.platform,
      browser: process.env.PLAYWRIGHT_BROWSER || 'chromium'
    } : undefined,
    assertions: createAssertionsFromToolResults(allToolResults, {
      id: runId,
      timestamp,
      commit,
      branch,
      toolVersions,
      browser: process.env.PLAYWRIGHT_BROWSER || 'chromium',
      os: process.platform,
      url,
      viewport,
      mode,
      screenreader: screenreader ? {
        name: screenreader,
        version: 'latest',
        os: process.platform,
        browser: process.env.PLAYWRIGHT_BROWSER || 'chromium'
      } : undefined,
      assertions: []
    })
  };

  // Record EARL report
  const filepath = await recordEARLReport({ run, outputDir });
  console.log(`Okay: EARL-Bericht geschrieben: ${filepath}`);

  // Summary
  const violations = allToolResults.filter(r => r.outcome === 'failed').length;
  const passed = allToolResults.filter(r => r.outcome === 'passed').length;
  const cantTell = allToolResults.filter(r => r.outcome === 'cantTell').length;

  // Use accessible-cli-output formatter for summary
  const summaryLine = formatSummary({
    total: violations + passed + cantTell,
    critical: violations,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    reportPath: filepath
  });
  console.log('');
  console.log(summaryLine.lines[0]);

  // Generate JSON/HTML reports for long output
  if (allToolResults.length > 50) {
    const findings = allToolResults.map(r => ({
      rule: r.ruleId,
      wcag: r.wcagCriterion,
      level: 'AA',
      element: r.selector,
      url: r.url,
      severity: r.outcome === 'failed' ? 'critical' : 'info' as const,
      message: r.message
    }));
    const jsonReport = generateJSONReport(findings, {
      total: findings.length,
      critical: violations,
      high: 0,
      medium: 0,
      low: 0,
      info: cantTell,
      reportPath: filepath
    });
    const htmlReport = generateHTMLReport(findings, {
      total: findings.length,
      critical: violations,
      high: 0,
      medium: 0,
      low: 0,
      info: cantTell,
      reportPath: filepath
    }, { title: `Accessibility Report: ${url}` });
    
    const { writeFile } = await import('fs/promises');
    await writeFile(filepath.replace('.json', '.json.report.json'), JSON.stringify(jsonReport, null, 2));
    await writeFile(filepath.replace('.json', '.html'), htmlReport);
    console.log(`Info: JSON-Bericht: ${filepath.replace('.json', '.json.report.json')}`);
    console.log(`Info: HTML-Bericht: ${filepath.replace('.json', '.html')}`);
  }

  if (failOnViolations && violations > 0) {
    console.error(`Fehler: Fail-on-violations aktiv und ${violations} Verstösse gefunden`);
    process.exit(1);
  }

  return run;
}

// ============================================
// CLI
// ============================================

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/run-checks.ts --url <url> [options]

Options:
  --url <url>              Target URL to test (required)
  --viewport <wxh>         Viewport size (default: 1280x720)
  --mode <mode>            automatic | manual | screenreader | semiAuto (default: automatic)
  --screenreader <sr>      nvda | voiceover (for regression tests)
  --output-dir <dir>       Output directory for EARL reports
  --fail-on-violations     Exit code 1 if violations found
  --tags <tags>            axe-core tags (comma-separated, default: wcag2aa)
  --help, -h               Show this help
`);
    return;
  }

  const options: RunChecksOptions = {};
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--url':
        options.url = args[++i];
        break;
      case '--viewport':
        const [w, h] = args[++i].split('x').map(Number);
        options.viewport = { width: w, height: h };
        break;
      case '--mode':
        options.mode = args[++i] as any;
        break;
      case '--screenreader':
        options.screenreader = args[++i] as any;
        break;
      case '--output-dir':
        options.outputDir = args[++i];
        break;
      case '--fail-on-violations':
        options.failOnViolations = true;
        break;
      case '--tags':
        options.tags = args[++i].split(',');
        break;
    }
  }

  if (!options.url) {
    console.error('Error: --url is required');
    process.exit(1);
  }

  await runChecks(options);
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}