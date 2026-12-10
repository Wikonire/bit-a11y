/**
 * Type definitions for validating-a11y-output skill
 */

export type Severity = 'error' | 'warning' | 'info' | 'off';
export type OutputFormat = 'console' | 'json' | 'sarif';

export interface RuleConfig {
  id: string;
  severity: Severity;
}

export interface ValidateInput {
  paths: string[];
  rules?: RuleConfig[];
  fix?: boolean;
  format?: OutputFormat;
  ignorePatterns?: string[];
}

export interface Violation {
  ruleId: string;
  severity: 'error' | 'warning' | 'info';
  file: string;
  line: number;
  column: number;
  message: string;
  suggestion?: string;
  context: string;
}

export interface ValidateOutput {
  summary: {
    filesChecked: number;
    errors: number;
    warnings: number;
    fixed: number;
  };
  violations: Violation[];
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  category: 'text-content' | 'structure' | 'output-specific';
  defaultSeverity: Severity;
  check: (context: CheckContext) => Violation[];
  fix?: (context: CheckContext, violation: Violation) => string;
}

export interface CheckContext {
  filePath: string;
  content: string;
  lines: string[];
  config: ValidateInput;
}

export interface CliValidationInput {
  command: string;
  args?: string[];
}

export interface CliValidationOutput {
  command: string;
  helpText: string;
  violations: Violation[];
}

/** Default rule configuration */
export const DEFAULT_RULES: RuleConfig[] = [
  { id: 'no-all-caps-words', severity: 'error' },
  { id: 'no-unicode-symbols', severity: 'error' },
  { id: 'no-brackets-announced', severity: 'warning' },
  { id: 'no-emoji', severity: 'error' },
  { id: 'no-parentheses-announced', severity: 'warning' },
  { id: 'heading-hierarchy', severity: 'error' },
  { id: 'heading-descriptive', severity: 'warning' },
  { id: 'line-length-80', severity: 'warning' },
  { id: 'explicit-labels', severity: 'error' },
  { id: 'cli-no-progress-spinner', severity: 'error' },
  { id: 'cli-explicit-status', severity: 'error' },
  { id: 'markdown-no-html', severity: 'warning' },
  // New rules from accessible-cli-output (Sampath et al. CHI 2021)
  { id: 'no-tables-ascii', severity: 'error' },
  { id: 'no-color-only-meaning', severity: 'error' },
  { id: 'progress-reported', severity: 'warning' },
  { id: 'important-at-end', severity: 'warning' },
  { id: 'long-output-export', severity: 'info' },
  { id: 'plain-error-messages', severity: 'warning' },
  { id: 'numbered-menus', severity: 'warning' },
];

/** Rule metadata for get_rules tool */
export const RULE_METADATA = [
  { id: 'no-all-caps-words', name: 'No ALL CAPS Words', description: 'Screen readers often spell out ALL CAPS words letter-by-letter. Use title case instead.', category: 'text-content', defaultSeverity: 'error' },
  { id: 'no-unicode-symbols', name: 'No Unicode Symbols', description: 'Unicode arrows (→←↑↓) and symbols are often skipped or misannounced by screen readers. Use text alternatives.', category: 'text-content', defaultSeverity: 'error' },
  { id: 'no-brackets-announced', name: 'No Announced Brackets', description: 'Square brackets [] are announced as "left bracket / right bracket" by screen readers. Use "Status: Done" format instead.', category: 'text-content', defaultSeverity: 'warning' },
  { id: 'no-emoji', name: 'No Emoji', description: 'Emoji are inconsistently announced by screen readers. Use text labels instead.', category: 'text-content', defaultSeverity: 'error' },
  { id: 'no-parentheses-announced', name: 'No Announced Parentheses in Headings', description: 'Parentheses in headings are announced and can be confusing. Use dash or colon instead.', category: 'text-content', defaultSeverity: 'warning' },
  { id: 'heading-hierarchy', name: 'Heading Hierarchy', description: 'Headings must not skip levels (e.g., h1 → h3). Screen reader users navigate by heading level.', category: 'structure', defaultSeverity: 'error' },
  { id: 'heading-descriptive', name: 'Descriptive Headings', description: 'Headings should be descriptive. Generic headings like "Overview" or "Details" are not useful for navigation.', category: 'structure', defaultSeverity: 'warning' },
  { id: 'line-length-80', name: 'Line Length (80 chars)', description: 'Lines longer than 80 chars are hard to review with screen reader review cursor (NVDA numpad 7/8/9).', category: 'structure', defaultSeverity: 'warning' },
  { id: 'explicit-labels', name: 'Explicit Labels for Icons', description: 'Icons and symbols must have text label alternatives. Icon-only lines are not accessible.', category: 'structure', defaultSeverity: 'error' },
  { id: 'cli-no-progress-spinner', name: 'No CLI Progress Spinners', description: 'Spinner characters (⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏|/\\-) are not announced by screen readers. Use explicit status text.', category: 'output-specific', defaultSeverity: 'error' },
  { id: 'cli-explicit-status', name: 'Explicit CLI Status Messages', description: 'Status messages must use explicit text, not just icons/emoji. Screen readers may skip icons.', category: 'output-specific', defaultSeverity: 'error' },
  { id: 'markdown-no-html', name: 'No Raw HTML in Markdown', description: 'Raw HTML bypasses Markdown semantics and may not be accessible. Use Markdown syntax instead.', category: 'output-specific', defaultSeverity: 'warning' },
  // New rules from accessible-cli-output (Sampath et al. CHI 2021)
  { id: 'no-tables-ascii', name: 'No Tables / ASCII Art', description: 'Terminal tables and ASCII art are not recognized by screen readers. Use flat "Label: Wert" lines instead.', category: 'output-specific', defaultSeverity: 'error' },
  { id: 'no-color-only-meaning', name: 'No Color-Only Meaning', description: 'Meaning must not be conveyed only through color or emoji. Every line must start with explicit text label (Error:, Warning:, Okay:).', category: 'output-specific', defaultSeverity: 'error' },
  { id: 'progress-reported', name: 'Progress Always Reported', description: 'Long operations must report progress at each step. Silence causes uncertainty for screen reader users.', category: 'output-specific', defaultSeverity: 'warning' },
  { id: 'important-at-end', name: 'Important Info at End', description: 'Most important information (summary) should be at the end where cursor rests — fastest for screen reader access.', category: 'output-specific', defaultSeverity: 'warning' },
  { id: 'long-output-export', name: 'Long Output Export', description: 'Output >50 lines should offer --json/--html export. Users copy long output to editors for review.', category: 'output-specific', defaultSeverity: 'info' },
  { id: 'plain-error-messages', name: 'Plain Error Messages', description: 'Error messages must use plain language, no jargon (Regex, Selector, XPath). Include next step.', category: 'output-specific', defaultSeverity: 'warning' },
  { id: 'numbered-menus', name: 'Numbered Menus Only', description: 'Interactive menus must use numbered lists with digit input. Arrow-key menus redraw and confuse screen readers.', category: 'output-specific', defaultSeverity: 'warning' },
];

