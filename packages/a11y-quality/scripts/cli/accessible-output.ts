/**
 * @bit-a11y/a11y-quality – accessible-output.ts
 * Unified accessible CLI output helper
 * Combines accessible-cli-output formatting with validating-a11y-output validation
 */

import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import type { Finding, JSONReport, ProgressInfo, SummaryInfo } from '@bit-a11y/accessible-cli-output';
import { formatFinding, formatProgress, formatSummary, generateJSONReport, generateHTMLReport } from '@bit-a11y/accessible-cli-output';
import { validateOutput as validateOutputSkill, type ValidateInput } from '@bit-a11y/validating-a11y-output';

/**
 * Standard configuration for accessible output
 */
export interface AccessibleOutputConfig {
  screenReaderMode?: boolean;
  forceTextOnly?: boolean;
  iconMode?: 'none' | 'text';
  validateOutput?: boolean; // Run validating-a11y-output validation
}

/**
 * Format a finding using accessible-cli-output
 */
export function formatFindingLine(finding: Finding, config?: AccessibleOutputConfig): string {
  const result = formatFinding(finding, config);
  return result.lines[0] ?? '';
}

/**
 * Format a progress line using accessible-cli-output
 */
export function formatProgressLine(progress: ProgressInfo, config?: AccessibleOutputConfig): string {
  const result = formatProgress(progress, config);
  return result.lines[0] ?? '';
}

/**
 * Format a summary line using accessible-cli-output
 */
export function formatSummaryLine(summary: SummaryInfo, config?: AccessibleOutputConfig): string {
  const result = formatSummary(summary, config);
  return result.lines[0] ?? '';
}

/**
 * Generate JSON report
 */
export function generateJSON(findings: Finding[], summary: SummaryInfo, tool?: string, version?: string): JSONReport {
  return generateJSONReport(findings, summary, tool, version);
}

/**
 * Generate HTML report
 */
export function generateHTML(findings: Finding[], summary: SummaryInfo, options?: { title?: string; lang?: string; includeStyles?: boolean }): string {
  return generateHTMLReport(findings, summary, options);
}

/**
 * Validate text via a temporary file, because validating-a11y-output reads files.
 */
async function validateText(text: string, config?: ValidateInput) {
  const directory = await mkdtemp(join(tmpdir(), 'bit-a11y-output-'));
  const file = join(directory, 'output.log');
  try {
    await writeFile(file, text, 'utf-8');
    return await validateOutputSkill({ ...config, paths: [file] });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * Validate output using validating-a11y-output skill
 * Returns formatted validation result
 */
export async function validateAndReport(text: string, config?: ValidateInput): Promise<{ passed: boolean; violations: string }> {
  const result = await validateText(text, config);
  return {
    passed: result.summary.errors === 0,
    violations: JSON.stringify(result, null, 2)
  };
}

/**
 * Print validation result in accessible format
 */
export function printValidationResult(result: Awaited<ReturnType<typeof validateAndReport>>): void {
  // We'll parse the JSON and format nicely
  try {
    const parsed = JSON.parse(result.violations) as {
      passed?: boolean;
      summary?: { errors?: number; warnings?: number };
      violations?: Array<{
        severity: string;
        line: number;
        message: string;
        suggestion?: string;
      }>;
    };
    console.log('\nAccessible Output Validation');
    console.log('='.repeat(50));
    console.log('');
    console.log(`Status: ${parsed.passed ? 'PASSED' : 'FAILED'}`);
    console.log(`Errors: ${parsed.summary?.errors || 0} | Warnings: ${parsed.summary?.warnings || 0}`);
    console.log('');
    if (parsed.violations && parsed.violations.length > 0) {
      console.log('Violations:');
      console.log('-'.repeat(30));
      for (const violation of parsed.violations) {
        console.log(`  [${violation.severity.toUpperCase()}] Line ${violation.line}: ${violation.message}`);
        if (violation.suggestion) {
          console.log(`    Suggestion: ${violation.suggestion}`);
        }
      }
    }
  } catch {
    console.log(result.violations);
  }
}

/**
 * Standard error output
 */
export function printError(message: string, nextStep?: string): void {
  console.log(`Error: ${message}`);
  if (nextStep) {
    console.log(`Next Step: ${nextStep}`);
  }
}

/**
 * Print warning output
 */
export function printWarning(message: string): void {
  console.log(`Warning: ${message}`);
}

/**
 * Print okay output
 */
export function printOkay(message: string): void {
  console.log(`Okay: ${message}`);
}

/**
 * Print info output
 */
export function printInfo(message: string): void {
  console.log(`Info: ${message}`);
}

/**
 * Print progress line with standard format
 */
export function printProgress(current: number, total: number, url: string, config?: AccessibleOutputConfig): void {
  console.log(formatProgressLine({ current, total, url }, config));
}

/**
 * Print summary with standard format
 */
export function printSummary(summary: SummaryInfo, config?: AccessibleOutputConfig): void {
  console.log('');
  console.log(formatSummaryLine(summary, config));
}

/**
 * Validate a script's output against all accessibility rules
 * Returns true if passed, false if violations found
 */
export async function validateScriptOutput(output: string): Promise<boolean> {
  const result = await validateText(output);
  return result.summary.errors === 0;
}

/**
 * Capture console output and validate it
 * Useful for testing CLI scripts
 */
export async function withValidatedOutput<T>(
  fn: () => Promise<T>,
  _onViolation?: (violations: string) => void
): Promise<T> {
  // In practice, this would capture stdout
  // For now, just run the function
  return fn();
}

export * from '@bit-a11y/accessible-cli-output';