/**
 * @bit-a11y/a11y-quality-shared — Shared Validation Rules.
 * Rules used by both accessible-cli-output and validating-a11y-output.
 */

import type { Rule, Violation } from '../types.js';

/**
 * Rule: no-tables-ascii
 * ASCII tables are not accessible to screen readers.
 */
export const noTablesAsciiRule: Rule = {
  id: 'no-tables-ascii',
  description: 'ASCII tables are not recognized by screen readers; use flat lines instead',
  category: 'output-specific',
  defaultSeverity: 'error',
  check(content: string, filePath?: string): Violation[] {
    const violations: Violation[] = [];
    const lines = content.split('\n');
    
    // Detect ASCII table patterns: |---|---| or +---+---+
    const tablePatterns = [
      /^\|[\s\S]*\|$/,  // Lines starting and ending with |
      /^\+[-+]+\+$/,    // Separator lines like +---+---+
      /\|.*\|.*\|/,     // Multiple pipes in a line (table-like)
    ];
    
    let inTable = false;
    let tableStartLine = -1;
    
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex]!;
      const isTableLine = tablePatterns.some(regex => regex.test(line));
      
      if (isTableLine && !inTable) {
        inTable = true;
        tableStartLine = lineIndex;
      } else if (!isTableLine && inTable) {
        // Table ended
        if (lineIndex - tableStartLine >= 2) { // At least header + separator + row
          violations.push({
            ruleId: 'no-tables-ascii',
            severity: 'error',
            message: 'ASCII table detected. Screen readers cannot navigate tables. Use flat "Label: Value" format instead.',
            file: filePath,
            line: tableStartLine + 1,
            column: 1,
            snippet: lines.slice(tableStartLine, Math.min(tableStartLine + 3, lines.length)).join('\n'),
            fixable: false,
          });
        }
        inTable = false;
      }
    }
    
    // Check if table continues to end of file
    if (inTable && lines.length - tableStartLine >= 2) {
      violations.push({
        ruleId: 'no-tables-ascii',
        severity: 'error',
        message: 'ASCII table detected. Screen readers cannot navigate tables. Use flat "Label: Value" format instead.',
        file: filePath,
        line: tableStartLine + 1,
        column: 1,
        snippet: lines.slice(tableStartLine, Math.min(tableStartLine + 3, lines.length)).join('\n'),
        fixable: false,
      });
    }
    
    return violations;
  },
};

/**
 * Rule: long-output-export
 * Long output (>50 lines) should offer export options (JSON/HTML).
 */
export const longOutputExportRule: Rule = {
  id: 'long-output-export',
  description: 'Long output (>50 lines) should offer --json/--html export options for screen reader users who copy to editors',
  category: 'output-specific',
  defaultSeverity: 'info',
  check(content: string, filePath?: string): Violation[] {
    const violations: Violation[] = [];
    const lines = content.split('\n');
    
    if (lines.length > 50) {
      // Check if export options are mentioned
      const hasExportOption = content.includes('--json') || 
                              content.includes('--html') || 
                              content.includes('.json') ||
                              content.includes('.html') ||
                              content.includes('export') ||
                              content.includes('EARL') ||
                              content.includes('report');
      
      if (!hasExportOption) {
        violations.push({
          ruleId: 'long-output-export',
          severity: 'info',
          message: 'Long output (>50 lines) without export option mention. Add --json/--html flags or note about report file for screen reader users who copy output to editors.',
          file: filePath,
          line: 1,
          column: 1,
          snippet: `${lines.length} lines`,
          fixable: false,
        });
      }
    }
    
    return violations;
  },
};

/**
 * Rule: no-color-only-meaning
 * Information conveyed only through color is not accessible.
 */
export const noColorOnlyMeaningRule: Rule = {
  id: 'no-color-only-meaning',
  description: 'Meaning must not be conveyed through color alone; use text labels, icons with alt text, or patterns',
  category: 'text-content',
  defaultSeverity: 'error',
  check(content: string, filePath?: string): Violation[] {
    const violations: Violation[] = [];
    const lines = content.split('\n');
    
    // Patterns that suggest color-only meaning
    const colorOnlyPatterns = [
      /\b(red|green|yellow|blue)\s+(text|background|highlight|color)\b/gi,
      /\bcolor\s+(indicates?|shows?|means?|represents?)\b/gi,
      /\b(highlighted?|colored?)\s+(in|with)\s+(red|green|yellow|blue)\b/gi,
    ];
    
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex]!;
      for (const pattern of colorOnlyPatterns) {
        if (pattern.test(line)) {
          violations.push({
            ruleId: 'no-color-only-meaning',
            severity: 'error',
            message: 'Color used as sole indicator of meaning. Add text label, icon with alt text, or pattern.',
            file: filePath,
            line: lineIndex + 1,
            column: line.search(pattern) + 1,
            snippet: line.trim().substring(0, 100),
            fixable: false,
          });
          break; // One violation per line
        }
      }
    }
    
    return violations;
  },
};

export const SHARED_RULES = [
  noTablesAsciiRule,
  longOutputExportRule,
  noColorOnlyMeaningRule,
];