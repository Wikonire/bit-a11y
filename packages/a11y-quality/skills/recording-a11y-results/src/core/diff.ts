/**
 * Diff of two EARL reports
 * Identifies new, fixed, changed and flaky findings.
 *
 * Comparison key: tool | rule | criterion | normalizedLocation | profile
 * Severity is NOT part of the key. A same-key finding with a severity
 * change lands in `changed` (with before/after), not in new+fixed.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type {
  EARLAssertion,
  EARLOutcome,
  EARLReport,
  DiffChange,
  DiffResult,
} from '@bit-a11y/a11y-quality-shared';

export function loadReport(filepath: string): EARLReport {
  return JSON.parse(readFileSync(filepath, 'utf-8')) as EARLReport;
}

export function normalizeLocation(pointer: string | undefined): string {
  // Collapse all whitespace runs so equivalent selectors compare equal.
  const raw = (pointer ?? 'document').replace(/\s+/g, ' ').trim();
  return raw.length > 0 ? raw : 'document';
}

export function assertionKey(assertion: EARLAssertion): string {
  const tool = assertion.testedBy.name;
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const rule = assertion.test.actRule ?? `wcag:${criterion}`;
  const location = normalizeLocation(assertion.result.pointer);
  const profile = assertion.test.profile ?? 'unknown';
  return `${tool}|${rule}|${criterion}|${location}|${profile}`;
}

function getOutcome(assertion: EARLAssertion): EARLOutcome {
  return assertion.result.outcome;
}

function severityChanged(first: EARLAssertion, second: EARLAssertion): boolean {
  const sa = first.result.severity;
  const sb = second.result.severity;
  // Only treat as changed when both sides carry a severity.
  if (sa === undefined || sb === undefined) return false;
  return sa !== sb;
}

export function diffReports(report1: EARLReport, report2: EARLReport): DiffResult {
  const map1 = new Map(report1.assertions.map((assertion) => [assertionKey(assertion), assertion]));
  const map2 = new Map(report2.assertions.map((assertion) => [assertionKey(assertion), assertion]));

  const allKeys = new Set([...map1.keys(), ...map2.keys()]);

  const newFailures: EARLAssertion[] = [];
  const fixedFailures: EARLAssertion[] = [];
  const newPasses: EARLAssertion[] = [];
  const regressions: EARLAssertion[] = [];
  const flaky: EARLAssertion[] = [];
  const changed: DiffChange[] = [];

  for (const key of allKeys) {
    const a1 = map1.get(key);
    const a2 = map2.get(key);

    if (!a1 && a2) {
      if (getOutcome(a2) === 'failed') newFailures.push(a2);
      else if (getOutcome(a2) === 'passed') newPasses.push(a2);
    } else if (a1 && !a2) {
      if (getOutcome(a1) === 'failed') fixedFailures.push(a1);
      else if (getOutcome(a1) === 'passed') newFailures.push(a1); // passed -> gone = regression
    } else if (a1 && a2) {
      const o1 = getOutcome(a1);
      const o2 = getOutcome(a2);

      // Severity is not part of the key: a severity-only change is 'changed'.
      if (severityChanged(a1, a2)) {
        changed.push({
          key,
          before: a1,
          after: a2,
          change: 'severity',
        });
        // If severity changed but outcome flipped too, that is a genuine
        // regression/fix and the outcome logic below still applies.
        if (o1 === o2) continue;
      }

      if (o1 !== o2) {
        if (o1 === 'passed' && o2 === 'failed') {
          regressions.push(a2);
        } else if (o1 === 'failed' && o2 === 'passed') {
          fixedFailures.push(a2);
        } else if ((o1 === 'cantTell' || o1 === 'inapplicable') && (o2 === 'failed' || o2 === 'passed')) {
          if (o2 === 'failed') newFailures.push(a2);
          else newPasses.push(a2);
        } else if ((o2 === 'cantTell' || o2 === 'inapplicable') && (o1 === 'failed' || o1 === 'passed')) {
          if (o1 === 'failed') fixedFailures.push(a1);
          else newFailures.push(a1);
        } else {
          flaky.push(a2);
        }
      }
    }
  }

  const summary = {
    totalBefore: report1.assertions.length,
    totalAfter: report2.assertions.length,
    passedBefore: report1.assertions.filter((assertion) => getOutcome(assertion) === 'passed').length,
    passedAfter: report2.assertions.filter((assertion) => getOutcome(assertion) === 'passed').length,
    failedBefore: report1.assertions.filter((assertion) => getOutcome(assertion) === 'failed').length,
    failedAfter: report2.assertions.filter((assertion) => getOutcome(assertion) === 'failed').length,
    changed: changed.length,
  };

  return {
    runId1: report1.assertions[0]?.assertionId?.split(':')[2] ?? randomUUID().slice(0, 8),
    runId2: report2.assertions[0]?.assertionId?.split(':')[2] ?? randomUUID().slice(0, 8),
    comparedAt: new Date().toISOString(),
    newFailures,
    fixedFailures,
    newPasses,
    regressions,
    flaky,
    changed,
    summary,
  };
}

export function writeDiffOutput(
  diff: DiffResult,
  outputDir: string
): string {
  mkdirSync(outputDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filepath = join(outputDir, `diff-${timestamp}.json`);
  writeFileSync(filepath, JSON.stringify(diff, null, 2));
  return filepath;
}
