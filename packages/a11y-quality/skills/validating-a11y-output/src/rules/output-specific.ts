/**
 * Output-Specific Validation Rules
 * Rules for CLI output, terminal formatting, and screenreader-accessible output
 * Based on accessible-cli-output skill patterns (Sampath et al., CHI 2021)
 */

import type { Rule, CheckContext, Violation } from '../types.js';
import { PATTERNS } from '../types.js';

/** Helper: Get line number from character index */
function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

/**
 * Rule: cli-no-progress-spinner
 * Flags CLI spinner characters
 */
export const cliNoProgressSpinnerRule: Rule = {
  id: 'cli-no-progress-spinner',
  name: 'No CLI Progress Spinners',
  description: 'Spinner characters (⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏|/\\-) are not announced by screen readers. Use explicit status text.',
  category: 'output-specific',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    // Braille spinner characters - always flag these (exclusively used for spinners)
    const brailleSpinnerPattern = /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/g;
    let match;
    while ((match = brailleSpinnerPattern.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'cli-no-progress-spinner',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `Braille spinner character "${match[0]}" not announced by screen readers`,
        suggestion: 'Replace with explicit text like "Processing…" or "Working…"',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    // ASCII spinner characters (|, /, -, \) - only flag in spinner-like context
    const asciiSpinnerPattern = /[|\\/-]/g;
    while ((match = asciiSpinnerPattern.exec(content)) !== null) {
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const lineEnd = content.indexOf('\n', match.index);
      const line = content.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
      const trimmedLine = line.trim();
      const char = match[0];
      const charIndexInLine = match.index - lineStart;
      const beforeChar = line.slice(Math.max(0, charIndexInLine - 10), charIndexInLine);
      const afterChar = line.slice(charIndexInLine + 1, charIndexInLine + 10);
      const contextAround = beforeChar + char + afterChar;

      // Skip URLs (https://, http://, /path/to)
      if (contextAround.includes('://') || /^\/[\w-]/.test(contextAround.trimStart())) continue;
      // Skip WCAG criterion patterns (1.4.3, 2.1.1, etc.)
      if (/\d+\.\d+\.\d+/.test(contextAround)) continue;
      // Skip file paths with extensions
      if (/\.\w{2,4}(\/|$)/.test(contextAround)) continue;
      // Skip dates/times
      if (/\d{1,2}[:/-]\d{1,2}[:/-]\d{2,4}/.test(contextAround)) continue;

      // Skip markdown table separators (lines with only |, -, :, spaces)
      if (/^[\s|:-]+$/.test(trimmedLine)) continue;

      // Skip markdown horizontal rules
      if (/^[\s]*[-*_]{3,}[\s]*$/.test(trimmedLine)) continue;

      // Skip markdown list items (-, *, + at start of line)
      if (/^[\s]*[-*+]\s/.test(trimmedLine)) continue;

      // Skip markdown numbered lists
      if (/^[\s]*\d+\.\s/.test(trimmedLine)) continue;

      // Skip table header separator rows (|---|---|)
      if (/^\|[\s:-]+\|$/.test(trimmedLine)) continue;

      // Skip lines that are mostly table content
      if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|') && trimmedLine.split('|').length > 2) continue;

      // Only flag if character appears alone or in a spinner-like sequence
      // (surrounded by spaces, or multiple spinner chars together)
      const isSpinnerContext =
        (charIndexInLine === 0 || /\s/.test(beforeChar.slice(-1))) &&
        (charIndexInLine === line.length - 1 || /\s/.test(afterChar.charAt(0))) ||
        /[|\\/-]{2,}/.test(trimmedLine); // Multiple spinner chars together

      if (!isSpinnerContext) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'cli-no-progress-spinner',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `ASCII spinner character "${char}" not announced by screen readers`,
        suggestion: 'Replace with explicit text like "Processing…" or "Working…"',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: cli-explicit-status
 * Flags status messages that use only icons
 */
export const cliExplicitStatusRule: Rule = {
  id: 'cli-explicit-status',
  name: 'Explicit CLI Status Messages',
  description: 'Status messages must use explicit text, not just icons/emoji. Screen readers may skip icons.',
  category: 'output-specific',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.iconStatus.exec(content)) !== null) {
      // Check if there's explicit text after the icon
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const line = content.slice(lineStart, content.indexOf('\n', match.index));
      const afterIcon = line.slice(match.index - lineStart + match[0].length).trim();

      if (!afterIcon || afterIcon.length < 3) {
        const lineNum = getLineNumber(content, match.index);
        const column = match.index - lineStart;

        violations.push({
          ruleId: 'cli-explicit-status',
          severity: 'error',
          file: filePath,
          line: lineNum,
          column,
          message: `Status icon "${match[0]}" without explicit text label`,
          suggestion: 'Add explicit text: "Status: Done" instead of "✅"',
          context: lines[lineNum - 1]?.trim() ?? '',
        });
      }
    }

    return violations;
  },
};

/**
 * Rule: markdown-no-html
 * Flags raw HTML in markdown
 */
export const markdownNoHtmlRule: Rule = {
  id: 'markdown-no-html',
  name: 'No Raw HTML in Markdown',
  description: 'Raw HTML bypasses Markdown semantics and may not be accessible. Use Markdown syntax instead.',
  category: 'output-specific',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.htmlTags.exec(content)) !== null) {
      // Skip if it's in a code block
      const beforeContent = content.slice(0, match.index);
      const codeBlockCount = (beforeContent.match(/```/g) ?? []).length;
      if (codeBlockCount % 2 === 1) continue; // Inside code block

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'markdown-no-html',
        severity: 'warning',
        file: filePath,
        line: lineNum,
        column,
        message: `Raw HTML "${match[0]}" bypasses Markdown semantics`,
        suggestion: 'Use Markdown syntax instead',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: no-tables-ascii
 * Flags terminal tables and ASCII art that screen readers cannot navigate
 */
export const noTablesAsciiRule: Rule = {
  id: 'no-tables-ascii',
  name: 'No Tables / ASCII Art',
  description: 'Terminal tables and ASCII art are not recognized by screen readers. Use flat "Label: Wert" lines instead.',
  category: 'output-specific',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    // Check for lines with box drawing characters (flag once per line)
    const linesWithBoxDrawing = new Set<number>();
    let match;
    while ((match = PATTERNS.boxDrawing.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      linesWithBoxDrawing.add(lineNum);
    }

    for (const lineNum of linesWithBoxDrawing) {
      const line = lines[lineNum - 1] ?? '';
      const trimmed = line.trim();
      // Skip markdown table separators (|---|---|)
      if (/^\|[\s\-:]+\|$/.test(trimmed)) continue;
      // Skip markdown horizontal rules
      if (/^[\s]*[-*_]{3,}[\s]*$/.test(trimmed)) continue;

      violations.push({
        ruleId: 'no-tables-ascii',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column: 1,
        message: 'Line contains box drawing characters — not recognized by screen readers',
        suggestion: 'Use flat "Label: Wert" format instead of tables/ASCII art',
        context: trimmed,
      });
    }

    // Check for table patterns (pipe tables, ASCII tables)
    while ((match = PATTERNS.tableAscii.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      // Skip if already flagged for box drawing
      if (linesWithBoxDrawing.has(lineNum)) continue;

      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-tables-ascii',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: 'Table/ASCII art detected — screen readers cannot navigate terminal tables',
        suggestion: 'Use flat "Label: Wert" format per finding',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: no-color-only-meaning
 * Flags content that conveys meaning only through color/emoji without text labels
 */
export const noColorOnlyMeaningRule: Rule = {
  id: 'no-color-only-meaning',
  name: 'No Color-Only Meaning',
  description: 'Meaning must not be conveyed only through color or emoji. Every line must start with explicit text label.',
  category: 'output-specific',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    // Check for ANSI color codes without text label prefix
    let match;
    while ((match = PATTERNS.ansiColor.exec(content)) !== null) {
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const lineEnd = content.indexOf('\n', match.index);
      const line = content.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
      const trimmedLine = line.trim();

      if (trimmedLine && !PATTERNS.textLabel.test(trimmedLine)) {
        const lineNum = getLineNumber(content, match.index);
        const column = match.index - lineStart;

        violations.push({
          ruleId: 'no-color-only-meaning',
          severity: 'error',
          file: filePath,
          line: lineNum,
          column,
          message: 'ANSI color codes found without text label prefix (Error:, Warning:, Okay:)',
          suggestion: 'Add explicit text label prefix to every line',
          context: lines[lineNum - 1]?.trim() ?? '',
        });
      }
    }

    // Check for emoji without text label
    while ((match = PATTERNS.emoji.exec(content)) !== null) {
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const lineEnd = content.indexOf('\n', match.index);
      const line = content.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
      const trimmedLine = line.trim();

      if (trimmedLine && !PATTERNS.textLabel.test(trimmedLine)) {
        const lineNum = getLineNumber(content, match.index);
        const column = match.index - lineStart;

        violations.push({
          ruleId: 'no-color-only-meaning',
          severity: 'error',
          file: filePath,
          line: lineNum,
          column,
          message: `Emoji "${match[0]}" without text label — meaning conveyed only via emoji`,
          suggestion: 'Prefix line with text label: "Error:", "Warning:", "Okay:"',
          context: lines[lineNum - 1]?.trim() ?? '',
        });
      }
    }

    return violations;
  },
};

/**
 * Rule: progress-reported
 * Flags long output without progress indicators
 */
export const progressReportedRule: Rule = {
  id: 'progress-reported',
  name: 'Progress Always Reported',
  description: 'Long operations must report progress at each step. Silence causes uncertainty for screen reader users.',
  category: 'output-specific',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { lines, filePath } = context;

    // Only check if output is long (>10 lines)
    if (lines.length <= 10) return violations;

    const hasProgress = lines.some(line => PATTERNS.progressPattern.test(line));
    const hasSummary = lines.some(line => PATTERNS.summaryPattern.test(line));

    if (!hasProgress) {
      violations.push({
        ruleId: 'progress-reported',
        severity: 'warning',
        file: filePath,
        line: lines.length,
        column: 1,
        message: 'Long output (>10 lines) without progress indicators. Users cannot tell if process is running.',
        suggestion: 'Add progress lines: "Check page 3 of 12: /contact"',
        context: lines[lines.length - 1]?.trim() ?? '',
      });
    }

    if (!hasSummary && lines.length > 5) {
      violations.push({
        ruleId: 'important-at-end',
        severity: 'warning',
        file: filePath,
        line: lines.length,
        column: 1,
        message: 'No summary line at end. Most important info should be at cursor position.',
        suggestion: 'Add final line: "Result: 12 violations, 3 critical. Report: report.html"',
        context: lines[lines.length - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: long-output-export
 * Flags long output without export options
 */
export const longOutputExportRule: Rule = {
  id: 'long-output-export',
  name: 'Long Output Export',
  description: 'Output >50 lines should offer --json/--html export. Users copy long output to editors for review.',
  category: 'output-specific',
  defaultSeverity: 'info',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    if (lines.length <= 50) return violations;

    const hasExportMention = /(--json|--html|\.json|\.html)/.test(content);

    if (!hasExportMention) {
      violations.push({
        ruleId: 'long-output-export',
        severity: 'info',
        file: filePath,
        line: lines.length,
        column: 1,
        message: 'Long output (>50 lines) without export option mention.',
        suggestion: 'Provide --json and --html flags; mention in help: "Report: report.html"',
        context: lines[lines.length - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: plain-error-messages
 * Flags error messages with technical jargon
 */
export const plainErrorMessagesRule: Rule = {
  id: 'plain-error-messages',
  name: 'Plain Error Messages',
  description: 'Error messages must use plain language, no jargon (Regex, Selector, XPath). Include next step.',
  category: 'output-specific',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (/^(FEHLER|ERROR):/i.test(trimmed)) {
        // Check for jargon
        let match;
        while ((match = PATTERNS.jargonPatterns.exec(line)) !== null) {
          const column = match.index - content.lastIndexOf('\n', match.index);
          violations.push({
            ruleId: 'plain-error-messages',
            severity: 'warning',
            file: filePath,
            line: index + 1,
            column,
            message: `Technical jargon "${match[0]}" in error message — use plain language`,
            suggestion: 'Use plain language: "Selector not found" instead of "Regex selector match failed"',
            context: line,
          });
        }
      }
    });

    return violations;
  },
};

/**
 * Rule: numbered-menus
 * Flags arrow-key menus (redraw sequences) that confuse screen readers
 */
export const numberedMenusRule: Rule = {
  id: 'numbered-menus',
  name: 'Numbered Menus Only',
  description: 'Interactive menus must use numbered lists with digit input. Arrow-key menus redraw and confuse screen readers.',
  category: 'output-specific',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    // Check for redraw sequences (arrow-key menu indicators)
    let match;
    while ((match = PATTERNS.redrawSequence.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'numbered-menus',
        severity: 'warning',
        file: filePath,
        line: lineNum,
        column,
        message: 'Terminal redraw sequence detected — arrow-key menus confuse screen readers',
        suggestion: 'Use numbered list with digit input: "1) Option A\n2) Option B\nChoose (1-2):"',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};