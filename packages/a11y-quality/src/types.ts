/**
 * @bit-a11y/a11y-quality - Core Type Definitions
 * Shared types for all skills, scripts, and evals
 */

// ============================================
// WCAG & ACT Types
// ============================================

// Import WCAG types from shared (single source of truth)
import type { WCAGVersion, WCAGLevel, WCAGProfile, WCAGCriterion } from '@bit-a11y/a11y-quality-shared';

// Re-export for consumers of this package
export type { WCAGVersion, WCAGLevel, WCAGProfile, WCAGCriterion };

export interface ACTRule {
  id: string;                    // e.g., "axe-core:color-contrast"
  wcagCriteria: string[];        // e.g., ["1.4.3"]
  description: string;
  testCases: ACTTestCase[];
}

export interface ACTTestCase {
  id: string;
  html: string;
  expected: 'passed' | 'failed' | 'inapplicable';
  description: string;
}

// ============================================
// EARL 1.0 Types (W3C Standard)
// ============================================

export type EARLOutcome = 'passed' | 'failed' | 'cantTell' | 'inapplicable';

export interface EARLAssertion {
  '@context': 'http://www.w3.org/ns/earl#';
  '@type': 'Assertion';
  assertionId: string;                    // UUID
  subject: EARLTestSubject;
  test: EARLTestCriterion;
  result: EARLResult;
  mode: 'automatic' | 'manual' | 'screenreader' | 'semiAuto' | 'heuristic' | 'heuristicAuto' | 'heuristicManual';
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

// ============================================
// Test Execution Types
// ============================================

export type TestMode = 'automatic' | 'manual' | 'screenreader' | 'semiAuto';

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

export interface ScreenreaderConfig {
  name: 'nvda' | 'voiceover' | 'jaws' | 'talkback';
  version: string;
  os: string;
  browser: string;
}

// ============================================
// Coverage & Reporting Types
// ============================================

export type TestCoverageType = 'automatic' | 'manual' | 'screenreader' | 'untested';

export interface CoverageEntry {
  wcagCriterion: string;                   // e.g., "1.4.3"
  title: string;
  level: WCAGLevel;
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
  byLevel: Record<WCAGLevel, Record<TestCoverageType, number>>;
  entries: CoverageEntry[];
}

export interface SuppressionEntry {
  id: string;
  ruleId: string;                          // e.g., "color-contrast"
  tool: string;                            // e.g., "axe-core"
  selector: string;                        // CSS selector
  justification: string;
  responsiblePerson: string;               // Email or name
  createdAt: string;                       // ISO 8601
  expiresAt: string;                       // ISO 8601
  status: 'active' | 'expired' | 'revoked';
  reviewDate?: string;
}

// ============================================
// Diff & Comparison Types
// ============================================

export interface DiffResult {
  runId1: string;
  runId2: string;
  comparedAt: string;
  newFailures: EARLAssertion[];
  fixedFailures: EARLAssertion[];
  newPasses: EARLAssertion[];
  regressions: EARLAssertion[];
  flaky: EARLAssertion[];                  // Changed outcome between runs
  summary: {
    totalBefore: number;
    totalAfter: number;
    passedBefore: number;
    passedAfter: number;
    failedBefore: number;
    failedAfter: number;
  };
}

// ============================================
// Fact-Check Types
// ============================================

export interface FactCheckResult {
  checkedAt: string;
  explanationText: string;
  earlReport: EARLReport;
  issues: FactCheckIssue[];
  passed: boolean;
}

export interface FactCheckIssue {
  type: 'missing-rule-id' | 'missing-criterion' | 'missing-number' | 'unverified-claim';
  message: string;
  location: string;                        // Position in text
  expectedInEARL: string;                  // What should be in EARL
  severity: 'error' | 'warning' | 'info';
}

// ============================================
// Legal/Advisory Types
// ============================================

export interface LegalAnswer {
  question: string;
  answer: string;
  sources: LegalSource[];
  generatedAt: string;
  disclaimer: string;
}

export interface LegalSource {
  type: 'constitution' | 'law' | 'ordinance' | 'standard' | 'guideline' | 'court-ruling';
  identifier: string;                      // e.g., "BehiG Art. 14 Abs. 2"
  title: string;
  url: string;
  date: string;                            // Stand-Datum
  excerpt?: string;
  jurisdiction: 'ch' | 'ch-zh' | 'ch-be' | 'ch-vd' | 'ch-ge' | 'ch-ti' | 'eu' | 'int';
}

export interface AwarenessMessage {
  id: string;
  message: string;
  sources: string[];                       // Source URLs
  category: 'statistical-limits' | 'ethics' | 'legal' | 'tool-limits';
  languages: ('de' | 'fr' | 'it' | 'en')[];
}

// ============================================
// Manual SR Script Types
// ============================================

export interface ManualSRScript {
  id: string;
  title: string;
  wcagCriteria: string[];
  screenreader: ScreenreaderConfig;
  steps: ManualSRStep[];
  createdAt: string;
  createdBy: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface ManualSRStep {
  step: number;
  action: string;                          // e.g., "Navigate to main navigation"
  expectedAnnouncement: string;            // e.g., "Navigation region, 5 items"
  expectedRole?: string;                   // e.g., "navigation"
  expectedState?: string;                  // e.g., "expanded"
  notes?: string;
}

// ============================================
// Evaluation Types
// ============================================

export interface EvalScenario {
  id: string;
  name: string;
  description: string;
  url: string;
  expectedResults: Record<string, EARLOutcome>; // ruleId -> expected outcome
  tags: string[];
}

export interface EvalResult {
  scenarioId: string;
  model: string;                           // e.g., "haiku", "sonnet", "opus"
  skill: string;                           // e.g., "writing-a11y-tests"
  timestamp: string;
  passed: boolean;
  metrics: {
    precision: number;
    recall: number;
    f1: number;
    falsePositives: number;
    falseNegatives: number;
  };
  details: EvalDetail[];
}

export interface EvalDetail {
  ruleId: string;
  expected: EARLOutcome;
  actual: EARLOutcome;
  correct: boolean;
}

// ============================================
// Utility Types
// ============================================

export type Language = 'de' | 'fr' | 'it' | 'en';

export interface I18nString {
  de: string;
  fr: string;
  it: string;
  en?: string;
}

export interface ToolVersionInfo {
  name: string;
  version: string;
  homepage: string;
  lastChecked: string;
}