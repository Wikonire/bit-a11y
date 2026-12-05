/**
 * Template Helpers for Test Generation
 * Template literals with helper functions for generating Playwright tests
 */
/**
 * Common imports for all generated tests
 */
export declare const COMMON_IMPORTS = "import { test, expect } from '@playwright/test';\nimport AxeBuilder from '@axe-core/playwright';\n";
/**
 * Axe accessibility test template
 */
export declare function createAxeTest(tags?: string[], description?: string): string;
export declare const TEMPLATES_VERSION = "0.1.0";
//# sourceMappingURL=templates.d.ts.map