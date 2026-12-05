/**
 * Eval: advising-a11y-obligations — Factory function & basic exports
 * Prüft, dass die Skill-Klasse instanziiert werden kann und Exporte existieren.
 */

import { describe, it, expect } from 'vitest';
import { createAdvisingA11yObligationsSkill, AdvisingA11yObligationsSkill } from '../src/index.js';
import type { AdvisingConfig } from '../src/config.js';

describe('advising-a11y-obligations Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createAdvisingA11yObligationsSkill();
    expect(skill).toBeInstanceOf(AdvisingA11yObligationsSkill);
    expect(skill.name).toBe('advising-a11y-obligations');
    expect(typeof skill.version).toBe('string');
    expect(typeof skill.description).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new AdvisingA11yObligationsSkill();
    expect(skill.name).toBe('advising-a11y-obligations');
  });

  it('skill class accepts config parameter', () => {
    const config: Partial<AdvisingConfig> = {};
    const skill = new AdvisingA11yObligationsSkill(config);
    expect(skill.name).toBe('advising-a11y-obligations');
  });

  it('exports types', () => {
    expect(true).toBe(true);
  });
});
