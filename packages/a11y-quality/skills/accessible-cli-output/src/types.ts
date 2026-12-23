/**
 * @bit-a11y/accessible-cli-output
 * Types for accessible CLI output formatting and validation
 * Zod schemas are the single source of truth; TS types are inferred from them.
 */

import { z } from 'zod';

// ============================================
// Zod Schemas (Single Source of Truth)
// ============================================

export const FindingSchema = z.object({
  rule: z.string().min(1),
  wcag: z.string().regex(/^\d+\.\d+\.\d+$/),
  level: z.enum(['A', 'AA', 'AAA']),
  element: z.string().min(1),
  url: z.string().url(),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  message: z.string().optional(),
  nextStep: z.string().optional(),
});

export const ProgressSchema = z.object({
  current: z.number().int().positive(),
  total: z.number().int().positive(),
  url: z.string().url(),
  label: z.string().optional(),
});

export const SummarySchema = z.object({
  total: z.number().int().nonnegative(),
  critical: z.number().int().nonnegative(),
  high: z.number().int().nonnegative(),
  medium: z.number().int().nonnegative(),
  low: z.number().int().nonnegative(),
  info: z.number().int().nonnegative(),
  reportPath: z.string().optional(),
});

export const ConfigSchema = z.object({
  screenReaderMode: z.boolean().default(false),
  forceTextOnly: z.boolean().default(false),
  iconMode: z.enum(['none', 'text']).default('none'),
  labels: z.object({
    error: z.string().default('Error:'),
    warning: z.string().default('Warning:'),
    ok: z.string().default('Okay:'),
    info: z.string().default('Info:'),
  }).default({ error: 'Error:', warning: 'Warning:', ok: 'Okay:', info: 'Info:' }),
  progressTemplate: z.string().default('Check page {current} of {total}: {url}'),
  summaryTemplate: z.string().default('Result: {total} violations, {critical} critical. Report: {reportPath}'),
  useColor: z.boolean().default(true),
});

export const ValidateOutputInputSchema = z.object({
  text: z.string(),
  config: ConfigSchema.optional(),
});

export const FormatFindingInputSchema = z.object({
  finding: FindingSchema,
  config: ConfigSchema.optional(),
});

export const FormatProgressInputSchema = z.object({
  progress: ProgressSchema,
  config: ConfigSchema.optional(),
});

export const FormatSummaryInputSchema = z.object({
  summary: SummarySchema,
  config: ConfigSchema.optional(),
});

export const GenerateJSONReportInputSchema = z.object({
  findings: z.array(FindingSchema),
  summary: SummarySchema,
  tool: z.string().optional(),
  version: z.string().optional(),
});

export const GenerateHTMLReportInputSchema = z.object({
  findings: z.array(FindingSchema),
  summary: SummarySchema,
  options: z.object({
    title: z.string().optional(),
    lang: z.string().optional(),
    includeStyles: z.boolean().optional(),
  }).optional(),
});

// ============================================
// Inferred TypeScript Types (from Zod schemas)
// ============================================

export type Finding = z.infer<typeof FindingSchema>;
export type ProgressInfo = z.infer<typeof ProgressSchema>;
export type SummaryInfo = z.infer<typeof SummarySchema>;
export type AccessibleCLIConfig = z.infer<typeof ConfigSchema>;

// Severity inferred from FindingSchema
export type Severity = Finding['severity'];

export type ValidateOutputInput = z.infer<typeof ValidateOutputInputSchema>;
export type FormatFindingInput = z.infer<typeof FormatFindingInputSchema>;
export type FormatProgressInput = z.infer<typeof FormatProgressInputSchema>;
export type FormatSummaryInput = z.infer<typeof FormatSummaryInputSchema>;
export type GenerateJSONReportInput = z.infer<typeof GenerateJSONReportInputSchema>;
export type GenerateHTMLReportInput = z.infer<typeof GenerateHTMLReportInputSchema>;

// ============================================
// Additional Types (not in Zod schemas)
// ============================================

export interface FormattedOutput {
  lines: string[];
  json?: unknown;
  html?: string;
}

// ============================================
// Validation Types
// ============================================

export type ValidationRuleId =
  | 'no-spinners'
  | 'progress-reported'
  | 'no-tables-ascii'
  | 'no-color-only-meaning'
  | 'important-at-end'
  | 'long-output-export'
  | 'plain-error-messages'
  | 'color-opt-out'
  | 'numbered-menus';

export interface ValidationViolation {
  rule: ValidationRuleId;
  line: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
  suggestion?: string;
}

export interface ValidationResult {
  passed: boolean;
  violations: ValidationViolation[];
  summary: {
    errors: number;
    warnings: number;
  };
}

// ============================================
// Report Export Types
// ============================================

export interface JSONReport {
  generatedAt: string;
  tool: string;
  version: string;
  summary: SummaryInfo;
  findings: Finding[];
}

export interface HTMLReportOptions {
  title?: string;
  lang?: string;
  includeStyles?: boolean;
}

// ============================================
// Default Configuration
// ============================================

export const DEFAULT_CONFIG: AccessibleCLIConfig = {
  screenReaderMode: false,
  forceTextOnly: false,
  iconMode: 'none',
  labels: {
    error: 'Error:',
    warning: 'Warning:',
    ok: 'Okay:',
    info: 'Info:',
  },
  progressTemplate: 'Check page {current} of {total}: {url}',
  summaryTemplate: 'Result: {total} violations, {critical} critical. Report: {reportPath}',
  useColor: true,
};

export const SEVERITY_LABELS: Record<Finding['severity'], string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Info',
};

// ============================================
// Helper Functions
// ============================================

export interface ColorPreferences {
  noColor: boolean;
  cliColor: boolean;
  termDumb: boolean;
  srMode: boolean;
  useColor: boolean;
}

export function getColorPreferences(): ColorPreferences {
  const noColor = process.env['NO_COLOR'] !== undefined && process.env['NO_COLOR'] !== '';
  const cliColor = process.env['CLICOLOR'] === '0';
  const termDumb = process.env['TERM'] === 'dumb';
  const srMode = process.env['BIT_A11Y_SR_MODE'] === '1';

  return {
    noColor,
    cliColor,
    termDumb,
    srMode,
    useColor: !(noColor || cliColor || termDumb),
  };
}

export function isTTY(): boolean {
  return process.stdout.isTTY === true;
}

export function shouldUseColor(config: AccessibleCLIConfig): boolean {
  const prefs = getColorPreferences();
  return config.useColor && prefs.useColor && !config.forceTextOnly;
}

export function shouldForceTextOnly(config: AccessibleCLIConfig): boolean {
  const prefs = getColorPreferences();
  return config.forceTextOnly || config.screenReaderMode || prefs.srMode || !isTTY();
}

export function resolveConfig(overrides: Partial<AccessibleCLIConfig> = {}): AccessibleCLIConfig {
  const prefs = getColorPreferences();
  const base = { ...DEFAULT_CONFIG, ...overrides };

  // Env vars override config
  if (prefs.srMode) base.screenReaderMode = true;
  if (prefs.noColor || prefs.cliColor || prefs.termDumb) base.useColor = false;

  return base;
}