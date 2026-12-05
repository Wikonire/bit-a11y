/**
 * WCAG Criteria to Playwright Check Mapping
 * Maps each WCAG criterion to specific Playwright/axe checks that can verify it
 */

import type { WCAGCriterion, WCAGProfile } from './criteria-registry.js';

export type { WCAGProfile };

export interface PlaywrightCheck {
  name: string;
  type: 'axe' | 'playwright' | 'manual' | 'vsr';
  description: string;
  // For axe: rule IDs to enable
  axeRules?: string[];
  // For playwright: code snippet or function name
  playwrightCheck?: string;
  // For VSR: what to verify
  vsrCheck?: string;
  // For manual: test procedure
  manualProcedure?: string;
}

export interface CriterionMapping {
  criterion: WCAGCriterion;
  checks: PlaywrightCheck[];
  // Coverage: can this be fully automated?
  automatable: 'full' | 'partial' | 'manual';
  // Tags for filtering
  tags: string[];
}

// Mapping for all WCAG 2.1 AA + 2.2 AA criteria
export const CRITERION_MAPPINGS: Record<string, CriterionMapping> = {
  '1.1.1': {
    criterion: { id: '1.1.1', level: 'A', version: '2.1', title: 'Non-text Content', description: '', principle: 'perceivable' },
    automatable: 'partial',
    tags: ['images', 'media', 'aria'],
    checks: [
      { name: 'image-alt', type: 'axe', description: 'Images must have alt text', axeRules: ['image-alt'] },
      { name: 'input-image-alt', type: 'axe', description: 'Image inputs must have alt text', axeRules: ['input-image-alt'] },
      { name: 'area-alt', type: 'axe', description: 'Image map areas must have alt text', axeRules: ['area-alt'] },
      { name: 'object-alt', type: 'axe', description: 'Objects must have alt text', axeRules: ['object-alt'] },
      { name: 'manual-alt-quality', type: 'manual', description: 'Verify alt text quality and relevance', manualProcedure: 'Check that alt text conveys the same information as the image' },
    ],
  },

  '1.3.1': {
    criterion: { id: '1.3.1', level: 'A', version: '2.1', title: 'Info and Relationships', description: '', principle: 'perceivable' },
    automatable: 'partial',
    tags: ['structure', 'semantics', 'aria'],
    checks: [
      { name: 'landmark-one-main', type: 'axe', description: 'Page must have one main landmark', axeRules: ['landmark-one-main'] },
      { name: 'region', type: 'axe', description: 'Page regions must be labeled', axeRules: ['region'] },
      { name: 'heading-order', type: 'axe', description: 'Heading levels must not be skipped', axeRules: ['heading-order'] },
      { name: 'list', type: 'axe', description: 'Lists must be properly structured', axeRules: ['list', 'listitem'] },
      { name: 'table-header', type: 'axe', description: 'Data tables must have headers', axeRules: ['table-header'] },
      { name: 'td-has-header', type: 'axe', description: 'Table cells must have associated headers', axeRules: ['td-has-header'] },
      { name: 'vsr-structure', type: 'vsr', description: 'Verify structure announced by screenreader', vsrCheck: 'structureNavigation' },
      { name: 'manual-structure', type: 'manual', description: 'Verify semantic structure matches visual layout', manualProcedure: 'Check that visual relationships are programmatically determinable' },
    ],
  },

  '1.3.2': {
    criterion: { id: '1.3.2', level: 'A', version: '2.1', title: 'Meaningful Sequence', description: '', principle: 'perceivable' },
    automatable: 'partial',
    tags: ['keyboard', 'reading-order'],
    checks: [
      { name: 'focus-order-semantics', type: 'axe', description: 'Focus order matches DOM order', axeRules: ['focus-order-semantics'] },
      { name: 'manual-sequence', type: 'manual', description: 'Verify reading order is logical', manualProcedure: 'Tab through page and verify content reads in logical order' },
    ],
  },

  '1.4.1': {
    criterion: { id: '1.4.1', level: 'A', version: '2.1', title: 'Use of Color', description: '', principle: 'perceivable' },
    automatable: 'partial',
    tags: ['color', 'visual'],
    checks: [
      { name: 'color-contrast', type: 'axe', description: 'Color not sole means of conveying information', axeRules: ['color-contrast'] },
      { name: 'manual-color-only', type: 'manual', description: 'Verify information not conveyed by color alone', manualProcedure: 'Check charts, links, status indicators have non-color indicators' },
    ],
  },

  '1.4.3': {
    criterion: { id: '1.4.3', level: 'AA', version: '2.1', title: 'Contrast (Minimum)', description: '', principle: 'perceivable' },
    automatable: 'full',
    tags: ['color', 'contrast', 'text'],
    checks: [
      { name: 'color-contrast', type: 'axe', description: 'Text contrast ratio >= 4.5:1 (3:1 for large text)', axeRules: ['color-contrast'] },
      { name: 'non-text-contrast', type: 'axe', description: 'UI component contrast >= 3:1', axeRules: ['non-text-contrast'] },
    ],
  },

  '1.4.4': {
    criterion: { id: '1.4.4', level: 'AA', version: '2.1', title: 'Resize Text', description: '', principle: 'perceivable' },
    automatable: 'partial',
    tags: ['resize', 'zoom', 'viewport'],
    checks: [
      { name: 'meta-viewport', type: 'axe', description: 'Viewport must not disable zoom', axeRules: ['meta-viewport'] },
      { name: 'playwright-200-percent', type: 'playwright', description: 'Test 200% zoom without horizontal scroll', playwrightCheck: 'testTextResize' },
      { name: 'manual-resize', type: 'manual', description: 'Verify content/functionality at 200% zoom', manualProcedure: 'Zoom to 200%, check no horizontal scroll, all content readable' },
    ],
  },

  '1.4.10': {
    criterion: { id: '1.4.10', level: 'AA', version: '2.1', title: 'Reflow', description: '', principle: 'perceivable' },
    automatable: 'full',
    tags: ['responsive', 'viewport', 'mobile'],
    checks: [
      { name: 'playwright-reflow-320', type: 'playwright', description: 'No horizontal scroll at 320px width', playwrightCheck: 'testReflow320' },
    ],
  },

  '1.4.11': {
    criterion: { id: '1.4.11', level: 'AA', version: '2.1', title: 'Non-text Contrast', description: '', principle: 'perceivable' },
    automatable: 'full',
    tags: ['color', 'contrast', 'ui-components'],
    checks: [
      { name: 'non-text-contrast', type: 'axe', description: 'UI components and graphical objects >= 3:1', axeRules: ['non-text-contrast'] },
    ],
  },

  '1.4.12': {
    criterion: { id: '1.4.12', level: 'AA', version: '2.1', title: 'Text Spacing', description: '', principle: 'perceivable' },
    automatable: 'full',
    tags: ['text', 'spacing', 'css'],
    checks: [
      { name: 'text-spacing', type: 'axe', description: 'No content loss with adjusted text spacing', axeRules: ['text-spacing'] },
    ],
  },

  '1.4.13': {
    criterion: { id: '1.4.13', level: 'AA', version: '2.1', title: 'Content on Hover or Focus', description: '', principle: 'perceivable' },
    automatable: 'partial',
    tags: ['hover', 'focus', 'tooltip', 'keyboard'],
    checks: [
      { name: 'content-hover-focus', type: 'axe', description: 'Hover/focus content is dismissible, hoverable, persistent', axeRules: ['content-hover-focus'] },
      { name: 'manual-hover-focus', type: 'manual', description: 'Verify tooltip/dropdown behavior', manualProcedure: 'Test hover and focus states for dismissible, hoverable, persistent behavior' },
    ],
  },

  '2.1.1': {
    criterion: { id: '2.1.1', level: 'A', version: '2.1', title: 'Keyboard', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['keyboard', 'focus', 'navigation'],
    checks: [
      { name: 'keyboard', type: 'axe', description: 'All functionality keyboard accessible', axeRules: ['keyboard'] },
      { name: 'scrollable-region-focusable', type: 'axe', description: 'Scrollable regions must be focusable', axeRules: ['scrollable-region-focusable'] },
      { name: 'playwright-tab-order', type: 'playwright', description: 'Record and verify tab order', playwrightCheck: 'testTabOrder' },
      { name: 'manual-keyboard', type: 'manual', description: 'Verify all functionality operable via keyboard', manualProcedure: 'Tab through all interactive elements, verify all functionality reachable and operable without mouse' },
    ],
  },

  '2.1.2': {
    criterion: { id: '2.1.2', level: 'A', version: '2.1', title: 'No Keyboard Trap', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['keyboard', 'trap', 'focus'],
    checks: [
      { name: 'keyboard-trap', type: 'axe', description: 'No keyboard traps', axeRules: ['keyboard-trap'] },
      { name: 'playwright-escape', type: 'playwright', description: 'Escape key closes dialogs/menus', playwrightCheck: 'testEscapeKey' },
    ],
  },

  '2.4.1': {
    criterion: { id: '2.4.1', level: 'A', version: '2.1', title: 'Bypass Blocks', description: '', principle: 'operable' },
    automatable: 'full',
    tags: ['skip-link', 'navigation', 'keyboard'],
    checks: [
      { name: 'bypass', type: 'axe', description: 'Skip link or landmark to bypass repeated content', axeRules: ['bypass', 'skip-link'] },
    ],
  },

  '2.4.3': {
    criterion: { id: '2.4.3', level: 'A', version: '2.1', title: 'Focus Order', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['focus', 'keyboard', 'navigation'],
    checks: [
      { name: 'focus-order', type: 'axe', description: 'Focus order is logical', axeRules: ['focus-order'] },
      { name: 'focus-order-semantics', type: 'axe', description: 'Focus order matches semantics', axeRules: ['focus-order-semantics'] },
      { name: 'playwright-focus-order', type: 'playwright', description: 'Record tab sequence', playwrightCheck: 'testFocusOrder' },
      { name: 'manual-focus-order', type: 'manual', description: 'Verify focus order matches visual/logical reading order', manualProcedure: 'Tab through page, verify focus moves in logical sequence matching visual layout and reading order' },
    ],
  },

  '2.4.4': {
    criterion: { id: '2.4.4', level: 'A', version: '2.1', title: 'Link Purpose (In Context)', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['links', 'navigation', 'aria'],
    checks: [
      { name: 'link-name', type: 'axe', description: 'Links must have accessible name', axeRules: ['link-name'] },
      { name: 'link-in-text-block', type: 'axe', description: 'Links in text blocks must be distinguishable', axeRules: ['link-in-text-block'] },
      { name: 'manual-link-context', type: 'manual', description: 'Verify link purpose clear from context', manualProcedure: 'Check each link text makes sense in context' },
    ],
  },

  '2.4.6': {
    criterion: { id: '2.4.6', level: 'AA', version: '2.0', title: 'Headings and Labels', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['headings', 'labels', 'structure'],
    checks: [
      { name: 'heading-order', type: 'axe', description: 'Heading levels must not be skipped', axeRules: ['heading-order'] },
      { name: 'playwright-heading-structure', type: 'playwright', description: 'Verify heading structure', playwrightCheck: 'testHeadingStructure' },
      { name: 'manual-headings-labels', type: 'manual', description: 'Verify headings and labels describe topic or purpose', manualProcedure: 'Check that headings and labels are descriptive and meaningful' },
    ],
  },

  '2.4.7': {
    criterion: { id: '2.4.7', level: 'AA', version: '2.1', title: 'Focus Visible', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['focus', 'visible', 'keyboard', 'css'],
    checks: [
      { name: 'focus-visible', type: 'axe', description: 'Focus indicator visible', axeRules: ['focus-visible'] },
      { name: 'playwright-focus-screenshots', type: 'playwright', description: 'Screenshot each focus step', playwrightCheck: 'captureFocusScreenshots' },
      { name: 'manual-focus-visible', type: 'manual', description: 'Verify focus indicator visible and sufficient', manualProcedure: 'Tab through page, verify focus indicator clearly visible on all elements' },
    ],
  },

  '2.4.11': {
    criterion: { id: '2.4.11', level: 'AA', version: '2.2', title: 'Focus Not Obscured (Minimum)', description: '', principle: 'operable' },
    automatable: 'manual',
    tags: ['focus', 'obscured', 'keyboard', 'sticky'],
    checks: [
      { name: 'manual-focus-obscured', type: 'manual', description: 'Verify focus not obscured by sticky content', manualProcedure: 'Tab through page, verify no focused element is hidden behind sticky headers, footers, or other content' },
    ],
  },

  '2.5.3': {
    criterion: { id: '2.5.3', level: 'A', version: '2.1', title: 'Label in Name', description: '', principle: 'operable' },
    automatable: 'full',
    tags: ['forms', 'labels', 'aria'],
    checks: [
      { name: 'label-in-name', type: 'axe', description: 'Accessible name contains visible label', axeRules: ['label-in-name'] },
    ],
  },

  '2.5.7': {
    criterion: { id: '2.5.7', level: 'AA', version: '2.2', title: 'Dragging Movements', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['drag', 'pointer', 'keyboard-alternative'],
    checks: [
      { name: 'manual-drag-alternative', type: 'manual', description: 'Verify drag operations have keyboard alternative', manualProcedure: 'Test all drag operations can be performed via keyboard' },
    ],
  },

  '2.5.8': {
    criterion: { id: '2.5.8', level: 'AA', version: '2.2', title: 'Target Size (Minimum)', description: '', principle: 'operable' },
    automatable: 'partial',
    tags: ['target-size', 'touch', 'mobile'],
    checks: [
      { name: 'target-size', type: 'axe', description: 'Target size >= 24x24 CSS pixels', axeRules: ['target-size'] },
      { name: 'manual-target-size-exceptions', type: 'manual', description: 'Verify target size exceptions (inline, spacing, essential)', manualProcedure: 'Check if targets smaller than 24x24 meet exception criteria: inline in text, spacing between targets, or essential to function' },
    ],
  },

  '3.1.1': {
    criterion: { id: '3.1.1', level: 'A', version: '2.1', title: 'Language of Page', description: '', principle: 'understandable' },
    automatable: 'full',
    tags: ['language', 'html'],
    checks: [
      { name: 'html-has-lang', type: 'axe', description: 'Page has lang attribute', axeRules: ['html-has-lang'] },
      { name: 'html-lang-valid', type: 'axe', description: 'Lang attribute is valid', axeRules: ['html-lang-valid'] },
    ],
  },

  '3.2.1': {
    criterion: { id: '3.2.1', level: 'A', version: '2.1', title: 'On Focus', description: '', principle: 'understandable' },
    automatable: 'full',
    tags: ['focus', 'context-change', 'navigation'],
    checks: [
      { name: 'on-focus', type: 'axe', description: 'No context change on focus', axeRules: ['on-focus'] },
    ],
  },

  '3.2.2': {
    criterion: { id: '3.2.2', level: 'A', version: '2.0', title: 'On Input', description: '', principle: 'understandable' },
    automatable: 'partial',
    tags: ['forms', 'input', 'context-change'],
    checks: [
      { name: 'on-input', type: 'axe', description: 'No context change on input', axeRules: ['on-input'] },
      { name: 'manual-on-input', type: 'manual', description: 'Verify changing setting does not change context', manualProcedure: 'Change form field values (checkbox, select, input), verify no unexpected context change (navigation, popup, etc.)' },
    ],
  },

  '3.3.1': {
    criterion: { id: '3.3.1', level: 'A', version: '2.1', title: 'Error Identification', description: '', principle: 'understandable' },
    automatable: 'partial',
    tags: ['forms', 'errors', 'validation'],
    checks: [
      { name: 'error-identification', type: 'axe', description: 'Errors identified and described', axeRules: ['error-identification'] },
      { name: 'form-field-multiple-labels', type: 'axe', description: 'Form fields must not have multiple labels', axeRules: ['form-field-multiple-labels'] },
      { name: 'label-title-only', type: 'axe', description: 'Form fields must not rely on title attribute only', axeRules: ['label-title-only'] },
    ],
  },

  '3.3.2': {
    criterion: { id: '3.3.2', level: 'A', version: '2.1', title: 'Labels or Instructions', description: '', principle: 'understandable' },
    automatable: 'full',
    tags: ['forms', 'labels', 'instructions'],
    checks: [
      { name: 'label', type: 'axe', description: 'Form elements must have labels', axeRules: ['label'] },
      { name: 'aria-required-attr', type: 'axe', description: 'Required ARIA attributes present', axeRules: ['aria-required-attr'] },
    ],
  },

  '4.1.1': {
    criterion: { id: '4.1.1', level: 'A', version: '2.1', title: 'Parsing', description: '', principle: 'robust' },
    automatable: 'full',
    tags: ['html', 'parsing', 'validation'],
    checks: [
      { name: 'duplicate-id', type: 'axe', description: 'No duplicate IDs', axeRules: ['duplicate-id', 'duplicate-id-active', 'duplicate-id-aria'] },
    ],
  },

  '4.1.2': {
    criterion: { id: '4.1.2', level: 'A', version: '2.1', title: 'Name, Role, Value', description: '', principle: 'robust' },
    automatable: 'partial',
    tags: ['aria', 'widgets', 'state'],
    checks: [
      { name: 'aria-allowed-attr', type: 'axe', description: 'Allowed ARIA attributes', axeRules: ['aria-allowed-attr'] },
      { name: 'aria-required-attr', type: 'axe', description: 'Required ARIA attributes', axeRules: ['aria-required-attr'] },
      { name: 'aria-valid-attr-value', type: 'axe', description: 'Valid ARIA attribute values', axeRules: ['aria-valid-attr-value'] },
      { name: 'button-name', type: 'axe', description: 'Buttons must have accessible name', axeRules: ['button-name'] },
      { name: 'vsr-name-role-value', type: 'vsr', description: 'Verify name, role, value announced by screenreader', vsrCheck: 'nameRoleValue' },
      { name: 'manual-widget-state', type: 'manual', description: 'Verify widget state management', manualProcedure: 'Check custom widgets expose correct name, role, value, state' },
    ],
  },

  '4.1.3': {
    criterion: { id: '4.1.3', level: 'AA', version: '2.1', title: 'Status Messages', description: '', principle: 'robust' },
    automatable: 'full',
    tags: ['aria-live', 'status', 'dynamic'],
    checks: [
      { name: 'status-messages', type: 'axe', description: 'Status messages announced via aria-live or role=status', axeRules: ['status-messages'] },
      { name: 'vsr-live-regions', type: 'vsr', description: 'Verify live region announcements', vsrCheck: 'liveRegions' },
    ],
  },
};

/**
 * Gets mapping for a criterion
 */
export function getCriterionMapping(criterionId: string): CriterionMapping | undefined {
  return CRITERION_MAPPINGS[criterionId];
}

/**
 * Gets all criteria that can be fully automated
 */
export function getFullyAutomatableCriteria(): string[] {
  return Object.entries(CRITERION_MAPPINGS)
    .filter(([, mapping]) => mapping.automatable === 'full')
    .map(([id]) => id);
}

/**
 * Gets all criteria that are partially automatable
 */
export function getPartiallyAutomatableCriteria(): string[] {
  return Object.entries(CRITERION_MAPPINGS)
    .filter(([, mapping]) => mapping.automatable === 'partial')
    .map(([id]) => id);
}

/**
 * Gets all criteria requiring manual testing
 */
export function getManualCriteria(): string[] {
  return Object.entries(CRITERION_MAPPINGS)
    .filter(([, mapping]) => mapping.automatable === 'manual')
    .map(([id]) => id);
}
