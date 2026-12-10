/**
 * @bit-a11y/generating-a11y-tests — Generate
 * B6: Deterministic accessibility test case generation from prose + code
 */

import {
  getTierCoverage,
  getSeverity,
  WCAG_TIER_COVERAGE,
  WCAG_SEVERITY,
  WCAG_CRITERIA,
  getCriteriaByProfile,
  WCAG_22_AA_BASELINE,
  ECH0059_V3_BASELINE,
  componentBaseline,
  type ComponentBaseline
} from '@bit-a11y/a11y-quality-shared';
import {
  apgPatterns,
  componentTypes,
  matchProseRules,
  matchCodeRules,
  getImpliedComponentTypes,
  getImpliedCriteria,
  getBaselineCriteriaForTypes,
  CONTEXT_RULES,
  eslintRules
} from './data/index.js';
import type {
  TestGenerationInput,
  TestGenerationResult,
  TestGenerationOptions,
  ExtendedTestGenerationOptions,
  TestCase,
  TestStep,
  TestGenerationSummary,
  ContextRule,
  CodeArtifact,
  ESLintRuleMapping,
  LintFramework
} from './types.js';
import { DEFAULT_OPTIONS } from './types.js';

let testIdCounter = 0;

function generateTestId(prefix: string = 'TC'): string {
  testIdCounter++;
  return `${prefix}-${String(testIdCounter).padStart(4, '0')}`;
}

function resetTestIdCounter(): void {
  testIdCounter = 0;
}

/**
 * Main entry point: generate test cases from prose + code
 */
export function generateTestCases(
  input: TestGenerationInput,
  options: ExtendedTestGenerationOptions = DEFAULT_OPTIONS
): TestGenerationResult {
  resetTestIdCounter();
  
  const warnings: string[] = [];
  const extOptions = { ...DEFAULT_OPTIONS, ...options };
  
  // 1. Match context rules against prose and code
  const proseRules = matchProseRules(input.proseRequirements);
  const codeRules = matchCodeRules(input.codeArtifacts);
  
  // Combine and deduplicate rules
  const allRules = [...proseRules, ...codeRules];
  const uniqueRules = Array.from(new Map(allRules.map(r => [r.id, r])).values());
  
  // 2. Get implied component types and criteria
  const impliedComponentTypes = getImpliedComponentTypes(uniqueRules);
  const impliedCriteria = getImpliedCriteria(uniqueRules);
  
  // 3. Get baseline criteria for implied component types
  const baselineCriteria = getBaselineCriteriaForTypes(impliedComponentTypes, componentBaseline);
  
  // 4. Get profile-specific criteria
  const profileCriteria = input.wcagProfile === 'wcag22-aa' 
    ? WCAG_22_AA_BASELINE.map(c => c.id)
    : ECH0059_V3_BASELINE.map(c => c.id);
  
  // 5. Generate test cases from different sources
  const testCases: TestCase[] = [];
  
  // 5a. Baseline tests for implied component types
  if (extOptions.includeBaseline) {
    testCases.push(...generateBaselineTests(
      impliedComponentTypes,
      baselineCriteria,
      profileCriteria,
      uniqueRules,
      extOptions
    ));
  }
  
  // 5b. APG pattern tests
  if (extOptions.includeAPG) {
    testCases.push(...generateAPGTests(
      impliedComponentTypes,
      profileCriteria,
      uniqueRules,
      extOptions
    ));
  }
  
  // 5c. Context rule tests
  if (extOptions.includeContextRules) {
    testCases.push(...generateContextRuleTests(
      uniqueRules,
      profileCriteria,
      extOptions
    ));
  }
  
  // 5d. Prose-specific tests (from requirements text)
  testCases.push(...generateProseTests(
    input.proseRequirements,
    impliedComponentTypes,
    profileCriteria,
    uniqueRules,
    extOptions
  ));
  
  // 6. Filter by confidence
  const minConfidenceOrder = { high: 3, medium: 2, low: 1 };
  const filteredTests = testCases.filter(tc => 
    minConfidenceOrder[tc.confidence] >= minConfidenceOrder[extOptions.minConfidence || 'medium']
  );
  
  // 7. Filter by tier
  if (extOptions.tiers) {
    filteredTests.filter(tc => extOptions.tiers!.includes(tc.tier));
  }
  
  // 8. Filter by component types
  if (extOptions.componentTypes) {
    filteredTests.filter(tc => extOptions.componentTypes!.includes(tc.componentType));
  }
  
  // 9. Limit total tests
  const limitedTests = filteredTests.slice(0, extOptions.maxTests || 100);
  
  // 10. Assign final IDs
  limitedTests.forEach((tc, i) => {
    tc.id = `TC-${String(i + 1).padStart(4, '0')}`;
  });
  
  // 11. Generate summary
  const summary = generateSummary(limitedTests, profileCriteria.length, impliedComponentTypes.length);
  
  // 12. Generate ESLint rule mappings (optional)
  const eslintRulesMapped = extOptions.includeESLintRules && extOptions.lintFramework !== 'none'
    ? generateESLintRules(impliedCriteria, profileCriteria, extOptions.lintFramework || 'angular')
    : undefined;
  
  return {
    testCases: limitedTests,
    summary,
    matchedRules: uniqueRules,
    impliedComponentTypes,
    impliedCriteria: Array.from(new Set([...impliedCriteria, ...baselineCriteria])).sort(),
    warnings,
    eslintRules: eslintRulesMapped
  };
}

