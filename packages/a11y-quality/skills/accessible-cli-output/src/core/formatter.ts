/**
 * @bit-a11y/accessible-cli-output
 * Core formatting and validation logic for accessible CLI output
 */

import type {
  AccessibleCLIConfig,
  Finding,
  ProgressInfo,
  SummaryInfo,
  FormattedOutput,
  ValidationResult,
  ValidationViolation,
  Severity,
  JSONReport,
  HTMLReportOptions,
} from '../types.js';

import {
  resolveConfig,
  shouldUseColor,
  shouldForceTextOnly,
} from '../types.js';

import { escapeHtml, isSafeHref } from '@bit-a11y/a11y-quality-shared';

interface JSONSchema7 {
  $schema?: string;
  $id?: string;
  title?: string;
  type?: string | string[];
  required?: string[];
  properties?: Record<string, JSONSchema7>;
  items?: JSONSchema7;
  additionalProperties?: boolean | JSONSchema7;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  format?: string;
  pattern?: string;
  description?: string;
  $ref?: string;
}

// ============================================
// JSON Schema Generation (Recommendation 3: Document output structure)
// ============================================

export const OUTPUT_SCHEMAS = {
  finding: {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: 'https://bit-a11y.ch/schemas/finding.json',
    title: 'Accessibility Finding',
    type: 'object',
    required: ['rule', 'wcag', 'level', 'element', 'url', 'severity'],
    properties: {
      rule: { type: 'string', description: 'Rule identifier (e.g., color-contrast)' },
      wcag: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$', description: 'WCAG criterion (e.g., 1.4.3)' },
      level: { type: 'string', enum: ['A', 'AA', 'AAA'], description: 'Conformance level' },
      element: { type: 'string', description: 'CSS selector or element description' },
      url: { type: 'string', format: 'uri', description: 'Page URL where finding occurs' },
      severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low', 'info'], description: 'Severity level' },
      message: { type: 'string', description: 'Additional human-readable message' },
      nextStep: { type: 'string', description: 'Recommended remediation step' },
    },
    additionalProperties: false,
  } as JSONSchema7,

  progress: {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: 'https://bit-a11y.ch/schemas/progress.json',
    title: 'Progress Information',
    type: 'object',
    required: ['current', 'total', 'url'],
    properties: {
      current: { type: 'integer', minimum: 1, description: 'Current step number' },
      total: { type: 'integer', minimum: 1, description: 'Total steps' },
      url: { type: 'string', format: 'uri', description: 'Current page URL' },
      label: { type: 'string', description: 'Optional progress label' },
    },
    additionalProperties: false,
  } as JSONSchema7,

  summary: {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: 'https://bit-a11y.ch/schemas/summary.json',
    title: 'Summary Information',
    type: 'object',
    required: ['total', 'critical', 'high', 'medium', 'low', 'info'],
    properties: {
      total: { type: 'integer', minimum: 0, description: 'Total findings' },
      critical: { type: 'integer', minimum: 0, description: 'Critical severity count' },
      high: { type: 'integer', minimum: 0, description: 'High severity count' },
      medium: { type: 'integer', minimum: 0, description: 'Medium severity count' },
      low: { type: 'integer', minimum: 0, description: 'Low severity count' },
      info: { type: 'integer', minimum: 0, description: 'Info severity count' },
      reportPath: { type: 'string', description: 'Path to generated report file' },
    },
    additionalProperties: false,
  } as JSONSchema7,

  jsonReport: {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: 'https://bit-a11y.ch/schemas/json-report.json',
    title: 'JSON Accessibility Report',
    type: 'object',
    required: ['generatedAt', 'tool', 'version', 'summary', 'findings'],
    properties: {
      generatedAt: { type: 'string', format: 'date-time', description: 'ISO 8601 timestamp' },
      tool: { type: 'string', description: 'Tool name' },
      version: { type: 'string', description: 'Tool version' },
      summary: { $ref: 'https://bit-a11y.ch/schemas/summary.json' },
      findings: { type: 'array', items: { $ref: 'https://bit-a11y.ch/schemas/finding.json' } },
    },
    additionalProperties: false,
  } as JSONSchema7,

  validationResult: {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: 'https://bit-a11y.ch/schemas/validation-result.json',
    title: 'Accessible CLI Output Validation Result',
    type: 'object',
    required: ['passed', 'violations', 'summary'],
    properties: {
      passed: { type: 'boolean', description: 'Whether validation passed (no errors)' },
      violations: {
        type: 'array',
        items: {
          type: 'object',
          required: ['rule', 'line', 'message', 'severity'],
          properties: {
            rule: { type: 'string', enum: ['no-spinners', 'progress-reported', 'no-tables-ascii', 'no-color-only-meaning', 'important-at-end', 'long-output-export', 'plain-error-messages', 'color-opt-out', 'numbered-menus'] },
            line: { type: 'integer', minimum: 1, description: 'Line number in output' },
            column: { type: 'integer', minimum: 1, description: 'Column number (optional)' },
            message: { type: 'string', description: 'Violation description' },
            severity: { type: 'string', enum: ['error', 'warning', 'info'] },
            suggestion: { type: 'string', description: 'Suggested fix' },
          },
        },
      },
      summary: {
        type: 'object',
        required: ['errors', 'warnings'],
        properties: {
          errors: { type: 'integer', minimum: 0 },
          warnings: { type: 'integer', minimum: 0 },
        },
      },
    },
    additionalProperties: false,
  } as JSONSchema7,
} as const;

