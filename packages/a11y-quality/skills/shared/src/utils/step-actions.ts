/**
 * Shared step action generation utilities
 * Used by both VSR templates and Guidepup test generation
 */

import { escapeForJSString, escapeForTestName } from './xss-protection.js';

interface JourneyStep {
  step: string;
  action?: string;
  selector?: string;
  expectedPhrase?: string;
  wcagCriterion?: string;
  navigationMode?: 'tab' | 'virtual-cursor' | 'screenreader-cursor' | 'touch-swipe';
  componentType?: string;
}

/**
 * Action keyword groups for matching step descriptions
 */
const ACTION_KEYWORDS = {
  click: ['click', 'press', 'activate'],
  fill: ['fill', 'type', 'enter'],
  select: ['select', 'choose'],
  check: ['check', 'tick'],
  uncheck: ['uncheck'],
  hover: ['hover'],
  focus: ['focus'],
  navigate: ['navigate', 'go to'],
} as const;

/**
 * Maps action type to Playwright method
 */
const PLAYWRIGHT_METHODS: Record<string, (escaped: string) => string> = {
  click: (escaped) => `locator("${escaped}").click()`,
  fill: (escaped) => `locator("${escaped}").fill('test input')`,
  select: (escaped) => `locator("${escaped}").selectOption({ index: 0 })`,
  check: (escaped) => `locator("${escaped}").check()`,
  uncheck: (escaped) => `locator("${escaped}").uncheck()`,
  hover: (escaped) => `locator("${escaped}").hover()`,
  focus: (escaped) => `locator("${escaped}").focus()`,
  navigate: (escaped) => `goto('${escaped}')`,
};

/**
 * Determines action type from step description
 */
function getActionType(stepLower: string): keyof typeof PLAYWRIGHT_METHODS {
  for (const [actionType, keywords] of Object.entries(ACTION_KEYWORDS)) {
    if (keywords.some((kw) => stepLower.includes(kw))) {
      return actionType;
    }
  }
  return 'click'; // default
}

/**
 * Generates a step action string with configurable prefix
 * @param step - Journey step
 * @param prefix - Prefix for the locator (e.g., 'page', 'sr.page', 'nvdaTest.page')
 * @param indent - Indentation string (default: 4 spaces)
 * @param actionConverter - Optional function to convert custom actions (e.g., Playwright to Guidepup)
 */
export function generateStepAction(
  step: JourneyStep,
  prefix: string,
  indent: string = '    ',
  actionConverter?: (action: string, selector?: string) => string
): string {
  const { selector, action } = step;

  // Use custom action if provided
  if (action) {
    const converted = actionConverter ? actionConverter(action, selector) : action;
    return `${indent}${converted}`;
  }

  if (!selector) {
    return `${indent}// No selector provided for step: ${escapeForTestName(step.step)}`;
  }

  const escaped = escapeForJSString(selector);
  const stepLower = step.step.toLowerCase();
  const actionType = getActionType(stepLower);
  const methodFn = PLAYWRIGHT_METHODS[actionType] ?? PLAYWRIGHT_METHODS['click'];
  // getActionType always returns a valid key, so methodFn is guaranteed to exist
  const method = (methodFn as (escaped: string) => string)(escaped);

  return `${indent}await ${prefix}.${method};`;
}

/**
 * Generates multiple step actions as a joined string
 */
export function generateStepActions(
  steps: JourneyStep[],
  prefix: string,
  indent: string = '    ',
  joiner: string = '\n\n'
): string {
  return steps.map((step) => generateStepAction(step, prefix, indent)).join(joiner);
}