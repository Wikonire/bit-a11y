/**
 * @bit-a11y/a11y-quality-shared — Validation Formatters
 * Output formatters for validation results.
 */

import type { Violation, ValidateOutput, OutputFormat } from './types.js';

/**
 * Format violations as console output (human-readable)
 */
export function formatConsoleOutput(output: ValidateOutput): string {
  const lines: string[] = [];
  
  if (output.violations.length === 0) {
    lines.push('Okay: No accessibility violations found.');
    return lines.join('\n');
  }
  
  lines.push(`Error: Found ${output.errorCount} errors, ${output.warningCount} warnings, ${output.infoCount} info`);
  
  // Group by file
  const byFile = new Map<string, Violation[]>();
  for (const v of output.violations) {
    const key = v.file ?? '(string)';
    if (!byFile.has(key)) byFile.set(key, []);
    byFile.get(key)!.push(v);
  }
  
  for (const [file, violations] of byFile) {
    if (file !== '(string)') {
      lines.push(`\nFile: ${file}`);
    }
    
    for (const v of violations) {
      const loc = v.line ? `:${v.line}` + (v.column ? `:${v.column}` : '') : '';
      const sevLabel = v.severity.toUpperCase();
      lines.push(`  ${sevLabel}: [${v.ruleId}] ${v.message}${loc}`);
      if (v.snippet) {
        lines.push(`    → ${v.snippet.trim().substring(0, 80)}`);
      }
    }
  }
  
  if (output.fixedFiles && output.fixedFiles.length > 0) {
    lines.push(`\nOkay: Fixed ${output.fixedFiles.length} file(s).`);
  }
  
  return lines.join('\n');
}

/**
 * Format violations as JSON
 */
export function formatJsonOutput(output: ValidateOutput): string {
  return JSON.stringify(output, null, 2);
}

/**
 * Format violations as SARIF 2.1.0
 */
export function formatSarifOutput(output: ValidateOutput): string {
  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: '@bit-a11y/a11y-quality',
          version: '0.1.0',
          informationUri: 'https://github.com/bit-a11y/a11y-quality',
          rules: [...new Set(output.violations.map(violation => violation.ruleId))].map(id => ({ id })),
        },
      },
      results: output.violations.map(violation => ({
        ruleId: v.ruleId,
        level: v.severity === 'error' ? 'error' : v.severity === 'warning' ? 'warning' : 'note',
        message: { text: v.message },
        locations: v.file ? [{
          physicalLocation: {
            artifactLocation: { uri: v.file },
            region: v.line ? {
              startLine: v.line,
              startColumn: v.column ?? 1,
              endLine: v.endOffset ? undefined : v.line,
              endColumn: v.endOffset ? undefined : (v.column ?? 1) + (v.snippet?.length ?? 0),
            } : undefined,
          },
        }] : [],
        fix: v.fixable && v.replacement ? {
          description: { text: `Replace with: ${v.replacement}` },
          artifactChanges: v.file ? [{
            artifactLocation: { uri: v.file },
            replacements: [{
              deletedRegion: v.line ? {
                startLine: v.line,
                startColumn: v.column ?? 1,
                endLine: v.line,
                endColumn: (v.column ?? 1) + (v.snippet?.length ?? 0),
              } : undefined,
              insertedContent: { text: v.replacement },
            }],
          }] : [],
        } : undefined,
      })),
    }],
  };
  
  return JSON.stringify(sarif, null, 2);
}

/**
 * Format violations as flat CLI output (for accessible-cli-output)
 * Linear, flat text stream - no tables, no ASCII art
 */
export function formatFlatOutput(output: ValidateOutput): string {
  const lines: string[] = [];
  
  if (output.violations.length === 0) {
    lines.push('Okay: No accessibility violations found.');
    return lines.join('\n');
  }
  
  // Summary line (most important at end)
  lines.push(`Result: ${output.violationCount} violations, ${output.errorCount} errors, ${output.warningCount} warnings, ${output.infoCount} info.`);
  
  // Group by file
  const byFile = new Map<string, Violation[]>();
  for (const v of output.violations) {
    const key = v.file ?? '(stdin)';
    if (!byFile.has(key)) byFile.set(key, []);
    byFile.get(key)!.push(v);
  }
  
  for (const [file, violations] of byFile) {
    if (file !== '(stdin)') {
      lines.push(`File: ${file}`);
    }
    
    for (const v of violations) {
      const loc = v.line ? ` line ${v.line}` + (v.column ? ` col ${v.column}` : '') : '';
      const sevLabel = v.severity === 'error' ? 'Error' : v.severity === 'warning' ? 'Warning' : 'Info';
      lines.push(`${sevLabel}: Rule ${v.ruleId}${loc} - ${v.message}`);
    }
  }
  
  if (output.fixedFiles && output.fixedFiles.length > 0) {
    lines.push(`Okay: Fixed ${output.fixedFiles.length} file(s).`);
  }
  
  return lines.join('\n');
}

/**
 * Get formatter by format name
 */
export function getFormatter(format: OutputFormat): (output: ValidateOutput) => string {
  switch (format) {
    case 'console': return formatConsoleOutput;
    case 'json': return formatJsonOutput;
    case 'sarif': return formatSarifOutput;
    case 'flat': return formatFlatOutput;
    default: return formatConsoleOutput;
  }
}