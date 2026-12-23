/**
 * @bit-a11y/a11y-quality-shared
 * deriveTestNeeds - Shared library function
 * Analyzes component code and determines accessibility test needs
 * Used by both component analysis and test generation
 */

import { getCriterionMapping, type WCAGProfile } from './criteria-map.js';
import { WCAG_CRITERIA, getCriteriaByProfile } from './criteria-registry.js';

/**
 * Source mapping: criterion -> source reference (WCAG Understanding)
 * Verified quotes from https://www.w3.org/WAI/WCAG22/Understanding/ (In brief > Goal)
 * "unverified" = Understanding page checked but no verifiable test-method statement found
 */
const SOURCE_BY_CRITERION: Record<string, string> = {
  '1.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html — unverified',
  '1.2.1': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html — unverified',
  '1.2.2': 'https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html — unverified',
  '1.2.3': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-description-or-media-alternative-prerecorded.html — unverified',
  '1.2.4': 'https://www.w3.org/WAI/WCAG22/Understanding/captions-live.html — unverified',
  '1.2.5': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-description-prerecorded.html — unverified',
  '1.3.1': 'https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people.',
  '1.3.2': 'https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html — unverified',
  '1.3.3': 'https://www.w3.org/WAI/WCAG22/Understanding/sensory-characteristics.html — unverified',
  '1.3.4': 'https://www.w3.org/WAI/WCAG22/Understanding/orientation.html — unverified',
  '1.3.5': 'https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html — unverified',
  '1.3.6': 'https://www.w3.org/WAI/WCAG22/Understanding/identify-purpose.html — unverified',
  '1.4.1': 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html — unverified',
  '1.4.2': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html — unverified',
  '1.4.3': 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html — unverified',
  '1.4.4': 'https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html — unverified',
  '1.4.5': 'https://www.w3.org/WAI/WCAG22/Understanding/images-of-text.html — unverified',
  '1.4.10': 'https://www.w3.org/WAI/WCAG22/Understanding/reflow.html — unverified',
  '1.4.11': 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html — unverified',
  '1.4.12': 'https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html — unverified',
  '1.4.13': 'https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html — unverified',
  '2.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements.',
  '2.1.2': 'https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html — unverified',
  '2.1.4': 'https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html — unverified',
  '2.2.1': 'https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html — unverified',
  '2.2.2': 'https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html — unverified',
  '2.3.1': 'https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html — unverified',
  '2.3.2': 'https://www.w3.org/WAI/WCAG22/Understanding/three-flashes.html — unverified',
  '2.3.3': 'https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html — unverified',
  '2.4.1': 'https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html — Users can more easily navigate by keyboard.',
  '2.4.2': 'https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html — unverified',
  '2.4.3': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html — Keyboard users navigate content in a correct order.',
  '2.4.4': 'https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html — unverified',
  '2.4.5': 'https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html — unverified',
  '2.4.6': 'https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html — A page\'s content is described in headings and labels',
  '2.4.7': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus.',
  '2.4.11': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — Keep the focused item visible.',
  '2.4.12': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-enhanced.html — unverified',
  '2.4.13': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html — unverified',
  '2.5.1': 'https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html — unverified',
  '2.5.2': 'https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html — unverified',
  '2.5.3': 'https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html — The visual label for controls is a trigger for speech activation.',
  '2.5.4': 'https://www.w3.org/WAI/WCAG22/Understanding/motion-actuation.html — unverified',
  '2.5.5': 'https://www.w3.org/WAI/WCAG22/Understanding/target-size.html — unverified',
  '2.5.6': 'https://www.w3.org/WAI/WCAG22/Understanding/concurrent-input-mechanisms.html — unverified',
  '2.5.7': 'https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html — unverified',
  '2.5.8': 'https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html — Make controls easier to activate.',
  '3.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html — unverified',
  '3.1.2': 'https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html — unverified',
  '3.2.1': 'https://www.w3.org/WAI/WCAG22/Understanding/on-focus.html — unverified',
  '3.2.2': 'https://www.w3.org/WAI/WCAG22/Understanding/on-input.html — unverified',
  '3.2.3': 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html — unverified',
  '3.2.4': 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-identification.html — unverified',
  '3.2.5': 'https://www.w3.org/WAI/WCAG22/Understanding/change-on-request.html — unverified',
  '3.2.6': 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html — unverified',
  '3.3.1': 'https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html — unverified',
  '3.3.2': 'https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html — unverified',
  '3.3.3': 'https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html — unverified',
  '3.3.4': 'https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html — unverified',
  '3.3.5': 'https://www.w3.org/WAI/WCAG22/Understanding/help.html — unverified',
  '3.3.6': 'https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-all.html — unverified',
  '3.3.7': 'https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication.html — unverified',
  '3.3.8': 'https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-enhanced.html — unverified',
  '4.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/parsing.html — unverified',
  '4.1.2': 'https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components.',
  '4.1.3': 'https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html — unverified',
};

