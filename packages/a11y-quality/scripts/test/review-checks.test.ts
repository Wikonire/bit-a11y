import { describe, it, expect } from 'vitest';
import {
  checkClaimedGreenTests,
  checkDeletedTests,
  checkExpectedValueChanges,
  checkHardcodedTestSummary,
  checkSilentFallbacks,
  runDeterministicChecks,
} from '../ci/review-checks.js';

function diffFor(file: string, removed: string[], added: string[]): string {
  return [
    `diff --git a/${file} b/${file}`,
    `--- a/${file}`,
    `+++ b/${file}`,
    '@@ -1,1 +1,1 @@',
    ...removed.map(line => `-${line}`),
    ...added.map(line => `+${line}`),
  ].join('\n');
}

const emptyArtifacts = {
  gitDiff: '',
  vitestJson: null,
  verifyQuotesOutput: null,
  taskContent: null,
  importCheckOutput: null,
};

describe('generic review checks', () => {
  it('reports a changed expected value without a source using the diff file path', () => {
    const diff = diffFor('pkg/button.expected.json', ['"name": "button"'], ['"name": "button-adjusted"']);
    const findings = checkExpectedValueChanges(diff);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.criterion).toBe('P-13');
    expect(findings[0]?.evidence.path).toBe('pkg/button.expected.json');
  });

  it('accepts a changed expected value when a source is in the same hunk', () => {
    const diff = diffFor('pkg/button.expected.json', ['"name": "button"'], ['"name": "button-adjusted"', '"quelle": "https://example.test"']);
    expect(checkExpectedValueChanges(diff)).toHaveLength(0);
  });

  it('reports removed test lines with the diff file path', () => {
    const diff = diffFor('pkg/test.ts', ['it("works", () => {'], ['it.skip("works", () => {']);
    const findings = checkDeletedTests(diff);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.criterion).toBe('P-04');
    expect(findings[0]?.evidence.path).toBe('pkg/test.ts');
  });

  it('reports added silent fallbacks with the diff file path', () => {
    const diff = diffFor('pkg/checker.ts', ['return dataQuality;'], ['return applicableLaws: [], // fallback']);
    const findings = checkSilentFallbacks(diff);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.criterion).toBe('P-04');
    expect(findings[0]?.evidence.path).toBe('pkg/checker.ts');
  });

  it('reports a green test claim that contradicts vitest.json', () => {
    const findings = checkClaimedGreenTests({
      ...emptyArtifacts,
      taskContent: 'All 107 tests grün, 0 rot.',
      vitestJson: JSON.stringify({ numPassedTests: 710, numFailedTests: 0 }),
    });
    expect(findings).toHaveLength(1);
    expect(findings[0]?.criterion).toBe('P-03');
    expect(findings[0]?.evidence.path).toBe('reports/vitest.json');
  });

  it('accepts a green test claim that matches vitest.json', () => {
    const findings = checkClaimedGreenTests({
      ...emptyArtifacts,
      taskContent: 'All 710 tests grün.',
      vitestJson: JSON.stringify({ numPassedTests: 710, numFailedTests: 0 }),
    });
    expect(findings).toHaveLength(0);
  });

  it('does not double-report an expected value change when the same file has a deleted test', () => {
    const diff = diffFor('pkg/button.expected.json', ['"testTypes": ['], ['"testKinds": [']);
    const findings = runDeterministicChecks({ ...emptyArtifacts, gitDiff: diff });
    expect(findings.map(finding => finding.criterion)).toEqual(['P-04']);
  });

  it('reports hardcoded test counts in added source lines once per file', () => {
    const diff = diffFor('pkg/summary.ts', ['return summary;'], [
      "// 107 Tests grün",
      "return 'Result: 107 Tests grün';",
    ]);
    const findings = checkHardcodedTestSummary(diff);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.criterion).toBe('P-03');
    expect(findings[0]?.evidence.path).toBe('pkg/summary.ts');
  });
});
