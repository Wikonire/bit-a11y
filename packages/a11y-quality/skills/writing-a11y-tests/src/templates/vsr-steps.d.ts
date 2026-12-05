/**
 * VSR Step Templates
 * Predefined VSR steps for common user journey patterns
 */
import type { JourneyStep } from '../types.js';
/**
 * Common VSR step patterns for journey generation
 */
export declare const VSR_STEP_TEMPLATES: Record<string, Omit<JourneyStep, 'action'>>;
/**
 * Generates VSR step action code for Playwright
 */
export declare function generateVSRAction(step: JourneyStep): string;
/**
 * Creates a complete journey step with action
 */
export declare function createJourneyStep(step: JourneyStep): JourneyStep;
/**
 * Standard VSR test patterns for common components
 */
export declare const COMPONENT_VSR_PATTERNS: Record<string, JourneyStep[]>;
/**
 * Gets VSR pattern for a component type
 */
export declare function getComponentVSRPattern(componentType: string): JourneyStep[];
//# sourceMappingURL=vsr-steps.d.ts.map