/**
 * Generate baseline tests from component-baseline.json
 */
function generateBaselineTests(
  componentTypes: string[],
  baselineCriteria: string[],
  profileCriteria: string[],
  rules: ContextRule[],
  options: TestGenerationOptions
): TestCase[] {
  const tests: TestCase[] = [];
  
  for (const compType of componentTypes) {
    const baseline = (componentBaseline as ComponentBaseline).componentBaseline[compType];
    if (!baseline) continue;
    
    // Filter to profile criteria
    const relevantCriteria = baseline.criteria.filter((c: string) => profileCriteria.includes(c));
    
    for (const criterion of relevantCriteria) {
      const tierCoverage = getTierCoverage(criterion);
      const severity = getSeverity(criterion);
      
      // Generate test for each tier that can verify this criterion
      for (const [tier, canVerify] of Object.entries(tierCoverage)) {
        if (!canVerify) continue;
        
        const tierNum = tier === 'automatedTestGeneration' ? 1 : tier === 'regressionATTests' ? 2 : tier === 'manualDevTests' ? '3a' : '3b';
        if (options.tiers && !options.tiers.includes(tierNum)) continue;
        
        const testType = tier === 'automatedTestGeneration' ? 'automated' : tier === 'regressionATTests' ? 'screenreader' : 'manual';
        
        tests.push({
          id: '', // assigned later
          title: `Baseline: ${compType} - ${criterion}`,
          wcagCriteria: [criterion],
          componentType: compType,
          tier: tierNum,
          type: testType,
          steps: generateBaselineSteps(compType, criterion, tierNum),
          expected: getBaselineExpected(compType, criterion, tierNum),
          severity,
          source: 'baseline',
          confidence: 'high',
          triggeredByRules: rules.filter(r => r.impliedComponentTypes.includes(compType)).map(r => r.id)
        });
      }
    }
  }
  
  return tests;
}

/**
 * Generate test steps for baseline test
 */
function generateBaselineSteps(compType: string, criterion: string, tier: 1 | 2 | '3a' | '3b'): TestStep[] {
  const steps: TestStep[] = [];
  let stepNum = 1;
  
  const criterionInfo = WCAG_CRITERIA.find(c => c.id === criterion);
  const title = criterionInfo?.title || criterion;
  
  switch (tier) {
    case 1:
      steps.push({
        step: stepNum++,
        action: `Run automated accessibility scan (axe-core) on ${compType} component`,
        expectation: `No ${criterion} (${title}) violations detected`,
        wcagCriterion: criterion,
        inputMethod: 'any'
      });
      break;
    case 2:
      steps.push({
        step: stepNum++,
        action: `Navigate to ${compType} with screenreader (NVDA/VoiceOver/Orca)`,
        expectation: `Screenreader announces correct role, state, and name for ${compType}`,
        wcagCriterion: criterion,
        inputMethod: 'screenreader'
      });
      break;
    case '3a':
    case '3b':
      steps.push({
        step: stepNum++,
        action: `Manually verify ${compType} meets ${criterion} (${title})`,
        expectation: getManualExpectation(compType, criterion),
        wcagCriterion: criterion,
        inputMethod: 'keyboard'
      });
      break;
  }
  
  return steps;
}

