/**
 * Eval: checking-screen-reader-support — Factory function & basic exports
 */

import { describe, it, expect } from 'vitest';
import { createCheckingScreenReaderSupportSkill, CheckingScreenReaderSupportSkill } from '../src/index.js';
import type { ScreenReaderConfig } from '../src/config.js';

describe('checking-screen-reader-support Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createCheckingScreenReaderSupportSkill();
    expect(skill).toBeInstanceOf(CheckingScreenReaderSupportSkill);
    expect(skill.name).toBe('checking-screen-reader-support');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new CheckingScreenReaderSupportSkill();
    expect(skill.name).toBe('checking-screen-reader-support');
  });

  it('skill class accepts config parameter', () => {
    const config: Partial<ScreenReaderConfig> = {};
    const skill = new CheckingScreenReaderSupportSkill(config);
    expect(skill.name).toBe('checking-screen-reader-support');
  });
});
