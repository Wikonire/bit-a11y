/**
 * Core EARL recording and aggregation logic
 */

import { randomUUID } from 'crypto';
import { writeFile, ensureDir } from '@bit-a11y/a11y-quality-shared';
import * as yaml from 'yaml';
import path from 'path';

import type {
  EARLReport,
  EARLAssertion,
  TestSubject,
  TestCriterion,
  Result,
  Agent,
  TestEnvironment,
  CoverageSummary,
  RecordingInput,
  SuppressionEntry,
  TestMode,
  AgentType,
  EARLOutcome,
} from '../types.js';
import {
  SOURCE_TO_MODE,
  SOURCE_TO_AGENT,
} from '../types.js';

/**
 * Create an EARL report from raw results
 */
export async function createEARLReport(options: {
  input: RecordingInput;
  outputPath?: string;
  projectRoot?: string;
}): Promise<{ report: EARLReport; filepath: string }> {
  const { input, outputPath, projectRoot = process.cwd() } = options;
  const { source, rawResults, context } = input;

  const assertions = convertToEARLAssertions(rawResults, source, context);
  const report = buildEARLReport(assertions, context);

  // Apply suppressions
  if (input.suppressions?.length) {
    applySuppressions(report, input.suppressions);
  }

  // Generate output path
  const filepath = outputPath ?? generateEARLPath(projectRoot);

  // Ensure directory exists
  await ensureDir(path.dirname(filepath));

  // Write report
  await writeFile(filepath, JSON.stringify(report, null, 2));

  return { report, filepath };
}

/**
 * Convert tool-specific raw results to EARL assertions
 */
function convertToEARLAssertions(
  rawResults: any,
  source: RecordingInput['source'],
  context: RecordingInput['context']
): EARLAssertion[] {
  const mode = SOURCE_TO_MODE[source];
  const agentInfo = SOURCE_TO_AGENT[source];
  const assertions: EARLAssertion[] = [];

  // Handle different source formats
  switch (source) {
    case 'axe':
      return convertAxeResults(rawResults, context, mode, agentInfo);
    case 'playwright':
      return convertPlaywrightResults(rawResults, context, mode, agentInfo);
    case 'vsr':
    case 'nvda':
    case 'voiceover':
    case 'orca':
      return convertSRResults(rawResults, context, mode, agentInfo, source);
    case 'manual':
      return convertManualResults(rawResults, context, agentInfo);
    case 'merged':
      return convertMergedResults(rawResults, context);
    default:
      return [];
  }
}

/**
 * Convert axe-core results to EARL
 */
function convertAxeResults(
  rawResults: any,
  context: RecordingInput['context'],
  mode: TestMode,
  agentInfo: { name: string; type: AgentType }
): EARLAssertion[] {
  const assertions: EARLAssertion[] = [];

  if (!rawResults?.violations) return assertions;

  // Helper to extract WCAG criterion from axe tags
  function extractWCAGCriterion(tags: string[]): string {
    const wcagTags = tags?.filter((t: string) => t.startsWith('wcag')) ?? [];
    // Find specific criterion tags (e.g., wcag143, wcag211, wcag131)
    const criterionTag = wcagTags.find(t => /^wcag\d{3}$/.test(t));
    if (criterionTag) {
      const num = criterionTag.replace('wcag', '');
      // Convert 143 -> 1.4.3, 211 -> 2.1.1, 131 -> 1.3.1, etc.
      if (num.length === 3) {
        return `${num[0]}.${num[1]}.${num[2]}`;
      }
    }
    return 'unknown';
  }

  for (const violation of rawResults.violations) {
    const wcagCriterion = extractWCAGCriterion(violation.tags);

    for (const node of violation.nodes) {
      const assertion = createAssertion({
        subject: { title: violation.help, url: context.url, snippet: node.target?.join(', ') ?? 'unknown' },
        test: { title: violation.id, description: violation.help, wcagCriterion, actRule: violation.id },
        result: {
          outcome: 'failed',
          description: violation.help,
          pointer: node.target?.join(', ') ?? 'unknown',
          confidence: 0.9,
        },
        mode,
        testedBy: { name: agentInfo.name, type: agentInfo.type, version: context.toolVersions['axe'] },
        date: new Date().toISOString(),
      });
      assertions.push(assertion);
    }
  }

  // Also add passes if available
  if (rawResults?.passes) {
    for (const pass of rawResults.passes) {
      const wcagCriterion = extractWCAGCriterion(pass.tags);

      for (const node of pass.nodes) {
        const assertion = createAssertion({
          subject: { title: pass.id, url: context.url, snippet: node.target?.join(', ') ?? 'unknown' },
          test: { title: pass.id, description: pass.help, wcagCriterion, actRule: pass.id },
          result: {
            outcome: 'passed',
            description: pass.help,
            pointer: node.target?.join(', ') ?? 'unknown',
            confidence: 0.9,
          },
          mode,
          testedBy: { name: agentInfo.name, type: agentInfo.type, version: context.toolVersions['axe'] },
          date: new Date().toISOString(),
        });
        assertions.push(assertion);
      }
    }
  }

  return assertions;
}

