/**
 * @bit-a11y/a11y-quality - Core Type Definitions
 * Shared types for all skills, scripts, and evals
 */

// ============================================
// WCAG & ACT Types
// ============================================

// Import WCAG types from shared (single source of truth)
import type { WCAGVersion, WCAGLevel, WCAGProfile, WCAGCriterion } from '@bit-a11y/a11y-quality-shared';

// Import EARL types from shared (single source of truth)
import type {
  EARLOutcome,
  EARLAssertion,
  EARLTestSubject,
  EARLTestCriterion,
  EARLResult,
  EARLAgent,
  EARLReport,
  TestMode,
  TestRun,
  ScreenreaderConfig,
  TestCoverageType,
  CoverageEntry,
  CoverageMatrix,
} from '@bit-a11y/a11y-quality-shared';

// Re-export for consumers of this package
export type {
  WCAGVersion,
  WCAGLevel,
  WCAGProfile,
  WCAGCriterion,
  EARLOutcome,
  EARLAssertion,
  EARLTestSubject,
  EARLTestCriterion,
  EARLResult,
  EARLAgent,
  EARLReport,
  TestMode,
  TestRun,
  ScreenreaderConfig,
  TestCoverageType,
  CoverageEntry,
  CoverageMatrix,
};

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