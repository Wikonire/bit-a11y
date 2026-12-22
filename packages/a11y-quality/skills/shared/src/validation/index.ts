/**
 * @bit-a11y/a11y-quality-shared — Validation Module
 * Shared validation types, rules, and formatters for accessibility validation.
 */

// Types
export * from './types.js';

// Check state model
export * from './check-state.js';

// Shared Rules (used by both accessible-cli-output and validating-a11y-output)
export { SHARED_RULES } from './rules/shared.js';

// Engine
export { ValidationEngineImpl, createValidationEngine, getDefaultRules, mergeRules, getEffectiveSeverity } from './engine.js';

// Formatters
export { formatConsoleOutput, formatJsonOutput, formatSarifOutput, formatFlatOutput, getFormatter } from './formatters.js';