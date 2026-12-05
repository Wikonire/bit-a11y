/**
 * Selector Utilities
 * Heuristics for selector quality, ranking, and runtime validation
 */
import type { SelectorHeuristic } from '../config/schema.js';
/**
 * Default selector heuristics (priority order, lower = better)
 * Order: data-testid > data-cy > role > aria-label > #id > .class > tag
 */
export declare const DEFAULT_SELECTOR_HEURISTICS: SelectorHeuristic[];
/**
 * Ranks selectors by heuristic quality (best first)
 */
export declare function rankSelectors(selectors: string[], customHeuristics?: SelectorHeuristic[]): Array<{
    selector: string;
    score: number;
    heuristic: SelectorHeuristic | null;
}>;
/**
 * Validates a selector against the page at runtime
 */
export declare function validateSelectorOnPage(page: any, // Playwright Page
selector: string, options?: {
    expectedCount?: number;
    exactMatch?: boolean;
}): Promise<{
    valid: boolean;
    count: number;
    warning?: string;
}>;
/**
 * Generates runtime validation code for Playwright tests
 */
export declare function generateSelectorValidationCode(selectors: string[]): string;
/**
 * Gets the best selector from a list
 */
export declare function getBestSelector(selectors: string[], customHeuristics?: SelectorHeuristic[]): string | null;
/**
 * Suggests better selectors for a given selector
 */
export declare function suggestBetterSelectors(selector: string, customHeuristics?: SelectorHeuristic[]): string[];
//# sourceMappingURL=selectors.d.ts.map