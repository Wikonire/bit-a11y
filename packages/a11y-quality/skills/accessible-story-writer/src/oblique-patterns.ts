/**
 * @bit-a11y/accessible-story-writer — Oblique Component Patterns
 * Built-in accessibility patterns for Oblique components (BIT/FOITT)
 */

import type { TierCoverage } from './types.js';

export interface ObliquePattern {
  component: string;
  selector: string;
  description: string;
  wcagCriteria: string[];
  tierCoverage: TierCoverage;
  autoHandled: string[];     // What Oblique handles automatically
  developerMust: string[];   // What developer must ensure
  testApproach: string;      // How to test
}

export const OBLIQUE_PATTERNS: ObliquePattern[] = [
  {
    component: 'ob-input',
    selector: 'ob-input, input[obInput], [obFormField] input',
    description: 'Text input with label association via obFormField',
    wcagCriteria: ['1.3.1', '3.3.2'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Label association via obFormField (generates <label for>)',
      'Required indicator (aria-required + visual asterisk)',
      'Error message linking via aria-describedby',
      'Focus indicator (BIT/FOITT brand blue #005ea5)'
    ],
    developerMust: [
      'Provide meaningful label text (not placeholder only)',
      'Set required attribute when field is mandatory',
      'Use ob-error for validation messages'
    ],
    testApproach: 'axe: label, label-in-name; SR: label announcement, error announcement; Manual: keyboard nav, focus visible'
  },
  {
    component: 'ob-select',
    selector: 'ob-select, select[obSelect]',
    description: 'Native select with Oblique styling',
    wcagCriteria: ['1.3.1', '3.3.2', '4.1.2'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Label association via obFormField',
      'Native <select> semantics (role=combobox)',
      'Arrow key navigation',
      'Focus indicator'
    ],
    developerMust: [
      'Provide meaningful label',
      'Include default/placeholder option',
      'Group options with <optgroup> when applicable'
    ],
    testApproach: 'axe: label, select; SR: option announcement, selection; Manual: keyboard nav'
  },
  {
    component: 'ob-button',
    selector: 'button[obButton], button[ob-icon-button], a[obButton]',
    description: 'Button with accessible name support',
    wcagCriteria: ['4.1.2', '2.4.4', '2.4.7'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Focus indicator (BIT blue #005ea5, 3px)',
      'Keyboard activation (Enter/Space)',
      'Disabled state (aria-disabled, visual)'
    ],
    developerMust: [
      'Provide accessible name: text content OR aria-label OR aria-labelledby',
      'For icon-only buttons: aria-label is REQUIRED',
      'Use ob-icon-button for icon-only actions'
    ],
    testApproach: 'axe: button-name, focus-visible; SR: name announcement, activation; Manual: keyboard, focus visible'
  },
  {
    component: 'ob-alert',
    selector: 'ob-alert',
    description: 'Live region for status/error messages',
    wcagCriteria: ['4.1.3', '3.3.1'],
    tierCoverage: { automatedTestGeneration: false, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Role=alert (assertive live region)',
      'Auto-announced by screen readers',
      'Dismissible with keyboard'
    ],
    developerMust: [
      'Use for dynamic messages only (not static content)',
      'Set appropriate type: error | warning | info | success',
      'Ensure message is clear and actionable'
    ],
    testApproach: 'SR: immediate announcement on mount; Manual: verify dismissal, focus return'
  },
  {
    component: 'ob-master-layout',
    selector: 'ob-master-layout',
    description: 'Application shell with skip link, landmarks, navigation',
    wcagCriteria: ['2.4.1', '1.3.1', '2.4.3', '2.4.6', '2.4.7'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Skip to main content link (first focusable)',
      'Landmarks: banner, navigation, main, contentinfo',
      'Service navigation with ARIA menu pattern',
      'Language switcher, user menu accessible',
      'Focus management on route change',
      'Responsive breakpoint handling'
    ],
    developerMust: [
      'Configure accessibilityStatement route',
      'Provide meaningful page titles per route',
      'Ensure main content area exists'
    ],
    testApproach: 'axe: skip-link, landmark-*, page-title; SR: landmark nav, skip link; Manual: tab order, focus mgmt'
  },
  {
    component: 'ob-table',
    selector: 'ob-table, table[obTable]',
    description: 'Data table with caption, headers, sorting',
    wcagCriteria: ['1.3.1', '1.3.2'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Caption association (caption element)',
      'Header cells with scope=col/row',
      'Sortable columns with aria-sort',
      'Keyboard navigation (arrows, home/end)',
      'Focus indicator on cells'
    ],
    developerMust: [
      'Provide meaningful caption',
      'Ensure header text is descriptive',
      'Use row headers for complex tables'
    ],
    testApproach: 'axe: table-caption, th-has-data-cells; SR: header announcement, navigation; Manual: keyboard nav'
  },
  {
    component: 'ob-modal / ob-dialog',
    selector: 'ob-modal, ob-dialog, [role="dialog"][obModal]',
    description: 'Modal dialog with focus trap',
    wcagCriteria: ['2.4.3', '4.1.2', '2.4.7'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Focus trap (Tab cycles within modal)',
      'Focus moves to first focusable on open',
      'Focus returns to trigger on close',
      'Escape key closes modal',
      'aria-modal="true", role="dialog"',
      'Background inert (aria-hidden)'
    ],
    developerMust: [
      'Provide accessible title (aria-labelledby)',
      'Ensure trigger element is focusable',
      'Manage focus for nested modals'
    ],
    testApproach: 'axe: focus-trap, dialog; SR: title announcement, trap; Manual: tab cycle, escape key, focus return'
  },
  {
    component: 'ob-tabs',
    selector: 'ob-tabs, [role="tablist"][obTabs]',
    description: 'Tabbed interface with ARIA tabs pattern',
    wcagCriteria: ['1.3.1', '2.4.3', '4.1.2'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'role=tablist, tab, tabpanel',
      'aria-selected, aria-controls, aria-labelledby',
      'Keyboard: Arrow keys between tabs, Tab into panel',
      'Auto-activation or manual (configurable)',
      'Focus indicator on active tab'
    ],
    developerMust: [
      'Provide descriptive tab labels',
      'Ensure tabpanel content relates to tab'
    ],
    testApproach: 'axe: tablist, tabpanel; SR: tab announcement, panel navigation; Manual: arrow keys, tab'
  },
  {
    component: 'ob-accordion',
    selector: 'ob-accordion, [role="region"][obAccordion]',
    description: 'Collapsible sections with ARIA disclosure pattern',
    wcagCriteria: ['1.3.1', '4.1.2', '2.4.7'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'Button with aria-expanded, aria-controls',
      'Region with role=region, aria-labelledby',
      'Keyboard: Enter/Space toggles',
      'Focus indicator on trigger'
    ],
    developerMust: [
      'Provide descriptive heading/button text',
      'Ensure content order matches visual order'
    ],
    testApproach: 'axe: disclosure; SR: expanded/collapsed announcement; Manual: keyboard toggle'
  },
  {
    component: 'ob-breadcrumb',
    selector: 'ob-breadcrumb, nav[obBreadcrumb]',
    description: 'Breadcrumb navigation with current page',
    wcagCriteria: ['2.4.5', '2.4.8', '1.3.1'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'nav with aria-label="Breadcrumb"',
      'ol/li structure with separators',
      'Current page: aria-current="page"',
      'Links for parent pages'
    ],
    developerMust: [
      'Provide meaningful link labels',
      'Ensure hierarchy matches site structure'
    ],
    testApproach: 'axe: breadcrumb, aria-current; SR: structure announcement; Manual: navigation'
  },
  {
    component: 'ob-pagination',
    selector: 'ob-pagination, nav[obPagination]',
    description: 'Pagination with accessible links',
    wcagCriteria: ['2.4.4', '2.4.7', '1.3.1'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'nav with aria-label="Pagination"',
      'Links with aria-label for page numbers',
      'Current page: aria-current="page"',
      'Previous/Next with descriptive labels',
      'Focus indicator'
    ],
    developerMust: [
      'Ensure sufficient pages for pagination to be useful'
    ],
    testApproach: 'axe: pagination, link-name; SR: page announcement; Manual: keyboard nav'
  },
  {
    component: 'ob-stepper',
    selector: 'ob-stepper, [role="list"][obStepper]',
    description: 'Multi-step process indicator',
    wcagCriteria: ['1.3.1', '2.4.3', '2.4.8'],
    tierCoverage: { automatedTestGeneration: true, regressionATTests: true, manualDevTests: true, manualATTests: true },
    autoHandled: [
      'role=list with aria-label',
      'Steps with aria-current="step"',
      'Visual + programmatic current step',
      'Keyboard navigation between steps'
    ],
    developerMust: [
      'Provide descriptive step labels',
      'Mark completed/current/pending correctly'
    ],
    testApproach: 'axe: stepper, aria-current; SR: step announcement; Manual: navigation'
  }
];

export function getPattern(component: string): ObliquePattern | undefined {
  return OBLIQUE_PATTERNS.find(pattern => pattern.component === component);
}

export function getPatternsForCriteria(criterionId: string): ObliquePattern[] {
  return OBLIQUE_PATTERNS.filter(pattern => pattern.wcagCriteria.includes(criterionId));
}

export function getAllPatterns(): ObliquePattern[] {
  return OBLIQUE_PATTERNS;
}