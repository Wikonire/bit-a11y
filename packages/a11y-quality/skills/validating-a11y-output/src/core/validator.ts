/**
 * Core validation logic
 */

import { glob } from 'glob';
import { assertSafeGlobPattern, resolveSafePath, logWriteAccess } from '@bit-a11y/a11y-quality-shared';
import { readFile, writeFile } from 'fs/promises';
import type {
  ValidateInput,
  ValidateOutput,
  Violation,
  Rule,
} from '../types.js';
import { ALL_RULES } from '../rules/index.js';
import { DEFAULT_RULES } from '../types.js';
import { validateValidateInput, mergeRules, getEffectiveSeverity } from '../config.js';

// Shared validation engine for common rules
import { createValidationEngine } from '@bit-a11y/a11y-quality-shared/validation';

/**
 * Validate files against accessibility rules
 */
export async function validateOutput(input: ValidateInput): Promise<ValidateOutput> {
  const validatedInput = validateValidateInput(input);
  const rules = mergeRules(DEFAULT_RULES, validatedInput.rules);

  // Find all files to check
  const files = await findFiles(validatedInput.paths, validatedInput.ignorePatterns);

  const allViolations: Violation[] = [];
  let fixedCount = 0;

  // Use shared engine for shared rules (no-tables-ascii, long-output-export, no-color-only-meaning)
  const sharedEngine = createValidationEngine();
  const sharedRuleIds = ['no-tables-ascii', 'long-output-export', 'no-color-only-meaning'];

  for (const file of files) {
    const content = await readFile(file, 'utf-8');
    const lines = content.split('\n');

    // 1. Run shared rules via shared engine
    const sharedResult = await sharedEngine.validate({
      content,
      rules: rules.filter(r => sharedRuleIds.includes(r.id)),
    });
    
    // Convert shared violations to local format (filter out 'off' severity)
    for (const v of sharedResult.violations) {
      if (sharedRuleIds.includes(v.ruleId) && v.severity !== 'off') {
        allViolations.push({
          ruleId: v.ruleId,
          severity: v.severity as 'error' | 'warning' | 'info',
          file,
          line: v.line ?? 1,
          column: v.column ?? 1,
          message: v.message,
          suggestion: v.fixable ? v.replacement : undefined,
          context: v.snippet ?? '',
        });
      }
    }

    // 2. Run local rules (excluding shared ones)
    for (const rule of ALL_RULES) {
      if (sharedRuleIds.includes(rule.id)) continue; // Skip shared rules
      
      const severity = getEffectiveSeverity(rules, rule.id);
      if (severity === 'off') continue;

      const context = {
        filePath: file,
        content,
        lines,
        config: validatedInput,
      };

      const violations = rule.check(context);

      // Filter by severity
      const filtered = violations.filter(v => v.severity === severity);
      allViolations.push(...filtered);

      // Auto-fix if enabled and rule has fix
      if (validatedInput.fix && rule.fix && filtered.length > 0) {
        let newContent = content;
        for (const violation of filtered) {
          if (violation.suggestion) {
            newContent = applyFix(newContent, violation, rule.fix(context, violation));
          }
        }
        if (newContent !== content) {
          await writeFile(file, newContent, 'utf-8');
          logWriteAccess('validating-a11y-output:fix_violations', file);
          fixedCount++;
        }
      }
    }
  }

  const errors = allViolations.filter(v => v.severity === 'error').length;
  const warnings = allViolations.filter(v => v.severity === 'warning').length;

  return {
    summary: {
      filesChecked: files.length,
      errors,
      warnings,
      fixed: fixedCount,
    },
    violations: allViolations,
  };
}

/**
 * Apply a fix to content
 */
