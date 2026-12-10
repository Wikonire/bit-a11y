/**
 * @bit-a11y/a11y-quality-shared
 * WCAG Test-Type Coverage Mapping
 * Deterministic: which test type(s) can verify each criterion
 * 
 * automatedTestGeneration: Automated (axe-core + Playwright)
 * regressionATTests: Screenreader regression (Guidepup: NVDA/VoiceOver/Orca)
 * manualDevTests: Developers (manual DoD + User Journey)
 * manualATTests: Paid disabled experts (acceptance-critical)
 */

export interface TierCoverage {
  automatedTestGeneration: boolean;
  regressionATTests: boolean;
  manualDevTests: boolean;
  manualATTests: boolean;
}

/**
 * Test-Type Coverage Mapping per WCAG Criterion
 * Deterministic: which test type(s) can verify each criterion
 */
export const WCAG_TIER_COVERAGE: Record<string, TierCoverage> = {
  // Perceivable
  '1.1.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // alt text - axe + SR + manual
  '1.2.1': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // media alt - manual
  '1.2.2': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: false, manualATTests: true }, // captions - SR + expert
  '1.2.3': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // audio desc - manual
  '1.2.4': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: false, manualATTests: true }, // live captions - expert
  '1.2.5': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // audio desc AA - manual
  '1.3.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // info/relationships - axe (labels, headers) + SR + manual
  '1.3.2': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true }, // meaningful sequence - SR + manual
  '1.3.3': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true }, // sensory - SR + manual
  '1.3.4': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // orientation - axe + manual
  '1.3.5': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // input purpose - axe (autocomplete) + manual
  '1.3.6': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // identify purpose AAA - manual
  '1.4.1': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: true },  // use of color - custom axe + manual + expert
  '1.4.2': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: false }, // audio control - SR + manual
  '1.4.3': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // contrast - axe + manual
  '1.4.4': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: true },  // resize text - axe (zoom) + manual + expert
  '1.4.5': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // images of text - axe + SR + manual
  '1.4.10': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: true }, // reflow - Playwright zoom 200% + manual + expert
  '1.4.11': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // non-text contrast - axe + manual
  '1.4.12': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // text spacing - axe + manual
  '1.4.13': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: false }, // hover/focus - axe + SR + manual

  // Operable
  '2.1.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // keyboard - axe + SR + manual + expert
  '2.1.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // no keyboard trap - axe + SR + manual
  '2.1.4': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true }, // key shortcuts - SR + manual
  '2.2.1': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // timing - manual
  '2.2.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // pause/stop/hide - axe + SR + manual
  '2.3.1': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // flashes - axe + manual
  '2.3.2': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // flashes AAA - manual
  '2.3.3': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // animation AAA - manual
  '2.4.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // bypass blocks - axe (skip link) + SR + manual
  '2.4.2': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // page titled - axe + manual
  '2.4.3': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // focus order - axe + SR + manual
  '2.4.4': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // link purpose - axe + SR + manual
  '2.4.5': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // multiple ways - manual
  '2.4.6': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // headings/labels - axe + SR + manual
  '2.4.7': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: false }, // focus visible - axe + SR + manual
  '2.4.11': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // focus not obscured - axe/Playwright + manual
  '2.4.12': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // focus not obscured AAA - manual
  '2.4.13': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // focus appearance AAA - manual
  '2.5.1': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true },  // pointer gestures - SR + manual + expert
  '2.5.2': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: false }, // pointer cancellation - SR + manual
  '2.5.3': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // label in name - axe + SR + manual
  '2.5.4': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true },  // motion actuation - SR + manual
  '2.5.5': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // target size AAA - manual + expert
  '2.5.6': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // concurrent input AAA - manual
  '2.5.7': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true },  // dragging - SR + manual + expert
  '2.5.8': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // target size min - axe + manual

  // Understandable
  '3.1.1': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // lang of page - axe + manual
  '3.1.2': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // lang of parts - axe + manual
  '3.2.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: false }, // on focus - axe + SR + manual
  '3.2.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: false }, // on input - axe + SR + manual
  '3.2.3': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // consistent nav - manual
  '3.2.4': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // consistent ID - manual
  '3.2.5': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // change on request AAA - manual
  '3.2.6': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: false }, // consistent help - manual
  '3.3.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // error identification - axe + SR + manual + expert
  '3.3.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // labels/instructions - axe + SR + manual + expert
  '3.3.3': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true }, // error suggestion - SR + manual + expert
  '3.3.4': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // error prevention - manual + expert
  '3.3.5': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true }, // error prevention AAA - manual + expert
  '3.3.6': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // accessible auth - axe + SR + manual
  '3.3.7': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false }, // redundant entry - axe + manual
  '3.3.8': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // accessible auth min - axe + SR + manual

  // Robust
  '4.1.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },  // name/role/value - axe + SR + manual + expert
  '4.1.3': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: false, manualATTests: true }, // status messages - SR + expert
};

/**
 * Gets tier coverage for a criterion
 */
export function getTierCoverage(criterionId: string): TierCoverage {
  return WCAG_TIER_COVERAGE[criterionId] ?? { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true };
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