/**
 * Get expected result for manual baseline test
 */
function getManualExpectation(compType: string, criterion: string): string {
  const expectations: Record<string, Record<string, string>> = {
    button: {
      '2.1.1': 'Button activates on Enter and Space',
      '4.1.2': 'Button has accessible name and role="button"',
      '2.4.7': 'Focus indicator visible on keyboard focus',
      '2.5.8': 'Button target size at least 24x24 CSS pixels'
    },
    link: {
      '2.1.1': 'Link activates on Enter',
      '4.1.2': 'Link has accessible name and role="link"',
      '2.4.4': 'Link purpose clear from text or context',
      '2.4.7': 'Focus indicator visible on keyboard focus',
      '2.5.8': 'Link target size at least 24x24 CSS pixels'
    },
    dialog: {
      '2.1.1': 'All dialog functionality keyboard accessible',
      '2.1.2': 'Focus trapped within dialog, Escape closes',
      '2.4.3': 'Focus moves to dialog on open, returns to trigger on close',
      '4.1.2': 'Dialog has role="dialog", aria-modal="true", aria-labelledby',
      '2.4.7': 'Focus indicator visible in dialog',
      '2.5.8': 'Close button target size at least 24x24 CSS pixels'
    }
  };
  
  return expectations[compType]?.[criterion] || `Component meets ${criterion} requirements`;
}

/**
 * Get expected result for automated baseline test
 */
function getBaselineExpected(compType: string, criterion: string, tier: 1 | 2 | '3a' | '3b'): string {
  if (tier === 1) {
    return `Automated scan passes for ${criterion}`;
  }
  if (tier === 2) {
    return `Screenreader correctly announces ${compType} role, state, and name`;
  }
  return getManualExpectation(compType, criterion);
}

/**
 * Generate APG pattern tests
 */
function generateAPGTests(
  componentTypes: string[],
  profileCriteria: string[],
  rules: ContextRule[],
  options: TestGenerationOptions
): TestCase[] {
  const tests: TestCase[] = [];
  
  for (const compType of componentTypes) {
    // Find APG patterns for this component type
    const patterns = Object.entries(apgPatterns.patterns)
      .filter(([, pattern]) => pattern.componentTypes.includes(compType));
    
    for (const [patternName, pattern] of patterns) {
      // Required ARIA tests
      for (const aria of pattern.requiredARIA) {
        const criterion = pattern.wcagCriteria[0] || '4.1.2';
        if (!profileCriteria.includes(criterion)) continue;
        
        tests.push({
          id: '',
          title: `APG ${pattern.name}: ${aria.description}`,
          wcagCriteria: pattern.wcagCriteria,
          componentType: compType,
          apgPattern: patternName,
          tier: 1,
          type: 'automated',
          steps: [{
            step: 1,
            action: `Verify ${compType} has ${aria.attribute}${aria.values ? `="${aria.values.join('|')}"` : ''}`,
            expectation: `Element has required ${aria.attribute} attribute`,
            wcagCriterion: criterion,
            inputMethod: 'any'
          }],
          expected: `ARIA attribute ${aria.attribute} present with valid value`,
          severity: getSeverity(criterion),
          source: 'apg',
          confidence: 'high',
          triggeredByRules: rules.filter(r => r.impliedComponentTypes.includes(compType)).map(r => r.id)
        });
      }
      
      // Keyboard tests
      for (const kb of pattern.requiredKeyboard) {
        const criterion = pattern.wcagCriteria.find(c => ['2.1.1', '2.1.2', '2.4.3'].includes(c)) || '2.1.1';
        if (!profileCriteria.includes(criterion)) continue;
        
        tests.push({
          id: '',
          title: `APG ${pattern.name}: Keyboard - ${kb.key} ${kb.action}`,
          wcagCriteria: [criterion],
          componentType: compType,
          apgPattern: patternName,
          tier: 2,
          type: 'screenreader',
          steps: [{
            step: 1,
            action: `Focus ${compType} and press ${kb.key}`,
            expectation: `${kb.action}`,
            wcagCriterion: criterion,
            inputMethod: 'keyboard'
          }],
          expected: `Keyboard interaction works: ${kb.key} -> ${kb.action}`,
          severity: getSeverity(criterion),
          source: 'apg',
          confidence: 'high',
          triggeredByRules: rules.filter(r => r.impliedComponentTypes.includes(compType)).map(r => r.id)
        });
      }
      
      // Manual checks from APG
      for (const manual of pattern.manualChecks) {
        const criterion = manual.wcag[0] ?? pattern.wcagCriteria[0] ?? '4.1.2';
        if (!profileCriteria.includes(criterion)) continue;
        
        tests.push({
          id: '',
          title: `APG ${pattern.name}: Manual - ${manual.description}`,
          wcagCriteria: manual.wcag,
          componentType: compType,
          apgPattern: patternName,
          tier: '3a',
          type: 'manual',
          steps: [{
            step: 1,
            action: manual.procedure,
            expectation: manual.description,
            wcagCriterion: criterion,
            inputMethod: 'keyboard'
          }],
          expected: manual.description,
          severity: getSeverity(criterion),
          source: 'apg',
          confidence: 'medium',
          triggeredByRules: rules.filter(r => r.impliedComponentTypes.includes(compType)).map(r => r.id)
        });
      }
    }
  }
  
  return tests;
}

