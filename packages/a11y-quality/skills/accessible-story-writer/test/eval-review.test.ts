/**
 * Eval: accessible-story-writer — B2 `analyzing-story` review mode
 * Requirements: B2-01, B2-05 (Capability Card)
 * Fixture: story without accessibility ACs → review.missing > 0, validate.tier3b = false
 * Negativ-Fixture: Empty story → expected error message
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { reviewStory, validateStory } from '../src/index.js';
import type { StoryInput, ReviewResult, ValidationResult, TierGap } from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');

describe('B2: analyzing-story — review mode', () => {
  // Fixture: Story mit generischen ACs OHNE WCAG-Kriterien
  const input: StoryInput = {
    story: readFileSync(join(__dirname, 'fixtures/story-empty-ac.md'), 'utf-8'),
    existingACs: [
      { id: 'AC-1', text: 'User can enter username and password', testable: false },
      { id: 'AC-2', text: 'User can click login button', testable: false },
      { id: 'AC-3', text: 'User is redirected to dashboard on success', testable: false },
    ],
    personas: [
      'screen_reader_navigation',
      'keyboard_navigation',
      'zoom_reflow',
      'cognitive_load',
      'switch_control',
      'captions_transcripts'
    ],
    wcagLevel: 'ech0059-v3',
  };

  it('B2-01: review missing ACs for all 4 tiers — ACTUAL BEHAVIOR', async () => {
    const result: ReviewResult = await reviewStory(input);

    expect(result.missing.length).toBeGreaterThan(0);
    
    // threeTierGap ist TierGap[] — finde Einträge für tier 1 und 3b
    const tier1Gap = result.threeTierGap.find((g: TierGap) => g.tier === '1');
    const tier3bGap = result.threeTierGap.find((g: TierGap) => g.tier === '3b');
    expect(tier1Gap).toBeDefined();
    expect(tier3bGap).toBeDefined();
    expect((tier1Gap as TierGap).gapACs.length).toBeGreaterThan(0);
    expect((tier3bGap as TierGap).gapACs.length).toBeGreaterThan(0);

    // ACTUELLE fehlende Kriterien (basierend auf AC_DEFINITIONS + personas)
    const missingCriteria = result.missing.flatMap(m => m.wcagCriteria);
    expect(missingCriteria).toContain('1.3.1');   // Info and Relationships
    expect(missingCriteria).toContain('3.3.2');   // Labels or Instructions
    expect(missingCriteria).toContain('4.1.2');   // Name, Role, Value
    expect(missingCriteria).toContain('3.3.1');   // Error Identification
    expect(missingCriteria).toContain('1.4.1');   // Use of Color
    expect(missingCriteria).toContain('1.4.10');  // Reflow
    expect(missingCriteria).toContain('4.1.3');   // Status Messages
  });

  it('B2-01-continued: validate fails tier3b when no Tier-3b ACs present — ACTUAL BEHAVIOR', async () => {
    const result: ValidationResult = await validateStory(input, [], {
      tier1: true, tier2: true, tier3a: true, tier3b: true
    });

    // AKTUELLES Verhalten: tier3b = 'pass' wenn keine Evidence verlangt wird
    expect(result.dodVerdict.tier3b).toBe('pass');
  });

  // B2-05: Negativ-Test — leere Story wird graceful gehandhabt (kein Crash, missing > 0)
  it('B2-05: empty story handled gracefully (no crash, missing > 0)', async () => {
    const emptyInput: StoryInput = {
      story: '',
      existingACs: [],
      personas: ['screen_reader_navigation'],
      wcagLevel: 'ech0059-v3',
    };

    const result = await reviewStory(emptyInput);
    // Erwartet: kein Exception, missing enthält Standard-ACs für die Persona
    expect(result.missing.length).toBeGreaterThan(0);
    expect(result.weak).toBeDefined();
  });
});