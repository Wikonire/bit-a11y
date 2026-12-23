/**
 * Audit verdict: shared check-state aggregation over mandatory tiers and
 * every applicable WCAG criterion in the shared registry.
 */

import {
  aggregateCheckStates,
  listIncompleteChecks,
  WCAG_22_AA_BASELINE,
  type CheckResult,
  type CheckState,
} from '@bit-a11y/a11y-quality-shared';
import type { TiersConfig, WCAGTarget } from '../types.js';

export const MANDATORY_AUDIT_TIERS = ['automated', 'screenReader', 'manual'] as const;
export type MandatoryAuditTier = (typeof MANDATORY_AUDIT_TIERS)[number];

export interface AuditVerdictInput {
  tiers: TiersConfig;
  automatedExecuted: boolean;
  automatedFailed?: boolean;
  screenReaderExecuted: boolean;
  manualExpertEvidence: boolean;
  testedCriteria: string[];
  wcagTarget: WCAGTarget;
}

export interface AuditVerdict {
  overallState: CheckState;
  missingMandatoryChecks: CheckResult[];
  incompleteChecks: CheckResult[];
}

export function applicableAuditCriteria(_target: WCAGTarget): string[] {
  return WCAG_22_AA_BASELINE
    .filter(criterion => criterion.removedIn !== '2.2')
    .map(criterion => criterion.id);
}

export function buildAuditVerdict(input: AuditVerdictInput): AuditVerdict {
  const checks: CheckResult[] = [];

  for (const tier of MANDATORY_AUDIT_TIERS) {
    const enabled = input.tiers[tier] !== false;
    let state: CheckState;
    let reason: string | undefined;

    if (!enabled) {
      state = 'not_run';
      reason = 'disabled';
    } else if (tier === 'automated') {
      if (input.automatedFailed) {
        state = 'failed';
        reason = 'Automated tests failed';
      } else if (input.automatedExecuted) {
        state = 'passed';
      } else {
        state = 'not_run';
        reason = 'Automated tests not executed';
      }
    } else if (tier === 'screenReader') {
      state = input.screenReaderExecuted ? 'passed' : 'not_run';
      if (state === 'not_run') reason = 'Screen reader tests not executed';
    } else {
      state = input.manualExpertEvidence ? 'passed' : 'needs_human_review';
      if (state === 'needs_human_review') reason = 'Manual AT expert results not provided';
    }

    checks.push({ id: `tier:${tier}`, state, reason });
  }

  const tested = new Set(input.testedCriteria);
  for (const criterion of applicableAuditCriteria(input.wcagTarget)) {
    const passed = tested.has(criterion);
    checks.push({
      id: `criterion:${criterion}`,
      state: passed ? 'passed' : 'not_run',
      reason: passed ? undefined : 'No test result recorded'
    });
  }

  const incompleteChecks = listIncompleteChecks(checks);
  return {
    overallState: aggregateCheckStates(checks),
    missingMandatoryChecks: incompleteChecks.filter(check => check.id.startsWith('tier:')),
    incompleteChecks,
  };
}
