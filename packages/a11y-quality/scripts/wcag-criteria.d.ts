/**
 * @bit-a11y/a11y-quality – WCAG 2.1 Criteria Registry
 * Complete list of WCAG 2.1 Level A + AA criteria (50 total)
 * Used by coverage-matrix, fact-check, and other scripts
 */
import { WCAGCriterion } from '../src/types.js';
export declare const WCAG_CRITERIA: WCAGCriterion[];
export declare const WCAG_22_AA_CRITERIA: WCAGCriterion[];
export declare const WCAG_22_AA_BASELINE: WCAGCriterion[];
export declare const ALL_WCAG_CRITERIA: WCAGCriterion[];
export declare function getCriterion(id: string): WCAGCriterion | undefined;
export declare function getCriteriaByLevel(level: 'A' | 'AA' | 'AAA'): WCAGCriterion[];
export declare function getCriteriaByPrinciple(principle: WCAGCriterion['principle']): WCAGCriterion[];
export declare function isAdditionalCriterion(id: string): boolean;
//# sourceMappingURL=wcag-criteria.d.ts.map