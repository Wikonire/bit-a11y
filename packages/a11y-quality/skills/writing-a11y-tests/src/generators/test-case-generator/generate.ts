/**
 * Test Case Generator
 * Deterministic accessibility test case generation from prose + code
 * (Merged from generating-a11y-tests)
 */

import {
  getTierCoverage,
  getSeverity,
  WCAG_CRITERIA,
  WCAG_22_AA_BASELINE,
  ECH0059_V3_BASELINE,
  componentBaseline,
  type ComponentBaseline
} from '@bit-a11y/a11y-quality-shared';
import type { TestSourceRef } from './types.js';
import {
  apgPatterns,
  matchProseRules,
  matchCodeRules,
  getImpliedComponentTypes,
  getImpliedCriteria,
  getBaselineCriteriaForTypes,
  eslintRules
} from './data/index.js';
import {
  formatFinding,
  formatProgress,
  formatSummary,
  type Finding,
  type AccessibleCLIConfig
} from '@bit-a11y/accessible-cli-output';

/** APG Pattern to URL mapping */
const APG_PATTERN_URLS: Record<string, string> = {
  button: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/',
  link: 'https://www.w3.org/WAI/ARIA/apg/patterns/link/',
  combobox: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
  listbox: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/',
  menu: 'https://www.w3.org/WAI/ARIA/apg/patterns/menu/',
  menubar: 'https://www.w3.org/WAI/ARIA/apg/patterns/menubar/',
  tabs: 'https://www.w3.org/WAI/ARIA/apg/patterns/tabpanel/',
  tree: 'https://www.w3.org/WAI/ARIA/apg/patterns/treeview/',
  treegrid: 'https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/',
  grid: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/',
  dialog: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/',
  alertdialog: 'https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/',
  tooltip: 'https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/',
  slider: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/',
  feed: 'https://www.w3.org/WAI/ARIA/apg/patterns/feed/',
  accordion: 'https://www.w3.org/WAI/ARIA/apg/patterns/accordion/',
  carousel: 'https://www.w3.org/WAI/ARIA/apg/patterns/carousel/',
  datepicker: 'https://www.w3.org/WAI/ARIA/apg/patterns/datepicker/',
  disclosure: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
  checkbox: 'https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/',
  radio: 'https://www.w3.org/WAI/ARIA/apg/patterns/radio/',
  switch: 'https://www.w3.org/WAI/ARIA/apg/patterns/switch/',
  searchbox: 'https://www.w3.org/WAI/ARIA/apg/patterns/searchbox/',
  spinbutton: 'https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/',
  progressbar: 'https://www.w3.org/WAI/ARIA/apg/patterns/progressbar/',
  status: 'https://www.w3.org/WAI/ARIA/apg/patterns/status/',
  alert: 'https://www.w3.org/WAI/ARIA/apg/patterns/alert/',
};
import type {
  TestGenerationInput,
  TestGenerationResult,
  TestGenerationOptions,
  ExtendedTestGenerationOptions,
  TestCase,
  TestStep,
  TestGenerationSummary,
  ContextRule,
  ESLintRuleMapping,
  LintFramework,
  ESLintRulesData,
  ESLintRuleConfig
} from './types.js';
import { DEFAULT_OPTIONS } from './types.js';

/**
 * Mapping from component type + WCAG criterion to axe-core rule IDs
 * This enables automated (tier 1) verification of screenreader (tier 2) expectations
 */
