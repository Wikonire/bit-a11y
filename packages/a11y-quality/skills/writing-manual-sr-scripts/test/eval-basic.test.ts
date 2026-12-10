/**
 * Eval: writing-manual-sr-scripts — Factory function & basic exports
 */

import { describe, it, expect } from 'vitest';
import { createWritingManualSRScriptsSkill, WritingManualSRScriptsSkill } from '../src/index.js';

describe('writing-manual-sr-scripts Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createWritingManualSRScriptsSkill();
    expect(skill).toBeInstanceOf(WritingManualSRScriptsSkill);
    expect(skill.name).toBe('writing-manual-sr-scripts');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new WritingManualSRScriptsSkill();
    expect(skill.name).toBe('writing-manual-sr-scripts');
  });
});
