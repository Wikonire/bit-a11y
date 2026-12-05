/**
 * Accessibility output validation rules
 */

import type { Rule, CheckContext, Violation } from '../types.js';
import { PATTERNS, REPLACEMENTS } from '../types.js';

/**
 * Rule: no-all-caps-words
 * Flags words in ALL CAPS (3+ chars) that screen readers spell out letter-by-letter
 */
export const noAllCapsWordsRule: Rule = {
  id: 'no-all-caps-words',
  name: 'No ALL CAPS Words',
  description: 'Screen readers often spell out ALL CAPS words letter-by-letter. Use title case instead.',
  category: 'text-content',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.allCapsWords.exec(content)) !== null) {
      // Skip common abbreviations that are OK
      const word = match[0];
      if (isCommonAbbreviation(word)) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-all-caps-words',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `ALL CAPS word "${word}" will be spelled out by screen readers`,
        suggestion: word.charAt(0) + word.slice(1).toLowerCase(),
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
  fix: (context: CheckContext, violation: Violation): string => {
    return violation.suggestion ?? violation.context;
  },
};

/**
 * Rule: no-unicode-symbols
 * Flags Unicode arrows, box-drawing, and other symbols screen readers skip
 */
export const noUnicodeSymbolsRule: Rule = {
  id: 'no-unicode-symbols',
  name: 'No Unicode Symbols',
  description: 'Unicode arrows (→←↑↓) and symbols are often skipped or misannounced by screen readers. Use text alternatives.',
  category: 'text-content',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.unicodeSymbols.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-unicode-symbols',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `Unicode symbol "${match[0]}" may not be announced by screen readers`,
        suggestion: getSymbolReplacement(match[0]),
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
  fix: (context: CheckContext, violation: Violation): string => {
    return violation.suggestion ?? '';
  },
};

/**
 * Rule: no-brackets-announced
 * Flags square brackets that screen readers announce as "left bracket / right bracket"
 */
export const noBracketsAnnouncedRule: Rule = {
  id: 'no-brackets-announced',
  name: 'No Announced Brackets',
  description: 'Square brackets [] are announced as "left bracket / right bracket" by screen readers. Use "Status: Done" format instead.',
  category: 'text-content',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.squareBrackets.exec(content)) !== null) {
      // Skip if it's a markdown link [text](url) or code `code`
      const before = content.slice(Math.max(0, match.index - 1), match.index);
      const after = content.slice(match.index + match[0].length, match.index + match[0].length + 1);
      if (before === ']' && after === '(') continue; // markdown link
      if (before === '`' || after === '`') continue; // inline code

      // Skip markdown checkboxes [x] [ ] at start of line
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const linePrefix = content.slice(lineStart, match.index).trim();
      if (linePrefix === '' && (match[0] === '[x]' || match[0] === '[X]' || match[0] === '[ ]')) continue;

      // Skip markdown footnotes [^1]
      if (match[0].startsWith('[^')) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-brackets-announced',
        severity: 'warning',
        file: filePath,
        line: lineNum,
        column,
        message: `Square brackets "${match[0]}" will be announced as "left bracket / right bracket"`,
        suggestion: 'Use "Status: Done" format instead of "[Done]"',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: no-emoji
 * Flags emoji characters
 */
export const noEmojiRule: Rule = {
  id: 'no-emoji',
  name: 'No Emoji',
  description: 'Emoji are inconsistently announced by screen readers. Use text labels instead.',
  category: 'text-content',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.emoji.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-emoji',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `Emoji "${match[0]}" may not be announced correctly by screen readers`,
        suggestion: getEmojiReplacement(match[0]),
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
  fix: (context: CheckContext, violation: Violation): string => {
    return violation.suggestion ?? '';
  },
};

/**
 * Rule: no-parentheses-announced
 * Flags parentheses in headings/labels
 */
export const noParenthesesAnnouncedRule: Rule = {
  id: 'no-parentheses-announced',
  name: 'No Announced Parentheses in Headings',
  description: 'Parentheses in headings are announced and can be confusing. Use dash or colon instead.',
  category: 'text-content',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.parentheses.exec(content)) !== null) {
      // Only flag in headings (lines starting with #)
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const line = content.slice(lineStart, content.indexOf('\n', match.index));
      if (!line.trimStart().startsWith('#')) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - lineStart;

      violations.push({
        ruleId: 'no-parentheses-announced',
        severity: 'warning',
        file: filePath,
        line: lineNum,
        column,
        message: `Parentheses "${match[0]}" in heading will be announced by screen readers`,
        suggestion: 'Use dash (—) or colon (:) instead',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: heading-hierarchy
 * Flags skipped heading levels
 */
export const headingHierarchyRule: Rule = {
  id: 'heading-hierarchy',
  name: 'Heading Hierarchy',
  description: 'Headings must not skip levels (e.g., h1 → h3). Screen reader users navigate by heading level.',
  category: 'structure',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let lastLevel = 0;
    let match;
    while ((match = PATTERNS.heading.exec(content)) !== null) {
      const level = match[1]?.length ?? 0;
      const lineNum = getLineNumber(content, match.index);

      if (lastLevel > 0 && level > lastLevel + 1) {
        violations.push({
          ruleId: 'heading-hierarchy',
          severity: 'error',
          file: filePath,
          line: lineNum,
          column: 1,
          message: `Heading level h${level} follows h${lastLevel} — skipping level(s)`,
          suggestion: `Use h${lastLevel + 1} instead`,
          context: lines[lineNum - 1]?.trim() ?? '',
        });
      }
      lastLevel = level;
    }

    return violations;
  },
};

/**
 * Rule: heading-descriptive
 * Flags non-descriptive headings
 */
export const headingDescriptiveRule: Rule = {
  id: 'heading-descriptive',
  name: 'Descriptive Headings',
  description: 'Headings should be descriptive. Generic headings like "Overview" or "Details" are not useful for navigation.',
  category: 'structure',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    const genericHeadings = ['overview', 'details', 'summary', 'introduction', 'conclusion', 'notes', 'info', 'more'];
    let match;
    while ((match = PATTERNS.heading.exec(content)) !== null) {
      const headingText = match[2]?.toLowerCase().trim() ?? '';
      const lineNum = getLineNumber(content, match.index);

      if (genericHeadings.includes(headingText)) {
        violations.push({
          ruleId: 'heading-descriptive',
          severity: 'warning',
          file: filePath,
          line: lineNum,
          column: 1,
          message: `Heading "${match[2]}" is generic — not useful for screen reader navigation`,
          suggestion: 'Use more specific heading text',
          context: lines[lineNum - 1]?.trim() ?? '',
        });
      }
    }

    return violations;
  },
};

/**
 * Rule: line-length-80
 * Flags lines longer than 80 characters
 */
export const lineLengthRule: Rule = {
  id: 'line-length-80',
  name: 'Line Length (80 chars)',
  description: 'Lines longer than 80 chars are hard to review with screen reader review cursor (NVDA numpad 7/8/9).',
  category: 'structure',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { lines, filePath } = context;

    lines.forEach((line, index) => {
      if (line.length > 80) {
        // Skip code blocks and URLs
        if (line.trimStart().startsWith('```') || line.includes('http://') || line.includes('https://')) return;

        violations.push({
          ruleId: 'line-length-80',
          severity: 'warning',
          file: filePath,
          line: index + 1,
          column: 81,
          message: `Line ${line.length} chars exceeds 80-char limit (hard for SR review cursor)`,
          suggestion: 'Break line at ~80 chars',
          context: line.slice(0, 80) + '…',
        });
      }
    });

    return violations;
  },
};