export type OutputSchemaKey = keyof typeof OUTPUT_SCHEMAS;

export function getOutputSchema(key: OutputSchemaKey): JSONSchema7 {
  return OUTPUT_SCHEMAS[key];
}

export function getAllOutputSchemas(): Record<string, JSONSchema7> {
  return { ...OUTPUT_SCHEMAS };
}

export function getOutputSchemaList(): string[] {
  return Object.keys(OUTPUT_SCHEMAS);
}

// ============================================
// ANSI Color Codes (16 standard colors only)
// ============================================

const ANSI_COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  // Foreground (16 colors)
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  // Bright variants
  brightRed: '\x1b[91m',
  brightGreen: '\x1b[92m',
  brightYellow: '\x1b[93m',
  brightBlue: '\x1b[94m',
  brightMagenta: '\x1b[95m',
  brightCyan: '\x1b[96m',
  brightWhite: '\x1b[97m',
} as const;

const SEVERITY_COLORS: Record<string, string> = {
  critical: ANSI_COLORS.brightRed,
  high: ANSI_COLORS.red,
  medium: ANSI_COLORS.yellow,
  low: ANSI_COLORS.blue,
  info: ANSI_COLORS.cyan,
  error: ANSI_COLORS.brightRed,
  warning: ANSI_COLORS.yellow,
  ok: ANSI_COLORS.green,
};

// ============================================
// Color Helpers
// ============================================

function colorizeSeverity(text: string, severity: string, useColor: boolean): string {
  if (!useColor) return text;
  const color = SEVERITY_COLORS[severity] || ANSI_COLORS.white;
  return `${color}${text}${ANSI_COLORS.reset}`;
}

// ============================================
// Template Interpolation
// ============================================

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match: string, key: string) => String(values[key] ?? ''));
}

// ============================================
// Finding Formatter
// ============================================

function iconPrefixForSeverity(severity: Severity): string {
  switch (severity) {
    case 'critical':
    case 'high':
      return '[Fail] ';
    case 'medium':
    case 'low':
      return '[Warn] ';
    default:
      return '[Info] ';
  }
}