const AXE_RULE_MAPPING: Record<string, Record<string, string[]>> = {
  image: {
    '1.1.1': ['image-alt'],
    '1.4.3': ['color-contrast'],
    '1.4.11': ['image-alt', 'color-contrast'],
  },
  button: {
    '2.1.1': ['button-name', 'focusable'],
    '4.1.2': ['button-name'],
    '2.4.7': ['focus-visible'],
    '2.5.8': ['target-size'],
  },
  link: {
    '2.1.1': ['link-name', 'focusable'],
    '4.1.2': ['link-name'],
    '2.4.4': ['link-name'],
    '2.4.7': ['focus-visible'],
    '2.5.8': ['target-size'],
  },
  input: {
    '1.3.1': ['label'],
    '3.3.1': ['label'],
    '3.3.2': ['label'],
    '4.1.2': ['label'],
    '2.1.1': ['focusable'],
    '2.4.7': ['focus-visible'],
    '1.4.3': ['color-contrast'],
  },
  select: {
    '1.3.1': ['label'],
    '3.3.2': ['label'],
    '4.1.2': ['label'],
    '2.1.1': ['focusable'],
    '2.4.7': ['focus-visible'],
  },
  textarea: {
    '1.3.1': ['label'],
    '3.3.1': ['label'],
    '3.3.2': ['label'],
    '4.1.2': ['label'],
    '2.1.1': ['focusable'],
    '2.4.7': ['focus-visible'],
    '1.4.3': ['color-contrast'],
  },
  dialog: {
    '2.1.1': ['focusable', 'focus-order'],
    '2.1.2': ['keyboard'],
    '2.4.3': ['focus-order'],
    '4.1.2': ['dialog-name'],
    '2.4.7': ['focus-visible'],
  },
  navigation: {
    '2.1.1': ['focusable'],
    '2.4.1': ['bypass'],
    '2.4.7': ['focus-visible'],
  },
  main: {
    '1.3.1': ['region', 'landmark-one-main'],
    '2.4.1': ['landmark-one-main'],
  },
  heading: {
    '1.3.1': ['heading-order'],
    '2.4.6': ['heading-order'],
  },
  landmark: {
    '1.3.1': ['region'],
    '2.4.1': ['bypass'],
  },
  form: {
    '1.3.1': ['label'],
    '3.3.1': ['label'],
    '3.3.2': ['label'],
    '4.1.2': ['label'],
  },
  table: {
    '1.3.1': ['table-header'],
    '1.4.3': ['color-contrast'],
  },
  list: {
    '1.3.1': ['list'],
  },
  // Generic fallback for any component
  '*': {
    '1.4.3': ['color-contrast'],
    '2.1.1': ['focusable'],
    '2.4.7': ['focus-visible'],
    '2.5.8': ['target-size'],
    '4.1.2': ['name-role-value'],
  },
};

/**
 * Get axe-core rule IDs for a component type and WCAG criterion
 */
function getAxeRulesForTest(componentType: string, wcagCriteria: string[]): string[] {
  const rules = new Set<string>();
  
  for (const criterion of wcagCriteria) {
    // Component-specific rules
    if (AXE_RULE_MAPPING[componentType]?.[criterion]) {
      AXE_RULE_MAPPING[componentType][criterion].forEach(ruleId => rules.add(ruleId));
    }
    // Generic fallback rules
    if (AXE_RULE_MAPPING['*']?.[criterion]) {
      AXE_RULE_MAPPING['*'][criterion].forEach(ruleId => rules.add(ruleId));
    }
  }
  
  return Array.from(rules);
}

/**
 * Main entry point: generate test cases from prose + code
 */
