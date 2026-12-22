/**
 * Eval: recording-a11y-results (K-07)
 *
 * K-07 requirements (Vergleichsschlüssel):
 * - Key = rule + criterion + normalized location + profile.
 * - Severity is NOT part of the key.
 * - Same key, severity High -> Medium -> category 'changed'
 *   (before/after), NOT new+fixed.
 * - Different profile or different tool at the same location
 *   does NOT match the key (counts as new/fixed).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';

import { diffReports, assertionKey } from '../src/core/diff.js';
import type { EARLReport } from '@bit-a11y/a11y-quality-shared';

const fixture = (name: string) =>
  JSON.parse(readFileSync(path.join(__dirname, 'fixtures', name), 'utf-8')) as EARLReport;

describe('K-07: diff comparison key', () => {
  it('key contains rule, criterion, location and profile, but not severity', () => {
    const report = fixture('diff-baseline.earl.json');
    const assertion = report.assertions[0];
    expect(assertion).toBeDefined();
    if (assertion) {
      const key = assertionKey(assertion);
      expect(key).toContain('axe-core');
      expect(key).toContain('axe-core:image-alt');
      expect(key).toContain('1.1.1');
      expect(key).toContain('#banner');
      expect(key).toContain('ech0059-v3');
      expect(key).not.toContain('high');
    }
  });

  it('severity change at the same key is reported as changed, not new+fixed', () => {
    const baseline = fixture('diff-baseline.earl.json');
    const current = fixture('diff-current.earl.json');
    const diff = diffReports(baseline, current);

    expect(diff.changed).toHaveLength(1);
    const changed = diff.changed[0];
    expect(changed).toBeDefined();
    if (changed) {
      expect(changed.change).toBe('severity');
      expect(changed.before.result.severity).toBe('high');
      expect(changed.after.result.severity).toBe('medium');
    }
    expect(diff.summary.changed).toBe(1);
  });

  it('outcome flip at the same key is a regression, not changed', () => {
    const baseline = fixture('diff-baseline.earl.json');
    const current = fixture('diff-current.earl.json');
    const diff = diffReports(baseline, current);

    expect(diff.regressions).toHaveLength(1);
    const regression = diff.regressions[0];
    expect(regression).toBeDefined();
    if (regression) {
      expect(regression.test.wcagCriterion).toBe('1.4.3');
      expect(regression.test.profile).toBe('ech0059-v3');
    }
  });

  it('same finding under a different profile does not match (counts as new)', () => {
    const baseline = fixture('diff-baseline.earl.json');
    const current = fixture('diff-current.earl.json');
    const diff = diffReports(baseline, current);

    const wcag22 = diff.newFailures.find((assertion) => assertion.test.profile === 'wcag22-aa');
    expect(wcag22).toBeDefined();
    if (wcag22) {
      expect(wcag22.test.wcagCriterion).toBe('1.4.3');
    }
    // and it is not counted as a regression of the ech0059-v3 finding
    expect(diff.regressions.every((assertion) => assertion.test.profile === 'ech0059-v3')).toBe(true);
  });

  it('assertion present only in baseline counts as fixed', () => {
    const baseline = fixture('diff-baseline.earl.json');
    const current = fixture('diff-current.earl.json');
    const diff = diffReports(baseline, current);

    expect(diff.fixedFailures).toHaveLength(1);
    const fixed = diff.fixedFailures[0];
    expect(fixed).toBeDefined();
    if (fixed) {
      expect(fixed.test.wcagCriterion).toBe('4.1.1');
    }
    expect(diff.flaky).toHaveLength(0);
  });

  it('new assertion counts as new failure', () => {
    const baseline = fixture('diff-baseline.earl.json');
    const current = fixture('diff-current.earl.json');
    const diff = diffReports(baseline, current);

    const added = diff.newFailures.find((assertion) => assertion.test.wcagCriterion === '3.3.2');
    expect(added).toBeDefined();
    if (added) {
      expect(added.test.wcagCriterion).toBe('3.3.2');
    }
  });
});
