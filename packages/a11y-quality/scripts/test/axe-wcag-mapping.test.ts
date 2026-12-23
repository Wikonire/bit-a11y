import { describe, it, expect } from 'vitest';
import { mapAxeRuleToWCAG } from '../cli/automated-checks.js';

describe('mapAxeRuleToWCAG', () => {
  it('derives the criterion from the axe rule tags instead of a hand-maintained table', () => {
    expect(mapAxeRuleToWCAG('link-in-text-block')).toBe('1.4.1');
    expect(mapAxeRuleToWCAG('meta-viewport')).toBe('1.4.4');
    expect(mapAxeRuleToWCAG('frame-title')).toBe('4.1.2');
    expect(mapAxeRuleToWCAG('meta-refresh')).toBe('2.2.1');
  });

  it('returns unknown for best-practice rules without a WCAG tag', () => {
    expect(mapAxeRuleToWCAG('heading-order')).toBe('unknown');
    expect(mapAxeRuleToWCAG('region')).toBe('unknown');
  });

  it('uses the tags from the axe result when they are passed', () => {
    expect(mapAxeRuleToWCAG('custom-rule', ['wcag2a', 'wcag131'])).toBe('1.3.1');
    expect(mapAxeRuleToWCAG('custom-rule', ['best-practice'])).toBe('unknown');
  });
});
