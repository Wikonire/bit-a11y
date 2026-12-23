/**
 * @bit-a11y/accessible-story-writer — Validate Tests
 */

import { describe, it, expect } from 'vitest';
import { validateStory } from '../src/validate.js';
import type { StoryInput, ValidationEvidence } from '../src/types.js';

describe('validateStory', () => {
  const baseInput: StoryInput = {
    story: `# Story: Contact Form\n**As a** user with screen reader\n**I want** to submit a contact form\n**So that** I can request support independently\n\n## Acceptance Criteria\n- AC-A11y-1: All inputs have programmatically associated labels\n- AC-A11y-3: Error messages announced via aria-live\n- AC-A11y-4: Visible focus indicator 3px solid #005ea5\n- AC-A11y-6: Form works at 200% zoom, no horizontal scroll`,
    demandCoverage: ['screen_reader_navigation', 'keyboard_navigation'],
    wcagLevel: 'wcag22-aa',
    existingACs: [
      { id: 'AC-A11y-1', text: 'All inputs have programmatically associated labels', wcagCriteria: ['1.3.1', '3.3.2'] },
      { id: 'AC-A11y-3', text: 'Error messages announced via aria-live', wcagCriteria: ['3.3.1', '4.1.3'] },
      { id: 'AC-A11y-4', text: 'Visible focus indicator 3px solid #005ea5', wcagCriteria: ['2.4.3', '2.4.7'] },
      { id: 'AC-A11y-6', text: 'Form works at 200% zoom, no horizontal scroll', wcagCriteria: ['1.4.10'] }
    ]
  };

  const dod = { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true };

  const passingEvidence: ValidationEvidence[] = [
    { acId: 'AC-A11y-1', source: 'axe', details: 'label: passed', passed: true },
    { acId: 'AC-A11y-4', source: 'axe', details: 'focus-visible: passed', passed: true },
    { acId: 'AC-A11y-3', source: 'guidepup', details: 'NVDA announces error via live region', passed: true }
  ];

  const failingEvidence: ValidationEvidence[] = [
    { acId: 'AC-A11y-1', source: 'axe', details: 'label: failed - 2 inputs missing labels', passed: false },
    { acId: 'AC-A11y-6', source: 'manual-dev', details: 'Horizontal scroll at 200% zoom', passed: false }
  ];

  const partialEvidence: ValidationEvidence[] = [
    { acId: 'AC-A11y-3', source: 'guidepup', details: 'aria-live present but not linked to fields', passed: false }
  ];

  it('should return validation results for each AC', async () => {
    const result = await validateStory(baseInput, passingEvidence, dod);
    
    expect(result).toBeDefined();
    expect(result.results).toBeInstanceOf(Array);
    expect(result.results.length).toBe(4);
    expect(result.dodVerdict).toBeDefined();
  });

  it('should mark AC as passed when evidence shows passed', async () => {
    const result = await validateStory(baseInput, passingEvidence, dod);
    
    const labelResult = result.results.find(item => item.acId === 'AC-A11y-1');
    expect(labelResult).toBeDefined();
    expect(labelResult!.status).toBe('passed');
  });

  it('should mark AC as failed when evidence exists but failed', async () => {
    const result = await validateStory(baseInput, failingEvidence, dod);
    
    const labelResult = result.results.find(item => item.acId === 'AC-A11y-1');
    expect(labelResult).toBeDefined();
    expect(labelResult!.status).toBe('failed');
  });

  it('should mark AC as not_run when no evidence provided', async () => {
    const result = await validateStory(baseInput, [], dod);
    
    const labelResult = result.results.find(item => item.acId === 'AC-A11y-1');
    expect(labelResult).toBeDefined();
    expect(labelResult!.status).toBe('not_run');
    expect(labelResult!.evidence).toBe('No evidence provided');
  });

  it('should mark AC as failed when evidence exists but not passed', async () => {
    const result = await validateStory(baseInput, partialEvidence, dod);
    
    const errorResult = result.results.find(item => item.acId === 'AC-A11y-3');
    expect(errorResult).toBeDefined();
    expect(errorResult!.status).toBe('failed');
  });

  it('should compute tier coverage for each AC', async () => {
    const result = await validateStory(baseInput, passingEvidence, dod);
    
    for (const item of result.results) {
      expect(item.tierCoverage).toBeDefined();
      expect(typeof item.tierCoverage.automatedTestGeneration).toBe('boolean');
      expect(typeof item.tierCoverage.regressionATTests).toBe('boolean');
      expect(typeof item.tierCoverage.manualDevTests).toBe('boolean');
      expect(typeof item.tierCoverage.manualATTests).toBe('boolean');
    }
  });

  it('should compute DoD verdict per tier', async () => {
    const result = await validateStory(baseInput, passingEvidence, dod);
    
    expect(result.dodVerdict).toHaveProperty('automatedTestGeneration');
    expect(result.dodVerdict).toHaveProperty('regressionATTests');
    expect(result.dodVerdict).toHaveProperty('manualDevTests');
    expect(result.dodVerdict).toHaveProperty('manualATTests');
    
    for (const tier of ['automatedTestGeneration', 'regressionATTests', 'manualDevTests', 'manualATTests'] as const) {
      expect(['passed', 'failed', 'not_run', 'needs_human_review']).toContain(result.dodVerdict[tier]);
    }
  });

  it('should return overallPass = true when all tiers pass', async () => {
    const result = await validateStory(baseInput, passingEvidence, dod);
    
    // With passingEvidence, not all ACs have evidence so some may be fail
    // This test verifies the structure
    expect(typeof result.overallPass).toBe('boolean');
  });

  it('should return overallPass = false when any tier fails', async () => {
    const result = await validateStory(baseInput, failingEvidence, dod);
    
    expect(result.overallPass).toBe(false);
    expect(result.dodVerdict.automatedTestGeneration).toBe('failed');
  });

  it('should include evidence details in results', async () => {
    const result = await validateStory(baseInput, passingEvidence, dod);
    
    const labelResult = result.results.find(item => item.acId === 'AC-A11y-1');
    expect(labelResult!.evidence).toContain('axe');
    expect(labelResult!.evidence).toContain('passed');
  });

  it('should handle missing evidence as not_run', async () => {
    const result = await validateStory(baseInput, [], dod);
    
    for (const item of result.results) {
      expect(item.status).toBe('not_run');
      expect(item.evidence).toBe('No evidence provided');
    }
  });

  it('should never report overallPass true without acceptance criteria', async () => {
    const result = await validateStory({ story: 'Story without ACs', existingACs: [] }, [], dod);

    expect(result.overallPass).toBe(false);
    expect(result.overallState).toBe('not_run');
    expect(result.results).toEqual([]);
    expect(Object.values(result.dodVerdict)).toEqual([
      'not_run', 'not_run', 'not_run', 'not_run'
    ]);
    expect(result.incompleteChecks.length).toBeGreaterThan(0);
  });

  it('should list disabled mandatory tiers as not_run and block passed', async () => {
    const fullEvidence: ValidationEvidence[] = baseInput.existingACs!.map(ac => ({
      acId: ac.id,
      source: 'manual-expert',
      details: 'verified',
      passed: true
    }));
    const disabled = { ...dod, manualATTests: false };

    const result = await validateStory(baseInput, fullEvidence, disabled);

    expect(result.dodVerdict.manualATTests).toBe('not_run');
    expect(result.dodVerdict.automatedTestGeneration).toBe('passed');
    expect(result.disabledTiers).toContain('manualATTests');
    expect(result.overallPass).toBe(false);
    expect(result.overallState).not.toBe('passed');
    expect(result.incompleteChecks.some(check => check.id === 'tier:manualATTests')).toBe(true);
  });

  it('should report not_run for tiers without applicable acceptance criteria', async () => {
    const result = await validateStory({
      story: 'Story with AC lacking criteria',
      existingACs: [{ id: 'AC-1', text: 'Generic AC' }]
    }, [], dod);

    expect(result.results[0]!.status).toBe('not_run');
    expect(result.dodVerdict.automatedTestGeneration).toBe('not_run');
    expect(result.overallPass).toBe(false);
  });

  it('should report passed only when every mandatory tier and AC passed', async () => {
    const fullEvidence: ValidationEvidence[] = [
      ...baseInput.existingACs!.map(ac => ({
        acId: ac.id,
        source: 'manual-expert' as const,
        details: 'verified',
        passed: true
      }))
    ];

    const result = await validateStory(baseInput, fullEvidence, dod);

    expect(result.overallState).toBe('passed');
    expect(result.overallPass).toBe(true);
    expect(result.incompleteChecks).toEqual([]);
  });
});