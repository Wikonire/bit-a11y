/**
 * @bit-a11y/a11y-quality – WCAG Criteria Registry
 * Re-exports from @bit-a11y/a11y-quality-shared (single source of truth)
 * Types are exported from types.ts to avoid duplicate exports
 */

export {
  WCAG_CRITERIA,
  WCAG_22_AA_CRITERIA,
  WCAG_22_AA_BASELINE,
  WCAG_22_ACTIVE_CRITERIA,
  ALL_WCAG_CRITERIA,
  ECH0059_V3_BASELINE,
  getCriterion,
  getCriterionWithProfile,
  getCriteriaByLevel,
  getCriteriaByPrinciple,
  getCriteriaByProfile,
  isAdditionalCriterion,
  isCriterionActiveInWCAG22,
  isCriterionInProfile,
} from '@bit-a11y/a11y-quality-shared';
// Types (WCAGProfile, WCAGCriterion, WCAGLevel, WCAGVersion) are exported from types.ts