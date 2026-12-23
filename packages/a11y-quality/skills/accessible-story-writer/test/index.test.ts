/**
 * @bit-a11y/accessible-story-writer — Integration Tests
 * End-to-end tests for all four modes
 */

import { describe, it, expect } from 'vitest';
import { AccessibleStoryWriter } from '../src/index.js';
import type { StoryInput, ValidationEvidence } from '../src/types.js';

describe('AccessibleStoryWriter Integration', () => {
  const writer = new AccessibleStoryWriter();
  
  const testStory: StoryInput = {
    story: `# Story: User Registration\n**As a** new user\n**I want** to register an account\n**So that** I can access the service\n\n## Acceptance Criteria\n- Registration form with email, password, confirm password\n- Submit button creates account\n- Success redirects to dashboard`,
    demandCoverage: ['screen_reader_navigation', 'keyboard_navigation', 'zoom_reflow'],
    wcagLevel: 'wcag22-aa',
    projectContext: 'BIT/FOITT, Oblique components'
  };

  it('should extend story with all modes working together', async () => {
    // 1. Extend
    const extended = await writer.extend(testStory);
    expect(extended.accessibilityACs.length).toBeGreaterThan(0);
    expect(extended.threeTierPlan).toBeDefined();
    expect(extended.dod).toBeDefined();

    // 2. Review the extended story
    const review = await writer.review({
      ...testStory,
      existingACs: extended.accessibilityACs.map(ac => ({
        id: ac.id,
        text: ac.text,
        wcagCriteria: ac.wcagCriteria,
        testable: true,
        tierCoverage: ac.tierCoverage
      }))
    });
    expect(review.missing.length).toBe(0); // Should have no missing after extend

    // 3. Fix (should have minimal changes since already extended)
    const fix = await writer.fix({
      ...testStory,
      existingACs: extended.accessibilityACs.map(ac => ({
        id: ac.id,
        text: ac.text,
        wcagCriteria: ac.wcagCriteria,
        testable: true,
        tierCoverage: ac.tierCoverage
      }))
    });
    // Fix may add minor improvements (e.g., making weak ACs testable)
    expect(fix.diff.length).toBeLessThanOrEqual(2);

    // 4. Validate with mock evidence
    const evidence: ValidationEvidence[] = extended.accessibilityACs.flatMap((ac) => {
      if (ac.tierCoverage.automatedTestGeneration) {
        return [{
          acId: ac.id,
          source: 'axe',
          details: `axe: ${ac.id} passed`,
          passed: true
        }];
      }
      return [];
    });
    
    const validation = await writer.validate({
      ...testStory,
      existingACs: extended.accessibilityACs.map(ac => ({
        id: ac.id,
        text: ac.text,
        wcagCriteria: ac.wcagCriteria
      }))
    }, evidence, { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true });
    
    expect(validation.results.length).toBe(extended.accessibilityACs.length);
  });
});

describe('Oblique-specific story', () => {
  const writer = new AccessibleStoryWriter();
  
  const obliqueStory: StoryInput = {
    story: `# Story: Tax Calculator with Oblique\n**As a** keyboard-only user\n**I want** to calculate tax using ob-autocomplete and ob-file-upload\n**So that** I can complete my tax return\n\n## Acceptance Criteria\n- ob-autocomplete for canton selection\n- ob-file-upload for document upload\n- ob-button for Next/Previous\n- ob-alert shows summary on completion`,
    demandCoverage: ['keyboard_navigation', 'screen_reader_navigation'],
    wcagLevel: 'wcag22-aa',
    projectContext: 'BIT/FOITT, Oblique components'
  };

  it('should reference Oblique components in ACs', async () => {
    const extended = await writer.extend(obliqueStory);
    
    const obliqueRefs = extended.accessibilityACs
      .filter(ac => ac.obliqueComponent)
      .map(ac => ac.obliqueComponent);
    
    // Real Oblique components from oblique-mcp search
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-autocomplete'))).toBe(true);
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-file-upload'))).toBe(true);
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-button'))).toBe(true);
    expect(obliqueRefs.some(ref => ref && ref.includes('ob-alert'))).toBe(true);
  });

  it('should map Oblique patterns to correct WCAG criteria', async () => {
    const extended = await writer.extend(obliqueStory);
    
    // Find ACs referencing each Oblique component
    const autocompleteACs = extended.accessibilityACs.filter(ac => ac.obliqueComponent?.includes('ob-autocomplete'));
    const fileUploadACs = extended.accessibilityACs.filter(ac => ac.obliqueComponent?.includes('ob-file-upload'));
    const buttonACs = extended.accessibilityACs.filter(ac => ac.obliqueComponent?.includes('ob-button'));
    const alertACs = extended.accessibilityACs.filter(ac => ac.obliqueComponent?.includes('ob-alert'));
    
    // At least one AC for each should have expected WCAG criteria
    expect(autocompleteACs.some(ac => ac.wcagCriteria.includes('1.3.1') && ac.wcagCriteria.includes('3.3.2'))).toBe(true);
    expect(fileUploadACs.some(ac => ac.wcagCriteria.includes('1.3.1') && ac.wcagCriteria.includes('3.3.2'))).toBe(true);
    expect(buttonACs.some(ac => ac.wcagCriteria.includes('4.1.2'))).toBe(true);
    expect(alertACs.some(ac => ac.wcagCriteria.includes('4.1.3'))).toBe(true);
  });
});