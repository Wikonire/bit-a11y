/**
 * EARL 1.0 Builders
 * Helper functions to create valid EARL assertions and reports
 */

import type {
  EARLAssertion,
  EARLReport,
  EARLOutcome,
  TestCoverageType,
  TestRun,
} from './types.js';
import { randomUUID } from 'crypto';

/**
 * Tool result from axe-core, Playwright, or other testing tools
 */
export interface ToolResult {
  tool: string;
  toolVersion: string;
  ruleId: string;
  wcagCriterion: string;
  outcome: EARLOutcome;
  message: string;
  selector: string;
  confidence?: number;
  mode?: EARLAssertion['mode'];
  screenreader?: boolean;
}

/**
 * Creates an EARL Agent (tool or person)
 * Note: 'Organization' type not used to maintain compatibility with all skills
 */
export function createAgent(
  name: string,
  type: 'Software' | 'Person',
  version?: string,
  homepage?: string
) {
  return {
    '@type': 'Agent' as const,
    name,
    type: type as 'Software' | 'Person' | 'Organization',
    ...(version && { version }),
    ...(homepage && { homepage }),
  };
}

/**
 * Creates an EARL Test Subject (the page/element being tested)
 * url is required for compatibility with recording-a11y-results
 */
export function createTestSubject(
  url: string,
  title: string,
  snippet?: string
) {
  return {
    '@type': 'TestSubject' as const,
    title,
    url,
    ...(snippet && { snippet }),
  };
}

/**
 * Creates an EARL Test Criterion (WCAG criterion or ACT rule)
 */
export function createTestCriterion(
  wcagCriterion: string,
  actRule?: string,
  description?: string
) {
  return {
    '@type': 'TestCriterion' as const,
    title: wcagCriterion,
    description,
    wcagCriterion,
    ...(actRule && { actRule }),
  };
}

/**
 * Creates an EARL Result
 */
export function createResult(
  outcome: EARLOutcome,
  description?: string,
  pointer?: string,
  confidence?: number
) {
  return {
    '@type': 'Result' as const,
    outcome,
    ...(description && { description }),
    ...(pointer && { pointer }),
    ...(confidence !== undefined && { confidence }),
  };
}

/**
 * Creates an EARL Assertion
 */
export function createAssertion(
  subject: ReturnType<typeof createTestSubject>,
  test: ReturnType<typeof createTestCriterion>,
  result: ReturnType<typeof createResult>,
  mode: 'automatic' | 'manual' | 'screenreader' | 'semiAuto' | 'heuristic' | 'heuristicAuto' | 'heuristicManual',
  testedBy: ReturnType<typeof createAgent>
) {
  return {
    '@context': 'http://www.w3.org/ns/earl#' as const,
    '@type': 'Assertion' as const,
    assertionId: `urn:uuid:${randomUUID()}`,
    subject,
    test,
    result,
    mode,
    testedBy,
    date: new Date().toISOString(),
  };
}

/**
 * Converts tool results to EARL assertions
 */
export function createAssertionsFromToolResults(
  results: ToolResult[],
  run: TestRun
) {
  const subject = createTestSubject(
    run.url,
    `Page: ${run.url}`,
    `Viewport: ${run.viewport?.width}x${run.viewport?.height}`
  );

  const testedByAgent = createAgent(
    results[0]?.tool || 'unknown',
    'Software',
    results[0]?.toolVersion
  );

  return results.map((toolResult) => {
    const test = createTestCriterion(toolResult.wcagCriterion, `${toolResult.tool}:${toolResult.ruleId}`);
    const result = createResult(toolResult.outcome, toolResult.message, toolResult.selector, toolResult.confidence);
    const mode = (toolResult.mode === 'semiauto' ? 'semiAuto' : toolResult.mode) || (toolResult.screenreader ? 'screenreader' : 'automatic');

    return createAssertion(subject, test, result, mode, testedByAgent);
  });
}

/**
 * Creates a complete EARL Report
 */
export function createEARLReport(
  run: TestRun,
  toolVersions: Record<string, string>
) {
  return {
    '@context': 'http://www.w3.org/ns/earl#' as const,
    '@type': 'Report' as const,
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
    branch: run.branch,
  };
}

/**
 * Validates an EARL report
 */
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
    report.assertions.forEach((assertion: EARLAssertion, index: number) => {
      if (!assertion.assertionId) errors.push(`Assertion ${index}: missing assertionId`);
      if (!assertion.subject) errors.push(`Assertion ${index}: missing subject`);
      if (!assertion.test) errors.push(`Assertion ${index}: missing test`);
      if (!assertion.result) errors.push(`Assertion ${index}: missing result`);
      if (!assertion.testedBy) errors.push(`Assertion ${index}: missing testedBy`);
      const validModes = [
        'automatic',
        'manual',
        'screenreader',
        'semiAuto',
        'heuristic',
        'heuristicAuto',
        'heuristicManual',
      ];
      if (!validModes.includes(assertion.mode)) {
        errors.push(`Assertion ${index}: invalid mode "${assertion.mode}"`);
      }
      if (!['passed', 'failed', 'cantTell', 'inapplicable'].includes(assertion.result.outcome)) {
        errors.push(`Assertion ${index}: invalid outcome "${assertion.result.outcome}"`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Merges multiple EARL reports into one
 */
export function mergeEARLReports(reports: EARLReport[]) {
  const allAssertions = reports.flatMap((earlReport) => earlReport.assertions);
  const mergedToolVersions: Record<string, string> = {};
  reports.forEach((earlReport) => {
    Object.assign(mergedToolVersions, earlReport.toolVersions);
  });

  return {
    '@context': 'http://www.w3.org/ns/earl#' as const,
    '@type': 'Report' as const,
    assertions: allAssertions,
    generatedAt: new Date().toISOString(),
    generatedBy: createAgent(
      '@bit-a11y/a11y-quality',
      'Software',
      '0.1.0',
      'https://github.com/bit-a11y/a11y-quality'
    ),
    toolVersions: mergedToolVersions,
  };
}

/**
 * Creates a coverage matrix from EARL reports and WCAG baseline
 */
export function createCoverageMatrix(
  reports: EARLReport[],
  wcagBaseline: string[]
) {
  const testedCriteria = new Set<string>();

  reports.forEach((report) => {
    report.assertions.forEach((assertion) => {
      if (assertion.test.wcagCriterion) {
        testedCriteria.add(assertion.test.wcagCriterion);
      }
    });
  });

  const entries = wcagBaseline.map((criterion) => {
    const testTypes = testedCriteria.has(criterion) ? ['automatic' as TestCoverageType] : [];
    return {
      wcagCriterion: criterion,
      title: criterion,
      level: 'AA' as const,
      testTypes,
      automaticTools: testedCriteria.has(criterion) ? ['axe-core'] : undefined,
    };
  });

  const byCoverage = entries.reduce(
    (acc, entry) => {
      for (const type of entry.testTypes) {
        acc[type] = (acc[type] || 0) + 1;
      }
      return acc;
    },
    {} as Record<string, number>
  );

  const byLevel = entries.reduce(
    (acc, entry) => {
      const levelObj = acc[entry.level] ?? (acc[entry.level] = {} as Record<string, number>);
      for (const type of entry.testTypes) {
        levelObj[type] = (levelObj[type] || 0) + 1;
      }
      return acc;
    },
    {} as Record<string, Record<string, number>>
  );

  return {
    generatedAt: new Date().toISOString(),
    totalCriteria: wcagBaseline.length,
    byCoverage,
    byLevel,
    entries,
  };
}