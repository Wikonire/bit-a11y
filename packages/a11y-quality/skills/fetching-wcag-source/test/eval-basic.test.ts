/**
 * Eval: fetching-wcag-source — Factory function & basic exports
 * ACTUAL: Constructor takes (cacheDir?: string, githubToken?: string)
 */

import { describe, it, expect } from 'vitest';
import { createFetchingWCAGSourceSkill, FetchingWCAGSourceSkill } from '../src/index.js';

describe('fetching-wcag-source Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createFetchingWCAGSourceSkill();
    expect(skill).toBeInstanceOf(FetchingWCAGSourceSkill);
    expect(skill.name).toBe('fetching-wcag-source');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new FetchingWCAGSourceSkill();
    expect(skill.name).toBe('fetching-wcag-source');
  });

  it('skill class accepts fetcher options with cacheDir', () => {
    const skill = new FetchingWCAGSourceSkill(undefined, { cacheDir: '/tmp/test-cache' });
    expect(skill.name).toBe('fetching-wcag-source');
  });

  it('factory function accepts fetcher options with cacheDir', () => {
    const skill = createFetchingWCAGSourceSkill({ cacheDir: '/tmp/test-cache' });
    expect(skill.name).toBe('fetching-wcag-source');
  });
});