function applyFix(content: string, violation: Violation, replacement: string): string {
  const lines = content.split('\n');
  const lineIndex = violation.line - 1;
  if (lineIndex < 0 || lineIndex >= lines.length) return content;

  const line = lines[lineIndex]!;
  // Replace the specific violation context with the replacement
  // Use the column position for more precise replacement
  const colIndex = violation.column - 1;
  const contextLen = violation.context.trim().length;
  
  if (colIndex >= 0 && colIndex + contextLen <= line.length) {
    const before = line.slice(0, colIndex);
    const after = line.slice(colIndex + contextLen);
    lines[lineIndex] = before + replacement + after;
  } else {
    // Fallback: replace first occurrence of context in line
    const fixedLine = line.replace(violation.context.trim(), replacement);
    lines[lineIndex] = fixedLine;
  }
  return lines.join('\n');
}

/**
 * Find files matching patterns
 */
async function findFiles(paths: string[], ignorePatterns?: string[]): Promise<string[]> {
  const files: string[] = [];

  for (const ignorePattern of ignorePatterns ?? []) {
    await assertSafeGlobPattern(ignorePattern);
  }
  for (const pattern of paths) {
    await assertSafeGlobPattern(pattern);
    const matches = await glob(pattern, {
      ignore: ignorePatterns ?? [],
      nodir: true,
      absolute: true,
    });
    for (const match of matches) {
      files.push(await resolveSafePath(match));
    }
  }

  // Deduplicate
  return [...new Set(files)];
}

/**
 * Format output for console
 */
export function formatConsoleOutput(output: ValidateOutput): string {
  const { summary, violations } = output;

  let result = `\nAccessibility Output Validation\n`;
  result += `═══════════════════════════════\n\n`;
  result += `Files checked: ${summary.filesChecked}\n`;
  result += `Errors: ${summary.errors}\n`;
  result += `Warnings: ${summary.warnings}\n`;
  if (summary.fixed > 0) {
    result += `Auto-fixed: ${summary.fixed}\n`;
  }
  result += `\n`;

  if (violations.length === 0) {
    result += `No violations found. ✓\n`;
    return result;
  }

  // Group by file
  const byFile = new Map<string, Violation[]>();
  for (const v of violations) {
    const arr = byFile.get(v.file) ?? [];
    arr.push(v);
    byFile.set(v.file, arr);
  }

  for (const [file, fileViolations] of byFile) {
    result += `\n${file}\n`;
    result += `${'─'.repeat(file.length)}\n`;

    for (const v of fileViolations) {
      const prefix = v.severity === 'error' ? 'ERROR  ' : 'WARN   ';
      result += `  ${prefix} Line ${v.line}, Col ${v.column}: ${v.message}\n`;
      if (v.suggestion) {
        result += `         Suggestion: ${v.suggestion}\n`;
      }
      if (v.context) {
        result += `         Context: ${v.context}\n`;
      }
    }
  }

  return result;
}

/**
 * Format output as JSON
 */
export function formatJsonOutput(output: ValidateOutput): string {
  return JSON.stringify(output, null, 2);
}

/**
 * Format output as SARIF
 */
export function formatSarifOutput(output: ValidateOutput): string {
  const sarif = {
    version: '2.1.0',
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    runs: [{
      tool: {
        driver: {
          name: 'validating-a11y-output',
          version: '0.1.0',
          informationUri: 'https://github.com/bit-a11y/a11y-quality',
          rules: ALL_RULES.map(r => ({
            id: r.id,
            name: r.name,
            shortDescription: { text: r.description },
            defaultConfiguration: { level: r.defaultSeverity === 'error' ? 'error' : 'warning' },
          })),
        },
      },
      results: output.violations.map(v => ({
        ruleId: v.ruleId,
        level: v.severity,
        message: { text: v.message },
        locations: [{
          physicalLocation: {
            artifactLocation: { uri: v.file },
            region: {
              startLine: v.line,
              startColumn: v.column,
            },
          },
        }],
      })),
    }],
  };

  return JSON.stringify(sarif, null, 2);
}

/**
 * Validate CLI help text
 */
export async function validateCliHelp(command: string, _args: string[] = []): Promise<{
  command: string;
  state: 'not_run';
  implemented: false;
  reason: string;
}> {
  return {
    command,
    state: 'not_run',
    implemented: false,
    reason: 'CLI help validation is not implemented',
  };
}

/**
 * Get all available rules
 */
export function getRules(): Rule[] {
  return ALL_RULES;
}