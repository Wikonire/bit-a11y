/**
 * Eval: recording-a11y-results (K-06)
 *
 * K-06 requirements:
 * - Coverage entries carry testTypes: string[] (all found test types),
 *   not a single ranked `coverage` value and no 'mixed' rollup.
 * - Union semantics: criterion found in automatic + screenreader + manual
 *   lists all three.
 * - Untested criterion lists ['untested'].
 * - byCoverage in the shared builder counts inclusion.
 */

import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import path from 'path';
import os from 'os';

import { generateCoverageMatrix } from '../src/core/recorder.js';
import { createCoverageMatrix, type EARLReport } from '@bit-a11y/a11y-quality-shared';

const fixturePath = path.join(__dirname, 'fixtures', 'mixed-coverage.earl.json');
const baseline = ['1.3.1', '1.4.3', '2.1.1'];

describe('K-06: coverage matrix without ranking', () => {
  it('recorder: union of testTypes, no mixed rollup', async () => {
    const projectRoot = mkdtempSync(path.join(os.tmpdir(), 'coverage-'));
    try {
      const result = await generateCoverageMatrix({
        earlReports: [fixturePath],
        wcagBaseline: baseline,
        outputPath: 'matrix.json',
        projectRoot,
      });

      const byCriterion = Object.fromEntries(
        result.matrix.matrix.map((entry: { criterion: string; testTypes: string[] }) => [entry.criterion, entry])
      );

      expect(byCriterion['1.3.1']?.testTypes).toEqual(['automatic', 'manual', 'screenreader']);
      expect(byCriterion['1.4.3']?.testTypes).toEqual(['automatic']);
      expect(byCriterion['2.1.1']?.testTypes).toEqual(['untested']);
      expect(JSON.stringify(byCriterion)).not.toContain('mixed');
      expect(JSON.stringify(byCriterion)).not.toContain('"coverage"');
    } finally {
      rmSync(projectRoot, { recursive: true, force: true });
    }
  });

  it('shared builders: byCoverage counts inclusion', () => {
    const report = JSON.parse(readFileSync(fixturePath, 'utf-8')) as EARLReport;
    const matrix = createCoverageMatrix([report], baseline);

    // builder covers any tested criterion as 'automatic' (its own rule),
    // here 1.3.1 and 1.4.3 have assertions, 2.1.1 does not
    expect(matrix.byCoverage['automatic']).toBe(2);
    expect(matrix.byCoverage['manual']).toBeUndefined();
    expect(matrix.byCoverage['screenreader']).toBeUndefined();

    const byCriterion = Object.fromEntries(matrix.entries.map((entry) => [entry.wcagCriterion, entry]));
    const entry131 = byCriterion['1.3.1'];
    const entry211 = byCriterion['2.1.1'];
    expect(entry131).toBeDefined();
    expect(entry211).toBeDefined();
    if (entry131) expect(entry131.testTypes).toEqual(['automatic']);
    if (entry211) expect(entry211.testTypes).toEqual([]);
  });
});
