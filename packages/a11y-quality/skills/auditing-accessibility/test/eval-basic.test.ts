/**
 * Eval: auditing-accessibility — Factory function & basic exports
 */

import { describe, it, expect } from 'vitest';
import { createAuditingAccessibilitySkill, AuditingAccessibilitySkill } from '../src/index.js';

describe('auditing-accessibility Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createAuditingAccessibilitySkill();
    expect(skill).toBeInstanceOf(AuditingAccessibilitySkill);
    expect(skill.name).toBe('auditing-accessibility');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new AuditingAccessibilitySkill();
    expect(skill.name).toBe('auditing-accessibility');
  });

  it('skill class accepts reportsDir parameter', () => {
    const skill = new AuditingAccessibilitySkill('./reports');
    expect(skill.name).toBe('auditing-accessibility');
  });
});
