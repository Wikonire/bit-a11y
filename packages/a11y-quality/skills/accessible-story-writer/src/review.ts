/**
 * @bit-a11y/accessible-story-writer — Review Mode
 * Gap analysis: missing ACs, missing WCAG criteria, weak testability
 */

import type { StoryInput, ReviewResult, ReviewItem, MissingAC, WeakAC, TierGap, TierCoverage, AcceptanceCriterion } from './types.js';
import { getPersonaCriteria } from './wcag-mapping.js';
import { DEFAULT_PERSONAS } from './types.js';
import { AC_DEFINITIONS } from './extend.js';

export async function reviewStory(input: StoryInput): Promise<ReviewResult> {
  const { existingACs = [], personas = DEFAULT_PERSONAS } = input;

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

  // Determine required ACs based on personas
  const requiredACs = AC_DEFINITIONS.filter(def => {
    if (personas.length === 0) return true;
    return def.wcagCriteria.some(c => getPersonaCriteria(personas).includes(c));
  });

  // Find missing ACs
  const missing: MissingAC[] = [];
  for (const def of requiredACs) {
    const hasCoverage = def.wcagCriteria.some(c => coveredCriteria.has(c));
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
    const map: Record<string, { tier1: boolean; tier2: boolean; tier3a: boolean; tier3b: boolean }> = {
      '1.1.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '1.3.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '1.4.1': { tier1: true, tier2: false, tier3a: true, tier3b: true },
      '1.4.3': { tier1: true, tier2: false, tier3a: true, tier3b: false },
      '1.4.10': { tier1: false, tier2: false, tier3a: true, tier3b: true },
      '2.1.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '2.4.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '2.4.3': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '2.4.4': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '2.4.6': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '2.4.7': { tier1: true, tier2: true, tier3a: true, tier3b: false },
      '3.3.1': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '3.3.2': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '4.1.2': { tier1: true, tier2: true, tier3a: true, tier3b: true },
      '4.1.3': { tier1: false, tier2: true, tier3a: false, tier3b: true },
    };
    const criterion = criteria[0];
    return criterion ? map[criterion] ?? { tier1: false, tier2: false, tier3a: true, tier3b: true } : { tier1: false, tier2: false, tier3a: true, tier3b: true };
  });
  return {
    tier1: coverage.some(c => c.tier1),
    tier2: coverage.some(c => c.tier2),
    tier3a: coverage.some(c => c.tier3a),
    tier3b: coverage.some(c => c.tier3b)
  };
}

function computeTierGaps(existingACs: AcceptanceCriterion[], requiredACs: typeof AC_DEFINITIONS): TierGap[] {
  const tiers = ['1', '2', '3a', '3b'] as const;
  const gaps: TierGap[] = [];

  for (const tier of tiers) {
    const required = requiredACs.filter(def => {
      const cov = computeTierCoverage(def.wcagCriteria);
      return cov[`tier${tier}` as keyof TierCoverage];
    }).length;

    const current = existingACs.filter(ac => {
      if (!ac.tierCoverage) return false;
      return ac.tierCoverage[`tier${tier}` as keyof TierCoverage];
    }).length;

    if (required > current) {
      gaps.push({
        tier,
        current,
        target: required,
        gapACs: requiredACs
          .filter(def => computeTierCoverage(def.wcagCriteria)[`tier${tier}` as keyof TierCoverage])
          .map(d => d.id)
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
  const totalGap = tierGaps.reduce((sum, g) => sum + (g.target - g.current), 0);
  if (totalGap > 0) parts.push(`${totalGap} tier coverage gaps`);
  return parts.length > 0 ? parts.join('; ') : 'Story has good accessibility coverage';
}