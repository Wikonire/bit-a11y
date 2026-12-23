import { describe, it, expect } from 'vitest';
import { createValidationEngine } from '../src/validation/index.js';
import { SHARED_RULES } from '../src/validation/rules/shared.js';

function getRule(id: string) {
  const rule = SHARED_RULES.find(candidate => candidate.id === id);
  if (!rule) throw new Error(`Unknown rule: ${id}`);
  return rule;
}

describe('shared validation rules', () => {
  describe('no-tables-ascii', () => {
    it('flags box drawing lines but not plain label lines', () => {
      expect(getRule('no-tables-ascii').check('│ A │ B │')).toHaveLength(1);
      expect(getRule('no-tables-ascii').check('Label: value')).toHaveLength(0);
    });

    it('flags single pipe rows and ASCII separators per line', () => {
      expect(getRule('no-tables-ascii').check('| A | B |')).toHaveLength(1);
      expect(getRule('no-tables-ascii').check('+---+---+')).toHaveLength(1);
      expect(getRule('no-tables-ascii').check('| A | B |\n| C | D |')).toHaveLength(2);
    });

    it('ignores markdown table separators and horizontal rules', () => {
      expect(getRule('no-tables-ascii').check('|---|---|')).toHaveLength(0);
      expect(getRule('no-tables-ascii').check('---')).toHaveLength(0);
    });
  });

  describe('no-color-only-meaning', () => {
    it('flags ANSI color codes without a text label', () => {
      expect(getRule('no-color-only-meaning').check('\u001b[31mFailed\u001b[0m')).toHaveLength(1);
    });

    it('allows ANSI color codes with a text label', () => {
      expect(getRule('no-color-only-meaning').check('\u001b[31mError: failed\u001b[0m')).toHaveLength(0);
    });
  });
});

describe('shared validation engine', () => {
  it('relabels violations to the configured severity', async () => {
    const engine = createValidationEngine();
    const result = await engine.validate({
      content: '│ A │ B │',
      rules: [{ id: 'no-tables-ascii', severity: 'warning' }],
    });

    expect(result.violations).toHaveLength(1);
    expect(result.violations[0]?.severity).toBe('warning');
    expect(result.warningCount).toBe(1);
    expect(result.errorCount).toBe(0);
  });

  it('drops violations of rules configured as off', async () => {
    const engine = createValidationEngine();
    const result = await engine.validate({
      content: '│ A │ B │',
      rules: [{ id: 'no-tables-ascii', severity: 'off' }],
    });

    expect(result.violations).toHaveLength(0);
  });
});