export function formatFinding(finding: Finding, config?: Partial<AccessibleCLIConfig>): FormattedOutput {
  const cfg = resolveConfig(config);
  const useColor = shouldUseColor(cfg) && !shouldForceTextOnly(cfg);

  const label = cfg.labels[severityToLabelKey(finding.severity)];

  // Build the accessible line: LABEL: Rule, WCAG, Level, Element, URL
  const parts = [
    label,
    `Rule ${finding.rule}`,
    `WCAG ${finding.wcag} ${finding.level}`,
    `Element ${finding.element}`,
    `Page ${finding.url}`,
  ];

  if (finding.message) {
    parts.push(finding.message);
  }

  let line = parts.join(', ');

  if (cfg.iconMode === 'text') {
    line = `${iconPrefixForSeverity(finding.severity)}${line}`;
  }

  if (useColor) {
    line = colorizeSeverity(line, finding.severity, true);
  }

  return {
    lines: [line],
    json: finding,
  };
}

function severityToLabelKey(severity: string): 'error' | 'warning' | 'ok' | 'info' {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'error';
    case 'medium':
    case 'low':
      return 'warning';
    case 'info':
      return 'info';
    default:
      return 'info';
  }
}

// ============================================
// Progress Formatter
// ============================================

export function formatProgress(progress: ProgressInfo, config?: Partial<AccessibleCLIConfig>): FormattedOutput {
  const cfg = resolveConfig(config);

  const values = {
    current: progress.current,
    total: progress.total,
    url: progress.url,
    label: progress.label || '',
  };

  const line = interpolate(cfg.progressTemplate, values);
  return { lines: [cfg.iconMode === 'text' ? `[Step] ${line}` : line] };
}

// ============================================
// Summary Formatter
// ============================================

export function formatSummary(summary: SummaryInfo, config?: Partial<AccessibleCLIConfig>): FormattedOutput {
  const cfg = resolveConfig(config);
  const useColor = shouldUseColor(cfg) && !shouldForceTextOnly(cfg);

  const values = {
    total: summary.total,
    critical: summary.critical,
    high: summary.high,
    medium: summary.medium,
    low: summary.low,
    info: summary.info,
    reportPath: summary.reportPath || 'no report',
  };

  let line = interpolate(cfg.summaryTemplate, values);

  if (cfg.iconMode === 'text') {
    line = `${summary.critical + summary.high > 0 ? '[Fail]' : '[Pass]'} ${line}`;
  }

  if (useColor && summary.critical > 0) {
    line = colorizeSeverity(line, 'critical', true);
  } else if (useColor && summary.high > 0) {
    line = colorizeSeverity(line, 'high', true);
  }

  return { lines: [line] };
}

// ============================================
// Full Report Formatters
// ============================================

export function formatAllFindings(findings: Finding[], config?: Partial<AccessibleCLIConfig>): FormattedOutput {
  const lines: string[] = [];
  const jsonFindings: Finding[] = [];

  for (const finding of findings) {
    const formatted = formatFinding(finding, config);
    lines.push(...formatted.lines);
    jsonFindings.push(finding);
  }

  return { lines, json: jsonFindings };
}

export function generateJSONReport(
  findings: Finding[],
  summary: SummaryInfo,
  tool = 'bit-a11y',
  version = '0.1.0'
): JSONReport {
  return {
    generatedAt: new Date().toISOString(),
    tool,
    version,
    summary,
    findings,
  };
}

