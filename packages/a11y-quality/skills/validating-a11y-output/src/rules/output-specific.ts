/**
 * Output-Specific Validation Rules
 * Rules for CLI output, terminal formatting, and screenreader-accessible output
 * Based on accessible-cli-output skill patterns (Sampath et al., CHI 2021)
 */

import type { Rule, CheckContext, Violation } from '../types.js';
import { PATTERNS } from '../types.js';
import { SHARED_RULES } from '@bit-a11y/a11y-quality-shared/validation';
import { getLineNumber, createViolation } from './utils.js';

/**
 * Adapt a shared validation rule to the local Rule shape
 */
function fromSharedRule(id: string, name: string, category: Rule['category']): Rule {
  const sharedRule = SHARED_RULES.find(candidate => candidate.id === id);
  if (!sharedRule) throw new Error(`Shared rule not found: ${id}`);

  return {
    id: sharedRule.id,
    name,
    description: sharedRule.description,
    category,
    defaultSeverity: sharedRule.defaultSeverity,
    check: (context: CheckContext): Violation[] =>
      sharedRule.check(context.content, context.filePath).flatMap((violation) => {
        if (violation.severity === 'off') return [];
        const line = violation.line ?? 1;
        return [{
          ruleId: violation.ruleId,
          severity: violation.severity,
          file: violation.file ?? context.filePath,
          line,
          column: violation.column ?? 1,
          message: violation.message,
          suggestion: violation.replacement,
          context: violation.snippet ?? context.lines[line - 1]?.trim() ?? '',
        }];
      }),
  };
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
    const { content } = context;

    // Braille spinner characters - always flag these (exclusively used for spinners)
    const brailleSpinnerPattern = /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/g;
    let match;
    while ((match = brailleSpinnerPattern.exec(content)) !== null) {
      violations.push(createViolation(context, 'cli-no-progress-spinner', 'error', match.index, `Braille spinner character "${match[0]}" not announced by screen readers`, 'Replace with explicit text like "Processing…" or "Working…"'));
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

      violations.push(createViolation(context, 'cli-no-progress-spinner', 'error', match.index, `ASCII spinner character "${char}" not announced by screen readers`, 'Replace with explicit text like "Processing…" or "Working…"'));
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
 * Definition lives in @bit-a11y/a11y-quality-shared, see validation/rules/shared.ts
 */
export const noTablesAsciiRule: Rule = fromSharedRule('no-tables-ascii', 'No Tables / ASCII Art', 'output-specific');

/**
 * Rule: no-color-only-meaning
 * Definition lives in @bit-a11y/a11y-quality-shared, see validation/rules/shared.ts
 */
export const noColorOnlyMeaningRule: Rule = fromSharedRule('no-color-only-meaning', 'No Color-Only Meaning', 'output-specific');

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

    return violations;
  },
};

/**
 * Rule: important-at-end
 * Flags output without a summary line at the end
 */
export const importantAtEndRule: Rule = {
  id: 'important-at-end',
  name: 'Important Info at End',
  description: 'Most important information (summary) should be at the end where cursor rests, fastest for screen reader access.',
  category: 'output-specific',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { lines, filePath } = context;

    if (lines.length <= 5) return violations;

    const hasSummary = lines.some(line => PATTERNS.summaryPattern.test(line));
    if (!hasSummary) {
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
 * Definition lives in @bit-a11y/a11y-quality-shared, see validation/rules/shared.ts
 */
export const longOutputExportRule: Rule = fromSharedRule('long-output-export', 'Long Output Export', 'output-specific');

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