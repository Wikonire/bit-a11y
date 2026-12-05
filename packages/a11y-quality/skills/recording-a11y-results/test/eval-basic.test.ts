/**
 * Eval: recording-a11y-results — Factory function & basic exports
 */

import { describe, it, expect } from 'vitest';
import { createRecordingA11yResultsSkill, RecordingA11yResultsSkill } from '../src/index.js';
import type { RecordingConfig } from '../src/config.js';

describe('recording-a11y-results Eval', () => {
  it('factory function creates skill instance', () => {
    const skill = createRecordingA11yResultsSkill();
    expect(skill).toBeInstanceOf(RecordingA11yResultsSkill);
    expect(skill.name).toBe('recording-a11y-results');
    expect(typeof skill.version).toBe('string');
  });

  it('skill class can be instantiated directly', () => {
    const skill = new RecordingA11yResultsSkill();
    expect(skill.name).toBe('recording-a11y-results');
  });

  it('skill class accepts config parameter', () => {
    const config: Partial<RecordingConfig> = {};
    const skill = new RecordingA11yResultsSkill(config);
    expect(skill.name).toBe('recording-a11y-results');
  });
});
