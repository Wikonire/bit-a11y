/**
 * Core EARL recording and aggregation logic
 */

import { randomUUID } from 'crypto';
import { writeFileAsync, ensureDirAsync, resolveSafePath, logWriteAccess } from '@bit-a11y/a11y-quality-shared';
import path from 'path';

import type {
  EARLReport,
  EARLAssertion,
  TestSubject,
  TestCriterion,
  Result,
  Agent,
  CoverageSummary,
  RecordingInput,
  TestMode,
  AgentType,
  SuppressionEntry,
  SuppressionReportEntry,
  SuppressionEvaluationState,
  CoverageMatrix,
} from '../types.js';
import {
  SOURCE_TO_MODE,
  SOURCE_TO_AGENT,
  isAxeResult,
  isPlaywrightResults,
  isSRResults,
  isManualResults,
  isEARLAssertions,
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

  // Apply suppressions and restore expired ones
  processSuppressions(report, input.suppressions ?? []);

  // Generate output path and enforce workspace path boundary
  const requestedPath = outputPath ?? generateEARLPath(projectRoot);
  const filepath = await resolveSafePath(requestedPath, { root: projectRoot, mustExist: false });

  // Ensure directory exists
  await ensureDirAsync(path.dirname(filepath));

  // Write report
  await writeFileAsync(filepath, JSON.stringify(report, null, 2));
  logWriteAccess('recording-a11y-results:create_earl_report', filepath);

  return { report, filepath };
}

/**
 * Convert tool-specific raw results to EARL assertions
 */
