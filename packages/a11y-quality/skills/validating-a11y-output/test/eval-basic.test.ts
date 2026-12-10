/**
 * Eval: validating-a11y-output — Factory function & basic exports
 */

import { describe, it, expect } from 'vitest';
import { createValidatingA11yOutputSkill, ValidatingA11yOutputSkill } from '../src/index.js';

describe('validating-a11y-output Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createValidatingA11yOutputSkill();
    expect(skill).toBeInstanceOf(ValidatingA11yOutputSkill);
    expect(skill.name).toBe('validating-a11y-output');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new ValidatingA11yOutputSkill();
    expect(skill.name).toBe('validating-a11y-output');
  });
});
