/**
 * Shared tier coverage helpers for accessible-story-writer.
 */

import type { TierCoverage } from './types.js';
import { getTierCoverage } from '@bit-a11y/a11y-quality-shared';

export const STORY_TIER_COVERAGE_MAP: Record<string, TierCoverage> = {
  '1.1.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '1.3.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '1.4.1': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: true },
  '1.4.3': { automatedTestGeneration: true, regressionATTests: false, manualDevTests: true, manualATTests: false },
  '1.4.10': { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true },
  '2.1.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '2.4.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '2.4.3': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '2.4.4': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '2.4.6': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '2.4.7': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: false },
  '3.3.1': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '3.3.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '4.1.2': { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
  '4.1.3': { automatedTestGeneration: false, regressionATTests: true, manualDevTests: false, manualATTests: true },
};

const DEFAULT_TIER: TierCoverage = { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true };

export function mergeTierCoverage(coverage: TierCoverage[]): TierCoverage {
  return {
    automatedTestGeneration: coverage.some(tierCoverage => tierCoverage.automatedTestGeneration),
    regressionATTests: coverage.some(tierCoverage => tierCoverage.regressionATTests),
    manualDevTests: coverage.some(tierCoverage => tierCoverage.manualDevTests),
    manualATTests: coverage.some(tierCoverage => tierCoverage.manualATTests)
  };
}

export function computeStoryTierCoverage(criteria: string[]): TierCoverage {
  const coverage = criteria.map(_c => {
    const criterion = criteria[0];
    return criterion ? STORY_TIER_COVERAGE_MAP[criterion] ?? DEFAULT_TIER : DEFAULT_TIER;
  });
  return mergeTierCoverage(coverage);
}

export function computeTierCoverageForCriteria(criteria: string[]): TierCoverage {
  return mergeTierCoverage(criteria.map(getTierCoverage));
}
