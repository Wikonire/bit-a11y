/**
 * @bit-a11y/accessible-story-writer — Review Mode
 * Gap analysis: missing ACs, missing WCAG criteria, weak testability
 */

import type { StoryInput, ReviewResult, ReviewItem, MissingAC, WeakAC, TierGap, TierCoverage, AcceptanceCriterion } from './types.js';
import { getDemandCoverageCriteria, ALL_DEMAND_COVERAGE } from './types.js';
import { AC_DEFINITIONS } from './extend.js';

export async function reviewStory(input: StoryInput): Promise<ReviewResult> {
  const { existingACs = [], demandCoverage = ALL_DEMAND_COVERAGE } = input;

  // Parse existing ACs for coverage
  const coveredCriteria = new Set<string>();
  const coveredACs: ReviewItem[] = [];

  for (const ac of existingACs) {
    if (ac.wcagCriteria?.length) {
      for (const criterion of ac.wcagCriteria) {
        coveredCriteria.add(criterion);
      }
    }
    if (ac.tierCoverage) {
      coveredACs.push({
        acId: ac.id,
        wcagCriteria: ac.wcagCriteria ?? [],
        tierCoverage: ac.tierCoverage
      });
    }
  }

  // Determine required ACs based on demand coverage areas (all mandatory)
  const requiredACs = AC_DEFINITIONS.filter(def => {
    if (demandCoverage.length === 0) return true;
    return def.wcagCriteria.some(criterion => getDemandCoverageCriteria(demandCoverage).includes(criterion));
  });

  // Find missing ACs
  const missing: MissingAC[] = [];
  for (const def of requiredACs) {
    const hasCoverage = def.wcagCriteria.some(criterion => coveredCriteria.has(criterion));
    if (!hasCoverage) {
      missing.push({
        gap: `Missing AC for ${def.wcagCriteria.join(', ')}: ${def.text}`,
        wcagCriteria: def.wcagCriteria,
        severity: def.severity,
        suggestedAC: {
          id: def.id,
          text: def.text,
          wcagCriteria: def.wcagCriteria,
          severity: def.severity,
          rationale: def.rationale,
          tierCoverage: computeTierCoverage(def.wcagCriteria),
          obliqueComponent: def.obliqueComponent
        }
      });
    }
  }

  // Find weak/untestable ACs
  const weak: WeakAC[] = [];
  for (const ac of existingACs) {
    if (!ac.testable && ac.text.toLowerCase().includes('accessible')) {
      weak.push({
        originalAC: ac.text,
        issue: 'Vague/untestable: "accessible" without specific criteria',
        suggestion: 'Split into specific testable ACs per WCAG criterion (e.g., label association, focus indicator, error announcement)'
      });
    }
    if (ac.text.toLowerCase().includes('screenreader') && !ac.wcagCriteria?.length) {
      weak.push({
        originalAC: ac.text,
        issue: 'Mentions screenreader but no WCAG criteria mapped',
        suggestion: 'Map to specific criteria: 1.3.1 (labels), 2.4.6 (headings), 4.1.3 (live regions)'
      });
    }
    if (!ac.wcagCriteria?.length && ac.text.length > 0) {
      weak.push({
        originalAC: ac.text,
        issue: 'No WCAG criteria mapped',
        suggestion: 'Map each AC to specific WCAG criterion IDs for traceability'
      });
    }
  }

  // Three-Tier Gap Analysis
  const threeTierGap = computeTierGaps(existingACs, requiredACs);

  const summary = generateSummary(missing.length, weak.length, threeTierGap);

  return {
    covered: coveredACs,
    missing,
    weak,
    threeTierGap,
    summary
  };
}

function computeTierCoverage(criteria: string[]): TierCoverage {
  const coverage = criteria.map(_c => {
    const map: Record<string, TierCoverage> = {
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
    const criterion = criteria[0];
    return criterion ? map[criterion] ?? { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true } : { automatedTestGeneration: false, regressionATTests: false, manualDevTests: true, manualATTests: true };
  });
  return {
    automatedTestGeneration: coverage.some(tierCoverage => tierCoverage.automatedTestGeneration),
    regressionATTests: coverage.some(tierCoverage => tierCoverage.regressionATTests),
    manualDevTests: coverage.some(tierCoverage => tierCoverage.manualDevTests),
    manualATTests: coverage.some(tierCoverage => tierCoverage.manualATTests)
  };
}

function computeTierGaps(existingACs: AcceptanceCriterion[], requiredACs: typeof AC_DEFINITIONS): TierGap[] {
  const tiers = ['automatedTestGeneration', 'regressionATTests', 'manualDevTests', 'manualATTests'] as const;
  const gaps: TierGap[] = [];

  for (const tier of tiers) {
    const required = requiredACs.filter(def => {
      const cov = computeTierCoverage(def.wcagCriteria);
      return cov[tier];
    }).length;

    const current = existingACs.filter(ac => {
      if (!ac.tierCoverage) return false;
      return ac.tierCoverage[tier];
    }).length;

    if (required > current) {
      gaps.push({
        tier,
        current,
        target: required,
        gapACs: requiredACs
          .filter(def => computeTierCoverage(def.wcagCriteria)[tier])
          .map(acDefinition => acDefinition.id)
      });
    } else {
      gaps.push({ tier, current, target: required, gapACs: [] });
    }
  }

  return gaps;
}

function generateSummary(missingCount: number, weakCount: number, tierGaps: TierGap[]): string {
  const parts = [];
  if (missingCount > 0) parts.push(`${missingCount} critical ACs missing`);
  if (weakCount > 0) parts.push(`${weakCount} weak/untestable ACs`);
  const totalGap = tierGaps.reduce((sum, gap) => sum + (gap.target - gap.current), 0);
  if (totalGap > 0) parts.push(`${totalGap} tier coverage gaps`);
  return parts.length > 0 ? parts.join('; ') : 'Story has good accessibility coverage';
}