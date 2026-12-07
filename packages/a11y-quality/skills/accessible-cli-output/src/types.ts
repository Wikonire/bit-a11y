/**
 * @bit-a11y/accessible-cli-output
 * Types for accessible CLI output formatting and validation
 */

// ============================================
// Configuration Types
// ============================================

export interface AccessibleCLIConfig {
  screenReaderMode: boolean;
  forceTextOnly: boolean;
  // Opt-in for deterministic text icons like [Pass], [Fail] (default: 'none')
  iconMode: 'none' | 'text';
  labels: {
    error: string;
    warning: string;
    ok: string;
    info: string;
  };
  progressTemplate: string;
  summaryTemplate: string;
  useColor: boolean;
}

export interface ColorPreferences {
  noColor: boolean;
  cliColor: boolean;
  termDumb: boolean;
  srMode: boolean;
  useColor: boolean;
}

// ============================================
// Finding / Result Types
// ============================================

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface Finding {
  rule: string;
  wcag: string;
  level: 'A' | 'AA' | 'AAA';
  element: string;
  url: string;
  severity: Severity;
  message?: string;
  nextStep?: string;
}

export interface ProgressInfo {
  current: number;
  total: number;
  url: string;
  label?: string;
}

export interface SummaryInfo {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
  reportPath?: string;
}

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
// MCP Tool Input Types
// ============================================

export interface ValidateOutputInput {
  text: string;
  config?: Partial<AccessibleCLIConfig>;
}

export interface FormatFindingInput {
  finding: Finding;
  config?: Partial<AccessibleCLIConfig>;
}

export interface FormatProgressInput {
  progress: ProgressInfo;
  config?: Partial<AccessibleCLIConfig>;
}

export interface FormatSummaryInput {
  summary: SummaryInfo;
  config?: Partial<AccessibleCLIConfig>;
}

export interface DetectTTYInput {}

export interface GetEnvColorPrefsInput {}

export interface GenerateJSONReportInput {
  findings: Finding[];
  summary: SummaryInfo;
  tool?: string;
  version?: string;
}

export interface GenerateHTMLReportInput {
  findings: Finding[];
  summary: SummaryInfo;
  options?: HTMLReportOptions;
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

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Info',
};

// ============================================
// Helper Functions
// ============================================

export function getColorPreferences(): ColorPreferences {
  const noColor = process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== '';
  const cliColor = process.env.CLICOLOR === '0';
  const termDumb = process.env.TERM === 'dumb';
  const srMode = process.env.BIT_A11Y_SR_MODE === '1';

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