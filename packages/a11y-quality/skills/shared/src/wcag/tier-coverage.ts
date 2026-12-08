/**
 * @bit-a11y/a11y-quality-shared
 * WCAG Three-Tier Coverage Mapping
 * Deterministic: which tier(s) can verify each criterion
 * 
 * Tier 1: Automated (axe-core + Playwright)
 * Tier 2: Screenreader (Guidepup: NVDA/VoiceOver/Orca)
 * Tier 3a: Developers (manual DoD + User Journey)
 * Tier 3b: Paid disabled experts (acceptance-critical)
 */

export interface TierCoverage {
  tier1: boolean;
  tier2: boolean;
  tier3a: boolean;
  tier3b: boolean;
}

/**
 * Three-Tier Coverage Mapping per WCAG Criterion
 * Deterministic: which tier(s) can verify each criterion
 */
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

/**
 * Gets tier coverage for a criterion
 */
export function getTierCoverage(criterionId: string): TierCoverage {
  return WCAG_TIER_COVERAGE[criterionId] ?? { tier1: false, tier2: false, tier3a: true, tier3b: true };
}

/**
 * Severity mapping per criterion (for AC prioritization)
 */
export type Severity = 'critical' | 'high' | 'medium' | 'low';

export const WCAG_SEVERITY: Record<string, Severity> = {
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

/**
 * Gets severity for a criterion
 */
export function getSeverity(criterionId: string): Severity {
  return WCAG_SEVERITY[criterionId] ?? 'medium';
}