/**
 * Convert Playwright results to EARL
 */
function convertPlaywrightResults(
  rawResults: any,
  context: RecordingInput['context'],
  mode: TestMode,
  agentInfo: { name: string; type: AgentType }
): EARLAssertion[] {
  const assertions: EARLAssertion[] = [];

  // Expected format: array of test results
  const tests = Array.isArray(rawResults) ? rawResults : rawResults?.tests ?? [];

  for (const test of tests) {
    const outcome = test.passed ? 'passed' : 'failed';
    const wcagCriterion = test.wcagCriterion ?? 'unknown';

    const assertion = createAssertion({
      subject: { title: test.title, url: context.url, snippet: test.selector },
      test: { title: test.title, description: test.description, wcagCriterion },
      result: {
        outcome,
        description: test.message ?? (outcome === 'passed' ? 'Test passed' : 'Test failed'),
        pointer: test.selector,
        confidence: 0.85,
      },
      mode,
      testedBy: { name: agentInfo.name, type: agentInfo.type, version: context.toolVersions['playwright'] },
      date: new Date().toISOString(),
    });
    assertions.push(assertion);
  }

  return assertions;
}

/**
 * Convert Screen Reader results to EARL
 */
function convertSRResults(
  rawResults: any,
  context: RecordingInput['context'],
  mode: TestMode,
  agentInfo: { name: string; type: AgentType },
  source: string
): EARLAssertion[] {
  const assertions: EARLAssertion[] = [];

  // Expected format: array of SRTestResult
  const results = Array.isArray(rawResults) ? rawResults : rawResults?.results ?? [];

  for (const result of results) {
    const outcome = result.passed ? 'passed' : 'failed';
    const wcagCriterion = result.wcagCriterion ?? 'unknown';

    const assertion = createAssertion({
      subject: { title: `SR Announcement: ${result.selector}`, url: context.url, snippet: result.selector },
      test: { title: `SR Announcement (${source})`, description: `Screenreader announces ${result.selector} correctly`, wcagCriterion },
      result: {
        outcome,
        description: outcome === 'passed'
          ? `Screenreader announced: ${result.spokenPhraseLog?.map((p: any) => p.phrase).join(', ') ?? 'N/A'}`
          : `Screenreader announcement mismatch: expected ${result.expectedAnnouncement}, got ${result.spokenPhraseLog?.map((p: any) => p.phrase).join(', ') ?? 'N/A'}`,
        pointer: result.selector,
        confidence: 0.9,
      },
      mode,
      testedBy: { name: agentInfo.name, type: agentInfo.type, version: context.toolVersions[source] ?? result.version },
      date: new Date().toISOString(),
    });
    assertions.push(assertion);
  }

  return assertions;
}

/**
 * Convert Manual test results to EARL
 */
