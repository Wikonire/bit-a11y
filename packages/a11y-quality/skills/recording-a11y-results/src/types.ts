/**
 * Type definitions for recording-a11y-results skill
 * EARL 1.0 JSON-LD + extensions
 */

export type EARLOutcome = 'passed' | 'failed' | 'cantTell' | 'inapplicable';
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
  rawResults?: any;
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