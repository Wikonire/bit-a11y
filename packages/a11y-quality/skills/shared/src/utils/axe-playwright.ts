/**
 * @bit-a11y/a11y-quality-shared
 * Playwright + axe-core accessibility test utilities - TYPE DEFINITIONS ONLY
 * 
 * Implementation is in writing-a11y-tests skill (template files for generated tests).
 * Peer dependencies required in consumer: @axe-core/playwright, @playwright/test
 */

import type { Page, Locator } from '@playwright/test';

export interface AxeResults {
  violations: AxeViolation[];
  passes: AxePass[];
  incomplete: AxeIncomplete[];
  inapplicable: AxeInapplicable[];
}

export interface AxeViolation {
  id: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  tags: string[];
  description: string;
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

export interface AxePass {
  id: string;
  impact: string | null;
  tags: string[];
  description: string;
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

export interface AxeIncomplete {
  id: string;
  impact: string | null;
  tags: string[];
  description: string;
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

export interface AxeInapplicable {
  id: string;
  impact: string | null;
  tags: string[];
  description: string;
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

export interface AxeNode {
  any: AxeCheck[];
  all: AxeCheck[];
  none: AxeCheck[];
  impact: 'critical' | 'serious' | 'moderate' | 'minor' | null;
  html: string;
  target: string[];
  failureSummary: string | null;
}

export interface AxeCheck {
  id: string;
  data: unknown | null;
  relatedNodes: AxeRelatedNode[];
  impact: 'critical' | 'serious' | 'moderate' | 'minor' | null;
  message: string | null;
}

export interface AxeRelatedNode {
  target: string[];
  html: string;
}

/**
 * Function signatures for accessibility test utilities.
 * Implementations are provided as templates in writing-a11y-tests schematic.
 * Consumer projects must have @axe-core/playwright and @playwright/test installed.
 */

// Axe-core scanning
export declare function runAxeScan(page: Page, options?: {
  includedTags?: string[];
  excludedTags?: string[];
  rules?: Record<string, { enabled: boolean }>;
}): Promise<AxeResults>;

export declare function expectNoCriticalA11yViolations(page: Page, options?: {
  includedTags?: string[];
  excludedTags?: string[];
}): Promise<void>;

// Focus & interaction
export declare function expectVisibleFocusIndicator(page: Page, locator: Locator): Promise<void>;
export declare function expectAccessibleName(locator: Locator): Promise<void>;
export declare function expectDescriptiveLinkText(locator: Locator): Promise<void>;
export declare function expectHeadingHierarchy(page: Page): Promise<void>;
export declare function expectSkipLink(page: Page): Promise<void>;
export declare function expectFocusNotObscured(page: Page, locator: Locator): Promise<void>;
export declare function expectRequiredFieldIndicators(page: Page): Promise<void>;
export declare function expectErrorAnnouncement(page: Page, triggerError: () => Promise<void>): Promise<void>;

// Responsive & motion
export declare function expectReflowAt200Zoom(page: Page): Promise<void>;
export declare function expectReducedMotionRespected(page: Page): Promise<void>;
export declare function expectTouchTargetSize(page: Page, minSize?: number): Promise<void>;
export declare function expectSemanticInteractiveElements(page: Page): Promise<void>;

// Keyboard navigation
export declare function expectLogicalFocusOrder(page: Page, expectedSelectors: string[]): Promise<void>;
export declare function expectArrowKeyNavigation(page: Page, containerSelector: string, direction: 'horizontal' | 'vertical'): Promise<void>;
export declare function expectDragDropKeyboardAlternative(page: Page, dragSelector: string, dropSelector: string): Promise<void>;