function convertManualResults(
  rawResults: any,
  context: RecordingInput['context'],
  agentInfo: { name: string; type: AgentType }
): EARLAssertion[] {
  const assertions: EARLAssertion[] = [];

  // Expected format: array of manual test results with tester info
  const results = Array.isArray(rawResults) ? rawResults : rawResults?.results ?? [];

  for (const result of results) {
    const outcome = result.passed ? 'passed' : result.partial ? 'cantTell' : 'failed';
    const wcagCriterion = result.wcagCriterion ?? 'unknown';

    const assertion = createAssertion({
      subject: { title: result.title, url: context.url, snippet: result.selector },
      test: { title: result.title, description: result.description, wcagCriterion },
      result: {
        outcome,
        description: result.notes ?? (outcome === 'passed' ? 'Manual test passed' : 'Manual test failed'),
        pointer: result.selector,
        confidence: result.confidence ?? 0.95,
      },
      mode: 'manual',
      testedBy: {
        name: result.testerName ?? agentInfo.name,
        type: 'Person',
        description: result.testerDescription ?? 'Paid expert tester',
      },
      date: new Date().toISOString(),
    });
    assertions.push(assertion);
  }

  return assertions;
}

/**
 * Convert Merged results (already in EARL format)
 */
function convertMergedResults(
  rawResults: any,
  context: RecordingInput['context']
): EARLAssertion[] {
  // If already EARL assertions, return as-is
  if (Array.isArray(rawResults) && rawResults[0]?.['@type'] === 'Assertion') {
    return rawResults;
  }
  return [];
}

/**
 * Create an EARL assertion with unique ID
 */
function createAssertion(params: {
  subject: TestSubject;
  test: TestCriterion;
  result: Result;
  mode: TestMode;
  testedBy: Agent;
  date: string;
}): EARLAssertion {
  return {
    '@type': 'Assertion',
    assertionId: `urn:uuid:${randomUUID()}`,
    subject: { '@type': 'TestSubject', ...params.subject },
    test: { '@type': 'TestCriterion', ...params.test },
    result: { '@type': 'Result', ...params.result },
    mode: params.mode,
    testedBy: { '@type': 'Agent', ...params.testedBy },
    date: params.date,
  };
}

/**
 * Build complete EARL report
 */
function buildEARLReport(
  assertions: EARLAssertion[],
  context: RecordingInput['context']
): EARLReport {
  const coverageSummary = computeCoverageSummary(assertions, context.wcagBaseline);

  return {
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Report',
    assertions,
    generatedAt: new Date().toISOString(),
    generatedBy: {
      '@type': 'Agent',
      name: '@bit-a11y/recording-a11y-results',
      type: 'Software',
      version: '0.1.0',
    },
    toolVersions: context.toolVersions,
    commit: context.commit,
    branch: context.branch,
    url: context.url,
    environment: context.environment,
    coverageSummary,
  };
}

/**
 * Compute coverage summary from assertions
 */
function computeCoverageSummary(
  assertions: EARLAssertion[],
  wcagBaseline: string[]
): CoverageSummary {
  const byCriterion: CoverageSummary['byCriterion'] = {};

  // Initialize all baseline criteria
  for (const criterion of wcagBaseline) {
    byCriterion[criterion] = { automatic: 0, manual: 0, screenreader: 0 };
  }

  // Count by mode and criterion
  for (const assertion of assertions) {
    const criterion = assertion.test.wcagCriterion ?? 'unknown';
    if (!byCriterion[criterion]) {
      byCriterion[criterion] = { automatic: 0, manual: 0, screenreader: 0 };
    }

    switch (assertion.mode) {
      case 'automatic':
        byCriterion[criterion].automatic++;
        break;
      case 'manual':
        byCriterion[criterion].manual++;
        break;
      case 'screenreader':
        byCriterion[criterion].screenreader++;
        break;
    }
  }

  const total = assertions.length;
  const automatic = assertions.filter(a => a.mode === 'automatic').length;
  const manual = assertions.filter(a => a.mode === 'manual').length;
  const screenreader = assertions.filter(a => a.mode === 'screenreader').length;
  const untested = wcagBaseline.filter(c => !byCriterion[c] || (byCriterion[c].automatic === 0 && byCriterion[c].manual === 0 && byCriterion[c].screenreader === 0)).length;

  return {
    total,
    automatic,
    manual,
    screenreader,
    untested,
    byCriterion,
  };
}

