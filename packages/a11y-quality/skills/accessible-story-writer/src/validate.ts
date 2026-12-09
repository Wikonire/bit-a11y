/**
 * @bit-a11y/accessible-story-writer — Validate Mode
 * Pass/Fail per AC against DoD with evidence and tier coverage
 */

import type { StoryInput, ValidationResult, ValidationItem, DoDVerdict, TierCoverage, AccessibilityAC, ValidationEvidence } from './types.js';

export async function validateStory(
  input: StoryInput,
  evidence: ValidationEvidence[],
  dod: { tier1: boolean; tier2: boolean; manualDevTests: boolean; manualATTests: boolean }
): Promise<ValidationResult> {
  const { existingACs = [] } = input;

  // Build AC list with tier coverage
  const acsWithCoverage: AccessibilityAC[] = existingACs.map(ac => ({
    id: ac.id,
    text: ac.text,
    wcagCriteria: ac.wcagCriteria ?? [],
    severity: 'medium' as const,
    rationale: '',
    tierCoverage: ac.tierCoverage ?? computeTierCoverage(ac.wcagCriteria ?? []),
    obliqueComponent: undefined
  }));

  // Validate each AC against evidence
  const results: ValidationItem[] = acsWithCoverage.map(ac => {
    const acEvidence = evidence.filter(e => e.acId === ac.id);
    const passed = acEvidence.some(e => e.passed);
    const partial = !passed && acEvidence.length > 0;

    return {
      acId: ac.id,
      status: passed ? 'pass' : partial ? 'partial' : 'fail',
      evidence: acEvidence.length > 0
        ? acEvidence.map(e => `${e.source}: ${e.details}`).join('; ')
        : 'No evidence provided',
      tierCoverage: ac.tierCoverage
    };
  });

  // Compute DoD verdict per tier
  const dodVerdict = computeDoDVerdict(results, acsWithCoverage, dod);

  const overallPass = Object.values(dodVerdict).every(v => v === 'pass');

  return {
    results,
    dodVerdict,
    overallPass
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
    automatedTestGeneration: coverage.some(c => c.automatedTestGeneration),
    regressionATTests: coverage.some(c => c.regressionATTests),
    manualDevTests: coverage.some(c => c.manualDevTests),
    manualATTests: coverage.some(c => c.manualATTests)
  };
}

function computeDoDVerdict(
  results: ValidationItem[],
  acs: AccessibilityAC[],
  dod: { tier1: boolean; tier2: boolean; manualDevTests: boolean; manualATTests: boolean }
): DoDVerdict {
  const tiers: Array<keyof TierCoverage> = ['automatedTestGeneration', 'regressionATTests', 'manualDevTests', 'manualATTests'];
  const verdict: DoDVerdict = { automatedTestGeneration: 'pass', regressionATTests: 'pass', manualDevTests: 'pass', manualATTests: 'pass' };

  for (const tier of tiers) {
    const dodKey = tier === 'automatedTestGeneration' ? 'tier1' : tier === 'regressionATTests' ? 'tier2' : tier;
    if (!dod[dodKey]) {
      verdict[tier] = 'pass'; // Tier not required
      continue;
    }

    const tierACs = acs.filter(ac => ac.tierCoverage[tier]);
    if (tierACs.length === 0) {
      verdict[tier] = 'pass';
      continue;
    }

    const tierResults = results.filter(r => tierACs.some(ac => ac.id === r.acId));
    const partial = tierResults.filter(r => r.status === 'partial').length;
    const failed = tierResults.filter(r => r.status === 'fail').length;

    if (failed > 0) {
      verdict[tier] = 'fail';
    } else if (partial > 0) {
      verdict[tier] = 'partial';
    } else {
      verdict[tier] = 'pass';
    }
  }

  return verdict;
}

// Helper to generate evidence from test results
export function generateEvidenceFromTestResults(
  axeResults: { violations?: Array<{ id: string; description: string; nodes: unknown[] }>; passes?: Array<{ id: string }> },
  guidepupResults: unknown,
  manualDevResults: Record<string, { details: string; passed: boolean }>,
  manualExpertResults: Record<string, { details: string; passed: boolean }>
): ValidationEvidence[] {
  const evidence: ValidationEvidence[] = [];

  // Axe violations -> fail evidence
  if (axeResults?.violations) {
    for (const v of axeResults.violations) {
      // Map axe rule to AC IDs (would need mapping in real impl)
      evidence.push({
        acId: 'auto-mapped',
        source: 'axe',
        details: `${v.id}: ${v.description} (${v.nodes.length} nodes)`,
        passed: false
      });
    }
    for (const p of axeResults.passes ?? []) {
      evidence.push({
        acId: 'auto-mapped',
        source: 'axe',
        details: `${p.id}: passed`,
        passed: true
      });
    }
  }

  // Guidepup results
  if (guidepupResults) {
    // Would map guidepup assertions to ACs
  }

  // Manual dev results
  if (manualDevResults) {
    for (const [acId, result] of Object.entries(manualDevResults)) {
      evidence.push({
        acId,
        source: 'manual-dev',
        details: result.details,
        passed: result.passed
      });
    }
  }

  // Manual expert results
  if (manualExpertResults) {
    for (const [acId, result] of Object.entries(manualExpertResults)) {
      evidence.push({
        acId,
        source: 'manual-expert',
        details: result.details,
        passed: result.passed
      });
    }
  }

  return evidence;
}