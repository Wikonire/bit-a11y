/**
 * Shared helpers for validation rules
 */

import type { CheckContext, Violation } from '../types.js';

export function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

export function isInsideCodeBlock(content: string, index: number): boolean {
  const fencesBefore = content.slice(0, index).match(/```/g) ?? [];
  return fencesBefore.length % 2 === 1;
}

export function createViolation(
  context: CheckContext,
  ruleId: string,
  severity: Violation['severity'],
  index: number,
  message: string,
  suggestion?: string,
  columnOverride?: number
): Violation {
  const { content, lines, filePath } = context;
  const line = getLineNumber(content, index);
  const column = columnOverride ?? index - content.lastIndexOf('\n', index);
  return {
    ruleId,
    severity,
    file: filePath,
    line,
    column,
    message,
    suggestion,
    context: lines[line - 1]?.trim() ?? '',
  };
}

export function collectPatternViolations(
  context: CheckContext,
  pattern: RegExp,
  ruleId: string,
  severity: Violation['severity'],
  describe: (match: RegExpExecArray) => { message: string; suggestion?: string } | null
): Violation[] {
  const violations: Violation[] = [];
  let match;
  while ((match = pattern.exec(context.content)) !== null) {
    const description = describe(match);
    if (description) {
      violations.push(createViolation(context, ruleId, severity, match.index, description.message, description.suggestion));
    }
  }
  return violations;
}
