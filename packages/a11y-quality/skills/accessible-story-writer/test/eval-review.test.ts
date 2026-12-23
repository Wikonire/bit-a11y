/**
 * Eval: accessible-story-writer — analyzing-story review mode
 * Requirements: review missing ACs, empty story handling (Capability Card)
 * Fixture: story without accessibility ACs → review.missing > 0, validate.manualATTests = false
 * Negative fixture: Empty story → expected error message
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { reviewStory, validateStory } from '../src/index.js';
import type { StoryInput, ReviewResult, ValidationResult, TierGap } from '../src/types.js';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'test'))
  ? join(__cwd, 'test')
  : join(__packageRoot, 'skills', 'accessible-story-writer', 'test');

describe('analyzing-story — review mode', () => {
  // Fixture: Story with generic ACs WITHOUT WCAG criteria
  const input: StoryInput = {
    story: readFileSync(join(__dirname, 'fixtures/story-empty-ac.md'), 'utf-8'),
    existingACs: [
      { id: 'AC-1', text: 'User can enter username and password', testable: false },
      { id: 'AC-2', text: 'User can click login button', testable: false },
      { id: 'AC-3', text: 'User is redirected to dashboard on success', testable: false },
    ],
    demandCoverage: [
      'screen_reader_navigation',
      'keyboard_navigation',
      'zoom_reflow',
      'cognitive_load',
      'switch_control',
      'captions_transcripts'
    ],
    wcagLevel: 'ech0059-v3',
  };

  it('review missing ACs for all 4 tiers', async () => {
    const result: ReviewResult = await reviewStory(input);

    expect(result.missing.length).toBeGreaterThan(0);
    
    // threeTierGap is TierGap[] — find entries for automatedTestGeneration and manualATTests
    const automatedTestGenerationGap = result.threeTierGap.find((gap: TierGap) => gap.tier === 'automatedTestGeneration');
    const manualATTestsGap = result.threeTierGap.find((gap: TierGap) => gap.tier === 'manualATTests');
    expect(automatedTestGenerationGap).toBeDefined();
    expect(manualATTestsGap).toBeDefined();
    expect((automatedTestGenerationGap as TierGap).gapACs.length).toBeGreaterThan(0);
    expect((manualATTestsGap as TierGap).gapACs.length).toBeGreaterThan(0);

    // Current missing criteria (based on AC_DEFINITIONS + personas)
    const missingCriteria = result.missing.flatMap(missingAC => missingAC.wcagCriteria);
    expect(missingCriteria).toContain('1.3.1');   // Info and Relationships
    expect(missingCriteria).toContain('3.3.2');   // Labels or Instructions
    expect(missingCriteria).toContain('4.1.2');   // Name, Role, Value
    expect(missingCriteria).toContain('3.3.1');   // Error Identification
    expect(missingCriteria).toContain('1.4.1');   // Use of Color
    expect(missingCriteria).toContain('1.4.10');  // Reflow
    expect(missingCriteria).toContain('4.1.3');   // Status Messages
  });

  it('validate reports manualATTests as not_run when no Manual AT Tests ACs present', async () => {
    const result: ValidationResult = await validateStory(input, [], {
      automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true
    });

    expect(result.dodVerdict.manualATTests).toBe('not_run');
    expect(result.overallPass).toBe(false);
  });

  // Negative test: empty story handled gracefully (no crash, missing > 0)
  it('empty story handled gracefully (no crash, missing > 0)', async () => {
    const emptyInput: StoryInput = {
      story: '',
      existingACs: [],
      demandCoverage: ['screen_reader_navigation'],
      wcagLevel: 'ech0059-v3',
    };

    const result = await reviewStory(emptyInput);
    // Expected: no exception, missing contains default ACs for the persona
    expect(result.missing.length).toBeGreaterThan(0);
    expect(result.weak).toBeDefined();
  });
});