/**
 * Generate tests from context rules
 */
function generateContextRuleTests(
  rules: ContextRule[],
  profileCriteria: string[],
  options: TestGenerationOptions
): TestCase[] {
  const tests: TestCase[] = [];
  
  for (const rule of rules) {
    for (const criterion of rule.impliedCriteria) {
      if (!profileCriteria.includes(criterion)) continue;
      
      const tierCoverage = getTierCoverage(criterion);
      const severity = getSeverity(criterion);
      
      for (const [tier, canVerify] of Object.entries(tierCoverage)) {
        if (!canVerify) continue;
        
        const tierNum = tier === 'automatedTestGeneration' ? 1 : tier === 'regressionATTests' ? 2 : tier === 'manualDevTests' ? '3a' : '3b';
        if (options.tiers && !options.tiers.includes(tierNum)) continue;
        
        const testType = tier === 'automatedTestGeneration' ? 'automated' : tier === 'regressionATTests' ? 'screenreader' : 'manual';
        
        for (const compType of rule.impliedComponentTypes) {
          tests.push({
            id: '',
            title: `Context: ${rule.description} - ${criterion}`,
            wcagCriteria: [criterion],
            componentType: compType,
            tier: tierNum,
            type: testType,
            steps: generateContextRuleSteps(rule, criterion, tierNum),
            expected: getContextRuleExpected(rule, criterion, tierNum),
            severity,
            source: 'context-rule',
            confidence: rule.confidence,
            triggeredByRules: [rule.id]
          });
        }
      }
    }
  }
  
  return tests;
}

/**
 * Generate steps for context rule test
 */
function generateContextRuleSteps(rule: ContextRule, criterion: string, tier: 1 | 2 | '3a' | '3b'): TestStep[] {
  const steps: TestStep[] = [];
  let stepNum = 1;
  
  steps.push({
    step: stepNum++,
    action: `Verify ${rule.description} meets ${criterion}`,
    expectation: `Component satisfies ${criterion} per context rule: ${rule.description}`,
    wcagCriterion: criterion,
    inputMethod: tier === 1 ? 'any' : tier === 2 ? 'screenreader' : 'keyboard'
  });
  
  if (tier === '3a' || tier === '3b') {
    steps.push({
      step: stepNum++,
      action: `Manual verification: ${rule.description}`,
      expectation: 'Context-specific requirement verified manually',
      wcagCriterion: criterion,
      inputMethod: 'keyboard'
    });
  }
  
  return steps;
}

/**
 * Get expected result for context rule test
 */
function getContextRuleExpected(rule: ContextRule, criterion: string, tier: 1 | 2 | '3a' | '3b'): string {
  if (tier === 1) return `Automated check passes for ${criterion} in ${rule.description} context`;
  if (tier === 2) return `Screenreader verification passes for ${criterion}`;
  return `Manual verification confirms ${criterion} for ${rule.description}`;
}

