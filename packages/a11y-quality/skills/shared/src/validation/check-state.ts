/**
 * @bit-a11y/a11y-quality-shared — Check State Model
 *
 * Shared state model for all skills and reports. "Not checked" never becomes
 * "passed". Mandatory test tiers are defined once here and cannot be
 * downgraded by tool input or project configuration.
 */

export type CheckState =
  | 'passed'
  | 'failed'
  | 'not_run'
  | 'needs_human_review'
  | 'not_applicable';

export type EarlOutcome =
  | 'passed'
  | 'failed'
  | 'cantTell'
  | 'untested'
  | 'inapplicable';

export interface CheckResult {
  id: string;
  state: CheckState;
  reason?: string;
}

export const MANDATORY_TEST_TIERS = [
  'automatedTestGeneration',
  'regressionATTests',
  'manualDevTests',
  'manualATTests',
] as const;

export type MandatoryTestTier = (typeof MANDATORY_TEST_TIERS)[number];

export function mapEarlOutcome(outcome: EarlOutcome): CheckState {
  switch (outcome) {
    case 'passed':
      return 'passed';
    case 'failed':
      return 'failed';
    case 'cantTell':
      return 'needs_human_review';
    case 'untested':
      return 'not_run';
    case 'inapplicable':
      return 'not_applicable';
  }
}

function hasReason(check: CheckResult): boolean {
  return typeof check.reason === 'string' && check.reason.trim().length > 0;
}

export function isIncompleteCheck(check: CheckResult): boolean {
  if (check.state === 'passed') return false;
  if (check.state === 'not_applicable') return !hasReason(check);
  return true;
}

export function listIncompleteChecks(checks: CheckResult[]): CheckResult[] {
  return checks.filter(isIncompleteCheck);
}

export function aggregateCheckStates(checks: CheckResult[]): CheckState {
  if (checks.length === 0) return 'not_run';

  let hasFailed = false;
  let needsHumanReview = false;
  let hasNotRun = false;
  let hasPassed = false;
  let notApplicableCount = 0;

  for (const check of checks) {
    switch (check.state) {
      case 'failed':
        hasFailed = true;
        break;
      case 'needs_human_review':
        needsHumanReview = true;
        break;
      case 'not_run':
        hasNotRun = true;
        break;
      case 'passed':
        hasPassed = true;
        break;
      case 'not_applicable':
        if (!hasReason(check)) {
          needsHumanReview = true;
        } else {
          notApplicableCount += 1;
        }
        break;
    }
  }

  if (hasFailed) return 'failed';
  if (needsHumanReview) return 'needs_human_review';
  if (hasNotRun) return 'not_run';
  if (hasPassed) return 'passed';
  if (notApplicableCount > 0) return 'not_applicable';
  return 'not_run';
}
