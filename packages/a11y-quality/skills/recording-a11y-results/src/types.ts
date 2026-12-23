/**
 * Type definitions for recording-a11y-results skill
 * EARL 1.0 JSON-LD + extensions
 */

export type EARLOutcome = 'passed' | 'failed' | 'cantTell' | 'inapplicable';
export type SuppressionEvaluationState = 'applied' | 'expired' | 'invalid';
export type TestMode = 'automatic' | 'manual' | 'screenreader' | 'semiauto';
export type AgentType = 'Software' | 'Person';

export interface EARLContext {
  '@context': 'http://www.w3.org/ns/earl#';
  '@type': 'Report';
}

export interface EARLReport {
  '@context': 'http://www.w3.org/ns/earl#';
  '@type': 'Report';
  assertions: EARLAssertion[];
  generatedAt: string;
  generatedBy: Agent;
  toolVersions: Record<string, string>;
  commit: string;
  branch: string;
  url?: string;
  environment?: TestEnvironment;
  coverageSummary?: CoverageSummary;
  suppressionReport?: SuppressionReportEntry[];
}

export interface EARLAssertion {
  '@type': 'Assertion';
  assertionId: string;
  subject: TestSubject;
  test: TestCriterion;
  result: Result;
  mode: TestMode;
  testedBy: Agent;
  date: string;
}

export interface TestSubject {
  '@type'?: 'TestSubject';
  title: string;
  url: string;
  snippet?: string;
}

export interface TestCriterion {
  '@type'?: 'TestCriterion';
  title: string;
  description?: string;
  wcagCriterion?: string;
  actRule?: string;
}

export interface Result {
  '@type'?: 'Result';
  outcome: EARLOutcome;
  description?: string;
  pointer?: string;
  confidence?: number;
  suppression?: {
    id: string;
    originalOutcome: EARLOutcome;
    originalDescription?: string;
    expiresAt: string;
  };
}

export interface SuppressionReportEntry {
  id: string;
  state: SuppressionEvaluationState;
  reason?: string;
  assertionIds: string[];
  restoredOutcome?: EARLOutcome;
  originalOutcomeUnknown?: boolean;
}

export interface Agent {
  '@type'?: 'Agent';
  name: string;
  type: AgentType;
  version?: string;
  description?: string;
}

export interface TestEnvironment {
  os: string;
  browser: string;
  screenreader?: string;
  screenreaderVersion?: string;
}

export interface CoverageSummary {
  total: number;
  automatic: number;
  manual: number;
  screenreader: number;
  untested: number;
  byCriterion: Record<string, { automatic: number; manual: number; screenreader: number }>;
}

export interface RecordingInput {
  source: 'axe' | 'playwright' | 'vsr' | 'nvda' | 'voiceover' | 'orca' | 'manual' | 'merged';
  rawResults?: unknown;
  context: {
    url: string;
    commit: string;
    branch: string;
    toolVersions: Record<string, string>;
    environment: TestEnvironment;
    wcagBaseline: string[];
  };
  suppressions?: SuppressionEntry[];
}

export interface SuppressionEntry {
  id: string;
  ruleId: string;
  tool: string;
  selector: string;
  justification: string;
  responsible: string;
  createdAt: string;
  expiresAt?: string;
  status: 'active' | 'expired' | 'revoked';
}

export interface MergeOptions {
  deduplicate: boolean;
  strategy: 'newest' | 'strict' | 'manual';
  outputPath?: string;
}

export interface CreateEARLOptions {
  input: RecordingInput;
  outputPath?: string;
  projectRoot?: string;
}

export interface CoverageMatrixOptions {
  earlReports: string[];
  wcagBaseline: string[];
  outputPath?: string;
  projectRoot?: string;
}

export interface CoverageMatrix {
  generatedAt: string;
  wcagBaseline: string[];
  totalAssertions: number;
  summary: CoverageSummary;
  matrix: Array<{
    criterion: string;
    testTypes: Array<'automatic' | 'manual' | 'screenreader' | 'untested'>;
    automatic: number;
    manual: number;
    screenreader: number;
  }>;
}

/** Source type to mode mapping */
export const SOURCE_TO_MODE: Record<RecordingInput['source'], TestMode> = {
  axe: 'automatic',
  playwright: 'automatic',
  vsr: 'screenreader',
  nvda: 'screenreader',
  voiceover: 'screenreader',
  orca: 'screenreader',
  manual: 'manual',
  merged: 'automatic', // Will be overridden per assertion
};

/** Source type to agent name mapping */
export const SOURCE_TO_AGENT: Record<RecordingInput['source'], { name: string; type: AgentType }> = {
  axe: { name: 'axe-core', type: 'Software' },
  playwright: { name: 'Playwright', type: 'Software' },
  vsr: { name: 'Guidepup VSR', type: 'Software' },
  nvda: { name: 'NVDA', type: 'Software' },
  voiceover: { name: 'VoiceOver', type: 'Software' },
  orca: { name: 'Orca', type: 'Software' },
  manual: { name: 'Manual Tester', type: 'Person' },
  merged: { name: 'Merged', type: 'Software' },
};

// ============================================
// Raw Results Type Guards
// ============================================

/** axe-core result shape */
export interface AxeViolation {
  help: string;
  id: string;
  tags: string[];
  nodes: Array<{ target?: string[] }>;
}

export interface AxeResult {
  violations?: AxeViolation[];
  passes?: AxeViolation[];
}

/** Playwright test result shape */
export interface PlaywrightTestResult {
  passed: boolean;
  wcagCriterion?: string;
  selector: string;
  title: string;
  description?: string;
  message?: string;
}

/** Screen reader test result shape */
export interface SRTestResult {
  passed: boolean;
  wcagCriterion?: string;
  selector: string;
  spokenPhraseLog?: Array<{ phrase: string }>;
  expectedAnnouncement?: string;
  version?: string;
}

/** Manual test result shape */
export interface ManualTestResult {
  passed: boolean;
  partial?: boolean;
  wcagCriterion?: string;
  title: string;
  description?: string;
  selector: string;
  notes?: string;
  confidence?: number;
  testerName?: string;
  testerDescription?: string;
}

/** Type guard: axe-core results */
export function isAxeResult(value: unknown): value is AxeResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'violations' in value &&
    Array.isArray((value as AxeResult).violations)
  );
}

/** Type guard: Playwright test results */
export function isPlaywrightResults(value: unknown): value is PlaywrightTestResult[] {
  return Array.isArray(value) && value.every(item =>
    typeof item === 'object' && item !== null && 'passed' in item && 'selector' in item
  );
}

/** Type guard: Screen reader results (vsr, nvda, voiceover, orca) */
export function isSRResults(value: unknown): value is SRTestResult[] {
  return Array.isArray(value) && value.every(item =>
    typeof item === 'object' && item !== null && 'passed' in item && 'selector' in item
  );
}

/** Type guard: Manual test results */
export function isManualResults(value: unknown): value is ManualTestResult[] {
  return Array.isArray(value) && value.every(item =>
    typeof item === 'object' && item !== null && 'passed' in item && 'title' in item && 'selector' in item
  );
}

/** Type guard: Merged EARL assertions */
export function isEARLAssertions(value: unknown): value is EARLAssertion[] {
  return Array.isArray(value) && value.every(item =>
    typeof item === 'object' && item !== null && (item as Record<string, unknown>)['@type'] === 'Assertion'
  );
}