import { describe, it, expect } from 'vitest';
import { getWcagCriterionFromAxeTags } from '../src/wcag/axe-tags.js';

describe('getWcagCriterionFromAxeTags', () => {
  it('derives the WCAG criterion from a wcagNNN tag', () => {
    expect(getWcagCriterionFromAxeTags(['cat.color', 'wcag2a', 'wcag141'])).toBe('1.4.1');
    expect(getWcagCriterionFromAxeTags(['wcag2aa', 'wcag144'])).toBe('1.4.4');
    expect(getWcagCriterionFromAxeTags(['wcag2a', 'wcag412'])).toBe('4.1.2');
    expect(getWcagCriterionFromAxeTags(['wcag2a', 'wcag221'])).toBe('2.2.1');
  });

  it('maps multi-digit criteria unambiguously', () => {
    expect(getWcagCriterionFromAxeTags(['wcag22aa', 'wcag258'])).toBe('2.5.8');
    expect(getWcagCriterionFromAxeTags(['wcag2aa', 'wcag1412'])).toBe('1.4.12');
  });

  it('returns undefined for best-practice rules without a criterion tag', () => {
    expect(getWcagCriterionFromAxeTags(['cat.semantics', 'best-practice'])).toBeUndefined();
    expect(getWcagCriterionFromAxeTags(['wcag2a', 'wcag2aa'])).toBeUndefined();
  });
});