/**
 * Apply suppressions to EARL report
 */
function applySuppressions(report: EARLReport, suppressions: SuppressionEntry[]): void {
  const activeSuppressions = suppressions.filter(s => s.status === 'active');

  for (const assertion of report.assertions) {
    for (const suppression of activeSuppressions) {
      const matches = (
        (assertion.test.actRule === suppression.ruleId || assertion.test.wcagCriterion === suppression.ruleId) &&
        assertion.result.pointer?.includes(suppression.selector)
      );

      if (matches) {
        // Mark as suppressed by changing outcome to 'cantTell' with description
        assertion.result.outcome = 'cantTell';
        assertion.result.description = `[SUPPRESSED] ${suppression.justification} (${suppression.id})`;
        break;
      }
    }
  }
}

/**
 * Generate EARL file path
 */
function generateEARLPath(projectRoot: string): string {
  const outputDir = path.join(projectRoot, 'earl-reports');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const uuid = randomUUID().slice(0, 8);
  return path.join(outputDir, `earl-${timestamp}-${uuid}.json`);
}

/**
 * Merge multiple EARL reports
 */
export async function mergeEARLReports(
  reportPaths: string[],
  options: { deduplicate?: boolean; strategy?: 'newest' | 'strict' | 'manual'; outputPath?: string } = {}
): Promise<{ report: EARLReport; filepath: string }> {
  const { deduplicate = true, strategy = 'newest', outputPath } = options;

  const reports: EARLReport[] = [];

  // Load all reports
  for (const reportPath of reportPaths) {
    const fs = await import('fs/promises');
    const content = await fs.readFile(reportPath, 'utf-8');
    reports.push(JSON.parse(content) as EARLReport);
  }

  // Merge assertions
  let allAssertions: EARLAssertion[] = [];

  for (const report of reports) {
    allAssertions = allAssertions.concat(report.assertions);
  }

  // Deduplicate if requested
  if (deduplicate) {
    allAssertions = deduplicateAssertions(allAssertions, strategy);
  }

  // Build merged report
  const baseReport = reports[0];
  if (!baseReport) {
    throw new Error('No base report to merge');
  }
  const mergedReport: EARLReport = {
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Report',
    assertions: allAssertions,
    generatedAt: new Date().toISOString(),
    generatedBy: {
      '@type': 'Agent',
      name: '@bit-a11y/recording-a11y-results',
      type: 'Software',
      version: '0.1.0',
    },
    toolVersions: baseReport.toolVersions ?? {},
    commit: baseReport.commit ?? 'unknown',
    branch: baseReport.branch ?? 'unknown',
    url: baseReport.url,
    environment: baseReport.environment,
    coverageSummary: computeCoverageSummary(allAssertions, baseReport.coverageSummary?.byCriterion ? Object.keys(baseReport.coverageSummary.byCriterion) : []),
  };

  // Determine output path
  const projectRoot = process.cwd();
  const filepath = outputPath ?? generateEARLPath(projectRoot);

  // Ensure directory exists
  await ensureDir(path.dirname(filepath));

  // Write merged report
  await writeFile(filepath, JSON.stringify(mergedReport, null, 2));

  return { report: mergedReport, filepath };
}

/**
 * Deduplicate assertions by key (criterion + selector + tool)
 */
function deduplicateAssertions(
  assertions: EARLAssertion[],
  strategy: 'newest' | 'strict' | 'manual'
): EARLAssertion[] {
  const seen = new Map<string, EARLAssertion>();

  for (const assertion of assertions) {
    const key = getAssertionKey(assertion);
    const existing = seen.get(key);

    if (!existing) {
      seen.set(key, assertion);
      continue;
    }

    switch (strategy) {
      case 'newest':
        // Keep the newest by date
        if (assertion.date > existing.date) {
          seen.set(key, assertion);
        }
        break;
      case 'strict':
        // Keep only if identical outcome
        if (assertion.result.outcome === existing.result.outcome) {
          // Keep existing
        } else {
          // Conflict - mark as cantTell
          existing.result.outcome = 'cantTell';
          existing.result.description = `Conflict: ${existing.result.outcome} vs ${assertion.result.outcome}`;
        }
        break;
      case 'manual':
        // Keep both with suffix
        const newKey = `${key}-${randomUUID().slice(0, 4)}`;
        const cloned = { ...assertion, assertionId: `urn:uuid:${randomUUID()}` };
        seen.set(newKey, cloned);
        break;
    }
  }

  return Array.from(seen.values());
}