function convertToEARLAssertions(
  rawResults: unknown,
  source: RecordingInput['source'],
  context: RecordingInput['context']
): EARLAssertion[] {
  const mode = SOURCE_TO_MODE[source];
  const agentInfo = SOURCE_TO_AGENT[source];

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
  rawResults: unknown,
  context: RecordingInput['context'],
  mode: TestMode,
  agentInfo: { name: string; type: AgentType }
): EARLAssertion[] {
  if (!isAxeResult(rawResults)) return [];
  const assertions: EARLAssertion[] = [];
  const axeResults = rawResults; // narrowed to AxeResult

  if (!axeResults?.violations) return assertions;

  // Helper to extract WCAG criterion from axe tags
  function extractWCAGCriterion(tags: string[]): string {
    const wcagTags = tags?.filter((tag: string) => tag.startsWith('wcag')) ?? [];
    // Find specific criterion tags (e.g., wcag143, wcag211, wcag131)
    const criterionTag = wcagTags.find(tag => /^wcag\d{3}$/.test(tag));
    if (criterionTag) {
      const num = criterionTag.replace('wcag', '');
      // Convert 143 -> 1.4.3, 211 -> 2.1.1, 131 -> 1.3.1, etc.
      if (num.length === 3) {
        return `${num[0]}.${num[1]}.${num[2]}`;
      }
    }
    return 'unknown';
  }

  for (const violation of axeResults.violations) {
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
  if (axeResults?.passes) {
    for (const pass of axeResults.passes) {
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
  rawResults: unknown,
  context: RecordingInput['context'],
  mode: TestMode,
  agentInfo: { name: string; type: AgentType }
): EARLAssertion[] {
  if (!isPlaywrightResults(rawResults)) return [];
  const assertions: EARLAssertion[] = [];
  const tests = rawResults; // narrowed to PlaywrightTestResult[]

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
  rawResults: unknown,
  context: RecordingInput['context'],
  mode: TestMode,
  agentInfo: { name: string; type: AgentType },
  source: string
): EARLAssertion[] {
  if (!isSRResults(rawResults)) return [];
  const assertions: EARLAssertion[] = [];
  const results = rawResults; // narrowed to SRTestResult[]

  for (const result of results) {
    const outcome = result.passed ? 'passed' : 'failed';
    const wcagCriterion = result.wcagCriterion ?? 'unknown';

    const assertion = createAssertion({
      subject: { title: `SR Announcement: ${result.selector}`, url: context.url, snippet: result.selector },
      test: { title: `SR Announcement (${source})`, description: `Screenreader announces ${result.selector} correctly`, wcagCriterion },
      result: {
        outcome,
        description: outcome === 'passed'
          ? `Screenreader announced: ${result.spokenPhraseLog?.map((entry: { phrase: string }) => entry.phrase).join(', ') ?? 'N/A'}`
          : `Screenreader announcement mismatch: expected ${result.expectedAnnouncement}, got ${result.spokenPhraseLog?.map((entry: { phrase: string }) => entry.phrase).join(', ') ?? 'N/A'}`,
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
  rawResults: unknown,
  context: RecordingInput['context'],
  agentInfo: { name: string; type: AgentType }
): EARLAssertion[] {
  if (!isManualResults(rawResults)) return [];
  const assertions: EARLAssertion[] = [];
  const results = rawResults; // narrowed to ManualTestResult[]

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
  rawResults: unknown,
  _context: RecordingInput['context']
): EARLAssertion[] {
  if (!isEARLAssertions(rawResults)) return [];
  return rawResults; // narrowed to EARLAssertion[]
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
  const automatic = assertions.filter(assertion => assertion.mode === 'automatic').length;
  const manual = assertions.filter(assertion => assertion.mode === 'manual').length;
  const screenreader = assertions.filter(assertion => assertion.mode === 'screenreader').length;
  const untested = wcagBaseline.filter(criterion => !byCriterion[criterion] || (byCriterion[criterion].automatic === 0 && byCriterion[criterion].manual === 0 && byCriterion[criterion].screenreader === 0)).length;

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
 * Evaluate suppression entries and apply/restore them on an EARL report.
 * States are applied, expired, or invalid (never CheckState).
 */
export function processSuppressions(report: EARLReport, suppressions: SuppressionEntry[]): void {
  const now = Date.now();
  const entries = new Map<string, SuppressionReportEntry>();
  const evaluations = new Map<string, { state: SuppressionEvaluationState; reason?: string }>();

  function entryFor(id: string): SuppressionReportEntry {
    let entry = entries.get(id);
    if (!entry) {
      entry = { id, state: 'invalid', assertionIds: [] };
      entries.set(id, entry);
    }
    return entry;
  }

  function addAssertionId(entry: SuppressionReportEntry, assertionId: string): void {
    if (!entry.assertionIds.includes(assertionId)) {
      entry.assertionIds.push(assertionId);
    }
  }

  for (const suppression of suppressions) {
    let state: SuppressionEvaluationState;
    let reason: string | undefined;
    if (!suppression.expiresAt) {
      state = 'invalid';
      reason = 'Missing expiresAt';
    } else {
      const expiresAt = Date.parse(suppression.expiresAt);
      if (!Number.isFinite(expiresAt)) {
        state = 'invalid';
        reason = 'Invalid expiresAt';
      } else if (suppression.status === 'revoked') {
        state = 'invalid';
        reason = 'Suppression is revoked';
      } else if (suppression.status === 'expired' || expiresAt <= now) {
        state = 'expired';
        reason = `Suppression expired at ${suppression.expiresAt}`;
      } else {
        state = 'applied';
      }
    }
    evaluations.set(suppression.id, { state, reason });
    const entry = entryFor(suppression.id);
    entry.state = state;
    entry.reason = reason;
  }

  // Report existing suppressed assertions whose original outcome is unknown.
  for (const assertion of report.assertions) {
    const result = assertion.result;
    const markedSuppressed = result.description?.startsWith('[SUPPRESSED]') === true;
    if (markedSuppressed && !result.suppression) {
      const unknownId = `unknown:${assertion.assertionId}`;
      const entry = entryFor(unknownId);
      entry.state = 'invalid';
      entry.reason = 'Original outcome unknown; cannot restore';
      entry.originalOutcomeUnknown = true;
      addAssertionId(entry, assertion.assertionId);
    }
  }

  // Restore expired/invalid suppressions that stored an original outcome.
  for (const assertion of report.assertions) {
    const result = assertion.result;
    const meta = result.suppression;
    if (!meta) continue;
    const expiry = Date.parse(meta.expiresAt);
    const evaluation = evaluations.get(meta.id);
    const expiredByDate = !Number.isFinite(expiry) || expiry <= now;
    const invalidOrExpired = evaluation ? evaluation.state !== 'applied' : expiredByDate;
    if (invalidOrExpired) {
      result.outcome = meta.originalOutcome;
      if (meta.originalDescription !== undefined) {
        result.description = meta.originalDescription;
      } else {
        delete result.description;
      }
      delete result.suppression;
      const entry = entryFor(meta.id);
      entry.state = evaluation?.state ?? 'expired';
      entry.reason = evaluation?.reason ?? `Suppression expired at ${meta.expiresAt}`;
      entry.restoredOutcome = meta.originalOutcome;
      addAssertionId(entry, assertion.assertionId);
    } else {
      const entry = entryFor(meta.id);
      entry.state = 'applied';
      addAssertionId(entry, assertion.assertionId);
    }
  }

  // Apply valid suppressions to matching assertions.
  for (const assertion of report.assertions) {
    const result = assertion.result;
    if (result.suppression || result.description?.startsWith('[SUPPRESSED]')) continue;
    for (const suppression of suppressions) {
      const evaluation = evaluations.get(suppression.id);
      if (!evaluation || evaluation.state !== 'applied') continue;
      const matches = (
        (assertion.test.actRule === suppression.ruleId || assertion.test.wcagCriterion === suppression.ruleId) &&
        result.pointer?.includes(suppression.selector)
      );
      if (!matches) continue;
      result.suppression = {
        id: suppression.id,
        originalOutcome: result.outcome,
        originalDescription: result.description,
        expiresAt: suppression.expiresAt as string,
      };
      result.outcome = 'cantTell';
      result.description = `[SUPPRESSED] ${suppression.justification} (${suppression.id})`;
      const entry = entryFor(suppression.id);
      entry.state = 'applied';
      addAssertionId(entry, assertion.assertionId);
      break;
    }
  }

  report.suppressionReport = Array.from(entries.values());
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
    const safeReportPath = await resolveSafePath(reportPath);
    const fs = await import('fs/promises');
    const content = await fs.readFile(safeReportPath, 'utf-8');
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
  const filepath = await resolveSafePath(outputPath ?? generateEARLPath(projectRoot), { mustExist: false });

  // Ensure directory exists
  await ensureDirAsync(path.dirname(filepath));

  // Write merged report
  await writeFileAsync(filepath, JSON.stringify(mergedReport, null, 2));
  logWriteAccess('recording-a11y-results:merge_earl_reports', filepath);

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
      case 'manual': {
        // Keep both with suffix
        const newKey = `${key}-${randomUUID().slice(0, 4)}`;
        const cloned = { ...assertion, assertionId: `urn:uuid:${randomUUID()}` };
        seen.set(newKey, cloned);
        break;
      }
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
  const safePath = await resolveSafePath(filepath);
  const fs = await import('fs/promises');
  const content = await fs.readFile(safePath, 'utf-8');
  const parsed = JSON.parse(content) as unknown;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Invalid EARL report: expected JSON object');
  }
  const rawReport = parsed as Record<string, unknown>;

  // Basic validation - accept both 'Report' and 'earl:Report'
  const reportType = rawReport['@type'];
  if (reportType !== 'Report' && reportType !== 'earl:Report') {
    throw new Error('Invalid EARL report: missing @type Report');
  }

  // Handle both 'assertions' and 'earl:assertions' (EARL 1.0 JSON-LD uses prefixed properties)
  const rawAssertions = rawReport['assertions'] ?? rawReport['earl:assertions'] ?? rawReport['@graph'];
  if (!Array.isArray(rawAssertions)) {
    throw new Error('Invalid EARL report: missing assertions array');
  }

  // Normalize assertions: convert EARL 1.0 prefixed properties to internal format
  const assertions = rawAssertions.map((assertion: Record<string, unknown>) => {
    const test = assertion['earl:test'] ?? assertion['test'];
    const result = assertion['earl:result'] ?? assertion['result'];
    const mode = assertion['earl:mode'] ?? assertion['mode'];
    const subject = assertion['earl:subject'] ?? assertion['subject'];
    const assertionId = assertion['@id'] ?? assertion['assertionId'];

    return {
      '@type': assertion['@type'] ?? 'Assertion',
      assertionId,
      subject,
      test,
      result,
      mode,
      date: assertion['dc:date'] ?? assertion['date'],
      testedBy: assertion['earl:testedBy'] ?? assertion['testedBy'],
    };
  });

  // Return normalized report with standard property names
  return {
    ...rawReport,
    '@type': 'Report',
    assertions,
  } as EARLReport;
}

/**
 * List EARL reports in directory
 */
export async function listEARLReports(dir: string = 'earl-reports'): Promise<string[]> {
  const fs = await import('fs/promises');
  const safeDir = await resolveSafePath(dir, { mustExist: false });

  try {
    const files = await fs.readdir(safeDir);
    return files
      .filter(file => file.endsWith('.json') && file.startsWith('earl-'))
      .map(file => path.join(safeDir, file))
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
}): Promise<{ matrix: CoverageMatrix; filepath: string }> {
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
    // List all applicable test types. No ranking, no mixed rollup.
    const testTypes: Array<'automatic' | 'manual' | 'screenreader' | 'untested'> = [];
    if (data.automatic > 0) testTypes.push('automatic');
    if (data.manual > 0) testTypes.push('manual');
    if (data.screenreader > 0) testTypes.push('screenreader');
    if (testTypes.length === 0) testTypes.push('untested');

    return {
      criterion,
      testTypes,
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

  const filepath = await resolveSafePath(outputPath ?? path.join(projectRoot, 'coverage-reports', `coverage-matrix-${Date.now()}.json`), { root: projectRoot, mustExist: false });
  await ensureDirAsync(path.dirname(filepath));
  await writeFileAsync(filepath, JSON.stringify(result, null, 2));
  logWriteAccess('recording-a11y-results:generate_coverage_matrix', filepath);

  return { matrix: result, filepath };
}