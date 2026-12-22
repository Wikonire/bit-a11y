/**
 * @bit-a11y/accessible-story-writer — Review Tests
 */

import { describe, it, expect } from 'vitest';
import { reviewStory } from '../src/review.js';
import type { StoryInput} from '../src/types.js';

describe('reviewStory', () => {
  const baseInput: StoryInput = {
    story: `# Story: Contact Form\n**As a** user\n**I want** to submit a contact form\n**So that** I can request support\n\n## Acceptance Criteria\n- Form has name, email, subject, message fields\n- Submit button sends data\n- Success message shown`,
    demandCoverage: ['screen_reader_navigation', 'keyboard_navigation', 'zoom_reflow'],
    wcagLevel: 'wcag22-aa',
    existingACs: [
      {
        id: 'AC-1',
        text: 'Form has name, email, subject, message fields',
        wcagCriteria: [],
        testable: true
      },
      {
        id: 'AC-2',
        text: 'All inputs have labels',
        wcagCriteria: ['1.3.1', '3.3.2'],
        testable: true,
        tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true }
      },
      {
        id: 'AC-3',
        text: 'Submit button sends data',
        wcagCriteria: [],
        testable: true
      },
      {
        id: 'AC-4',
        text: 'Success message shown',
        wcagCriteria: [],
        testable: true
      },
      {
        id: 'AC-5',
        text: 'Form is accessible',
        wcagCriteria: [],
        testable: false
      }
    ]
  };

  it('should identify covered ACs', async () => {
    const result = await reviewStory(baseInput);
    
    expect(result.covered).toBeInstanceOf(Array);
    expect(result.covered.length).toBeGreaterThan(0);
    expect(result.covered[0]).toHaveProperty('acId');
    expect(result.covered[0]).toHaveProperty('wcagCriteria');
    expect(result.covered[0]).toHaveProperty('tierCoverage');
  });

  it('should identify missing critical ACs', async () => {
    const result = await reviewStory(baseInput);
    
    expect(result.missing).toBeInstanceOf(Array);
    expect(result.missing.length).toBeGreaterThan(0);
    
    const missingCriteria = result.missing.flatMap(missingAC => missingAC.wcagCriteria);
    expect(missingCriteria).toContain('4.1.3'); // error announcement
    expect(missingCriteria).toContain('2.4.7'); // focus visible
    expect(missingCriteria).toContain('1.4.10'); // zoom
  });

  it('should identify weak/untestable ACs', async () => {
    const result = await reviewStory(baseInput);
    
    expect(result.weak).toBeInstanceOf(Array);
    expect(result.weak.length).toBeGreaterThan(0);
    
    const vagueAC = result.weak.find(weakAC => weakAC.originalAC === 'Form is accessible');
    expect(vagueAC).toBeDefined();
    expect(vagueAC!.issue).toContain('untestable');
  });

  it('should provide three-tier gap analysis', async () => {
    const result = await reviewStory(baseInput);
    
    expect(result.threeTierGap).toBeInstanceOf(Array);
    expect(result.threeTierGap.length).toBe(4); // automatedTestGeneration, regressionATTests, manualDevTests, manualATTests
    
    for (const gap of result.threeTierGap) {
      expect(gap).toHaveProperty('tier');
      expect(gap).toHaveProperty('current');
      expect(gap).toHaveProperty('target');
      expect(gap).toHaveProperty('gapACs');
    }
  });

  it('should generate summary', async () => {
    const result = await reviewStory(baseInput);
    
    expect(result.summary).toBeDefined();
    expect(typeof result.summary).toBe('string');
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it('should flag AC without WCAG mapping', async () => {
    const result = await reviewStory(baseInput);
    
    const unmappedWeak = result.weak.find(weakAC => weakAC.issue.includes('WCAG criteria'));
    expect(unmappedWeak).toBeDefined();
  });
});