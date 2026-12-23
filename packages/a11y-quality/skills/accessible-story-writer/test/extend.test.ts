/**
 * @bit-a11y/accessible-story-writer — Extend Tests
 */

import { describe, it, expect } from 'vitest';
import { extendStory } from '../src/extend.js';
import type { StoryInput } from '../src/types.js';

describe('extendStory', () => {
  const baseInput: StoryInput = {
    story: `# Story: Contact Form\n**As a** user\n**I want** to submit a contact form\n**So that** I can request support\n\n## Acceptance Criteria\n- Form has name, email, subject, message fields\n- Submit button sends data\n- Success message shown`,
    demandCoverage: ['screen_reader_navigation', 'keyboard_navigation'],
    wcagLevel: 'wcag22-aa',
    projectContext: 'BIT/FOITT, Oblique components'
  };

  it('should return extended story with accessibility ACs', async () => {
    const result = await extendStory(baseInput);
    
    expect(result).toBeDefined();
    expect(result.accessibilityACs).toBeInstanceOf(Array);
    expect(result.accessibilityACs.length).toBeGreaterThan(0);
  });

  it('should include critical ACs for screen reader users', async () => {
    const result = await extendStory(baseInput);
    
    const acIds = result.accessibilityACs.map(ac => ac.id);
    expect(acIds).toContain('AC-A11y-1'); // labels
    expect(acIds).toContain('AC-A11y-3'); // error announcement
    expect(acIds).toContain('AC-A11y-12'); // skip link
  });

  it('should include WCAG mapping for each AC', async () => {
    const result = await extendStory(baseInput);
    
    for (const ac of result.accessibilityACs) {
      expect(ac.wcagCriteria).toBeInstanceOf(Array);
      expect(ac.wcagCriteria.length).toBeGreaterThan(0);
      for (const criterion of ac.wcagCriteria) {
        expect(criterion).toMatch(/^\d+\.\d+\.\d+$/);
      }
    }
  });

  it('should include tier coverage for each AC', async () => {
    const result = await extendStory(baseInput);
    
    for (const ac of result.accessibilityACs) {
      expect(ac.tierCoverage).toBeDefined();
      expect(typeof ac.tierCoverage.automatedTestGeneration).toBe('boolean');
      expect(typeof ac.tierCoverage.regressionATTests).toBe('boolean');
      expect(typeof ac.tierCoverage.manualDevTests).toBe('boolean');
      expect(typeof ac.tierCoverage.manualATTests).toBe('boolean');
    }
  });

  it('should generate three-tier plan', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.threeTierPlan).toBeDefined();
    expect(result.threeTierPlan.automatedTestGeneration).toBeDefined();
    expect(result.threeTierPlan.regressionATTests).toBeDefined();
    expect(result.threeTierPlan.manualDevTests).toBeDefined();
    expect(result.threeTierPlan.manualATTests).toBeDefined();
    
    for (const tier of ['automatedTestGeneration', 'regressionATTests', 'manualDevTests', 'manualATTests'] as const) {
      expect(result.threeTierPlan[tier].tool).toBeDefined();
      expect(result.threeTierPlan[tier].coveredACs).toBeInstanceOf(Array);
      expect(result.threeTierPlan[tier].testApproach).toBeDefined();
    }
  });

  it('should include DoD checklist', async () => {
    const result = await extendStory(baseInput);
    
    expect(result.dod).toBeDefined();
    expect(typeof result.dod.automatedTestGeneration).toBe('boolean');
    expect(typeof result.dod.regressionATTests).toBe('boolean');
    expect(typeof result.dod.manualDevTests).toBe('boolean');
    expect(typeof result.dod.manualATTests).toBe('boolean');
  });

  it('should include Oblique component references', async () => {
    const result = await extendStory(baseInput);
    
    const obliqueRefs = result.accessibilityACs
      .filter(ac => ac.obliqueComponent)
      .map(ac => ac.obliqueComponent);
    
    expect(obliqueRefs.length).toBeGreaterThan(0);
    // Real Oblique components from oblique-mcp search
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-autocomplete'))).toBe(true);
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-file-upload'))).toBe(true);
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-button'))).toBe(true);
  });

  it('should handle keyboard-only persona', async () => {
    const input: StoryInput = {
      ...baseInput,
      demandCoverage: ['keyboard_navigation']
    };
    
    const result = await extendStory(input);
    
    const acIds = result.accessibilityACs.map(ac => ac.id);
    expect(acIds).toContain('AC-A11y-4'); // focus indicator
    expect(acIds).toContain('AC-A11y-12'); // skip link
  });

  it('should handle low vision persona', async () => {
    const input: StoryInput = {
      ...baseInput,
      demandCoverage: ['zoom_reflow']
    };
    
    const result = await extendStory(input);
    
    const acIds = result.accessibilityACs.map(ac => ac.id);
    expect(acIds).toContain('AC-A11y-6'); // zoom 200%
    expect(acIds).toContain('AC-A11y-4'); // focus visible
  });
});