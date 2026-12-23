/**
 * @bit-a11y/accessible-story-writer — Validate Mode
 * Pass/Fail per AC against DoD with evidence and tier coverage
 */

import {
  aggregateCheckStates,
  listIncompleteChecks,
  MANDATORY_TEST_TIERS,
  type CheckResult,
  type CheckState,
  type MandatoryTestTier,
} from '@bit-a11y/a11y-quality-shared';
import type { StoryInput, ValidationResult, ValidationItem, DoDVerdict, TierCoverage, AccessibilityAC, ValidationEvidence } from './types.js';

export async function validateStory(
  input: StoryInput,
  evidence: ValidationEvidence[],
  dod: { automatedTestGeneration: boolean; regressionATTests: boolean; manualDevTests: boolean; manualATTests: boolean }
): Promise<ValidationResult> {
  await Promise.resolve();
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

  // Validate each AC against evidence. Missing evidence is not_run, never fail
  // or pass.
  const results: ValidationItem[] = acsWithCoverage.map(ac => {
    const acEvidence = evidence.filter(item => item.acId === ac.id);
    let status: CheckState;
    let reason: string | undefined;
    if (acEvidence.length === 0) {
      status = 'not_run';
      reason = 'No evidence provided';
    } else if (acEvidence.some(item => item.passed)) {
      status = 'passed';
    } else {
      status = 'failed';
    }

    return {
      acId: ac.id,
      status,
      evidence: acEvidence.length > 0
        ? acEvidence.map(item => `${item.source}: ${item.details}`).join('; ')
        : 'No evidence provided',
      reason,
      tierCoverage: ac.tierCoverage
    };
  });

  // Compute DoD verdict per tier. Mandatory tiers are defined in shared and
  // cannot be disabled into passed by tool input.
  const { dodVerdict, disabledTiers, tierChecks } = computeDoDVerdict(results, acsWithCoverage, dod);

  const acChecks: CheckResult[] = results.map(result => ({
    id: `ac:${result.acId}`,
    state: result.status,
    reason: result.reason
  }));
  const allChecks = [...acChecks, ...tierChecks];
  const overallState = aggregateCheckStates(allChecks);
  const overallPass = overallState === 'passed';
  const incompleteChecks = listIncompleteChecks(allChecks);

  return {
    results,
    dodVerdict,
    overallState,
    overallPass,
    disabledTiers,
    incompleteChecks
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
    automatedTestGeneration: coverage.some(item => item.automatedTestGeneration),
    regressionATTests: coverage.some(item => item.regressionATTests),
    manualDevTests: coverage.some(item => item.manualDevTests),
    manualATTests: coverage.some(item => item.manualATTests)
  };
}

function computeDoDVerdict(
  results: ValidationItem[],
  acs: AccessibilityAC[],
  dod: { automatedTestGeneration: boolean; regressionATTests: boolean; manualDevTests: boolean; manualATTests: boolean }
): { dodVerdict: DoDVerdict; disabledTiers: MandatoryTestTier[]; tierChecks: CheckResult[] } {
  const dodVerdict: DoDVerdict = {
    automatedTestGeneration: 'not_run',
    regressionATTests: 'not_run',
    manualDevTests: 'not_run',
    manualATTests: 'not_run'
  };
  const disabledTiers: MandatoryTestTier[] = [];
  const tierChecks: CheckResult[] = [];

  for (const tier of MANDATORY_TEST_TIERS) {
    const disabled = dod[tier] === false;
    if (disabled) disabledTiers.push(tier);

    const tierACs = acs.filter(ac => ac.tierCoverage[tier]);
    if (tierACs.length === 0) {
      dodVerdict[tier] = 'not_run';
      tierChecks.push({
        id: `tier:${tier}`,
        state: 'not_run',
        reason: disabled ? 'disabled' : 'No acceptance criteria cover this tier'
      });
      continue;
    }

    const tierResults = results.filter(result => tierACs.some(ac => ac.id === result.acId));
    let state: CheckState;
    if (tierResults.some(result => result.status === 'failed')) {
      state = 'failed';
    } else if (tierResults.some(result => result.status === 'needs_human_review')) {
      state = 'needs_human_review';
    } else if (tierResults.some(result => result.status === 'not_run')) {
      state = 'not_run';
    } else if (tierResults.length > 0 && tierResults.every(result => result.status === 'passed')) {
      state = 'passed';
    } else {
      state = 'not_run';
    }

    if (disabled && state === 'passed') {
      state = 'not_run';
    }

    dodVerdict[tier] = state;
    tierChecks.push({
      id: `tier:${tier}`,
      state,
      reason: disabled ? 'disabled' : state === 'not_run' ? 'Evidence missing' : undefined
    });
  }

  return { dodVerdict, disabledTiers, tierChecks };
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
    for (const violation of axeResults.violations) {
      // Map axe rule to AC IDs (would need mapping in real impl)
      evidence.push({
        acId: 'auto-mapped',
        source: 'axe',
        details: `${violation.id}: ${violation.description} (${violation.nodes.length} nodes)`,
        passed: false
      });
    }
    for (const pass of axeResults.passes ?? []) {
      evidence.push({
        acId: 'auto-mapped',
        source: 'axe',
        details: `${pass.id}: passed`,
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