/**
 * Rule: explicit-labels
 * Flags icons/symbols without text labels
 */
export const explicitLabelsRule: Rule = {
  id: 'explicit-labels',
  name: 'Explicit Labels for Icons',
  description: 'Icons and symbols must have text label alternatives. Icon-only lines are not accessible.',
  category: 'structure',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      // Check for bullet/icon only lines
      if (PATTERNS.iconOnly.test(trimmed)) {
        violations.push({
          ruleId: 'explicit-labels',
          severity: 'error',
          file: filePath,
          line: index + 1,
          column: 1,
          message: 'Icon/bullet-only line has no text label',
          suggestion: 'Add text label after icon',
          context: line,
        });
      }
    });

    return violations;
  },
};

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
    const asciiSpinnerPattern = /[|\\\/\\-]/g;
    while ((match = asciiSpinnerPattern.exec(content)) !== null) {
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const lineEnd = content.indexOf('\n', match.index);
      const line = content.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
      const trimmedLine = line.trim();
      const char = match[0];
      const charIndexInLine = match.index - lineStart;

      // Skip if part of URL (contains :// or starts with /path)
      const beforeChar = line.slice(Math.max(0, charIndexInLine - 10), charIndexInLine);
      const afterChar = line.slice(charIndexInLine + 1, charIndexInLine + 10);
      const contextAround = beforeChar + char + afterChar;

      // Skip URLs (https://, http://, /path/to)
      if (contextAround.includes('://') || /^\/[\w\-]/.test(contextAround.trimStart())) continue;
      // Skip WCAG criterion patterns (1.4.3, 2.1.1, etc.)
      if (/\d+\.\d+\.\d+/.test(contextAround)) continue;
      // Skip file paths with extensions
      if (/\.\w{2,4}(\/|$)/.test(contextAround)) continue;
      // Skip dates/times
      if (/\d{1,2}[:\-\/]\d{1,2}[:\-\/]\d{2,4}/.test(contextAround)) continue;

      // Skip markdown table separators (lines with only |, -, :, spaces)
      if (/^[\s\|:\-]+$/.test(trimmedLine)) continue;

      // Skip markdown horizontal rules
      if (/^[\s]*[-*_]{3,}[\s]*$/.test(trimmedLine)) continue;

      // Skip markdown list items (-, *, + at start of line)
      if (/^[\s]*[-*+]\s/.test(trimmedLine)) continue;

      // Skip markdown numbered lists
      if (/^[\s]*\d+\.\s/.test(trimmedLine)) continue;

      // Skip table header separator rows (|---|---|)
      if (/^\|[\s\-:]+\|$/.test(trimmedLine)) continue;

      // Skip lines that are mostly table content
      if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|') && trimmedLine.split('|').length > 2) continue;

      // Only flag if character appears alone or in a spinner-like sequence
      // (surrounded by spaces, or multiple spinner chars together)
      const isSpinnerContext =
        (charIndexInLine === 0 || /\s/.test(beforeChar.slice(-1))) &&
        (charIndexInLine === line.length - 1 || /\s/.test(afterChar.charAt(0))) ||
        /[|\\\/\\-]{2,}/.test(trimmedLine); // Multiple spinner chars together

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
    const { content, lines, filePath } = context;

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
            suggestion: 'Use plain language: "Selektor nicht gefunden" instead of "Regex selector match failed"',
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
        suggestion: 'Use numbered list with digit input: "1) Option A\\n2) Option B\\nChoose (1-2):"',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/** All rules exported as array */
export const ALL_RULES: Rule[] = [
  noAllCapsWordsRule,
  noUnicodeSymbolsRule,
  noBracketsAnnouncedRule,
  noEmojiRule,
  noParenthesesAnnouncedRule,
  headingHierarchyRule,
  headingDescriptiveRule,
  lineLengthRule,
  explicitLabelsRule,
  cliNoProgressSpinnerRule,
  cliExplicitStatusRule,
  markdownNoHtmlRule,
  // New rules from accessible-cli-output (Sampath et al. CHI 2021)
  noTablesAsciiRule,
  noColorOnlyMeaningRule,
  progressReportedRule,
  longOutputExportRule,
  plainErrorMessagesRule,
  numberedMenusRule,
];

/** Helper: Get line number from character index */
function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

/** Helper: Check if word is common abbreviation */
function isCommonAbbreviation(word: string): boolean {
  const abbreviations = new Set([
    'API', 'URL', 'HTML', 'CSS', 'JS', 'TS', 'JSON', 'YAML', 'XML', 'HTTP', 'HTTPS',
    'WCAG', 'EARL', 'ACT', 'SRU', 'REST', 'SPARQL', 'CLI', 'GUI', 'IDE', 'CI', 'CD',
    'NVDA', 'JAWS', 'VO', 'ORCA', 'VSR', 'AT', 'CRPD', 'UN', 'GA', 'CH', 'EU', 'UK',
    'USA', 'ISO', 'IEC', 'W3C', 'WAI', 'ARIA', 'DOM', 'SSR', 'CSR', 'SSG', 'SPA',
    'PWA', 'SEO', 'A11Y', 'I18N', 'L10N', 'G11N', 'BIT', 'FOITT', 'FECOP',
    'MCP', 'EMBAG', 'APG', 'GOV', 'ELG', 'README', 'GLOSSARY', 'CHANGELOG', 'WORKBOOK',
    'CONTRIBUTING', 'LLM', 'VSR', 'SR', 'TTS', 'STT', 'UI', 'UX', 'OS', 'CPU', 'GPU',
    'RAM', 'SSD', 'HDD', 'IP', 'TCP', 'UDP', 'DNS', 'SSL', 'TLS', 'SSH', 'VPN', 'LAN',
    'WAN', 'NAT', 'DHCP', 'HTML', 'CSS', 'JS', 'TS', 'SQL', 'NoSQL', 'ORM', 'MVC',
    'MVP', 'CRUD', 'REST', 'GraphQL', 'gRPC', 'WebSocket', 'WebRTC', 'PWA', 'SPA',
    'SSR', 'CSR', 'SSG', 'ISR', 'JAMStack', 'CI', 'CD', 'CT', 'DevOps', 'SRE',
    'K8s', 'Docker', 'Helm', 'Terraform', 'Ansible', 'Prometheus', 'Grafana',
    'ALL', 'CAPS', 'SARIF', 'JSON', 'YAML', 'TOML', 'INI', 'ENV', 'PATH', 'HOME',
    'TMP', 'TMPDIR', 'USER', 'SHELL', 'TERM', 'LANG', 'LC_ALL', 'EDITOR', 'VISUAL',
    'PWD', 'OLDPWD', 'SHLVL', 'UID', 'GID', 'PS1', 'PS2', 'PS3', 'PS4',
    // English status labels (Title Case, not ALL CAPS)
    'Error', 'Warning', 'Okay', 'Info', 'Result', 'Critical', 'High', 'Medium', 'Low',
    'Ok',
  ]);
  return abbreviations.has(word);
}

/** Helper: Get text replacement for Unicode symbol */
function getSymbolReplacement(symbol: string): string {
  return REPLACEMENTS[symbol] ?? ' [symbol] ';
}

/** Helper: Get text replacement for emoji */
function getEmojiReplacement(emoji: string): string {
  return REPLACEMENTS[emoji] ?? ' [emoji] ';
}