/** Regex patterns for detection */
export const PATTERNS = {
  // ALL CAPS words (3+ chars, word boundaries)
  allCapsWords: /\b[A-Z]{3,}\b/g,

  // Unicode arrows and common symbols
  unicodeSymbols: /[→←↑↓⇒⇐⇑⇓↔↕⟶⟵⟷⟸⟹➔➙➘➚➛➜➝➞➟➠➡➢➣➤➥➦➧➨➩➪➫➬➭➮➯➱➲➳➴➵➶➷➸➹➺➻➼➽➾]/g,

  // Emoji (basic range)
  emoji: /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,

  // Square brackets that would be announced
  squareBrackets: /\[[^\]]*\]/g,

  // Parentheses in headings/labels
  parentheses: /\([^)]*\)/g,

  // Heading markdown
  heading: /^(#{1,6})\s+(.+)$/gm,

  // Line length > 80
  longLine: /^.{81,}$/m,

  // Icons without text labels (common patterns)
  iconOnly: /^[\s]*[•▪▫◦‣⁃]\s*$/m,

  // CLI spinners
  spinner: /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏|/\\-]/g,

  // Status with icons only (emoji are surrogate pairs - match with \u{...} notation)
  iconStatus: /^[\u2705\u274C\u26A0\u2139\u23F0\u23F3\u1F41B\u267B\u1F4DD\u267F]/gu,

  // HTML in markdown
  htmlTags: /<[^>]+>/g,

  // New patterns from accessible-cli-output (Sampath et al. CHI 2021)
  // Table/ASCII art patterns
  tableAscii: /^[┌┐└┘├┤┬┴┼│─]+$|^\+[-+]+\+$|^\|.*\|.*\|/gm,

  // Box drawing characters
  boxDrawing: /[┌┐└┘├┤┬┴┼│─━┃┄┅┆┇┈┉┊┋┎┏┐┑┒┓└┕┖┗┘┙┚┛├┝┞┟┠┡┢┣┤┥┦┧┨┩┪┫┬┭┮┯┰┱┲┳┴┵┶┷┸┹┺┻┼┽┾┿]/g,

  // ANSI color codes
  // eslint-disable-next-line no-control-regex
  ansiColor: /\u001b\[[0-9;]*m/g,

  // Text labels that should prefix lines
  textLabel: /^(ERROR|WARNING|OKAY|INFO|CRITICAL|HIGH|MEDIUM|LOW):/i,

  // Progress patterns
  progressPattern: /Check page \d+ of \d+|Processing \d+\/\d+|Step \d+ of \d+/i,

  // Summary patterns
  summaryPattern: /Result:|Summary:|Total:/i,

  // Jargon patterns in error messages
  jargonPatterns: /\b(Regex|Selector|XPath|AST|DOM|CSS|HTML|JSON|YAML|Config|Parameter|Argument|Callback|Promise|Async|Await)\b/gi,

  // Numbered menu pattern
  numberedMenu: /^\s*\d+[.)]\s+/m,

  // Arrow key menu indicators (redraw sequences)
  // eslint-disable-next-line no-control-regex
  redrawSequence: /\u001b\[[0-9;]*[HJK]|\u001b\[2J|\u001b\[K/g,
};

/** Replacements for auto-fix */
export const REPLACEMENTS: Record<string, string> = {
  '→': ' to ',
  '←': ' from ',
  '↑': ' up ',
  '↓': ' down ',
  '⇒': ' implies ',
  '⇐': ' implied by ',
  '✅': '[Done] ',
  '❌': '[Failed] ',
  '⚠️': '[Warning] ',
  'ℹ️': '[Info] ',
  '🔄': '[In Progress] ',
  '⏳': '[Pending] ',
  '🐛': '[Bug] ',
  '♻️': '[Refactor] ',
  '📝': '[Docs] ',
  '♿': '[A11y] ',
};