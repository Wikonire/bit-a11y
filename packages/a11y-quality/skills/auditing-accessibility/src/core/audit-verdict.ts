/**
 * Audit verdict: shared check-state aggregation over mandatory tiers and
 * every applicable WCAG criterion in the shared registry.
 */

import {
  aggregateCheckStates,
  listIncompleteChecks,
  mapEarlOutcome,
  WCAG_22_AA_BASELINE,
  type CheckResult,
  type CheckState,
  type EarlOutcome,
} from '@bit-a11y/a11y-quality-shared';
import type { TiersConfig, WCAGTarget } from '../types.js';

export const MANDATORY_AUDIT_TIERS = ['automated', 'screenReader', 'manual'] as const;
export type MandatoryAuditTier = (typeof MANDATORY_AUDIT_TIERS)[number];

export type CriterionOutcomeMode = 'automatic' | 'manual' | 'screenreader' | 'semiauto' | 'unknown';

export interface CriterionOutcomeEntry {
  outcome: EarlOutcome;
  mode: CriterionOutcomeMode;
}

export type CriterionOutcomes = Record<string, CriterionOutcomeEntry[]>;

export interface AuditVerdictInput {
  tiers: TiersConfig;
  automatedExecuted: boolean;
  automatedFailed?: boolean;
  screenReaderExecuted: boolean;
  manualExpertEvidence: boolean;
  criterionOutcomes: CriterionOutcomes;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeOutcome(value: unknown): EarlOutcome | null {
  if (typeof value !== 'string') return null;
  const outcome = value.replace(/^earl:/, '');
  if (outcome === 'passed' || outcome === 'failed' || outcome === 'cantTell' || outcome === 'untested' || outcome === 'inapplicable') {
    return outcome;
  }
  return null;
}

function normalizeMode(value: unknown): CriterionOutcomeMode {
  if (typeof value !== 'string') return 'unknown';
  const mode = value.replace(/^earl:/, '').toLowerCase();
  if (mode === 'automatic' || mode === 'manual' || mode === 'screenreader' || mode === 'semiauto') {
    return mode;
  }
  return 'unknown';
}

/**
 * Collect per-criterion EARL outcomes from raw or normalised EARL reports.
 * Accepts `@graph`, `earl:assertions` and `assertions` shapes.
 */
export function collectCriterionOutcomes(reports: unknown[]): CriterionOutcomes {
  const outcomes: CriterionOutcomes = {};

  for (const report of reports) {
    if (!isRecord(report)) continue;
    const assertions = report['assertions'] ?? report['earl:assertions'] ?? report['@graph'];
    if (!Array.isArray(assertions)) continue;

    for (const assertion of assertions) {
      if (!isRecord(assertion)) continue;
      const test = assertion['test'] ?? assertion['earl:test'];
      const result = assertion['result'] ?? assertion['earl:result'];
      if (!isRecord(test) || !isRecord(result)) continue;
      const criterion = test['wcagCriterion'];
      const outcome = normalizeOutcome(result['outcome'] ?? result['earl:outcome']);
      if (typeof criterion !== 'string' || outcome === null) continue;
      const mode = normalizeMode(assertion['mode'] ?? assertion['earl:mode']);
      (outcomes[criterion] ??= []).push({ outcome, mode });
    }
  }

  return outcomes;
}

/**
 * Aggregate all outcomes of one criterion. A failed outcome always wins.
 */
export function resolveCriterionState(outcomes: CriterionOutcomeEntry[]): { state: CheckState; reason?: string } {
  if (outcomes.length === 0) {
    return { state: 'not_run', reason: 'No test result recorded' };
  }

  const states = outcomes.map(entry => mapEarlOutcome(entry.outcome));
  if (states.includes('failed')) {
    return { state: 'failed', reason: 'Test result failed' };
  }
  if (states.includes('needs_human_review')) {
    return { state: 'needs_human_review', reason: 'Test result needs human review' };
  }
  if (states.includes('passed')) {
    const manualPassed = outcomes.some(entry => entry.outcome === 'passed' && entry.mode === 'manual');
    if (!manualPassed) {
      return { state: 'needs_human_review', reason: 'Automated pass only, manual result required' };
    }
    return { state: 'passed' };
  }
  if (states.includes('not_applicable')) {
    return { state: 'not_applicable', reason: 'Marked inapplicable' };
  }
  return { state: 'not_run', reason: 'No test result recorded' };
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

  for (const criterion of applicableAuditCriteria(input.wcagTarget)) {
    const criterionResult = resolveCriterionState(input.criterionOutcomes[criterion] ?? []);
    checks.push({
      id: `criterion:${criterion}`,
      state: criterionResult.state,
      reason: criterionResult.reason
    });
  }

  const incompleteChecks = listIncompleteChecks(checks);
  return {
    overallState: aggregateCheckStates(checks),
    missingMandatoryChecks: incompleteChecks.filter(check => check.id.startsWith('tier:')),
    incompleteChecks,
  };
}
