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
      rules: rules.filter(ruleConfig => sharedRuleIds.includes(ruleConfig.id)),
    });
    
    // Convert shared violations to local format (filter out 'off' severity)
    for (const violation of sharedResult.violations) {
      if (sharedRuleIds.includes(violation.ruleId) && violation.severity !== 'off') {
        allViolations.push({
          ruleId: violation.ruleId,
          severity: violation.severity,
          file,
          line: violation.line ?? 1,
          column: violation.column ?? 1,
          message: violation.message,
          suggestion: violation.fixable ? violation.replacement : undefined,
          context: violation.snippet ?? '',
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

      // Apply configured severities instead of dropping violations with a different severity
      const filtered: Violation[] = [];
      for (const violation of violations) {
        const configured = rules.some(ruleConfig => ruleConfig.id === violation.ruleId)
          ? getEffectiveSeverity(rules, violation.ruleId)
          : severity;
        if (configured === 'off') continue;
        filtered.push({ ...violation, severity: configured });
      }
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

  const errors = allViolations.filter(violation => violation.severity === 'error').length;
  const warnings = allViolations.filter(violation => violation.severity === 'warning').length;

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
  for (const violation of violations) {
    const arr = byFile.get(violation.file) ?? [];
    arr.push(violation);
    byFile.set(violation.file, arr);
  }

  for (const [file, fileViolations] of byFile) {
    result += `\n${file}\n`;
    result += `${'─'.repeat(file.length)}\n`;

    for (const violation of fileViolations) {
      const prefix = violation.severity === 'error' ? 'ERROR  ' : 'WARN   ';
      result += `  ${prefix} Line ${violation.line}, Col ${violation.column}: ${violation.message}\n`;
      if (violation.suggestion) {
        result += `         Suggestion: ${violation.suggestion}\n`;
      }
      if (violation.context) {
        result += `         Context: ${violation.context}\n`;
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
          rules: ALL_RULES.map(rule => ({
            id: rule.id,
            name: rule.name,
            shortDescription: { text: rule.description },
            defaultConfiguration: { level: rule.defaultSeverity === 'error' ? 'error' : 'warning' },
          })),
        },
      },
      results: output.violations.map(violation => ({
        ruleId: violation.ruleId,
        level: violation.severity,
        message: { text: violation.message },
        locations: [{
          physicalLocation: {
            artifactLocation: { uri: violation.file },
            region: {
              startLine: violation.line,
              startColumn: violation.column,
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
export function validateCliHelp(command: string, _args: string[] = []): Promise<{
  command: string;
  state: 'not_run';
  implemented: false;
  reason: string;
}> {
  return Promise.resolve({
    command,
    state: 'not_run',
    implemented: false,
    reason: 'CLI help validation is not implemented',
  });
}

/**
 * Get all available rules
 */
export function getRules(): Rule[] {
  return ALL_RULES;
}