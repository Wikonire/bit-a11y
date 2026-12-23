/**
 * WCAG Criterion to axe-core Tags Mapping.
 * Maps WCAG 2.1/2.2 criteria to axe-core rule tags for targeted testing
 */

import { WCAG_CRITERIA } from './criteria-registry.js';

const CRITERION_BY_COMPACT_TAG = new Map<string, string>(
  WCAG_CRITERIA.map(criterion => [criterion.id.replace(/\./g, ''), criterion.id])
);

/**
 * Derives all WCAG criteria from axe-core rule tags such as wcag141.
 * Returns an empty array for best-practice rules without a WCAG tag.
 */
export function getWcagCriteriaFromAxeTags(tags: string[]): string[] {
  const criteria: string[] = [];
  for (const tag of tags) {
    const match = tag.match(/^wcag(\d+)$/);
    if (!match) continue;
    const criterion = CRITERION_BY_COMPACT_TAG.get(match[1] ?? '');
    if (criterion && !criteria.includes(criterion)) criteria.push(criterion);
  }
  return criteria;
}

/**
 * Derives the first WCAG criterion from axe-core rule tags such as wcag141.
 * Returns undefined for best-practice rules without a WCAG tag.
 */
export function getWcagCriterionFromAxeTags(tags: string[]): string | undefined {
  return getWcagCriteriaFromAxeTags(tags)[0];
}

export const WCAG_TO_AXE_TAGS: Record<string, string[]> = {
  // 1.1.1 Non-text Content
  '1.1.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'section508', 'section508.22.a'],

  // 1.2.1 Audio-only and Video-only
  '1.2.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.2.2 Captions (Prerecorded)
  '1.2.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.2.3 Audio Description or Media Alternative
  '1.2.3': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.2.4 Captions (Live)
  '1.2.4': ['wcag2aa', 'wcag21aa'],

  // 1.2.5 Audio Description (Prerecorded)
  '1.2.5': ['wcag2aa', 'wcag21aa'],

  // 1.3.1 Info and Relationships
  '1.3.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'section508', 'section508.22.a'],

  // 1.3.2 Meaningful Sequence
  '1.3.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.3.3 Sensory Characteristics
  '1.3.3': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.3.4 Orientation
  '1.3.4': ['wcag2aa', 'wcag21aa'],

  // 1.3.5 Identify Input Purpose
  '1.3.5': ['wcag2aa', 'wcag21aa'],

  // 1.4.1 Use of Color
  '1.4.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.4.2 Audio Control
  '1.4.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 1.4.3 Contrast (Minimum)
  '1.4.3': ['wcag2aa', 'wcag21aa', 'section508', 'section508.22.a'],

  // 1.4.4 Resize Text
  '1.4.4': ['wcag2aa', 'wcag21aa'],

  // 1.4.5 Images of Text
  '1.4.5': ['wcag2aa', 'wcag21aa'],

  // 1.4.10 Reflow
  '1.4.10': ['wcag2aa', 'wcag21aa'],

  // 1.4.11 Non-text Contrast
  '1.4.11': ['wcag2aa', 'wcag21aa'],

  // 1.4.12 Text Spacing
  '1.4.12': ['wcag2aa', 'wcag21aa'],

  // 1.4.13 Content on Hover or Focus
  '1.4.13': ['wcag2aa', 'wcag21aa'],

  // 2.1.1 Keyboard
  '2.1.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'section508', 'section508.22.a'],

  // 2.1.2 No Keyboard Trap
  '2.1.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.1.4 Character Key Shortcuts
  '2.1.4': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.2.1 Timing Adjustable
  '2.2.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.2.2 Pause, Stop, Hide
  '2.2.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.3.1 Three Flashes or Below
  '2.3.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.4.1 Bypass Blocks
  '2.4.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'section508', 'section508.22.a'],

  // 2.4.2 Page Titled
  '2.4.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.4.3 Focus Order
  '2.4.3': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.4.4 Link Purpose (In Context)
  '2.4.4': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.4.5 Multiple Ways
  '2.4.5': ['wcag2aa', 'wcag21aa'],

  // 2.4.6 Headings and Labels
  '2.4.6': ['wcag2aa', 'wcag21aa'],

  // 2.4.7 Focus Visible
  '2.4.7': ['wcag2aa', 'wcag21aa'],

  // 2.5.1 Pointer Gestures
  '2.5.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.5.2 Pointer Cancellation
  '2.5.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.5.3 Label in Name
  '2.5.3': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.5.4 Motion Actuation
  '2.5.4': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 2.5.7 Dragging Movements (WCAG 2.2)
  '2.5.7': ['wcag2aa', 'wcag22aa'],

  // 2.5.8 Target Size (Minimum) (WCAG 2.2)
  '2.5.8': ['wcag2aa', 'wcag22aa'],

  // 3.1.1 Language of Page
  '3.1.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 3.1.2 Language of Parts
  '3.1.2': ['wcag2aa', 'wcag21aa'],

  // 3.2.1 On Focus
  '3.2.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 3.2.2 On Input
  '3.2.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 3.2.3 Consistent Navigation
  '3.2.3': ['wcag2aa', 'wcag21aa'],

  // 3.2.4 Consistent Identification
  '3.2.4': ['wcag2aa', 'wcag21aa'],

  // 3.2.6 Consistent Help (WCAG 2.2)
  '3.2.6': ['wcag2a', 'wcag22aa'],

  // 3.3.1 Error Identification
  '3.3.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 3.3.2 Labels or Instructions
  '3.3.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 3.3.3 Error Suggestion
  '3.3.3': ['wcag2aa', 'wcag21aa'],

  // 3.3.4 Error Prevention (Legal, Financial, Data)
  '3.3.4': ['wcag2aa', 'wcag21aa'],

  // 3.3.7 Redundant Entry (WCAG 2.2)
  '3.3.7': ['wcag2a', 'wcag22aa'],

  // 3.3.8 Accessible Authentication (Minimum) (WCAG 2.2)
  '3.3.8': ['wcag2aa', 'wcag22aa'],

  // 4.1.1 Parsing
  '4.1.1': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],

  // 4.1.2 Name, Role, Value
  '4.1.2': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'section508', 'section508.22.a'],

  // 4.1.3 Status Messages
  '4.1.3': ['wcag2aa', 'wcag21aa'],
};

/**
 * Gets axe tags for a WCAG criterion
 */
export function getAxeTagsForCriterion(criterionId: string): string[] {
  return WCAG_TO_AXE_TAGS[criterionId] || ['wcag2aa'];
}

/**
 * Gets axe tags for multiple WCAG criteria (unique, merged)
 */
export function getAxeTagsForCriteria(criteria: string[]): string[] {
  const tags = new Set<string>();
  for (const criterion of criteria) {
    getAxeTagsForCriterion(criterion).forEach((tag) => tags.add(tag));
  }
  return Array.from(tags);
}

/**
 * Default axe tags for WCAG 2.1 AA.
 * Includes the Level A tags: in axe a tag selects only rules that carry it,
 * so wcag2aa alone skips image-alt, label, button-name and link-name.
 */
export const DEFAULT_WCAG21_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Default axe tags for WCAG 2.2 AA
 */
export const DEFAULT_WCAG22_AA_TAGS = [...DEFAULT_WCAG21_AA_TAGS, 'wcag22aa'];

/**
 * Rules that axe-core disables by default and that every run enables
 * (target-size is WCAG 2.2 AA but ships with enabled: false).
 */
export const ENABLED_AXE_RULES: Record<string, { enabled: boolean }> = {
  'target-size': { enabled: true },
};