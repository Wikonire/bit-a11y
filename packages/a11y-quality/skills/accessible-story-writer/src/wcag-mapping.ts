/**
 * @bit-a11y/accessible-story-writer — WCAG Mapping
 * Deterministic WCAG 2.2 AA criteria registry with Three-Tier coverage
 * Source: @bit-a11y/a11y-quality-shared WCAG_CRITERIA
 */

import type { WCAGCriterionRef, TierCoverage } from './types.js';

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

// Three-Tier Coverage Mapping per WCAG Criterion
// Deterministic: which tier(s) can verify each criterion
export const WCAG_TIER_COVERAGE: Record<string, TierCoverage> = {
  // Perceivable
  '1.1.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // alt text - axe + SR + manual
  '1.2.1': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // media alt - manual
  '1.2.2': { tier1: false, tier2: true, tier3a: false, tier3b: true }, // captions - SR + expert
  '1.2.3': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // audio desc - manual
  '1.2.4': { tier1: false, tier2: true, tier3a: false, tier3b: true }, // live captions - expert
  '1.2.5': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // audio desc AA - manual
  '1.3.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // info/relationships - axe (labels, headers) + SR + manual
  '1.3.2': { tier1: false, tier2: true, tier3a: true, tier3b: true }, // meaningful sequence - SR + manual
  '1.3.3': { tier1: false, tier2: true, tier3a: true, tier3b: true }, // sensory - SR + manual
  '1.3.4': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // orientation - axe + manual
  '1.3.5': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // input purpose - axe (autocomplete) + manual
  '1.3.6': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // identify purpose AAA - manual
  '1.4.1': { tier1: true, tier2: false, tier3a: true, tier3b: true },  // use of color - custom axe + manual + expert
  '1.4.2': { tier1: false, tier2: true, tier3a: true, tier3b: false }, // audio control - SR + manual
  '1.4.3': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // contrast - axe + manual
  '1.4.4': { tier1: true, tier2: false, tier3a: true, tier3b: true },  // resize text - axe (zoom) + manual + expert
  '1.4.5': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // images of text - axe + SR + manual
  '1.4.10': { tier1: true, tier2: false, tier3a: true, tier3b: true }, // reflow - Playwright zoom 200% + manual + expert
  '1.4.11': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // non-text contrast - axe + manual
  '1.4.12': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // text spacing - axe + manual
  '1.4.13': { tier1: true, tier2: true, tier3a: true, tier3b: false }, // hover/focus - axe + SR + manual

  // Operable
  '2.1.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // keyboard - axe + SR + manual + expert
  '2.1.2': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // no keyboard trap - axe + SR + manual
  '2.1.4': { tier1: false, tier2: true, tier3a: true, tier3b: true }, // key shortcuts - SR + manual
  '2.2.1': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // timing - manual
  '2.2.2': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // pause/stop/hide - axe + SR + manual
  '2.3.1': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // flashes - axe + manual
  '2.3.2': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // flashes AAA - manual
  '2.3.3': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // animation AAA - manual
  '2.4.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // bypass blocks - axe (skip link) + SR + manual
  '2.4.2': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // page titled - axe + manual
  '2.4.3': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // focus order - axe + SR + manual
  '2.4.4': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // link purpose - axe + SR + manual
  '2.4.5': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // multiple ways - manual
  '2.4.6': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // headings/labels - axe + SR + manual
  '2.4.7': { tier1: true, tier2: true, tier3a: true, tier3b: false }, // focus visible - axe + SR + manual
  '2.4.11': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // focus not obscured - axe/Playwright + manual
  '2.4.12': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // focus not obscured AAA - manual
  '2.4.13': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // focus appearance AAA - manual
  '2.5.1': { tier1: false, tier2: true, tier3a: true, tier3b: true },  // pointer gestures - SR + manual + expert
  '2.5.2': { tier1: false, tier2: true, tier3a: true, tier3b: false }, // pointer cancellation - SR + manual
  '2.5.3': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // label in name - axe + SR + manual
  '2.5.4': { tier1: false, tier2: true, tier3a: true, tier3b: true },  // motion actuation - SR + manual
  '2.5.5': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // target size AAA - manual + expert
  '2.5.6': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // concurrent input AAA - manual
  '2.5.7': { tier1: false, tier2: true, tier3a: true, tier3b: true },  // dragging - SR + manual + expert
  '2.5.8': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // target size min - axe + manual

  // Understandable
  '3.1.1': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // lang of page - axe + manual
  '3.1.2': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // lang of parts - axe + manual
  '3.2.1': { tier1: true, tier2: true, tier3a: true, tier3b: false }, // on focus - axe + SR + manual
  '3.2.2': { tier1: true, tier2: true, tier3a: true, tier3b: false }, // on input - axe + SR + manual
  '3.2.3': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // consistent nav - manual
  '3.2.4': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // consistent ID - manual
  '3.2.5': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // change on request AAA - manual
  '3.2.6': { tier1: false, tier2: false, tier3a: true, tier3b: false }, // consistent help - manual
  '3.3.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // error identification - axe + SR + manual + expert
  '3.3.2': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // labels/instructions - axe + SR + manual + expert
  '3.3.3': { tier1: false, tier2: true, tier3a: true, tier3b: true }, // error suggestion - SR + manual + expert
  '3.3.4': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // error prevention - manual + expert
  '3.3.5': { tier1: false, tier2: false, tier3a: true, tier3b: true }, // error prevention AAA - manual + expert
  '3.3.6': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // accessible auth - axe + SR + manual
  '3.3.7': { tier1: true, tier2: false, tier3a: true, tier3b: false }, // redundant entry - axe + manual
  '3.3.8': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // accessible auth min - axe + SR + manual

  // Robust
  '4.1.2': { tier1: true, tier2: true, tier3a: true, tier3b: true },  // name/role/value - axe + SR + manual + expert
  '4.1.3': { tier1: false, tier2: true, tier3a: false, tier3b: true }, // status messages - SR + expert
};

