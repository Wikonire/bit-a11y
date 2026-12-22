/**
 * @bit-a11y/a11y-quality – record-earl.ts
 * EARL 1.0 JSON-LD Writer & Validator
 * Single source of truth for all test results
 */

import { writeFileSync, readFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type {
  EARLReport,
  EARLAssertion,
  EARLTestSubject,
  EARLTestCriterion,
  EARLResult,
  EARLAgent,
  EARLOutcome,
  TestRun,
} from '../../src/types.js';
import { randomUUID } from 'crypto';
import { printError, printOkay } from './accessible-output.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const EARL_DIR = join(PROJECT_ROOT, 'earl-reports');

// ============================================
// Tool Version Detection
// ============================================

async function getToolVersions(): Promise<Record<string, string>> {
  const versions: Record<string, string> = {};

  try {
    const { execSync } = await import('child_process');
    const pkg = JSON.parse(readFileSync(join(PROJECT_ROOT, 'package.json'), 'utf-8'));

    // Direct dependencies
    for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      if (['axe-core', 'playwright', '@guidepup/playwright', '@guidepup/virtual-screen-reader', 'earl.js'].includes(name)) {
        versions[name] = version as string;
      }
    }

    // Git info
    try {
      versions.gitCommit = execSync('git rev-parse HEAD', { cwd: PROJECT_ROOT, encoding: 'utf-8' }).trim();
      versions.gitBranch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: PROJECT_ROOT, encoding: 'utf-8' }).trim();
    } catch {
      versions.gitCommit = 'unknown';
      versions.gitBranch = 'unknown';
    }

    // Browser/OS (from env or defaults)
    versions.browser = process.env.PLAYWRIGHT_BROWSER || 'chromium';
    versions.os = process.platform;
    versions.node = process.version;

  } catch {
    // Fallback
  }

  return versions;
}

// ============================================
// EARL Builders
// ============================================

function createAgent(name: string, type: 'Software' | 'Person' | 'Organization', version?: string, homepage?: string): EARLAgent {
  return {
    '@type': 'Agent',
    name,
    type,
    ...(version && { version }),
    ...(homepage && { homepage })
  };
}

function createTestSubject(url: string, title: string, snippet?: string): EARLTestSubject {
  return {
    '@type': 'TestSubject',
    title,
    url,
    ...(snippet && { snippet })
  };
}

function createTestCriterion(wcagCriterion: string, actRule?: string, description?: string): EARLTestCriterion {
  return {
    '@type': 'TestCriterion',
    title: wcagCriterion,
    description,
    wcagCriterion,
    ...(actRule && { actRule })
  };
}

function createResult(outcome: EARLOutcome, description?: string, pointer?: string, confidence?: number): EARLResult {
  return {
    '@type': 'Result',
    outcome,
    ...(description && { description }),
    ...(pointer && { pointer }),
    ...(confidence !== undefined && { confidence })
  };
}

function createAssertion(
    subject: EARLTestSubject,
    test: EARLTestCriterion,
    result: EARLResult,
    mode: EARLAssertion['mode'],
    testedBy: EARLAgent
): EARLAssertion {
  return {
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Assertion',
    assertionId: `urn:uuid:${randomUUID()}`,
    subject,
    test,
    result,
    mode,
    testedBy,
    date: new Date().toISOString()
  };
}

// ============================================
// Main Recording Functions
// ============================================

export interface RecordEARLOptions {
  run: TestRun;
  outputDir?: string;
  filename?: string;
}

export async function recordEARLReport(options: RecordEARLOptions): Promise<string> {
  const { run, outputDir = EARL_DIR, filename } = options;

  // Ensure directory exists
  mkdirSync(outputDir, { recursive: true });

  const toolVersions = await getToolVersions();

  const report: EARLReport = {
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Report',
    assertions: run.assertions,
    generatedAt: new Date().toISOString(),
    generatedBy: createAgent(
        '@bit-a11y/a11y-quality',
        'Software',
        '0.1.0',
        'https://github.com/bit-a11y/a11y-quality'
    ),
    toolVersions,
    commit: run.commit,
    branch: run.branch
  };

  const fname = filename || `earl-${run.id}.json`;
  const filepath = join(outputDir, fname);

  writeFileSync(filepath, JSON.stringify(report, null, 2), 'utf-8');

  return filepath;
}

// ============================================
// Helper: Create assertions from tool results
// ============================================

export interface ToolResult {
  tool: string;
  toolVersion: string;
  ruleId: string;
  wcagCriterion: string;
  selector: string;
  outcome: EARLOutcome;
  message?: string;
  url: string;
  snippet?: string;
  mode?: EARLAssertion['mode'];
  confidence?: number;
  screenreader?: TestRun['screenreader'];
}

