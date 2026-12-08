/**
 * @bit-a11y/generating-a11y-tests — Data Exports
 * B6 skill data files
 */

import componentTypes from './component-types.json' with { type: 'json' };
import apgPatterns from './apg-patterns.json' with { type: 'json' };
import eslintRules from './eslint-rules.json' with { type: 'json' };

export { componentTypes, apgPatterns, eslintRules };
export * from './context-rules.js';

export type { ContextRule, CodePattern, CodeArtifact } from './context-rules.js';
export type { ESLintRuleMapping, LintFramework, ExtendedTestGenerationOptions } from '../types.js';