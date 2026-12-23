import { describe, it, expect } from 'vitest';
import { DEFAULT_WCAG21_AA_TAGS, DEFAULT_WCAG22_AA_TAGS, ENABLED_AXE_RULES, getWcagCriteriaFromAxeTags, getWcagCriterionFromAxeTags } from '../src/wcag/axe-tags.js';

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

  it('returns every WCAG criterion for rules with multiple criteria tags', () => {
    expect(getWcagCriteriaFromAxeTags(['wcag2a', 'wcag244', 'wcag412'])).toEqual(['2.4.4', '4.1.2']);
    expect(getWcagCriteriaFromAxeTags(['best-practice'])).toEqual([]);
  });
});

describe('default axe tag sets', () => {
  it('includes the Level A tags for WCAG 2.1 AA and WCAG 2.2 AA', () => {
    expect(DEFAULT_WCAG21_AA_TAGS).toEqual(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
    expect(DEFAULT_WCAG22_AA_TAGS).toEqual(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
  });

  it('enables target-size, which axe-core disables by default', () => {
    expect(ENABLED_AXE_RULES).toMatchObject({ 'target-size': { enabled: true } });
  });
});