/**
 * Component role detection from code patterns
 */
export type ComponentRole =
  | 'button'
  | 'link'
  | 'heading'
  | 'input'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'radio'
  | 'switch'
  | 'tab'
  | 'menuitem'
  | 'dialog'
  | 'alert'
  | 'status'
  | 'navigation'
  | 'landmark'
  | 'image'
  | 'figure'
  | 'table'
  | 'list'
  | 'listitem'
  | 'form'
  | 'search'
  | 'region'
  | 'article'
  | 'section'
  | 'generic';

/**
 * Test need for a single WCAG criterion
 */
export interface TestNeed {
  criterion: string;              // e.g., "1.3.1"
  title: string;                  // e.g., "Info and Relationships"
  level: 'A' | 'AA' | 'AAA';
  profile: WCAGProfile | 'both';  // ech0059-v3 | wcag22-aa | wcag22-aaa | both
  testTypes: TestType[];          // Which test methods apply
  navigationModes: NavigationMode[]; // How to navigate to test
  automatable: 'full' | 'partial' | 'manual';
  componentTypes: ComponentRole[]; // Which component types this applies to
  source: string;                 // Source reference (WCAG Understanding, ACT Rule)
}

/**
 * Available test types
 */
export type TestType = 'automatic' | 'screenreader' | 'manual' | 'untestable';

/**
 * Navigation modes for testing
 */
export type NavigationMode = 'tab' | 'virtual-cursor' | 'screenreader-cursor' | 'touch-swipe';

/**
 * Complete test-needs output
 */
export interface TestNeeds {
  version: '1.0';
  component: {
    name: string;
    role: ComponentRole;
    filePath?: string;
  };
  testNeeds: TestNeed[];
  generatedAt: string; // ISO timestamp
  profile: WCAGProfile;
}

/**
 * Input for deriveTestNeeds
 */
export interface DeriveTestNeedsInput {
  componentCode: string;
  componentPath?: string;
  profile?: WCAGProfile; // Default: 'ech0059-v3'
  designSystemDoc?: string; // Optional: design system documentation for role mapping
}

/**
 * Heuristics for detecting component role from code
 */
const ROLE_HEURISTICS: Array<{
  pattern: RegExp;
  role: ComponentRole;
  criteria: string[];
}> = [
  // Button-like
  { pattern: /\b(button|Button)\b/, role: 'button', criteria: ['2.1.1', '2.4.7', '4.1.2', '1.3.1', '2.5.3', '2.5.8'] },
  { pattern: /\b(submit|Submit)\b/, role: 'button', criteria: ['2.1.1', '2.4.7', '4.1.2', '3.3.2'] },
  { pattern: /onClick|onPress/, role: 'button', criteria: ['2.1.1', '2.4.7', '4.1.2', '2.5.3'] },

  // Navigation (must come before links to catch <nav> elements containing links)
  { pattern: /\b(nav|Nav|navigation|Navigation)\b|<nav\b/, role: 'navigation', criteria: ['1.3.1', '2.1.1', '2.4.1', '2.4.3', '2.4.7'] },

  // Links
  { pattern: /\b(a|Link|Anchor)\b.*href/, role: 'link', criteria: ['2.1.1', '2.4.4', '2.4.7', '1.3.1'] },
  { pattern: /<a\s+[^>]*href/, role: 'link', criteria: ['2.1.1', '2.4.4', '2.4.7', '1.3.1'] },

  // Headings
  { pattern: /\b(h[1-6]|Heading)\b/, role: 'heading', criteria: ['1.3.1', '2.4.6', '2.4.10'] },

  // Inputs
  { pattern: /\b(input|Input)\b/, role: 'input', criteria: ['1.3.1', '1.3.5', '2.1.1', '2.4.7', '2.5.3', '3.2.2', '3.3.1', '3.3.2', '3.3.7'] },
  { pattern: /\b(textarea|Textarea)\b/, role: 'textarea', criteria: ['1.3.1', '1.3.5', '2.1.1', '2.4.7', '2.5.3', '3.2.2', '3.3.1', '3.3.2'] },
  { pattern: /\b(select|Select)\b/, role: 'select', criteria: ['1.3.1', '1.3.5', '2.1.1', '2.4.7', '2.5.3', '3.2.2', '3.3.2'] },
  { pattern: /\b(checkbox|Checkbox)\b/, role: 'checkbox', criteria: ['1.3.1', '2.1.1', '2.4.7', '2.5.3', '4.1.2', '3.2.2'] },
  { pattern: /\b(radio|Radio)\b/, role: 'radio', criteria: ['1.3.1', '2.1.1', '2.4.7', '2.5.3', '4.1.2', '3.2.2'] },
  { pattern: /\b(switch|Switch)\b/, role: 'switch', criteria: ['1.3.1', '2.1.1', '2.4.7', '2.5.3', '4.1.2', '3.2.2'] },

  // Interactive components
  { pattern: /\b(tab|Tab)\b/, role: 'tab', criteria: ['1.3.1', '2.1.1', '2.4.3', '2.4.7', '4.1.2'] },
  { pattern: /\b(menuitem|MenuItem)\b/, role: 'menuitem', criteria: ['1.3.1', '2.1.1', '2.1.2', '2.4.3', '2.4.7', '4.1.2'] },
  { pattern: /\b(dialog|Dialog|modal|Modal)\b/, role: 'dialog', criteria: ['1.3.1', '2.1.1', '2.1.2', '2.4.3', '2.4.7', '4.1.2', '3.2.1', '3.2.2'] },
  { pattern: /\b(alert|Alert)\b/, role: 'alert', criteria: ['4.1.3', '1.3.1', '2.1.1'] },
  { pattern: /\b(status|Status)\b/, role: 'status', criteria: ['4.1.3', '1.3.1', '2.1.1'] },

  // Images/Figures
  { pattern: /\b(img|Image|Figure)\b/, role: 'image', criteria: ['1.1.1', '1.4.3', '1.4.11'] },

  // Tables
  { pattern: /\b(table|Table)\b/, role: 'table', criteria: ['1.3.1', '1.3.2', '1.4.3'] },

  // Lists
  { pattern: /\b(ul|ol|li|List|ListItem)\b/, role: 'list', criteria: ['1.3.1', '1.3.2'] },

  // Forms
  { pattern: /\b(form|Form)\b/, role: 'form', criteria: ['1.3.1', '2.1.1', '3.2.2', '3.3.1', '3.3.2', '3.3.4'] },
];

