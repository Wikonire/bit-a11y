/**
 * Structure Validation Rules
 * Rules that check document structure for screenreader accessibility issues
 */

import type { Rule, CheckContext, Violation } from '../types.js';
import { PATTERNS } from '../types.js';

/** Helper: Get line number from character index */
function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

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
    const { lines, filePath } = context;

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