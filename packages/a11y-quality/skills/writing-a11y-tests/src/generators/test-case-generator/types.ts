/**
 * @bit-a11y/writing-a11y-tests — Test Case Generator Types
 * Type definitions for generating accessibility test cases from prose + code
 * (Merged from generating-a11y-tests)
 */

import type { ContextRule, CodeArtifact } from './data/context-rules.js';

export type { ContextRule, CodeArtifact };

/**
 * Input for test case generation
 */
export interface TestGenerationInput {
  /** Prose requirements text (user stories, acceptance criteria, specs) */
  proseRequirements: string;
  /** Code artifacts extracted from codebase scan */
  codeArtifacts: CodeArtifact[];
  /** Target WCAG profile */
  wcagProfile: 'wcag22-aa' | 'ech0059-v3';
  /** Project context (optional) */
  projectContext?: string;
  /** Existing test cases to extend (optional) */
  existingTests?: TestCase[];
  /** Generation options (optional) */
  options?: TestGenerationOptions;
}

/**
 * Source reference for test generation
 */
export interface TestSourceRef {
  /** Source type */
  type: 'wcag' | 'apg' | 'bit-styleguide' | 'nist' | 'html-standard' | 'custom';
  /** Human-readable source name */
  name: string;
  /** URL to source document */
  url?: string;
  /** WCAG level if applicable */
  wcagLevel?: 'A' | 'AA' | 'AAA';
}

/**
 * Internal orchestration metadata (not for user-facing output)
 */
export interface TestInternalMeta {
  /** Internal tier for scheduling/orchestration */
  tier: 1 | 2 | '3a' | '3b';
  /** When this test runs */
  schedule: 'commit' | 'nightly' | 'sprint' | 'release';
  /** Whether this test requires paid disabled expert compensation */
  compensationRequired: boolean;
}

/**
 * A generated test case
 */
export interface TestCase {
  /** Unique identifier */
  id: string;
  /** Human-readable title */
  title: string;
  /** WCAG criteria this test covers */
  wcagCriteria: string[];
  /** Component type being tested */
  componentType: string;
  /** Test type for user-facing output */
  type: 'automated' | 'screenreader' | 'manual' | 'at-manual';
  /** Test steps */
  steps: TestStep[];
  /** Expected result summary */
  expected: string;
  /** Severity level */
  severity: 'critical' | 'high' | 'medium' | 'low' | 'recommendation';
  /** Source of test generation (legacy - use sourceRefs) */
  source: 'baseline' | 'apg' | 'context-rule' | 'prose';
  /** Detailed source references */
  sourceRefs?: TestSourceRef[];
  /** Confidence level */
  confidence: 'high' | 'medium' | 'low';
  /** APG pattern name (if applicable) */
  apgPattern?: string;
  /** IDs of rules that triggered this test */
  triggeredByRules: string[];
  /** Axe-core rule ID(s) for automated (tier 1) verification of this test */
  axeRules?: string[];
  /** Internal orchestration metadata (excluded from user-facing exports) */
  _internal?: TestInternalMeta;
}

/**
 * A test step
 */
export interface TestStep {
  /** Step number */
  step: number;
  /** Action to perform */
  action: string;
  /** Expected outcome */
  expectation: string;
  /** WCAG criterion this step tests */
  wcagCriterion: string;
  /** Input method */
  inputMethod: 'any' | 'keyboard' | 'screenreader' | 'touch';
}

/**
 * Result of test case generation
 */
export interface TestGenerationResult {
  /** Generated test cases */
  testCases: TestCase[];
  /** Summary statistics */
  summary: TestGenerationSummary;
  /** Context rules that matched */
  matchedRules: ContextRule[];
  /** Implied component types from prose + code */
  impliedComponentTypes: string[];
  /** Implied WCAG criteria */
  impliedCriteria: string[];
  /** Warnings during generation */
  warnings: string[];
  /** ESLint rule mappings (optional) */
  eslintRules?: ESLintRuleMapping[];
}

/**
 * Summary statistics
 */
export interface TestGenerationSummary {
  /** Total number of tests */
  totalTests: number;
  /** Tests by type */
  byType: Record<string, number>;
  /** Tests by severity */
  bySeverity: Record<string, number>;
  /** Tests by component type */
  byComponentType: Record<string, number>;
  /** Coverage information */
  coverage: {
    criteriaCovered: number;
    criteriaTotal: number;
    componentsCovered: number;
  };
}

/**
 * Options for test generation
 */
export interface TestGenerationOptions {
  /** Minimum confidence level */
  minConfidence?: 'high' | 'medium' | 'low';
  /** Include baseline tests from component-baseline.json */
  includeBaseline?: boolean;
  /** Include APG pattern tests */
  includeAPG?: boolean;
  /** Include context rule tests */
  includeContextRules?: boolean;
  /** Include prose-derived tests */
  includeProseTests?: boolean;
  /** Filter by tiers */
  tiers?: Array<1 | 2 | '3a' | '3b'>;
  /** Filter by component types */
  componentTypes?: string[];
  /** Maximum number of tests */
  maxTests?: number;
  /** Include ESLint rule mappings */
  includeESLintRules?: boolean;
  /** Lint framework for ESLint rules */
  lintFramework?: LintFramework;
}

/**
 * Extended options with defaults
 */
export interface ExtendedTestGenerationOptions extends TestGenerationOptions {
  minConfidence: 'high' | 'medium' | 'low';
  includeBaseline: boolean;
  includeAPG: boolean;
  includeContextRules: boolean;
  includeProseTests: boolean;
  tiers: Array<1 | 2 | '3a' | '3b'>;
  componentTypes: string[];
  maxTests: number;
  includeESLintRules: boolean;
  lintFramework: LintFramework;
}

/**
 * Default options
 */
export const DEFAULT_OPTIONS: ExtendedTestGenerationOptions = {
  minConfidence: 'medium',
  includeBaseline: true,
  includeAPG: true,
  includeContextRules: true,
  includeProseTests: true,
  tiers: [1, 2, '3a', '3b'],
  componentTypes: [],
  maxTests: 100,
  includeESLintRules: false,
  lintFramework: 'angular'
};

/**
 * Lint framework for ESLint rules
 */
export type LintFramework = 'angular' | 'react' | 'vue' | 'none';

/**
 * ESLint rule mapping
 */
export interface ESLintRuleMapping {
  rule: string;
  plugin: string;
  wcagCriteria: string[];
  severity: 'error' | 'warning' | 'off';
  description: string;
}

/**
 * ESLint rule configuration
 */
export interface ESLintRuleConfig {
  wcagCriteria: string[];
  severity: 'error' | 'warning' | 'off';
  description: string;
}

/**
 * ESLint rules data structure
 */
export interface ESLintRulesData {
  generic?: {
    rules: Record<string, ESLintRuleConfig>;
  };
  frameworks?: Record<string, {
    rules: Record<string, ESLintRuleConfig>;
  }>;
}