/**
 * Generate tests from prose requirements
 */
function generateProseTests(
  prose: string,
  componentTypes: string[],
  profileCriteria: string[],
  rules: ContextRule[],
  options: TestGenerationOptions
): TestCase[] {
  const tests: TestCase[] = [];
  const sentences = prose.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 10);
  
  for (const sentence of sentences) {
    // Look for testable assertions in prose
    const testablePatterns = [
      { pattern: /must|should|shall|required to|needs to/i, type: 'requirement' },
      { pattern: /can|able to|allows/i, type: 'capability' },
      { pattern: /prevents|blocks|disallows/i, type: 'prevention' }
    ];
    
    for (const { pattern, type } of testablePatterns) {
      if (pattern.test(sentence)) {
        // Try to map to criteria
        for (const compType of componentTypes) {
          const baseline = (componentBaseline as ComponentBaseline).componentBaseline[compType];
          if (!baseline) continue;
          
          for (const criterion of baseline.criteria) {
            if (!profileCriteria.includes(criterion)) continue;
            
            tests.push({
              id: '',
              title: `Prose: ${sentence.substring(0, 80)}...`,
              wcagCriteria: [criterion],
              componentType: compType,
              tier: 1,
              type: 'automated',
              steps: [{
                step: 1,
                action: `Verify requirement: ${sentence}`,
                expectation: `Requirement satisfied per ${criterion}`,
                wcagCriterion: criterion,
                inputMethod: 'any'
              }],
              expected: `Requirement from prose satisfied: ${criterion}`,
              severity: getSeverity(criterion),
              source: 'prose',
              confidence: 'low',
              triggeredByRules: rules.filter(r => r.impliedComponentTypes.includes(compType)).map(r => r.id)
            });
          }
        }
      }
    }
  }
  
  return tests;
}

/**
 * Generate summary statistics
 */
function generateSummary(
  tests: TestCase[],
  totalCriteria: number,
  totalComponents: number
): TestGenerationSummary {
  const byTier: Record<string, number> = {};
  const byType: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  const byComponentType: Record<string, number> = {};
  const criteriaCovered = new Set<string>();
  
  for (const test of tests) {
    byTier[test.tier] = (byTier[test.tier] || 0) + 1;
    byType[test.type] = (byType[test.type] || 0) + 1;
    bySeverity[test.severity] = (bySeverity[test.severity] || 0) + 1;
    byComponentType[test.componentType] = (byComponentType[test.componentType] || 0) + 1;
    for (const c of test.wcagCriteria) criteriaCovered.add(c);
  }
  
  return {
    totalTests: tests.length,
    byTier,
    byType,
    bySeverity,
    byComponentType,
    coverage: {
      criteriaCovered: criteriaCovered.size,
      criteriaTotal: totalCriteria,
      componentsCovered: totalComponents
    }
  };
}

/**
 * Export test cases to various formats
 */
export function exportTestCases(result: TestGenerationResult, format: 'json' | 'markdown' | 'csv' = 'json'): string {
  switch (format) {
    case 'json':
      return JSON.stringify(result, null, 2);
    case 'markdown':
      return exportToMarkdown(result);
    case 'csv':
      return exportToCSV(result);
    default:
      return JSON.stringify(result, null, 2);
  }
}

