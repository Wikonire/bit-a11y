/**
 * VSR Step Templates
 * Predefined VSR steps for common user journey patterns
 */

import type { JourneyStep } from '../types.js';

/**
 * Common VSR step patterns for journey generation
 */
export const VSR_STEP_TEMPLATES: Record<string, Omit<JourneyStep, 'action'>> = {
  navigate: {
    step: 'Navigate to page',
    expectedPhrase: 'page loaded',
  },
  clickButton: {
    step: 'Click button',
    expectedPhrase: 'button pressed',
  },
  clickLink: {
    step: 'Click link',
    expectedPhrase: 'link activated',
  },
  fillInput: {
    step: 'Fill input field',
    expectedPhrase: 'editing',
  },
  selectOption: {
    step: 'Select option',
    expectedPhrase: 'selected',
  },
  checkCheckbox: {
    step: 'Check checkbox',
    expectedPhrase: 'checked',
  },
  expandMenu: {
    step: 'Expand menu',
    expectedPhrase: 'expanded',
  },
  openDialog: {
    step: 'Open dialog',
    expectedPhrase: 'dialog opened',
  },
  closeDialog: {
    step: 'Close dialog',
    expectedPhrase: 'dialog closed',
  },
  submitForm: {
    step: 'Submit form',
    expectedPhrase: 'form submitted',
  },
  navigateHeading: {
    step: 'Navigate by heading',
    expectedPhrase: 'heading level',
  },
  navigateLandmark: {
    step: 'Navigate by landmark',
    expectedPhrase: 'landmark',
  },
};

/**
 * Generates VSR step action code for Playwright
 */
export function generateVSRAction(step: JourneyStep): string {
  const { selector, action } = step;

  if (action) {
    return action;
  }

  if (!selector) {
    return `// No selector provided for step: ${step.step}`;
  }

  const escaped = selector.replace(/"/g, '\\"');

  // Determine action based on step description
  const stepLower = step.step.toLowerCase();

  if (stepLower.includes('click') || stepLower.includes('press') || stepLower.includes('activate')) {
    return `    await page.locator("${escaped}").click();`;
  }

  if (stepLower.includes('fill') || stepLower.includes('type') || stepLower.includes('enter')) {
    return `    await page.locator("${escaped}").fill('test input');`;
  }

  if (stepLower.includes('select') || stepLower.includes('choose')) {
    return `    await page.locator("${escaped}").selectOption({ index: 0 });`;
  }

  if (stepLower.includes('check') || stepLower.includes('tick')) {
    return `    await page.locator("${escaped}").check();`;
  }

  if (stepLower.includes('uncheck')) {
    return `    await page.locator("${escaped}").uncheck();`;
  }

  if (stepLower.includes('hover')) {
    return `    await page.locator("${escaped}").hover();`;
  }

  if (stepLower.includes('focus')) {
    return `    await page.locator("${escaped}").focus();`;
  }

  if (stepLower.includes('navigate') || stepLower.includes('go to')) {
    return `    await page.goto('${escaped}');`;
  }

  // Default: click
  return `    await page.locator("${escaped}").click();`;
}

/**
 * Creates a complete journey step with action
 */
export function createJourneyStep(step: JourneyStep): JourneyStep {
  return {
    ...step,
    action: step.action || generateVSRAction(step),
  };
}

/**
 * Standard VSR test patterns for common components
 */
export const COMPONENT_VSR_PATTERNS: Record<string, JourneyStep[]> = {
  button: [
    { step: 'Focus button', action: '', selector: '', expectedPhrase: 'button' },
    { step: 'Activate button', action: '', selector: '', expectedPhrase: 'pressed' },
  ],
  link: [
    { step: 'Focus link', action: '', selector: '', expectedPhrase: 'link' },
    { step: 'Activate link', action: '', selector: '', expectedPhrase: 'link activated' },
  ],
  input: [
    { step: 'Focus input', action: '', selector: '', expectedPhrase: 'editing' },
    { step: 'Type in input', action: '', selector: '', expectedPhrase: 'test input' },
  ],
  checkbox: [
    { step: 'Focus checkbox', action: '', selector: '', expectedPhrase: 'checkbox unchecked' },
    { step: 'Check checkbox', action: '', selector: '', expectedPhrase: 'checked' },
  ],
  radio: [
    { step: 'Focus radio button', action: '', selector: '', expectedPhrase: 'radio button not selected' },
    { step: 'Select radio button', action: '', selector: '', expectedPhrase: 'selected' },
  ],
  select: [
    { step: 'Focus select', action: '', selector: '', expectedPhrase: 'combobox' },
    { step: 'Open select', action: '', selector: '', expectedPhrase: 'expanded' },
    { step: 'Select option', action: '', selector: '', expectedPhrase: 'selected' },
  ],
  dialog: [
    { step: 'Open dialog', action: '', selector: '', expectedPhrase: 'dialog opened' },
    { step: 'Navigate dialog content', action: '', selector: '', expectedPhrase: '' },
    { step: 'Close dialog', action: '', selector: '', expectedPhrase: 'dialog closed' },
  ],
  menu: [
    { step: 'Open menu', action: '', selector: '', expectedPhrase: 'menu opened' },
    { step: 'Navigate menu items', action: '', selector: '', expectedPhrase: 'menu item' },
    { step: 'Select menu item', action: '', selector: '', expectedPhrase: 'selected' },
  ],
  tabs: [
    { step: 'Focus tab list', action: '', selector: '', expectedPhrase: 'tablist' },
    { step: 'Navigate tabs', action: '', selector: '', expectedPhrase: 'tab' },
    { step: 'Activate tab', action: '', selector: '', expectedPhrase: 'selected' },
  ],
};

/**
 * Gets VSR pattern for a component type
 */
export function getComponentVSRPattern(componentType: string): JourneyStep[] {
  return COMPONENT_VSR_PATTERNS[componentType.toLowerCase()] || [];
}