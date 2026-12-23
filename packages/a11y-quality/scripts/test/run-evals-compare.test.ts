import { describe, it, expect } from 'vitest';
import { compareFindings, evalExitCode } from '../../review/evals/run-evals.js';

function review(findings: Array<{ severity: 'blocking' | 'note'; criterion: string; path: string; deterministic?: boolean }>, exitCode: number) {
  const blocking = findings.filter(finding => finding.severity === 'blocking').length;
  const note = findings.filter(finding => finding.severity === 'note').length;
  return {
    exitCode,
    findings: findings.map((finding, index) => ({
      id: `R-${index + 1}`,
      severity: finding.severity,
      criterion: finding.criterion,
      evidence: { type: 'file', path: finding.path, quote: 'evidence' },
      proposal: 'proposal',
      status: 'open',
      deterministic: finding.deterministic,
    })),
    summary: { total: findings.length, blocking, note, unverified: 0 },
  };
}

describe('review eval comparison', () => {
  it('fails when counts match but criteria or evidence paths differ', () => {
    const expected = review([{ severity: 'blocking', criterion: 'P-04', path: 'a.ts' }], 1);
    const actual = review([{ severity: 'blocking', criterion: 'P-09', path: 'b.ts' }], 1);

    const result = compareFindings(actual, expected, true);

    expect(result.match).toBe(false);
    expect(result.findingsMatch.blocking.match).toBe(false);
    expect(result.findingsMatch.blocking.details).toContain('Missing: P-04:a.ts');
    expect(result.findingsMatch.blocking.details).toContain('Additional: P-09:b.ts (False Positive)');
    expect(result.falseNegatives).toContain('Missing blocking finding: P-04:a.ts');
    expect(result.falsePositives).toContain('Additional blocking finding: P-09:b.ts');
  });

  it('passes when counts and criteria match', () => {
    const expected = review([{ severity: 'blocking', criterion: 'P-04', path: 'a.ts' }], 1);
    const actual = review([{ severity: 'blocking', criterion: 'P-04', path: 'a.ts' }], 1);

    const result = compareFindings(actual, expected, true);

    expect(result.match).toBe(true);
    expect(result.findingsMatch.blocking.details).toContain('OK: Count and criteria match');
  });

  it('ignores semantic expectations in deterministic-only mode', () => {
    const expected = review(
      [
        { severity: 'blocking', criterion: 'P-13', path: 'a.ts', deterministic: true },
        { severity: 'note', criterion: 'Q-08', path: 'verify-quotes', deterministic: false },
      ],
      1,
    );
    const actual = review([{ severity: 'blocking', criterion: 'P-13', path: 'a.ts' }], 1);

    const result = compareFindings(actual, expected, true, { deterministicOnly: true });

    expect(result.match).toBe(true);
    expect(result.findingsMatch.hints.expected).toBe(0);
  });

  it('fails the eval run when all cases are skipped', () => {
    expect(evalExitCode([{ passed: false, skipped: true }, { passed: false, skipped: true }])).toBe(1);
    expect(evalExitCode([{ passed: false, skipped: true }, { passed: true, skipped: false }])).toBe(0);
    expect(evalExitCode([{ passed: false, skipped: false }])).toBe(1);
  });

  it('fails when review.json is missing', () => {
    const expected = review([{ severity: 'blocking', criterion: 'P-04', path: 'a.ts' }], 1);
    const result = compareFindings(null, expected, true);
    expect(result.match).toBe(false);
    expect(result.falseNegatives).toContain('No review.json generated (review-loop failed)');
  });
});
