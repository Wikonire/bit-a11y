import { describe, it, expect } from 'vitest';
import type { AxeResults } from 'axe-core';
import { loadACTCases, mapAxeResultToOutcome, evaluateRule } from '../eval/eval-act.js';

function axeResults(overrides: Partial<AxeResults>): AxeResults {
  return {
    violations: [],
    passes: [],
    incomplete: [],
    inapplicable: [],
    ...overrides,
  } as unknown as AxeResults;
}

describe('ACT evaluation', () => {
  it('loads the official W3C ACT snapshot with axe rule mappings', () => {
    const suites = loadACTCases();
    const testCases = suites.flatMap(suite => suite.testCases);

    expect(suites.length).toBeGreaterThan(0);
    expect(testCases.length).toBeGreaterThan(0);
    for (const testCase of testCases) {
      expect(testCase.ruleId).toMatch(/^[0-9a-z]{6}$/);
      expect(testCase.axeRuleIds.length).toBeGreaterThan(0);
    }
  });

  it('throws when the official snapshot is missing', () => {
    expect(() => loadACTCases('/tmp/does-not-exist-act-cases.json')).toThrow(/snapshot not found/);
  });

  it('maps axe results to ACT outcomes using axe rule IDs', () => {
    const ruleIds = ['image-alt'];
    const violation = { id: 'image-alt' };
    const pass = { id: 'image-alt' };

    expect(mapAxeResultToOutcome(axeResults({ violations: [violation] as AxeResults['violations'] }), ruleIds)).toBe('failed');
    expect(mapAxeResultToOutcome(axeResults({ passes: [pass] as AxeResults['passes'] }), ruleIds)).toBe('passed');
    expect(mapAxeResultToOutcome(axeResults({ incomplete: [{ id: 'image-alt' }] as AxeResults['incomplete'] }), ruleIds)).toBe('cantTell');
    expect(mapAxeResultToOutcome(axeResults({ inapplicable: [{ id: 'image-alt' }] as AxeResults['inapplicable'] }), ruleIds)).toBe('inapplicable');
    expect(mapAxeResultToOutcome(axeResults({ violations: [{ id: 'unrelated-rule' }] as AxeResults['violations'] }), ruleIds)).toBe('cantTell');
  });

  it('marks a rule suite as failed when an expected outcome does not match', () => {
    const testCase = {
      ruleId: '23a2a8',
      ruleName: 'Image has accessible name',
      testcaseId: 'case-1',
      testcaseTitle: 'Failed example',
      html: '<img src="x.png">',
      expected: 'failed' as const,
      url: 'https://www.w3.org/WAI/standards-guidelines/act/rules/23a2a8/',
      axeRuleIds: ['image-alt'],
    };
    const suite = { ruleId: '23a2a8', ruleName: 'Image has accessible name', testCases: [testCase] };

    const mismatched = evaluateRule(suite, new Map([['case-1', 'passed']]));
    expect(mismatched.passed).toBe(false);
    expect(mismatched.details[0]?.correct).toBe(false);

    const matched = evaluateRule(suite, new Map([['case-1', 'failed']]));
    expect(matched.passed).toBe(true);
    expect(matched.details[0]?.correct).toBe(true);
  });

  it('treats passed and inapplicable as the same non-failure expectation', () => {
    const testCase = {
      ruleId: '23a2a8',
      ruleName: 'Image has accessible name',
      testcaseId: 'case-1',
      testcaseTitle: 'Inapplicable example',
      html: '<div></div>',
      expected: 'inapplicable' as const,
      url: 'https://www.w3.org/WAI/standards-guidelines/act/rules/23a2a8/',
      axeRuleIds: ['image-alt'],
    };
    const suite = { ruleId: '23a2a8', ruleName: 'Image has accessible name', testCases: [testCase] };

    const passInsteadOfInapplicable = evaluateRule(suite, new Map([['case-1', 'passed']]));
    expect(passInsteadOfInapplicable.passed).toBe(true);
    expect(passInsteadOfInapplicable.details[0]?.correct).toBe(true);

    const inapplicableInsteadOfPassed = evaluateRule(
      { ...suite, testCases: [{ ...testCase, expected: 'passed' as const }] },
      new Map([['case-1', 'inapplicable']])
    );
    expect(inapplicableInsteadOfPassed.passed).toBe(true);
  });
});