/**
 * Get unique key for an assertion
 */
function getAssertionKey(assertion: EARLAssertion): string {
  const criterion = assertion.test.wcagCriterion ?? assertion.test.actRule ?? 'unknown';
  const selector = assertion.result.pointer ?? 'document';
  const tool = assertion.testedBy.name;
  return `${tool}|${criterion}|${selector}`;
}

/**
 * Load and validate EARL report
 */
export async function loadEARLReport(filepath: string): Promise<EARLReport> {
  const fs = await import('fs/promises');
  const content = await fs.readFile(filepath, 'utf-8');
  const report = JSON.parse(content) as EARLReport;

  // Basic validation
  if (report['@type'] !== 'Report') {
    throw new Error('Invalid EARL report: missing @type Report');
  }
  if (!Array.isArray(report.assertions)) {
    throw new Error('Invalid EARL report: missing assertions array');
  }

  return report;
}

/**
 * List EARL reports in directory
 */
export async function listEARLReports(dir: string = 'earl-reports'): Promise<string[]> {
  const fs = await import('fs/promises');
  const path = await import('path');

  try {
    const files = await fs.readdir(dir);
    return files
      .filter(f => f.endsWith('.json') && f.startsWith('earl-'))
      .map(f => path.join(dir, f))
      .sort()
      .reverse(); // Newest first
  } catch {
    return [];
  }
}

/**
 * Generate coverage matrix from EARL reports
 */
export async function generateCoverageMatrix(options: {
  earlReports: string[];
  wcagBaseline: string[];
  outputPath?: string;
  projectRoot?: string;
}): Promise<{ matrix: any; filepath: string }> {
  const { earlReports, wcagBaseline, outputPath, projectRoot = process.cwd() } = options;

  let allAssertions: EARLAssertion[] = [];

  for (const reportPath of earlReports) {
    const report = await loadEARLReport(reportPath);
    allAssertions = allAssertions.concat(report.assertions);
  }

  const coverageSummary = computeCoverageSummary(allAssertions, wcagBaseline);

  // Build detailed matrix
  const matrix = wcagBaseline.map(criterion => {
    const data = coverageSummary.byCriterion[criterion] ?? { automatic: 0, manual: 0, screenreader: 0 };
    const hasAuto = data.automatic > 0;
    const hasManual = data.manual > 0;
    const hasSR = data.screenreader > 0;

    let coverageType: 'automatic' | 'manual' | 'screenreader' | 'mixed' | 'untested';
    if (hasAuto && hasManual && hasSR) coverageType = 'mixed';
    else if (hasAuto && hasManual) coverageType = 'mixed';
    else if (hasAuto && hasSR) coverageType = 'mixed';
    else if (hasManual && hasSR) coverageType = 'mixed';
    else if (hasAuto) coverageType = 'automatic';
    else if (hasManual) coverageType = 'manual';
    else if (hasSR) coverageType = 'screenreader';
    else coverageType = 'untested';

    return {
      criterion,
      coverageType,
      automatic: data.automatic,
      manual: data.manual,
      screenreader: data.screenreader,
    };
  });

  const result = {
    generatedAt: new Date().toISOString(),
    wcagBaseline,
    totalAssertions: allAssertions.length,
    summary: coverageSummary,
    matrix,
  };

  const filepath = outputPath ?? path.join(projectRoot, 'coverage-reports', `coverage-matrix-${Date.now()}.json`);
  await ensureDir(path.dirname(filepath));
  await writeFile(filepath, JSON.stringify(result, null, 2));

  return { matrix: result, filepath };
}