/**
 * Navigation modes by component role
 */
const NAVIGATION_MODES_BY_ROLE: Record<ComponentRole, NavigationMode[]> = {
  button: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  link: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  heading: ['virtual-cursor', 'screenreader-cursor'],
  input: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  textarea: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  select: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  checkbox: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  radio: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  switch: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  tab: ['tab', 'virtual-cursor'],
  menuitem: ['tab', 'virtual-cursor'],
  dialog: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  alert: ['virtual-cursor', 'screenreader-cursor'],
  status: ['virtual-cursor', 'screenreader-cursor'],
  navigation: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  landmark: ['virtual-cursor', 'screenreader-cursor'],
  image: ['virtual-cursor', 'screenreader-cursor'],
  figure: ['virtual-cursor', 'screenreader-cursor'],
  table: ['virtual-cursor', 'screenreader-cursor'],
  list: ['virtual-cursor', 'screenreader-cursor'],
  listitem: ['virtual-cursor', 'screenreader-cursor'],
  form: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  search: ['tab', 'virtual-cursor', 'screenreader-cursor'],
  region: ['virtual-cursor', 'screenreader-cursor'],
  article: ['virtual-cursor', 'screenreader-cursor'],
  section: ['virtual-cursor', 'screenreader-cursor'],
  generic: ['tab', 'virtual-cursor', 'screenreader-cursor'],
};

/**
 * Test types by criterion automatable property
 */
export function getTestTypesForCriterion(criterionId: string): TestType[] {
  const mapping = getCriterionMapping(criterionId);
  if (!mapping) {
    // Default for unknown criteria: manual only
    return ['manual'];
  }

  const types: TestType[] = [];

  for (const check of mapping.checks) {
    switch (check.type) {
      case 'axe':
      case 'playwright':
        if (!types.includes('automatic')) types.push('automatic');
        break;
      case 'vsr':
        if (!types.includes('screenreader')) types.push('screenreader');
        break;
      case 'manual':
        if (!types.includes('manual')) types.push('manual');
        break;
    }
  }

  // If no checks found, it's not testable
  if (types.length === 0) {
    return ['untestable'];
  }

  return types;
}

/**
 * Detect component role from code using heuristics
 */
function detectComponentRole(code: string): ComponentRole {
  // Check each heuristic in order (more specific first)
  for (const heuristic of ROLE_HEURISTICS) {
    if (heuristic.pattern.test(code)) {
      return heuristic.role;
    }
  }

  return 'generic';
}

/**
 * Get criteria applicable to a component role
 */
