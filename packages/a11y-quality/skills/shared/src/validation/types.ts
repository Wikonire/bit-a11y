/**
 * @bit-a11y/a11y-quality-shared — Validation Types
 * Shared types for accessibility validation across skills.
 */

export type ValidationSeverity = 'error' | 'warning' | 'info' | 'off';

export type OutputFormat = 'console' | 'json' | 'sarif' | 'flat';

export interface RuleConfig {
  id: string;
  severity: ValidationSeverity;
  description?: string;
  category?: 'text-content' | 'structure' | 'output-specific' | 'cli-specific';
  defaultSeverity?: ValidationSeverity;
}

export interface Violation {
  ruleId: string;
  severity: ValidationSeverity;
  message: string;
  file?: string;
  line?: number;
  column?: number;
  startOffset?: number;
  endOffset?: number;
  snippet?: string;
  fixable?: boolean;
  replacement?: string;
}

export interface ValidationResult {
  violations: Violation[];
  passed: boolean;
  fileCount?: number;
  violationCount: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
}

export interface ValidateInput {
  paths?: string[];
  content?: string;
  rules?: RuleConfig[];
  fix?: boolean;
  format?: OutputFormat;
  ignorePatterns?: string[];
}

export interface ValidateOutput extends ValidationResult {
  fixedFiles?: string[];
}

export interface Rule {
  id: string;
  description: string;
  category: RuleConfig['category'];
  defaultSeverity: ValidationSeverity;
  check: (content: string, filePath?: string) => Violation[];
  fix?: (content: string, violation: Violation) => string;
}

export interface RuleContext {
  filePath?: string;
  content: string;
  lines: string[];
}

export interface ValidationEngine {
  validate(input: ValidateInput): Promise<ValidateOutput>;
  validateString(content: string, rules?: RuleConfig[]): Violation[];
  validateFile(filePath: string, rules?: RuleConfig[]): Promise<Violation[]>;
  fix(content: string, violations: Violation[]): string;
  getRules(): Rule[];
  getRule(id: string): Rule | undefined;
}