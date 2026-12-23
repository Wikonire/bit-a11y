import { describe, it, expect } from 'vitest';
import {
  aggregateCheckStates,
  listIncompleteChecks,
  mapEarlOutcome,
  MANDATORY_TEST_TIERS,
} from '../src/validation/check-state.js';

describe('check state model', () => {
  it('maps EARL outcomes to check states', () => {
    expect(mapEarlOutcome('passed')).toBe('passed');
    expect(mapEarlOutcome('failed')).toBe('failed');
    expect(mapEarlOutcome('cantTell')).toBe('needs_human_review');
    expect(mapEarlOutcome('untested')).toBe('not_run');
    expect(mapEarlOutcome('inapplicable')).toBe('not_applicable');
  });

  it('lets not_applicable not block passed', () => {
    expect(aggregateCheckStates([
      { id: 'a', state: 'passed' },
      { id: 'b', state: 'not_applicable', reason: 'no media on page' }
    ])).toBe('passed');
  });

  it('requires a reason for not_applicable', () => {
    expect(aggregateCheckStates([
      { id: 'a', state: 'passed' },
      { id: 'b', state: 'not_applicable' }
    ])).toBe('needs_human_review');
  });

  it('aggregates with failed > needs_human_review > not_run > passed', () => {
    expect(aggregateCheckStates([
      { id: 'a', state: 'passed' },
      { id: 'b', state: 'not_run' },
      { id: 'c', state: 'needs_human_review' },
      { id: 'd', state: 'failed' }
    ])).toBe('failed');
    expect(aggregateCheckStates([
      { id: 'a', state: 'passed' },
      { id: 'b', state: 'not_run' },
      { id: 'c', state: 'needs_human_review' }
    ])).toBe('needs_human_review');
    expect(aggregateCheckStates([
      { id: 'a', state: 'passed' },
      { id: 'b', state: 'not_run' }
    ])).toBe('not_run');
    expect(aggregateCheckStates([])).toBe('not_run');
  });

  it('lists all incomplete checks even when another state wins', () => {
    const checks = [
      { id: 'tier:automatedTestGeneration', state: 'failed' as const },
      { id: 'tier:manualATTests', state: 'not_run' as const },
      { id: 'tier:manualDevTests', state: 'passed' as const },
    ];
    expect(listIncompleteChecks(checks).map(check => check.id)).toEqual([
      'tier:automatedTestGeneration',
      'tier:manualATTests'
    ]);
  });

  it('defines all mandatory tiers in one protected constant', () => {
    expect(MANDATORY_TEST_TIERS).toEqual([
      'automatedTestGeneration',
      'regressionATTests',
      'manualDevTests',
      'manualATTests'
    ]);
  });
});
