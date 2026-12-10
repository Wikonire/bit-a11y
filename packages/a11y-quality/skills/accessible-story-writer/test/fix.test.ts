/**
 * @bit-a11y/accessible-story-writer — Fix Tests
 */

import { describe, it, expect } from 'vitest';
import { fixStory } from '../src/fix.js';
import type { StoryInput } from '../src/types.js';

describe('fixStory', () => {
  const baseInput: StoryInput = {
    story: `# Story: Contact Form\n**As a** user\n**I want** to submit a contact form\n**So that** I can request support\n\n## Acceptance Criteria\n- Form has name, email, subject, message fields\n- Submit button sends data\n- Success message shown`,
    demandCoverage: ['screen_reader_navigation', 'keyboard_navigation'],
    wcagLevel: 'wcag22-aa',
    existingACs: [
      {
        id: 'AC-1',
        text: 'Form has name, email, subject, message fields',
        wcagCriteria: []
      },
      {
        id: 'AC-2',
        text: 'Submit button sends data',
        wcagCriteria: []
      },
      {
        id: 'AC-3',
        text: 'Success message shown',
        wcagCriteria: []
      }
    ]
  };

  it('should return corrected story with diff and justifications', async () => {
    const result = await fixStory(baseInput);
    
    expect(result).toBeDefined();
    expect(result.correctedStory).toBeDefined();
    expect(result.diff).toBeInstanceOf(Array);
    expect(result.justifications).toBeInstanceOf(Array);
  });

  it('should add missing ACs in diff', async () => {
    const result = await fixStory(baseInput);
    
    const addedDiffs = result.diff.filter(d => d.type === 'added');
    expect(addedDiffs.length).toBeGreaterThan(0);
    
    const addedIds = addedDiffs.map(d => d.acId);
    expect(addedIds).toContain('AC-A11y-1'); // labels
    expect(addedIds).toContain('AC-A11y-3'); // error announcement
  });

  it('should provide justification for each added AC', async () => {
    const result = await fixStory(baseInput);
    
    expect(result.justifications.length).toBeGreaterThan(0);
    
    for (const j of result.justifications) {
      expect(j).toHaveProperty('acId');
      expect(j).toHaveProperty('wcagCriterion');
      expect(j).toHaveProperty('wcagTitle');
      expect(j).toHaveProperty('rationale');
      expect(j).toHaveProperty('tierImpact');
      expect(j.wcagCriterion).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });

  it('should include WCAG criterion and title in justifications', async () => {
    const result = await fixStory(baseInput);
    
    const labelJustification = result.justifications.find(j => j.acId === 'AC-A11y-1');
    expect(labelJustification).toBeDefined();
    expect(labelJustification!.wcagCriterion).toBe('1.3.1');
    expect(labelJustification!.wcagTitle).toContain('Info and Relationships');
  });

  it('should include tier impact in justifications', async () => {
    const result = await fixStory(baseInput);
    
    for (const j of result.justifications) {
      expect(j.tierImpact).toBeDefined();
      expect(typeof j.tierImpact.automatedTestGeneration).toBe('boolean');
      expect(typeof j.tierImpact.regressionATTests).toBe('boolean');
      expect(typeof j.tierImpact.manualDevTests).toBe('boolean');
      expect(typeof j.tierImpact.manualATTests).toBe('boolean');
    }
  });

  it('should generate corrected story with accessibility ACs section', async () => {
    const result = await fixStory(baseInput);
    
    expect(result.correctedStory).toContain('Accessibility Acceptance Criteria');
    expect(result.correctedStory).toContain('AC-A11y-1');
    expect(result.correctedStory).toContain('programmatically associated labels');
  });

  it('should handle weak ACs by making them testable', async () => {
    const input: StoryInput = {
      ...baseInput,
      existingACs: [
        ...baseInput.existingACs!,
        {
          id: 'AC-4',
          text: 'Form is accessible',
          wcagCriteria: [],
          testable: false
        }
      ]
    };
    
    const result = await fixStory(input);
    
    // Should have modified the vague AC
    const modifiedDiffs = result.diff.filter(d => d.type === 'modified');
    expect(modifiedDiffs.length).toBeGreaterThan(0);
  });
});