export function createAssertionsFromToolResults(
    results: ToolResult[],
    run: TestRun
): EARLAssertion[] {
  const subject = createTestSubject(run.url, `Page: ${run.url}`, `Viewport: ${run.viewport?.width}x${run.viewport?.height}`);

  const testedByAgent = createAgent(
      results[0]?.tool || 'unknown',
      'Software',
      results[0]?.toolVersion
  );

  return results.map(toolResult => {
    const test = createTestCriterion(toolResult.wcagCriterion, `${toolResult.tool}:${toolResult.ruleId}`);
    const result = createResult(
        toolResult.outcome,
        toolResult.message,
        toolResult.selector,
        toolResult.confidence
    );

    const mode = toolResult.mode || (toolResult.screenreader ? 'screenreader' : 'automatic');

    return createAssertion(subject, test, result, mode, testedByAgent);
  });
}

// ============================================
// Validation
// ============================================

export function validateEARLReport(report: EARLReport): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!report['@context']?.includes('earl')) {
    errors.push('Missing or invalid @context');
  }

  if (report['@type'] !== 'Report') {
    errors.push('Invalid @type: must be "Report"');
  }

  if (!Array.isArray(report.assertions)) {
    errors.push('Assertions must be an array');
  } else {
    report.assertions.forEach((assertion, index) => {
      if (!assertion.assertionId) errors.push(`Assertion ${index}: missing assertionId`);
      if (!assertion.subject) errors.push(`Assertion ${index}: missing subject`);
      if (!assertion.test) errors.push(`Assertion ${index}: missing test`);
      if (!assertion.result) errors.push(`Assertion ${index}: missing result`);
      if (!assertion.testedBy) errors.push(`Assertion ${index}: missing testedBy`);
      if (!['automatic', 'manual', 'semiAuto', 'heuristic', 'heuristicAuto', 'heuristicManual'].includes(assertion.mode)) {
        errors.push(`Assertion ${index}: invalid mode "${assertion.mode}"`);
      }
      if (!['passed', 'failed', 'cantTell', 'inapplicable'].includes(assertion.result.outcome)) {
        errors.push(`Assertion ${index}: invalid outcome "${assertion.result.outcome}"`);
      }
    });
  }

  if (!report.generatedAt) errors.push('Missing generatedAt');
  if (!report.generatedBy) errors.push('Missing generatedBy');
  if (!report.toolVersions) errors.push('Missing toolVersions');

  return { valid: errors.length === 0, errors };
}

// ============================================
// CLI Entry Point
// ============================================


async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === 'validate') {
    const filepath = args[1];
    if (!filepath) {
      printError('Usage: tsx record-earl.ts validate <filepath>');
      process.exit(1);
    }

    const content = readFileSync(filepath, 'utf-8');
    const report = JSON.parse(content) as EARLReport;
    const validation = validateEARLReport(report);

    if (validation.valid) {
      printOkay('EARL report is valid');
      console.log(`Assertions: ${report.assertions.length}`);
      console.log(`Created: ${report.generatedAt}`);
      console.log(`Tool versions: ${Object.entries(report.toolVersions).map(([key, value]) => `${key}@${value}`).join(', ')}`);
    } else {
      printError('EARL report validation failed:');
      validation.errors.forEach(error => console.error(`  - ${error}`));
      process.exit(1);
    }
    return;
  }

  if (command === 'create-sample') {
    // Create a sample run for testing
    const sampleRun: TestRun = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      commit: 'abc123',
      branch: 'main',
      toolVersions: { 'axe-core': '4.8.0', 'playwright': '1.40.0' },
      browser: 'chromium',
      os: 'linux',
      url: 'https://example.ch',
      viewport: { width: 1280, height: 720 },
      mode: 'automatic',
      assertions: []
    };

    const results: ToolResult[] = [
      { tool: 'axe-core', toolVersion: '4.8.0', ruleId: 'color-contrast', wcagCriterion: '1.4.3', selector: 'h1', outcome: 'passed', url: 'https://example.ch' },
      { tool: 'axe-core', toolVersion: '4.8.0', ruleId: 'label', wcagCriterion: '1.3.1', selector: 'input[type="email"]', outcome: 'failed', message: 'Form element missing label', url: 'https://example.ch' },
      { tool: 'axe-core', toolVersion: '4.8.0', ruleId: 'keyboard', wcagCriterion: '2.1.1', selector: 'button.submit', outcome: 'cantTell', url: 'https://example.ch' }
    ];

    sampleRun.assertions = createAssertionsFromToolResults(results, sampleRun);

    const filepath = await recordEARLReport({ run: sampleRun, filename: 'sample-earl.json' });
    printOkay(`Sample EARL report created: ${filepath}`);
    return;
  }

  console.log(`
Usage:
  tsx scripts/cli/record-earl.ts create-sample
  tsx scripts/cli/record-earl.ts validate <filepath>
`);
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}