function exportToMarkdown(result: TestGenerationResult): string {
  let md = `# Accessibility Test Cases\n\n`;
  md += `**Generated:** ${new Date().toISOString()}\n`;
  md += `**Total Tests:** ${result.summary.totalTests}\n`;
  md += `**Criteria Covered:** ${result.summary.coverage.criteriaCovered}/${result.summary.coverage.criteriaTotal}\n`;
  md += `**Components Covered:** ${result.summary.coverage.componentsCovered}\n\n`;
  
  md += `## Summary\n\n`;
  md += `| Tier | Count |\n|------|-------|\n`;
  for (const [tier, count] of Object.entries(result.summary.byTier)) {
    md += `| ${tier} | ${count} |\n`;
  }
  md += `\n`;
  
  md += `| Type | Count |\n|------|-------|\n`;
  for (const [type, count] of Object.entries(result.summary.byType)) {
    md += `| ${type} | ${count} |\n`;
  }
  md += `\n`;
  
  md += `| Severity | Count |\n|----------|-------|\n`;
  for (const [severity, count] of Object.entries(result.summary.bySeverity)) {
    md += `| ${severity} | ${count} |\n`;
  }
  md += `\n`;
  
  // ESLint Rules section
  if (result.eslintRules && result.eslintRules.length > 0) {
    md += `## ESLint Accessibility Rules\n\n`;
    md += `Recommended ESLint rules for automated accessibility checking:\n\n`;
    md += `| Rule | Plugin | WCAG Criteria | Severity | Description |\n`;
    md += `|------|--------|---------------|----------|-------------|\n`;
    for (const rule of result.eslintRules) {
      md += `| ${rule.rule} | ${rule.plugin} | ${rule.wcagCriteria.join(', ')} | ${rule.severity} | ${rule.description} |\n`;
    }
    md += `\n`;
  }
  
  md += `## Test Cases\n\n`;
  
  for (const test of result.testCases) {
    md += `### ${test.id}: ${test.title}\n\n`;
    md += `- **Component:** ${test.componentType}\n`;
    md += `- **WCAG:** ${test.wcagCriteria.join(', ')}\n`;
    md += `- **Tier:** ${test.tier} (${test.type})\n`;
    md += `- **Severity:** ${test.severity}\n`;
    md += `- **Source:** ${test.source}\n`;
    md += `- **Confidence:** ${test.confidence}\n`;
    if (test.apgPattern) md += `- **APG Pattern:** ${test.apgPattern}\n`;
    md += `\n`;
    md += `**Steps:**\n`;
    for (const step of test.steps) {
      md += `${step.step}. ${step.action} — *Expect: ${step.expectation}*\n`;
    }
    md += `\n---\n\n`;
  }
  
  return md;
}

function exportToCSV(result: TestGenerationResult): string {
  const headers = ['ID', 'Title', 'Component', 'WCAG Criteria', 'Tier', 'Type', 'Severity', 'Source', 'Confidence', 'Steps'];
  const rows = result.testCases.map(test => [
    test.id,
    `"${test.title.replace(/"/g, '""')}"`,
    test.componentType,
    test.wcagCriteria.join(';'),
    String(test.tier),
    test.type,
    test.severity,
    test.source,
    test.confidence,
    `"${test.steps.map(s => `${s.step}. ${s.action}`).join(' | ').replace(/"/g, '""')}"`
  ]);
  
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

/**
 * Generate ESLint accessibility rule mappings for implied criteria
 */
function generateESLintRules(
  impliedCriteria: string[],
  profileCriteria: string[],
  framework: LintFramework
): ESLintRuleMapping[] {
  const rules: ESLintRuleMapping[] = [];
  const frameworkRules = (eslintRules as any).frameworks?.[framework]?.rules || {};
  const genericRules = (eslintRules as any).generic?.rules || {};
  
  // Combine framework-specific and generic rules
  const allRules = { ...frameworkRules, ...genericRules };
  
  for (const criterion of impliedCriteria) {
    if (!profileCriteria.includes(criterion)) continue;
    
    for (const [ruleName, ruleConfig] of Object.entries(allRules)) {
      const config = ruleConfig as { wcagCriteria: string[]; severity: 'error' | 'warn'; description: string };
      if (config.wcagCriteria.includes(criterion)) {
        const plugin = framework === 'angular' 
          ? '@angular-eslint/eslint-plugin-template'
          : framework === 'react'
            ? 'eslint-plugin-jsx-a11y'
            : framework === 'vue'
              ? 'eslint-plugin-vuejs-accessibility'
              : 'custom';
        
        // Avoid duplicates
        if (!rules.some(r => r.rule === ruleName && r.plugin === plugin)) {
          rules.push({
            rule: ruleName,
            plugin,
            wcagCriteria: config.wcagCriteria,
            severity: config.severity,
            description: config.description
          });
        }
      }
    }
  }
  
  return rules.sort((a, b) => a.rule.localeCompare(b.rule));
}