function getCriteriaForRole(role: ComponentRole, profile: WCAGProfile): string[] {
  // Base criteria that apply to almost everything
  const baseCriteria = ['1.3.1', '2.1.1', '2.4.7', '2.4.11', '4.1.2'];

  // Role-specific criteria from heuristics
  const heuristic = ROLE_HEURISTICS.find(heuristicEntry => heuristicEntry.role === role);
  const roleCriteria = heuristic?.criteria || [];

  // Profile-specific criteria (all criteria in the profile)
  const profileCriteria = getCriteriaByProfile(profile).map(criterion => criterion.id);

  // Union of all, filtered to profile
  const allCriteria = new Set([...baseCriteria, ...roleCriteria]);
  return Array.from(allCriteria).filter(criterion => profileCriteria.includes(criterion));
}

/**
 * Derive test needs from component code
 * This is the shared function used by both component analysis and test generation
 */
export function deriveTestNeeds(input: DeriveTestNeedsInput): TestNeeds {
  const { componentCode, componentPath, profile = 'ech0059-v3' } = input;

  // Detect component name from path or code
  let componentName = 'Component';
  if (componentPath) {
    const match = componentPath.match(/([^/]+)\.(tsx?|vue|svelte)$/);
    if (match && match[1]) componentName = match[1];
  } else {
    // Try to extract from code (class/function name)
    const classMatch = componentCode.match(/(?:class|function|const)\s+(\w+)/);
    if (classMatch && classMatch[1]) componentName = classMatch[1];
  }

  // Detect role
  const role: ComponentRole = detectComponentRole(componentCode);

  // Get applicable criteria for this role and profile
  const criterionIds = getCriteriaForRole(role, profile);

  // Build test needs for each criterion
  const testNeeds: TestNeed[] = criterionIds.map(criterionId => {
    const criterion = WCAG_CRITERIA.find(criterionEntry => criterionEntry.id === criterionId);
    const mapping = getCriterionMapping(criterionId);

    return {
      criterion: criterionId,
      title: criterion?.title || 'Unknown Criterion',
      level: criterion?.level || 'A',
      profile: (criterion?.profile as WCAGProfile) || profile,
      testTypes: getTestTypesForCriterion(criterionId),
      navigationModes: NAVIGATION_MODES_BY_ROLE[role] || NAVIGATION_MODES_BY_ROLE.generic,
      automatable: mapping?.automatable || 'manual',
      componentTypes: [role],
      source: SOURCE_BY_CRITERION[criterionId] || `WCAG 2.2 Understanding ${criterionId}; Source to be verified`,
    };
  });

  return {
    version: '1.0',
    component: {
      name: componentName,
      role,
      filePath: componentPath,
    },
    testNeeds,
    generatedAt: new Date().toISOString(),
    profile,
  };
}

/**
 * Validates a test-needs.json against its schema
 */
export function validateTestNeeds(testNeeds: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!testNeeds || typeof testNeeds !== 'object') {
    errors.push('test-needs must be an object');
    return { valid: false, errors };
  }

  const tb = testNeeds as { [key: string]: unknown };

  if (tb['version'] !== '1.0') {
    errors.push('version must be "1.0"');
  }

  if (!tb['component'] || typeof tb['component'] !== 'object' || tb['component'] === null) {
    errors.push('component is required and must be an object');
  } else {
    const comp = tb['component'] as { [key: string]: unknown };
    if (!comp['name'] || typeof comp['name'] !== 'string') {
      errors.push('component.name is required and must be a string');
    }
    if (!comp['role'] || typeof comp['role'] !== 'string') {
      errors.push('component.role is required and must be a string');
    }
  }

  if (!Array.isArray(tb['testNeeds'])) {
    errors.push('testNeeds must be an array');
  } else {
    const testNeedsList = tb['testNeeds'] as unknown[];
    for (let needIndex = 0; needIndex < testNeedsList.length; needIndex++) {
      const need = testNeedsList[needIndex] as { [key: string]: unknown };
      if (!need['criterion'] || typeof need['criterion'] !== 'string') {
        errors.push(`testNeeds[${needIndex}].criterion is required`);
      }
      if (!need['testTypes'] || !Array.isArray(need['testTypes'])) {
        errors.push(`testNeeds[${needIndex}].testTypes must be an array`);
      }
      if (!need['navigationModes'] || !Array.isArray(need['navigationModes'])) {
        errors.push(`testNeeds[${needIndex}].navigationModes must be an array`);
      }
    }
  }

  if (!tb['generatedAt'] || typeof tb['generatedAt'] !== 'string') {
    errors.push('generatedAt is required');
  }

  const profile = tb['profile'];
  if (!profile || typeof profile !== 'string' || !['ech0059-v3', 'wcag22-aa', 'wcag22-aaa'].includes(profile)) {
    errors.push('profile must be one of: ech0059-v3, wcag22-aa, wcag22-aaa');
  }

  return { valid: errors.length === 0, errors };
}