export function generateTestCases(
  input: TestGenerationInput,
  options: ExtendedTestGenerationOptions = DEFAULT_OPTIONS
): TestGenerationResult {
  const warnings: string[] = [];
  const extOptions = { ...DEFAULT_OPTIONS, ...options };
  
  // 1. Match context rules against prose and code
  const proseRules = matchProseRules(input.proseRequirements);
  const codeRules = matchCodeRules(input.codeArtifacts);
  
  // Combine and deduplicate rules
  const allRules = [...proseRules, ...codeRules];
  const uniqueRules = Array.from(new Map(allRules.map(rule => [rule.id, rule])).values());
  
  // 2. Get implied component types and criteria
  const impliedComponentTypes = getImpliedComponentTypes(uniqueRules);
  const impliedCriteria = getImpliedCriteria(uniqueRules);
  
  // 3. Get baseline criteria for implied component types
  const baselineCriteria = getBaselineCriteriaForTypes(impliedComponentTypes, componentBaseline);
  
  // 4. Get profile-specific criteria
  const profileCriteria = input.wcagProfile === 'wcag22-aa' 
    ? WCAG_22_AA_BASELINE.map(criterion => criterion.id)
    : ECH0059_V3_BASELINE.map(criterion => criterion.id);
  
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
  
  // 7. Filter by tier (internal)
  if (extOptions.tiers) {
    filteredTests.filter(tc => tc._internal && extOptions.tiers!.includes(tc._internal.tier));
  }
  
  // 8. Filter by component types
  if (extOptions.componentTypes) {
    filteredTests.filter(tc => extOptions.componentTypes!.includes(tc.componentType));
  }
  
  // 9. Limit total tests
  const limitedTests = filteredTests.slice(0, extOptions.maxTests || 100);
  
  // 10. Assign final IDs
  limitedTests.forEach((testCase, index) => {
    testCase.id = `TC-${String(index + 1).padStart(4, '0')}`;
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
    const relevantCriteria = baseline.criteria.filter((criterion: string) => profileCriteria.includes(criterion));
    
    for (const criterion of relevantCriteria) {
      const tierCoverage = getTierCoverage(criterion);
      const severity = getSeverity(criterion);
      
      // Generate test for each tier that can verify this criterion
      for (const [tier, canVerify] of Object.entries(tierCoverage)) {
        if (!canVerify) continue;
        
        const tierNum = tier === 'automatedTestGeneration' ? 1 : tier === 'regressionATTests' ? 2 : tier === 'manualDevTests' ? '3a' : '3b';
        if (options.tiers && !options.tiers.includes(tierNum)) continue;
        
        // Map internal tier to user-facing type
        const testType = tier === 'automatedTestGeneration' ? 'automated' 
          : tier === 'regressionATTests' ? 'screenreader' 
          : tier === 'manualDevTests' ? 'manual' 
          : 'at-manual';
        
        const schedule = tier === 'automatedTestGeneration' ? 'commit'
          : tier === 'regressionATTests' ? 'nightly'
          : tier === 'manualDevTests' ? 'sprint'
          : 'release';
        
        const compensationRequired = tier === 'manualATTests';
        
        // Build source references for baseline tests
        const baselineSourceRefs = [];
        const wcagCriterion = WCAG_CRITERIA.find(criterionItem => criterionItem.id === criterion);
        if (wcagCriterion) {
          baselineSourceRefs.push({
            type: 'wcag' as const,
            name: `WCAG ${wcagCriterion.version} ${criterion}: ${wcagCriterion.title}`,
            url: `https://www.w3.org/WAI/WCAG22/Understanding/${criterion.toLowerCase().replace('.', '-')}.html`,
            wcagLevel: wcagCriterion.level as 'A' | 'AA' | 'AAA'
          });
        }
        
        tests.push({
          id: '', // assigned later
          title: `Baseline: ${compType} - ${criterion}`,
          wcagCriteria: [criterion],
          componentType: compType,
          type: testType,
          steps: generateBaselineSteps(compType, criterion, tierNum),
          expected: getBaselineExpected(compType, criterion, tierNum),
          severity,
          source: 'baseline',
          confidence: 'high',
          triggeredByRules: rules.filter(rule => rule.impliedComponentTypes.includes(compType)).map(rule => rule.id),
          axeRules: tierNum === 1 ? getAxeRulesForTest(compType, [criterion]) : undefined,
          sourceRefs: baselineSourceRefs,
          _internal: {
            tier: tierNum,
            schedule,
            compensationRequired
          }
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
  
  const criterionInfo = WCAG_CRITERIA.find(crit => crit.id === criterion);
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
  _options: TestGenerationOptions
): TestCase[] {
  const tests: TestCase[] = [];
  
  for (const compType of componentTypes) {
    // Find APG patterns for this component type
    const patterns = Object.entries(apgPatterns.patterns)
      .filter(([, pattern]) => pattern.componentTypes.includes(compType));
    
    for (const [patternName, pattern] of patterns) {
      // Build source references for APG tests (shared across all test types for this pattern)
      const apgSourceRefs: TestSourceRef[] = [
        {
          type: 'apg',
          name: `APG ${pattern.name} Pattern`,
          url: APG_PATTERN_URLS[patternName]
        }
      ];
      
      // Add WCAG source references
      for (const wcagCrit of pattern.wcagCriteria) {
        const wcagCriterion = WCAG_CRITERIA.find(criterionItem => criterionItem.id === wcagCrit);
        if (wcagCriterion) {
          apgSourceRefs.push({
            type: 'wcag' as const,
            name: `WCAG ${wcagCriterion.version} ${wcagCrit}: ${wcagCriterion.title}`,
            url: `https://www.w3.org/WAI/WCAG22/Understanding/${wcagCrit.toLowerCase().replace('.', '-')}.html`,
            wcagLevel: wcagCriterion.level as 'A' | 'AA' | 'AAA'
          });
        }
      }
      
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
          triggeredByRules: rules.filter(rule => rule.impliedComponentTypes.includes(compType)).map(rule => rule.id),
          axeRules: getAxeRulesForTest(compType, pattern.wcagCriteria),
          sourceRefs: apgSourceRefs,
          _internal: { tier: 1, schedule: 'commit', compensationRequired: false }
        });
      }
      
      // Keyboard tests
      for (const kb of pattern.requiredKeyboard) {
        const criterion = pattern.wcagCriteria.find(crit => ['2.1.1', '2.1.2', '2.4.3'].includes(crit)) || '2.1.1';
        if (!profileCriteria.includes(criterion)) continue;
        
        tests.push({
          id: '',
          title: `APG ${pattern.name}: Keyboard - ${kb.key} ${kb.action}`,
          wcagCriteria: [criterion],
          componentType: compType,
          apgPattern: patternName,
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
          triggeredByRules: rules.filter(rule => rule.impliedComponentTypes.includes(compType)).map(rule => rule.id),
          axeRules: getAxeRulesForTest(compType, [criterion]),
          sourceRefs: apgSourceRefs,
          _internal: { tier: 2, schedule: 'nightly', compensationRequired: false }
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
          triggeredByRules: rules.filter(rule => rule.impliedComponentTypes.includes(compType)).map(rule => rule.id),
          sourceRefs: apgSourceRefs,
          _internal: { tier: '3a', schedule: 'sprint', compensationRequired: false }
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
        
        // Map internal tier to user-facing type
        const testType = tier === 'automatedTestGeneration' ? 'automated' 
          : tier === 'regressionATTests' ? 'screenreader' 
          : tier === 'manualDevTests' ? 'manual' 
          : 'at-manual';
        
        const schedule = tier === 'automatedTestGeneration' ? 'commit'
          : tier === 'regressionATTests' ? 'nightly'
          : tier === 'manualDevTests' ? 'sprint'
          : 'release';
        
        const compensationRequired = tier === 'manualATTests';
        
        for (const compType of rule.impliedComponentTypes) {
          // Build source references
          const sourceRefs: TestSourceRef[] = [];
          
          // Add WCAG source reference
          const wcagCriterion = WCAG_CRITERIA.find(criterionItem => criterionItem.id === criterion);
          if (wcagCriterion) {
            sourceRefs.push({
              type: 'wcag',
              name: `WCAG ${wcagCriterion.version} ${criterion}: ${wcagCriterion.title}`,
              url: `https://www.w3.org/WAI/WCAG22/Understanding/${criterion.toLowerCase().replace('.', '-')}.html`,
              wcagLevel: wcagCriterion.level as 'A' | 'AA' | 'AAA'
            });
          }
          
          // Add APG source reference if rule has apgPattern
          if (rule.apgPattern && APG_PATTERN_URLS[rule.apgPattern]) {
            sourceRefs.push({
              type: 'apg',
              name: `APG ${rule.apgPattern} Pattern`,
              url: APG_PATTERN_URLS[rule.apgPattern]
            });
          }
          
          tests.push({
            id: '',
            title: `Context: ${rule.description} - ${criterion}`,
            wcagCriteria: [criterion],
            componentType: compType,
            type: testType,
            steps: generateContextRuleSteps(rule, criterion, tierNum),
            expected: getContextRuleExpected(rule, criterion, tierNum),
            severity,
            source: 'context-rule',
            confidence: rule.confidence,
            triggeredByRules: [rule.id],
            axeRules: tierNum === 1 ? getAxeRulesForTest(compType, [criterion]) : undefined,
            sourceRefs,
            _internal: {
              tier: tierNum,
              schedule,
              compensationRequired
            }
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
  _options: TestGenerationOptions
): TestCase[] {
  const tests: TestCase[] = [];
  const sentences = prose.split(/[.!?]+/).map(sentence => sentence.trim()).filter(sentence => sentence.length > 10);
  
  for (const sentence of sentences) {
    // Look for testable assertions in prose
    const testablePatterns = [
      { pattern: /must|should|shall|required to|needs to/i, category: 'requirement' },
      { pattern: /can|able to|allows/i, category: 'capability' },
      { pattern: /prevents|blocks|disallows/i, category: 'prevention' }
    ];
    
    for (const { pattern } of testablePatterns) {
      if (pattern.test(sentence)) {
        // Try to map to criteria
        for (const compType of componentTypes) {
          const baseline = (componentBaseline as ComponentBaseline).componentBaseline[compType];
          if (!baseline) continue;
          
          for (const criterion of baseline.criteria) {
            if (!profileCriteria.includes(criterion)) continue;
            
            // Build source references for prose tests
            const proseSourceRefs = [];
            const wcagCriterion = WCAG_CRITERIA.find(criterionItem => criterionItem.id === criterion);
            if (wcagCriterion) {
              proseSourceRefs.push({
                type: 'wcag' as const,
                name: `WCAG ${wcagCriterion.version} ${criterion}: ${wcagCriterion.title}`,
                url: `https://www.w3.org/WAI/WCAG22/Understanding/${criterion.toLowerCase().replace('.', '-')}.html`,
                wcagLevel: wcagCriterion.level as 'A' | 'AA' | 'AAA'
              });
            }
            
            tests.push({
              id: '',
              title: `Prose: ${sentence.substring(0, 80)}...`,
              wcagCriteria: [criterion],
              componentType: compType,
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
              triggeredByRules: rules.filter(rule => rule.impliedComponentTypes.includes(compType)).map(rule => rule.id),
              axeRules: getAxeRulesForTest(compType, [criterion]),
              sourceRefs: proseSourceRefs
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
  const byType: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  const byComponentType: Record<string, number> = {};
  const criteriaCovered = new Set<string>();
  
  for (const test of tests) {
    byType[test.type] = (byType[test.type] || 0) + 1;
    bySeverity[test.severity] = (bySeverity[test.severity] || 0) + 1;
    byComponentType[test.componentType] = (byComponentType[test.componentType] || 0) + 1;
    for (const criterion of test.wcagCriteria) criteriaCovered.add(criterion);
  }
  
  return {
    totalTests: tests.length,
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
export function exportTestCases(result: TestGenerationResult, format: 'json' | 'markdown' | 'csv' | 'accessible-cli' | 'at-manual-markdown' = 'json'): string {
  switch (format) {
    case 'json':
      return JSON.stringify(result, null, 2);
    case 'markdown':
      return exportToMarkdown(result);
    case 'csv':
      return exportToCSV(result);
    case 'accessible-cli':
      return exportToAccessibleCLI(result);
    case 'at-manual-markdown':
      return exportToATManualMarkdown(result);
    default:
      return JSON.stringify(result, null, 2);
  }
}

/**
 * Export at-manual tests as accessible CLI output (screenreader-friendly)
 * For paid disabled expert test execution
 */
function exportToAccessibleCLI(result: TestGenerationResult): string {
  const atManualTests = result.testCases.filter(test => test.type === 'at-manual');
  
  if (atManualTests.length === 0) {
    return 'Info: No at-manual tests found. at-manual tests are for paid disabled expert execution (screenreader, braille, switch, voice control).';
  }
  
  const lines: string[] = [];
  const config: Partial<AccessibleCLIConfig> = {
    iconMode: 'text',
    labels: {
      error: 'Error:',
      warning: 'Warning:',
      ok: 'Okay:',
      info: 'Info:',
    },
  };
  
  // Header
  lines.push(`Info: Accessibility Test Script for Manual AT Testing`);
  lines.push(`Info: Generated ${new Date().toISOString()}`);
  lines.push(`Info: ${atManualTests.length} test cases for paid disabled expert execution`);
  lines.push(``);
  
  // Progress through tests
  let testIndex = 0;
  for (const test of atManualTests) {
    testIndex++;
    
    // Progress line
    const progress = formatProgress({
      current: testIndex,
      total: atManualTests.length,
      url: test.steps[0]?.expectation || 'test-script',
      label: test.title,
    }, config);
    lines.push(...progress.lines);
    
    // Test case as "finding" format (accessible line per test)
    const finding: Finding = {
      rule: `test-${test.id}`,
      wcag: test.wcagCriteria[0] || '4.1.2',
      level: 'AA',
      element: test.componentType,
      url: 'test-script://manual-at',
      severity: test.severity === 'recommendation' ? 'info' : test.severity,
      message: test.title,
      nextStep: test.steps.map(stepItem => `${stepItem.step}. ${stepItem.action}`).join(' | '),
    };
    
    const formatted = formatFinding(finding, config);
    lines.push(...formatted.lines);
    
    // Steps as separate lines for clarity
    for (const step of test.steps) {
      lines.push(`Info: Step ${step.step}: ${step.action}`);
      lines.push(`Info: Expect: ${step.expectation}`);
    }
    
    lines.push(``); // blank line between tests
  }
  
  // Summary
  const severityCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const test of atManualTests) {
    const sev = test.severity === 'recommendation' ? 'info' : test.severity;
    severityCounts[sev as keyof typeof severityCounts]++;
  }
  
  const summary = formatSummary({
    total: atManualTests.length,
    critical: severityCounts.critical,
    high: severityCounts.high,
    medium: severityCounts.medium,
    low: severityCounts.low,
    info: severityCounts.info,
    reportPath: 'at-manual-tests.json',
  }, config);
  lines.push(...summary.lines);
  
  // Compensation reminder
  lines.push(`Warning: These tests require paid disabled expert compensation. Fair pay, own devices, flexible scheduling.`);
  
  return lines.join('\n');
}

/**
 * Export at-manual tests as accessible Markdown (flat, no tables, screenreader-friendly)
 * For paid disabled expert test documentation
 */
function exportToATManualMarkdown(result: TestGenerationResult): string {
  const atManualTests = result.testCases.filter(test => test.type === 'at-manual');
  
  if (atManualTests.length === 0) {
    return `# AT-Manual Test Script\n\nNo at-manual tests found. at-manual tests are for paid disabled expert execution (screenreader, braille, switch, voice control).\n`;
  }
  
  const lines: string[] = [];
  
  // Header
  lines.push(`# AT-Manual Test Script`);
  lines.push(``);
  lines.push(`**Generated:** ${new Date().toISOString()}`);
  lines.push(`**Test Cases:** ${atManualTests.length}`);
  lines.push(`**Purpose:** Manual accessibility testing by paid disabled experts`);
  lines.push(`**Compensation:** Required — fair pay, own devices, flexible scheduling`);
  lines.push(``);
  lines.push(`---`);
  lines.push(``);
  
  // Group by component type for readability
  const byComponent = new Map<string, typeof atManualTests>();
  for (const test of atManualTests) {
    if (!byComponent.has(test.componentType)) byComponent.set(test.componentType, []);
    byComponent.get(test.componentType)!.push(test);
  }
  
  for (const [componentType, tests] of byComponent) {
    lines.push(`## Component: ${componentType}`);
    lines.push(``);
    lines.push(`${tests.length} test case(s)`);
    lines.push(``);
    
    for (const test of tests) {
      lines.push(`### ${test.id}: ${test.title}`);
      lines.push(``);
      lines.push(`**WCAG:** ${test.wcagCriteria.join(', ')}`);
      lines.push(`**Severity:** ${test.severity}`);
      lines.push(`**Source:** ${test.source}`);
      if (test.apgPattern) lines.push(`**APG Pattern:** ${test.apgPattern}`);
      if (test.sourceRefs && test.sourceRefs.length > 0) {
        lines.push(`**References:**`);
        for (const ref of test.sourceRefs) {
          lines.push(`- ${ref.name}${ref.url ? ` (${ref.url})` : ''}`);
        }
      }
      lines.push(``);
      lines.push(`**Steps:**`);
      for (const step of test.steps) {
        lines.push(`${step.step}. ${step.action}`);
        lines.push(`   Expect: ${step.expectation}`);
      }
      lines.push(``);
      lines.push(`---`);
      lines.push(``);
    }
  }
  
  // Summary
  const severityCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const test of atManualTests) {
    const sev = test.severity === 'recommendation' ? 'info' : test.severity;
    severityCounts[sev as keyof typeof severityCounts]++;
  }
  
  lines.push(`## Summary`);
  lines.push(``);
  lines.push(`Total: ${atManualTests.length}`);
  lines.push(`Critical: ${severityCounts.critical}`);
  lines.push(`High: ${severityCounts.high}`);
  lines.push(`Medium: ${severityCounts.medium}`);
  lines.push(`Low: ${severityCounts.low}`);
  lines.push(`Info: ${severityCounts.info}`);
  lines.push(``);
  lines.push(`**Reminder:** These tests require paid disabled expert compensation. Fair pay, own devices, flexible scheduling.`);
  
  return lines.join('\n');
}

function exportToMarkdown(result: TestGenerationResult): string {
  let md = `# Accessibility Test Cases\n\n`;
  md += `**Generated:** ${new Date().toISOString()}\n`;
  md += `**Total Tests:** ${result.summary.totalTests}\n`;
  md += `**Criteria Covered:** ${result.summary.coverage.criteriaCovered}/${result.summary.coverage.criteriaTotal}\n`;
  md += `**Components Covered:** ${result.summary.coverage.componentsCovered}\n\n`;
  
  md += `## Summary\n\n`;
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
    md += `- **Type:** ${test.type}${test._internal ? ` (internal: ${test._internal.tier})` : ''}\n`;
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
  const headers = ['ID', 'Title', 'Component', 'WCAG Criteria', 'Internal Tier', 'Type', 'Severity', 'Source', 'Confidence', 'Steps'];
  const rows = result.testCases.map(test => [
    test.id,
    `"${test.title.replace(/"/g, '""')}"`,
    test.componentType,
    test.wcagCriteria.join(';'),
    test._internal ? String(test._internal.tier) : 'N/A',
    test.type,
    test.severity,
    test.source,
    test.confidence,
    `"${test.steps.map(step => `${step.step}. ${step.action}`).join(' | ').replace(/"/g, '""')}"`
  ]);
  
  return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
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
  const eslintData = eslintRules as ESLintRulesData;
  const frameworkRules = eslintData.frameworks?.[framework]?.rules || {};
  const genericRules = eslintData.generic?.rules || {};
  
  // Combine framework-specific and generic rules
  const allRules = { ...frameworkRules, ...genericRules };
  
  for (const criterion of impliedCriteria) {
    if (!profileCriteria.includes(criterion)) continue;
    
    for (const [ruleName, ruleConfig] of Object.entries(allRules)) {
      const config = ruleConfig as ESLintRuleConfig;
      if (config.wcagCriteria.includes(criterion)) {
        const plugin = framework === 'angular' 
          ? '@angular-eslint/eslint-plugin-template'
          : framework === 'react'
            ? 'eslint-plugin-jsx-a11y'
            : framework === 'vue'
              ? 'eslint-plugin-vuejs-accessibility'
              : 'custom';
        
        // Avoid duplicates
        if (!rules.some(rule => rule.rule === ruleName && rule.plugin === plugin)) {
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
  
  return rules.sort((ruleA, ruleB) => ruleA.rule.localeCompare(ruleB.rule));
}