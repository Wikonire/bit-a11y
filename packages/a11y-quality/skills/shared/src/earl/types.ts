/**
 * EARL 1.0 Types (W3C Standard) — local copy to avoid main package dependency
 * Source: https://www.w3.org/ns/earl#
 */

export type EARLOutcome = 'passed' | 'failed' | 'cantTell' | 'inapplicable';

export interface EARLAssertion {
  '@context': 'http://www.w3.org/ns/earl#';
  '@type': 'Assertion';
  assertionId: string;                    // UUID
  subject: EARLTestSubject;
  test: EARLTestCriterion;
  result: EARLResult;
  mode: 'automatic' | 'manual' | 'screenreader' | 'semiAuto' | 'semiauto' | 'heuristic' | 'heuristicAuto' | 'heuristicManual';
  testedBy: EARLAgent;
  date: string;                           // ISO 8601
}

export interface EARLTestSubject {
  '@type': 'TestSubject';
  title: string;
  description?: string;
  url?: string;
  snippet?: string;
}

export interface EARLTestCriterion {
  '@type': 'TestCriterion';
  title: string;
  description?: string;
  wcagCriterion?: string;                 // e.g., "1.4.3"
  actRule?: string;                       // e.g., "axe-core:color-contrast"
}

export interface EARLResult {
  '@type': 'Result';
  outcome: EARLOutcome;
  description?: string;
  pointer?: string;                       // CSS/XPath selector
  info?: string[];
  confidence?: number;                    // 0-1
}

export interface EARLAgent {
  '@type': 'Agent';
  name: string;
  type: 'Software' | 'Person' | 'Organization';
  version?: string;                       // Tool version
  homepage?: string;
}

export interface EARLReport {
  '@context': 'http://www.w3.org/ns/earl#';
  '@type': 'Report';
  assertions: EARLAssertion[];
  generatedAt: string;
  generatedBy: EARLAgent;
  toolVersions: Record<string, string>;
  commit?: string;
  branch?: string;
}

export type TestMode = 'automatic' | 'manual' | 'screenreader' | 'semiAuto';

export interface ScreenreaderConfig {
  name: 'nvda' | 'voiceover' | 'jaws' | 'talkback';
  version: string;
  os: string;
  browser: string;
}

export interface TestRun {
  id: string;                              // UUID
  timestamp: string;                       // ISO 8601
  commit: string;
  branch: string;
  toolVersions: Record<string, string>;    // axe-core, playwright, guidepup, etc.
  browser: string;
  os: string;
  url: string;
  viewport?: { width: number; height: number };
  mode: TestMode;
  screenreader?: ScreenreaderConfig;
  assertions: EARLAssertion[];
}

// ============================================
// Coverage & Reporting Types (moved from main package to avoid circular deps)
// ============================================

export type TestCoverageType = 'automatic' | 'manual' | 'screenreader' | 'untested';

export interface CoverageEntry {
  wcagCriterion: string;                   // e.g., "1.4.3"
  title: string;
  level: 'A' | 'AA' | 'AAA';
  coverage: TestCoverageType;
  automaticTools?: string[];               // e.g., ["axe-core", "playwright"]
  screenreaderCombos?: ScreenreaderConfig[];
  manualScriptId?: string;
  notes?: string;
}

export interface CoverageMatrix {
  generatedAt: string;
  totalCriteria: number;
  byCoverage: Record<TestCoverageType, number>;
  byLevel: Record<'A' | 'AA' | 'AAA', Record<TestCoverageType, number>>;
  entries: CoverageEntry[];
}