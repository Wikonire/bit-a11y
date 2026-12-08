/**
 * @bit-a11y/generating-a11y-tests — Types
 * Type definitions for B6: generating accessibility test cases from prose + code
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
  /** APG pattern reference (if applicable) */
  apgPattern?: string;
  /** Test tier: 1=automated, 2=screenreader, 3a=developer manual, 3b=expert manual */
  tier: 1 | 2 | '3a' | '3b';
  /** Test type */
  type: 'automated' | 'screenreader' | 'manual';
  /** Detailed test steps */
  steps: TestStep[];
  /** Expected result */
  expected: string;
  /** Severity if failed */
  severity: 'critical' | 'high' | 'medium' | 'low';
  /** Source of this test case */
  source: 'prose' | 'code' | 'prose+code' | 'baseline' | 'apg' | 'context-rule';
  /** Confidence level */
  confidence: 'high' | 'medium' | 'low';
  /** Related context rules that triggered this test */
  triggeredByRules?: string[];
}

/**
 * A single test step
 */
export interface TestStep {
  /** Step number */
  step: number;
  /** Action to perform */
  action: string;
  /** Expected observation */
  expectation: string;
  /** WCAG criterion this step verifies */
  wcagCriterion?: string;
  /** Input method for this step */
  inputMethod?: 'keyboard' | 'mouse' | 'touch' | 'screenreader' | 'any';
}

/**
 * Test generation result
 */
export interface TestGenerationResult {
  /** All generated test cases */
  testCases: TestCase[];
  /** Summary statistics */
  summary: TestGenerationSummary;
  /** Matched context rules */
  matchedRules: ContextRule[];
  /** Implied component types from analysis */
  impliedComponentTypes: string[];
  /** Implied WCAG criteria from analysis */
  impliedCriteria: string[];
  /** Warnings or notes */
  warnings: string[];
  /** ESLint accessibility rules mapped to generated tests (optional) */
  eslintRules?: ESLintRuleMapping[];
}

/**
 * ESLint rule mapping for accessibility
 */
export interface ESLintRuleMapping {
  /** ESLint rule name */
  rule: string;
  /** Plugin/package the rule comes from */
  plugin: 'eslint-plugin-jsx-a11y' | '@angular-eslint/eslint-plugin-template' | 'eslint-plugin-vuejs-accessibility' | 'custom';
  /** WCAG criteria this rule helps verify */
  wcagCriteria: string[];
  /** Severity if rule fails */
  severity: 'error' | 'warn';
  /** Description */
  description: string;
}

/**
 * Framework for linting integration
 */
export type LintFramework = 'angular' | 'react' | 'vue' | 'none';

/**
 * Extended generation options with linting
 */
export interface ExtendedTestGenerationOptions extends TestGenerationOptions {
  /** Target framework for linting rules */
  lintFramework?: LintFramework;
  /** Include ESLint rule mappings in output */
  includeESLintRules?: boolean;
}

/**
 * Summary statistics for generation
 */
export interface TestGenerationSummary {
  totalTests: number;
  byTier: Record<string, number>;
  byType: Record<string, number>;
  bySeverity: Record<string, number>;
  byComponentType: Record<string, number>;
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
  /** Include baseline tests for all implied component types */
  includeBaseline?: boolean;
  /** Include APG pattern tests */
  includeAPG?: boolean;
  /** Include context rule tests */
  includeContextRules?: boolean;
  /** Minimum confidence threshold */
  minConfidence?: 'high' | 'medium' | 'low';
  /** Maximum tests to generate */
  maxTests?: number;
  /** Filter by tier */
  tiers?: Array<1 | 2 | '3a' | '3b'>;
  /** Filter by component types */
  componentTypes?: string[];
}

/**
 * Default generation options
 */
export const DEFAULT_OPTIONS: TestGenerationOptions = {
  includeBaseline: true,
  includeAPG: true,
  includeContextRules: true,
  minConfidence: 'medium',
  maxTests: 100,
  tiers: [1, 2, '3a', '3b']
};

/**
 * Component type from taxonomy
 */
export type ComponentType =
  // interactive
  | 'button' | 'link' | 'checkbox' | 'radio' | 'switch' | 'menuitem' | 'tab' | 'treeitem' | 'gridcell' | 'slider' | 'spinbutton'
  // composite
  | 'dialog' | 'menu' | 'tablist' | 'tree' | 'grid' | 'combobox' | 'listbox' | 'toolbar'
  // form
  | 'textbox' | 'textarea' | 'select' | 'file' | 'color' | 'date'
  // structure
  | 'heading' | 'list' | 'listitem' | 'table' | 'figure' | 'img' | 'separator' | 'region'
  // feedback
  | 'alert' | 'status' | 'toast' | 'progressbar' | 'timer'
  // navigation
  | 'breadcrumb' | 'pagination' | 'navigation' | 'skip-link'
  // other
  | 'tooltip' | 'banner' | 'contentinfo' | 'search';

/**
 * Test template for common patterns
 */
export interface TestTemplate {
  id: string;
  name: string;
  componentTypes: string[];
  wcagCriteria: string[];
  tier: 1 | 2 | '3a' | '3b';
  type: 'automated' | 'screenreader' | 'manual';
  steps: Omit<TestStep, 'step'>[];
  severity: 'critical' | 'high' | 'medium' | 'low';
}