/**
 * @bit-a11y/accessible-story-writer — WCAG Mapping
 * Deterministic WCAG 2.2 AA criteria registry with Three-Tier coverage
 * Source: @bit-a11y/a11y-quality-shared WCAG_CRITERIA
 */

import type { WCAGCriterionRef } from './types.js';
import { WCAG_TIER_COVERAGE, WCAG_SEVERITY, getTierCoverage, getSeverity } from '@bit-a11y/a11y-quality-shared';

export { WCAG_TIER_COVERAGE, WCAG_SEVERITY, getTierCoverage, getSeverity };

// WCAG 2.2 AA Criteria (57 active, 4.1.1 removed in 2.2)
export const WCAG_CRITERIA: WCAGCriterionRef[] = [
  // Principle 1: Perceivable
  { id: '1.1.1', title: 'Non-text Content', level: 'A', principle: 'perceivable' },
  { id: '1.2.1', title: 'Audio-only and Video-only (Prerecorded)', level: 'A', principle: 'perceivable' },
  { id: '1.2.2', title: 'Captions (Prerecorded)', level: 'A', principle: 'perceivable' },
  { id: '1.2.3', title: 'Audio Description or Media Alternative (Prerecorded)', level: 'A', principle: 'perceivable' },
  { id: '1.2.4', title: 'Captions (Live)', level: 'AA', principle: 'perceivable' },
  { id: '1.2.5', title: 'Audio Description (Prerecorded)', level: 'AA', principle: 'perceivable' },
  { id: '1.3.1', title: 'Info and Relationships', level: 'A', principle: 'perceivable' },
  { id: '1.3.2', title: 'Meaningful Sequence', level: 'A', principle: 'perceivable' },
  { id: '1.3.3', title: 'Sensory Characteristics', level: 'A', principle: 'perceivable' },
  { id: '1.3.4', title: 'Orientation', level: 'AA', principle: 'perceivable' },
  { id: '1.3.5', title: 'Identify Input Purpose', level: 'AA', principle: 'perceivable' },
  { id: '1.3.6', title: 'Identify Purpose', level: 'AAA', principle: 'perceivable' },
  { id: '1.4.1', title: 'Use of Color', level: 'A', principle: 'perceivable' },
  { id: '1.4.2', title: 'Audio Control', level: 'A', principle: 'perceivable' },
  { id: '1.4.3', title: 'Contrast (Minimum)', level: 'AA', principle: 'perceivable' },
  { id: '1.4.4', title: 'Resize Text', level: 'AA', principle: 'perceivable' },
  { id: '1.4.5', title: 'Images of Text', level: 'AA', principle: 'perceivable' },
  { id: '1.4.10', title: 'Reflow', level: 'AA', principle: 'perceivable' },
  { id: '1.4.11', title: 'Non-text Contrast', level: 'AA', principle: 'perceivable' },
  { id: '1.4.12', title: 'Text Spacing', level: 'AA', principle: 'perceivable' },
  { id: '1.4.13', title: 'Content on Hover or Focus', level: 'AA', principle: 'perceivable' },

  // Principle 2: Operable
  { id: '2.1.1', title: 'Keyboard', level: 'A', principle: 'operable' },
  { id: '2.1.2', title: 'No Keyboard Trap', level: 'A', principle: 'operable' },
  { id: '2.1.4', title: 'Character Key Shortcuts', level: 'A', principle: 'operable' },
  { id: '2.2.1', title: 'Timing Adjustable', level: 'A', principle: 'operable' },
  { id: '2.2.2', title: 'Pause, Stop, Hide', level: 'A', principle: 'operable' },
  { id: '2.3.1', title: 'Three Flashes or Below Threshold', level: 'A', principle: 'operable' },
  { id: '2.3.2', title: 'Three Flashes', level: 'AAA', principle: 'operable' },
  { id: '2.3.3', title: 'Animation from Interactions', level: 'AAA', principle: 'operable' },
  { id: '2.4.1', title: 'Bypass Blocks', level: 'A', principle: 'operable' },
  { id: '2.4.2', title: 'Page Titled', level: 'A', principle: 'operable' },
  { id: '2.4.3', title: 'Focus Order', level: 'A', principle: 'operable' },
  { id: '2.4.4', title: 'Link Purpose (In Context)', level: 'A', principle: 'operable' },
  { id: '2.4.5', title: 'Multiple Ways', level: 'AA', principle: 'operable' },
  { id: '2.4.6', title: 'Headings and Labels', level: 'AA', principle: 'operable' },
  { id: '2.4.7', title: 'Focus Visible', level: 'AA', principle: 'operable' },
  { id: '2.4.11', title: 'Focus Not Obscured (Minimum)', level: 'AA', principle: 'operable' },
  { id: '2.4.12', title: 'Focus Not Obscured (Enhanced)', level: 'AAA', principle: 'operable' },
  { id: '2.4.13', title: 'Focus Appearance', level: 'AAA', principle: 'operable' },
  { id: '2.5.1', title: 'Pointer Gestures', level: 'A', principle: 'operable' },
  { id: '2.5.2', title: 'Pointer Cancellation', level: 'A', principle: 'operable' },
  { id: '2.5.3', title: 'Label in Name', level: 'A', principle: 'operable' },
  { id: '2.5.4', title: 'Motion Actuation', level: 'A', principle: 'operable' },
  { id: '2.5.5', title: 'Target Size', level: 'AAA', principle: 'operable' },
  { id: '2.5.6', title: 'Concurrent Input Mechanisms', level: 'AAA', principle: 'operable' },
  { id: '2.5.7', title: 'Dragging Movements', level: 'AA', principle: 'operable' },
  { id: '2.5.8', title: 'Target Size (Minimum)', level: 'AA', principle: 'operable' },

  // Principle 3: Understandable
  { id: '3.1.1', title: 'Language of Page', level: 'A', principle: 'understandable' },
  { id: '3.1.2', title: 'Language of Parts', level: 'AA', principle: 'understandable' },
  { id: '3.2.1', title: 'On Focus', level: 'A', principle: 'understandable' },
  { id: '3.2.2', title: 'On Input', level: 'A', principle: 'understandable' },
  { id: '3.2.3', title: 'Consistent Navigation', level: 'AA', principle: 'understandable' },
  { id: '3.2.4', title: 'Consistent Identification', level: 'AA', principle: 'understandable' },
  { id: '3.2.5', title: 'Change on Request', level: 'AAA', principle: 'understandable' },
  { id: '3.2.6', title: 'Consistent Help', level: 'A', principle: 'understandable' },
  { id: '3.3.1', title: 'Error Identification', level: 'A', principle: 'understandable' },
  { id: '3.3.2', title: 'Labels or Instructions', level: 'A', principle: 'understandable' },
  { id: '3.3.3', title: 'Error Suggestion', level: 'AA', principle: 'understandable' },
  { id: '3.3.4', title: 'Error Prevention (Legal, Financial, Data)', level: 'AA', principle: 'understandable' },
  { id: '3.3.5', title: 'Error Prevention (All)', level: 'AAA', principle: 'understandable' },
  { id: '3.3.6', title: 'Accessible Authentication', level: 'A', principle: 'understandable' },
  { id: '3.3.7', title: 'Redundant Entry', level: 'A', principle: 'understandable' },
  { id: '3.3.8', title: 'Accessible Authentication (Minimum)', level: 'AA', principle: 'understandable' },

  // Principle 4: Robust
  { id: '4.1.2', title: 'Name, Role, Value', level: 'A', principle: 'robust' },
  { id: '4.1.3', title: 'Status Messages', level: 'AA', principle: 'robust' },
];

export function getCriterion(criterionId: string): WCAGCriterionRef | undefined {
  return WCAG_CRITERIA.find(criterion => criterion.id === criterionId);
}

export function getAllCriteria(): WCAGCriterionRef[] {
  return WCAG_CRITERIA;
}

export function filterByLevel(level: 'A' | 'AA'): WCAGCriterionRef[] {
  return WCAG_CRITERIA.filter(criterion => criterion.level === level);
}

export function filterByPrinciple(principle: WCAGCriterionRef['principle']): WCAGCriterionRef[] {
  return WCAG_CRITERIA.filter(criterion => criterion.principle === principle);
}