export function generateHTMLReport(
  findings: Finding[],
  summary: SummaryInfo,
  options: HTMLReportOptions = {}
): string {
  const { title = 'Accessibility Report', lang = 'en', includeStyles = true } = options;

  // Language-specific labels
  const labels: Record<string, {
    rule: string;
    page: string;
    nextStep: string;
    summary: string;
    total: string;
    critical: string;
    high: string;
    medium: string;
    low: string;
    info: string;
    report: string;
    generatedOn: string;
    details: string;
  }> = {
    en: {
      rule: 'Rule',
      page: 'Page',
      nextStep: 'Next Step',
      summary: 'Summary',
      total: 'Total',
      critical: 'Critical',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      info: 'Info',
      report: 'Report',
      generatedOn: 'Generated on',
      details: 'Details',
    },
    de: {
      rule: 'Regel',
      page: 'Seite',
      nextStep: 'Nächster Schritt',
      summary: 'Zusammenfassung',
      total: 'Gesamt',
      critical: 'Kritisch',
      high: 'Hoch',
      medium: 'Mittel',
      low: 'Niedrig',
      info: 'Info',
      report: 'Bericht',
      generatedOn: 'Erstellt am',
      details: 'Details',
    },
    fr: {
      rule: 'Règle',
      page: 'Page',
      nextStep: 'Étape suivante',
      summary: 'Résumé',
      total: 'Total',
      critical: 'Critique',
      high: 'Élevé',
      medium: 'Moyen',
      low: 'Faible',
      info: 'Info',
      report: 'Rapport',
      generatedOn: 'Généré le',
      details: 'Détails',
    },
    it: {
      rule: 'Regola',
      page: 'Pagina',
      nextStep: 'Passo successivo',
      summary: 'Riepilogo',
      total: 'Totale',
      critical: 'Critico',
      high: 'Alto',
      medium: 'Medio',
      low: 'Basso',
      info: 'Info',
      report: 'Rapporto',
      generatedOn: 'Generato il',
      details: 'Dettagli',
    },
  };

  const locLabels = labels[lang] || labels.en;
  const locale = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang) ? lang : 'en';

  const styles = includeStyles ? `
  <style>
    body { font-family: system-ui, sans-serif; max-width: 900px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; }
    h1, h2, h3 { color: #1a1a1a; }
    .summary { background: #f5f5f5; padding: 1rem; border-radius: 4px; margin: 1rem 0; }
    .finding { border: 1px solid #ddd; padding: 1rem; margin: 1rem 0; border-radius: 4px; }
    .finding.critical { border-left: 4px solid #c62828; }
    .finding.high { border-left: 4px solid #e65100; }
    .finding.medium { border-left: 4px solid #f9a825; }
    .finding.low { border-left: 4px solid #2e7d32; }
    .finding-header { font-weight: bold; margin-bottom: 0.5rem; }
    .meta { color: #666; font-size: 0.9em; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
    th, td { padding: 0.5rem; border: 1px solid #ddd; text-align: left; }
    th { background: #f5f5f5; }
    .label { font-weight: bold; }
  </style>
  ` : '';

  const findingsHtml = findings.map(finding => `
    <article class="finding ${escapeHtml(finding.severity)}">
      <div class="finding-header">
        <span class="label">${escapeHtml(finding.severity.toUpperCase())}: </span>
        ${locLabels.rule} ${escapeHtml(finding.rule)} (WCAG ${escapeHtml(finding.wcag)} ${escapeHtml(finding.level)})
      </div>
      <div class="meta">Element: <code>${escapeHtml(finding.element)}</code> | ${locLabels.page}: <code>${escapeHtml(finding.url)}</code></div>
      ${finding.message ? `<div>${escapeHtml(finding.message)}</div>` : ''}
      ${finding.nextStep ? `<div class="label">${locLabels.nextStep}:</div><div>${escapeHtml(finding.nextStep)}</div>` : ''}
    </article>
  `).join('\n');

  const reportPath = summary.reportPath ? String(summary.reportPath) : '';
  const reportPathHtml = !reportPath
    ? ''
    : isSafeHref(reportPath)
      ? `<p><strong>${locLabels.report}:</strong> <a href="${escapeHtml(reportPath)}">${escapeHtml(reportPath)}</a></p>`
      : `<p><strong>${locLabels.report}:</strong> ${escapeHtml(reportPath)}</p>`;

  const summaryHtml = `
    <section class="summary">
      <h2>${locLabels.summary}</h2>
      <table>
        <tr><th>${locLabels.total}</th><td>${escapeHtml(summary.total)}</td></tr>
        <tr><th>${locLabels.critical}</th><td>${escapeHtml(summary.critical)}</td></tr>
        <tr><th>${locLabels.high}</th><td>${escapeHtml(summary.high)}</td></tr>
        <tr><th>${locLabels.medium}</th><td>${escapeHtml(summary.medium)}</td></tr>
        <tr><th>${locLabels.low}</th><td>${escapeHtml(summary.low)}</td></tr>
        <tr><th>${locLabels.info}</th><td>${escapeHtml(summary.info)}</td></tr>
      </table>
      ${reportPathHtml}
    </section>
  `;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  ${styles}
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${locLabels.generatedOn}: ${escapeHtml(new Date().toLocaleDateString(locale))}</p>
  ${summaryHtml}
  <h2>${locLabels.details}</h2>
  ${findingsHtml}
