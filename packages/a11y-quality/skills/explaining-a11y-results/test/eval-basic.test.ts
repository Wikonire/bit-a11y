/**
 * Eval: explaining-a11y-results — Factory function & basic exports
 */

import { describe, it, expect } from 'vitest';
import { createExplainingA11yResultsSkill, ExplainingA11yResultsSkill } from '../src/index.js';
import type { ExplainingConfig } from '../src/config.js';

describe('explaining-a11y-results Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createExplainingA11yResultsSkill();
    expect(skill).toBeInstanceOf(ExplainingA11yResultsSkill);
    expect(skill.name).toBe('explaining-a11y-results');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new ExplainingA11yResultsSkill();
    expect(skill.name).toBe('explaining-a11y-results');
  });

  it('skill class accepts config parameter', () => {
    const config: Partial<ExplainingConfig> = {};
    const skill = new ExplainingA11yResultsSkill(config);
    expect(skill.name).toBe('explaining-a11y-results');
  });
});
