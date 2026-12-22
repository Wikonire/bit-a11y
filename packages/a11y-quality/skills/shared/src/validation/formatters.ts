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
  for (const violation of output.violations) {
    const key = violation.file ?? '(string)';
    if (!byFile.has(key)) byFile.set(key, []);
    byFile.get(key)!.push(violation);
  }
  
  for (const [file, violations] of byFile) {
    if (file !== '(string)') {
      lines.push(`\nFile: ${file}`);
    }
    
    for (const violation of violations) {
      const loc = violation.line ? `:${violation.line}` + (violation.column ? `:${violation.column}` : '') : '';
      const sevLabel = violation.severity.toUpperCase();
      lines.push(`  ${sevLabel}: [${violation.ruleId}] ${violation.message}${loc}`);
      if (violation.snippet) {
        lines.push(`    → ${violation.snippet.trim().substring(0, 80)}`);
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
        ruleId: violation.ruleId,
        level: violation.severity === 'error' ? 'error' : violation.severity === 'warning' ? 'warning' : 'note',
        message: { text: violation.message },
        locations: violation.file ? [{
          physicalLocation: {
            artifactLocation: { uri: violation.file },
            region: violation.line ? {
              startLine: violation.line,
              startColumn: violation.column ?? 1,
              endLine: violation.endOffset ? undefined : violation.line,
              endColumn: violation.endOffset ? undefined : (violation.column ?? 1) + (violation.snippet?.length ?? 0),
            } : undefined,
          },
        }] : [],
        fix: violation.fixable && violation.replacement ? {
          description: { text: `Replace with: ${violation.replacement}` },
          artifactChanges: violation.file ? [{
            artifactLocation: { uri: violation.file },
            replacements: [{
              deletedRegion: violation.line ? {
                startLine: violation.line,
                startColumn: violation.column ?? 1,
                endLine: violation.line,
                endColumn: (violation.column ?? 1) + (violation.snippet?.length ?? 0),
              } : undefined,
              insertedContent: { text: violation.replacement },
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
  for (const violation of output.violations) {
    const key = violation.file ?? '(stdin)';
    if (!byFile.has(key)) byFile.set(key, []);
    byFile.get(key)!.push(violation);
  }
  
  for (const [file, violations] of byFile) {
    if (file !== '(stdin)') {
      lines.push(`File: ${file}`);
    }
    
    for (const violation of violations) {
      const loc = violation.line ? ` line ${violation.line}` + (violation.column ? ` col ${violation.column}` : '') : '';
      const sevLabel = violation.severity === 'error' ? 'Error' : violation.severity === 'warning' ? 'Warning' : 'Info';
      lines.push(`${sevLabel}: Rule ${violation.ruleId}${loc} - ${violation.message}`);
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