</body>
</html>`;
}

// ============================================
// Validator
// ============================================

const SPINNER_PATTERNS = [
  /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/,  // Braille spinner
  /[⣾⣽⣻⢿⡿⣟⣯⣷]/,       // Block spinner
  /[|/-\\]/,                  // ASCII spinner
  /[⠁⠂⠄⠂]/,                // Dot spinner
];

const EMOJI_PATTERN = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

const TABLE_PATTERNS = [
  /^[┌┐└┘├┤┬┴┼│─]+$/,  // Box drawing
  /\|.*\|.*\|/,        // Pipe tables
  /\+[-+]+\+/,         // ASCII tables
];

const REDRAW_PATTERNS = [
  // eslint-disable-next-line no-control-regex -- intentional: matches ANSI escape sequences
  /\x1b\[[0-9;]*[HJK]/,  // Cursor movement (CUU, CUD, CUF, CUB, CHA, etc.)
  // eslint-disable-next-line no-control-regex -- intentional: matches ANSI escape sequences
  /\x1b\[2J/,             // Clear screen
  // eslint-disable-next-line no-control-regex -- intentional: matches ANSI escape sequences
  /\x1b\[K/,              // Clear line
];

export function validateOutput(text: string, _config?: Partial<AccessibleCLIConfig>): ValidationResult {
  const violations: ValidationViolation[] = [];
  const lines = text.split('\n');

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const lineNum = lineIndex + 1;

    // No spinners/animations
    for (const pattern of SPINNER_PATTERNS) {
      if (pattern.test(line)) {
        violations.push({
          rule: 'no-spinners',
          line: lineNum,
          message: 'Spinner/Animation detected. Use static text like "Working…" instead.',
          severity: 'error',
          suggestion: 'Replace with static progress line: "Check page 3 of 12: /contact"',
        });
      }
    }

    // No redraw sequences (in-place updates)
    for (const pattern of REDRAW_PATTERNS) {
      if (pattern.test(line)) {
        violations.push({
          rule: 'no-spinners',
          line: lineNum,
          message: 'Terminal redraw sequence detected. Screenreaders announce "blank" or wrong content.',
          severity: 'error',
          suggestion: 'Use additive output only (append lines, never redraw)',
        });
      }
    }

    // No framed tables / ASCII art
    for (const pattern of TABLE_PATTERNS) {
      if (pattern.test(line)) {
        violations.push({
          rule: 'no-tables-ascii',
          line: lineNum,
          message: 'Table/ASCII art detected. Screenreaders cannot navigate terminal tables.',
          severity: 'error',
          suggestion: 'Use flat lines: "Label: Value" format per finding',
        });
      }
    }

    // No emoji-only meaning (emoji present without text label)
    const emojiMatches = line.match(EMOJI_PATTERN);
    if (emojiMatches) {
      // Check if line starts with text label (English or German)
      const hasLabel = /^(ERROR|WARNING|OK|INFO|CRITICAL|HIGH|MEDIUM|LOW|FEHLER|WARNUNG|KRITISCH|HOCH|MITTEL|NIEDRIG):/i.test(line.trim());
      if (!hasLabel) {
        violations.push({
          rule: 'no-color-only-meaning',
          line: lineNum,
          message: `Emoji found without text label: ${emojiMatches.join(', ')}. Meaning conveyed only via emoji.`,
          severity: 'warning',
          suggestion: 'Prefix every line with text label: "ERROR:", "WARNING:", "OK:"',
        });
      }
    }

    // Color-only meaning (heuristic: colored text without label)
    // eslint-disable-next-line no-control-regex -- intentional: matches ANSI escape sequences
    if (/\x1b\[[0-9;]*m/.test(line)) {
      const hasLabel = /^(ERROR|WARNING|OK|INFO|CRITICAL|HIGH|MEDIUM|LOW|FEHLER|WARNUNG|KRITISCH|HOCH|MITTEL|NIEDRIG):/i.test(line.trim());
      if (!hasLabel && line.trim().length > 0) {
        violations.push({
          rule: 'no-color-only-meaning',
          line: lineNum,
          message: 'ANSI color codes found without text label prefix.',
          severity: 'warning',
          suggestion: 'Add text label prefix: "ERROR:", "WARNING:", "OK:"',
        });
      }
    }
  }

  // Progress reported (check if any progress-like lines exist for long operations)
  const hasProgress = lines.some(line => /Prüfe Seite \d+ von \d+/.test(line) || /Check page \d+ of \d+/.test(line) || /Processing \d+\/\d+/.test(line));
  const hasSummary = lines.some(line => /Ergebnis:|Result:|Summary:|Ergebnis:/.test(line));

  if (lines.length > 10 && !hasProgress) {
    violations.push({
      rule: 'progress-reported',
      line: lines.length,
      message: 'Long output without progress indicators. Users cannot tell if process is running.',
      severity: 'warning',
      suggestion: 'Add progress lines: "Check page 3 of 12: /contact"',
    });
  }

  // Important info at end (summary should be in last 3 lines)
  if (!hasSummary && lines.length > 5) {
    violations.push({
      rule: 'important-at-end',
      line: lines.length,
      message: 'No summary line at end. Most important info should be at cursor position.',
      severity: 'warning',
      suggestion: 'Add final line: "Result: 12 violations, 3 critical. Report: report.html"',
    });
  }

  // Long output export (heuristic: >50 lines should have JSON/HTML export mention)
  if (lines.length > 50 && !/(--json|--html|\.json|\.html)/.test(text)) {
    violations.push({
      rule: 'long-output-export',
      line: lines.length,
      message: 'Long output (>50 lines) without export option mention.',
      severity: 'info',
      suggestion: 'Provide --json and --html flags; mention in help: "Report: report.html"',
    });
  }

  // Plain error messages (check for jargon)
  const jargonPatterns = [/\bRegex\b/i, /\bSelector\b/i, /\bXPath\b/i, /\bAST\b/i, /\bDOM\b/i];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    if (/^(ERROR|FEHLER):/i.test(line.trim())) {
      for (const pattern of jargonPatterns) {
        if (pattern.test(line)) {
          violations.push({
            rule: 'plain-error-messages',
            line: lineIndex + 1,
            message: `Technical jargon in error message: ${pattern.source}.`,
            severity: 'warning',
            suggestion: 'Use plain language: "Selector not found" instead of "Regex selector match failed"',
          });
        }
      }
    }
  }

  // Color opt-out (checked via config/env, not output content)
  // Numbered menus (not validated here, UI concern)

  const errors = violations.filter(violation => violation.severity === 'error').length;
  const warnings = violations.filter(violation => violation.severity === 'warning').length;

  return {
    passed: errors === 0,
    violations,
    summary: { errors, warnings },
  };
}

// ============================================
// Auto-fix (safe transformations only)
// ============================================

export function autoFixOutput(text: string): string {
  let result = text;

  // Remove emoji (safe: they're decorative)
  result = result.replace(EMOJI_PATTERN, '');

  // Replace common spinner chars with static text
  result = result.replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏⣾⣽⣻⢿⡿⣟⣯⣷|\\/]/g, '');

  return result;
}