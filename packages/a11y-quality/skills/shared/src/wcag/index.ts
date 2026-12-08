/**
 * WCAG Module - Public API
 */

export * from './axe-tags.js';
export * from './criteria-map.js';
export * from './derive-test-needs.js';
export * from './criteria-registry.js';
export * from './relevance.js';
export * from './tier-coverage.js';

// Data files (JSON imports)
import actRequirements from './act-requirements.json' with { type: 'json' };
import componentBaseline from './component-baseline.json' with { type: 'json' };

export { actRequirements, componentBaseline };

export type {
  ACTRequirements,
  ComponentBaseline
} from './types.js';