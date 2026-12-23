/**
 * Configuration for validating-a11y-output skill
 */

import { z } from 'zod';
import type { RuleConfig, Severity } from './types.js';

export const ValidateInputSchema = z.object({
  paths: z.array(z.string()).min(1),
  rules: z.array(z.object({
    id: z.string(),
    severity: z.enum(['error', 'warning', 'info', 'off']),
  })).optional(),
  fix: z.boolean().default(false),
  format: z.enum(['console', 'json', 'sarif']).default('console'),
  ignorePatterns: z.array(z.string()).optional(),
});

export const RuleConfigSchema = z.object({
  id: z.string(),
  severity: z.enum(['error', 'warning', 'info', 'off']),
});

export function validateValidateInput(input: unknown) {
  return ValidateInputSchema.parse(input);
}

export function validateRuleConfig(input: unknown) {
  return RuleConfigSchema.parse(input);
}

export function mergeRules(defaults: RuleConfig[], overrides?: RuleConfig[]): RuleConfig[] {
  if (!overrides) return defaults;
  const map = new Map(overrides.map(ruleConfig => [ruleConfig.id, ruleConfig]));
  return defaults.map(ruleConfig => map.get(ruleConfig.id) ?? ruleConfig);
}

export function getEffectiveSeverity(rules: RuleConfig[], ruleId: string): Severity {
  const rule = rules.find(ruleConfig => ruleConfig.id === ruleId);
  return rule?.severity ?? 'off';
}