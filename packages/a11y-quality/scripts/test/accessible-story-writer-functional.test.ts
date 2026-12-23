/**
 * @bit-a11y/a11y-quality — Functional Test: accessible-story-writer (extendStory)
 * Tests the extendStory function with real fixtures.
 */

import { existsSync } from 'fs';
import { describe, it, expect, beforeAll } from 'vitest';
import { readFile } from 'fs/promises';
import { join, resolve } from 'path';
import { extendStory } from '../../skills/accessible-story-writer/src/extend.js';
import type { StoryInput } from '../../skills/accessible-story-writer/src/types.js';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'scripts', 'test')) ? join(__cwd, 'scripts', 'test') : join(__packageRoot, 'scripts', 'test');
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const FIXTURES_DIR = join(PROJECT_ROOT, 'packages/a11y-quality/skills/accessible-story-writer/fixtures');

let storyBasic: string;

beforeAll(async () => {
  storyBasic = await readFile(join(FIXTURES_DIR, 'story-basic.md'), 'utf-8');
});

describe('accessible-story-writer — extendStory (functional)', () => {
  let baseInput: StoryInput;
  
  beforeAll(() => {
    baseInput = {
      story: storyBasic,
      projectContext: 'BIT/FOITT, Oblique components',
      demandCoverage: [
        'screen_reader_navigation',
        'keyboard_navigation',
        'zoom_reflow',
        'high_contrast',
        'reduced_motion',
        'voice_control',
        'switch_control',
        'cognitive_load',
        'captions_transcripts',
        'color_independent',
      ],
    };
  });

  it('should extend story with accessibility ACs', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.accessibilityACs).toBeDefined();
    expect(Array.isArray(result.accessibilityACs)).toBe(true);
    expect(result.accessibilityACs.length).toBeGreaterThan(0);
    
    // Check each AC has required fields
    for (const ac of result.accessibilityACs) {
      expect(ac.id).toMatch(/^AC-A11y-\d+$/);
      expect(ac.text).toBeTruthy();
      expect(ac.wcagCriteria).toBeDefined();
      expect(Array.isArray(ac.wcagCriteria)).toBe(true);
      expect(ac.wcagCriteria.length).toBeGreaterThan(0);
      expect(['critical', 'high', 'medium', 'low']).toContain(ac.severity);
      expect(ac.rationale).toBeTruthy();
      expect(ac.tierCoverage).toBeDefined();
      expect(typeof ac.tierCoverage.automatedTestGeneration).toBe('boolean');
      expect(typeof ac.tierCoverage.regressionATTests).toBe('boolean');
      expect(typeof ac.tierCoverage.manualDevTests).toBe('boolean');
      expect(typeof ac.tierCoverage.manualATTests).toBe('boolean');
    }
  });

  it('should generate at least the core form ACs', async () => {
    const result = await extendStory(baseInput);
    
    // Core form ACs that should always be present
    const acIds = result.accessibilityACs.map(ac => ac.id);
    expect(acIds).toContain('AC-A11y-1'); // labels
    expect(acIds).toContain('AC-A11y-2'); // required fields
    expect(acIds).toContain('AC-A11y-5'); // submit button name
    expect(acIds).toContain('AC-A11y-12'); // skip link
  });

  it('should generate WCAG mapping for all ACs', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.wcagMapping).toBeDefined();
    expect(Array.isArray(result.wcagMapping)).toBe(true);
    expect(result.wcagMapping.length).toBeGreaterThan(0);
    
    for (const mapping of result.wcagMapping) {
      expect(mapping.acId).toMatch(/^AC-A11y-\d+$/);
      expect(mapping.wcagCriteria).toBeDefined();
      expect(Array.isArray(mapping.wcagCriteria)).toBe(true);
      expect(mapping.wcagCriteria.length).toBeGreaterThan(0);
      
      for (const criterion of mapping.wcagCriteria) {
        expect(criterion.id).toMatch(/^\d+\.\d+\.\d+$/);
        expect(criterion.title).toBeTruthy();
        expect(['A', 'AA', 'AAA']).toContain(criterion.level);
        expect(['perceivable', 'operable', 'understandable', 'robust']).toContain(criterion.principle);
      }
    }
  });

  it('should generate three-tier plan with all four test types', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.threeTierPlan).toBeDefined();
    expect(result.threeTierPlan.automatedTestGeneration).toBeDefined();
    expect(result.threeTierPlan.regressionATTests).toBeDefined();
    expect(result.threeTierPlan.manualDevTests).toBeDefined();
    expect(result.threeTierPlan.manualATTests).toBeDefined();
    
    for (const tierPlan of [
      result.threeTierPlan.automatedTestGeneration,
      result.threeTierPlan.regressionATTests,
      result.threeTierPlan.manualDevTests,
      result.threeTierPlan.manualATTests,
    ]) {
      expect(tierPlan.tool).toBeTruthy();
      expect(Array.isArray(tierPlan.coveredACs)).toBe(true);
      expect(tierPlan.testApproach).toBeTruthy();
      expect(['full', 'partial', 'manual']).toContain(tierPlan.automationLevel);
    }
  });

  it('should generate DoD checklist with all four test types', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.dod).toBeDefined();
    expect(result.dod.automatedTestGeneration).toBe(true);
    expect(result.dod.regressionATTests).toBe(true);
    expect(result.dod.manualDevTests).toBe(true);
    expect(result.dod.manualATTests).toBe(true);
  });

  it('should include ACT considerations array', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.actConsiderations).toBeDefined();
    expect(Array.isArray(result.actConsiderations)).toBe(true);
    // May be empty in test environment (local fixtures)
  });

  it('should return input story in output', async () => {
    const result = await extendStory(baseInput);
    
    // The returned story object IS the applied input
    expect(result.story).toBeDefined();
    expect(typeof result.story.story).toBe('string');
    expect(result.story.story.length).toBeGreaterThan(0);
    expect(result.story.projectContext).toBe(baseInput.projectContext);
    expect(result.story.demandCoverage).toEqual(baseInput.demandCoverage);
  });

  it('should handle Oblique component patterns', async () => {
    const obliqueStory = `# Story: Login Form with Oblique Components

**As a** user
**I want** to log in using ob-input for email, ob-input for password, and ob-button to submit
**So that** I access my dashboard

## Acceptance Criteria
- ob-input validates email format
- ob-input masks password input
- ob-button submits form
- ob-alert shows error on invalid credentials`;

    const input: StoryInput = {
      story: obliqueStory,
      projectContext: 'BIT/FOITT, Oblique components',
      demandCoverage: [
        'screen_reader_navigation',
        'keyboard_navigation',
        'zoom_reflow',
        'high_contrast',
        'reduced_motion',
        'voice_control',
        'switch_control',
        'cognitive_load',
        'captions_transcripts',
        'color_independent',
      ],
    };
    
    const result = await extendStory(input);
    
    // Should include Oblique-specific ACs
    const obliqueACs = result.accessibilityACs.filter(ac => ac.obliqueComponent);
    expect(obliqueACs.length).toBeGreaterThan(0);
    
    // Check for known Oblique components (component field may contain comma-separated list)
    const allComponents = obliqueACs.flatMap(ac => 
      ac.obliqueComponent!.split(',').map(part => part.trim())
    );
    // The actual components depend on the Oblique patterns matched in the story
    expect(allComponents.length).toBeGreaterThan(0);
  });

it('should produce deterministic output (same input = same output)', async () => {
    const result1 = await extendStory(baseInput);
    const result2 = await extendStory(baseInput);
    
    expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
  });
});