// Severity mapping per criterion (for AC prioritization)
export const WCAG_SEVERITY: Record<string, 'critical' | 'high' | 'medium' | 'low'> = {
  // Critical: blocks access completely
  '1.1.1': 'critical',
  '1.3.1': 'critical',
  '2.1.1': 'critical',
  '2.4.1': 'critical',
  '2.4.3': 'critical',
  '3.3.1': 'critical',
  '3.3.2': 'critical',
  '4.1.2': 'critical',

  // High: significant barrier
  '1.2.2': 'high',
  '1.3.2': 'high',
  '1.4.1': 'high',
  '1.4.3': 'high',
  '1.4.4': 'high',
  '1.4.10': 'high',
  '2.1.2': 'high',
  '2.4.4': 'high',
  '2.4.6': 'high',
  '2.4.7': 'high',
  '2.4.11': 'high',
  '2.5.1': 'high',
  '2.5.8': 'high',
  '3.2.1': 'high',
  '3.2.2': 'high',
  '3.3.3': 'high',
  '3.3.4': 'high',
  '4.1.3': 'high',

  // Medium: usability issue
  '1.2.1': 'medium',
  '1.2.3': 'medium',
  '1.2.4': 'medium',
  '1.2.5': 'medium',
  '1.3.3': 'medium',
  '1.3.4': 'medium',
  '1.3.5': 'medium',
  '1.4.2': 'medium',
  '1.4.5': 'medium',
  '1.4.11': 'medium',
  '1.4.12': 'medium',
  '1.4.13': 'medium',
  '2.2.1': 'medium',
  '2.2.2': 'medium',
  '2.3.1': 'medium',
  '2.3.3': 'medium',
  '2.5.2': 'medium',
  '2.5.3': 'medium',
  '2.5.4': 'medium',
  '2.5.7': 'medium',
  '3.1.1': 'medium',
  '3.1.2': 'medium',
  '3.2.3': 'medium',
  '3.2.4': 'medium',
  '3.2.6': 'medium',
  '3.3.6': 'medium',
  '3.3.7': 'medium',
  '3.3.8': 'medium',

  // Low: enhancement / AAA
  '1.3.6': 'low',
  '2.1.4': 'low',
  '2.3.2': 'low',
  '2.4.5': 'low',
  '2.4.12': 'low',
  '2.4.13': 'low',
  '2.5.5': 'low',
  '2.5.6': 'low',
  '3.2.5': 'low',
  '3.3.5': 'low',
};

export function getTierCoverage(criterionId: string): TierCoverage {
  return WCAG_TIER_COVERAGE[criterionId] ?? { tier1: false, tier2: false, tier3a: true, tier3b: true };
}

export function getSeverity(criterionId: string): 'critical' | 'high' | 'medium' | 'low' {
  return WCAG_SEVERITY[criterionId] ?? 'medium';
}

export function getCriterion(criterionId: string): WCAGCriterionRef | undefined {
  return WCAG_CRITERIA.find(c => c.id === criterionId);
}

export function getAllCriteria(): WCAGCriterionRef[] {
  return WCAG_CRITERIA;
}

export function filterByLevel(level: 'A' | 'AA'): WCAGCriterionRef[] {
  return WCAG_CRITERIA.filter(c => c.level === level);
}

export function filterByPrinciple(principle: WCAGCriterionRef['principle']): WCAGCriterionRef[] {
  return WCAG_CRITERIA.filter(c => c.principle === principle);
}

// Demand groups -> WCAG criteria.
// Need-based, not disability-based (SKILL_CAPABILITY_CARDS.md, B2 rule).
// Project decision; not a standard. Unknown groups return no criteria.
export function getPersonaCriteria(personas: string[]): string[] {
  const personaMap: Record<string, string[]> = {
    screen_reader_navigation: ['1.1.1', '1.3.1', '2.4.1', '2.4.3', '2.4.4', '2.4.6', '3.3.1', '3.3.2', '4.1.2', '4.1.3'],
    keyboard_navigation: ['2.1.1', '2.1.2', '2.4.1', '2.4.3', '2.4.7', '2.4.11', '2.5.1', '2.5.8'],
    zoom_reflow: ['1.4.4', '1.4.10', '1.4.12', '2.4.3', '2.4.7'],
    high_contrast: ['1.4.3', '1.4.11'],
    reduced_motion: ['2.2.2', '2.3.3'],
    voice_control: ['2.1.1', '2.5.1', '2.5.3', '4.1.2'],
    switch_control: ['2.1.1', '2.1.2', '2.1.4', '2.4.3', '2.5.1'],
    cognitive_load: ['3.2.1', '3.2.2', '3.3.1', '3.3.2', '3.3.3', '3.3.4'],
    captions_transcripts: ['1.2.1', '1.2.2', '1.2.4', '1.2.5'],
    color_independent: ['1.4.1'],
  };
  return personas.flatMap(p => personaMap[p] ?? []);
}