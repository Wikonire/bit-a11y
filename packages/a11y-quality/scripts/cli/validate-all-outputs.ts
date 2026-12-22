/**
 * @bit-a11y/a11y-quality – validate-all-outputs.ts
 * Runs all CLI scripts and validates their actual output against accessible-cli-output rules
 */

import { spawnSync } from 'child_process';
import { join, extname } from 'path';
import { readdirSync } from 'fs';

// Inline validateOutput from accessible-cli-output (to avoid package export issues)
interface ValidationViolation {
  rule: string;
  line: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
  suggestion?: string;
}

interface ValidationResult {
  passed: boolean;
  violations: ValidationViolation[];
  summary: { errors: number; warnings: number };
}

const SPINNER_PATTERNS = [
  /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/,
  /[⣾⣽⣻⢿⡿⣟⣯⣷]/,
  /[⠁⠂⠄⠂]/,
  // Match actual spinner animation sequences (repeating frames), not static dashes
  /[|/]\s*[-/|]\s*[-/|]\s*[-/|]/u, // At least 4 spinner frames in sequence
];

const EMOJI_PATTERN = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

const TABLE_PATTERNS = [
  /^[┌┐└┘├┤┬┴┼│─]+$/,  // Box-drawing only lines
  /\|[\s\-:]+\|[\s\-:]+\|/,  // Markdown table separator row (|---|---|)
  /\+[-+]+\+/,  // ASCII table borders
];

// ANSI escape sequences (ESC = \u001b)
const ESC = '\u001b';
const REDRAW_PATTERNS = [
  new RegExp(`${ESC}\\[[0-9;]*[HJK]`),
  new RegExp(`${ESC}\\[2J`),
  new RegExp(`${ESC}\\[K`),
];

function validateOutput(text: string): ValidationResult {
  const violations: ValidationViolation[] = [];
  const lines = text.split('\n');

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const lineNum = lineIndex + 1;

    // No spinners/animations
    for (const pattern of SPINNER_PATTERNS) {
      if (pattern.test(line)) {
        violations.push({
          rule: 'no-spinners',
          line: lineNum,
          message: 'Spinner/Animation detected. Use static text like "Working…" instead.',
          severity: 'error',
          suggestion: 'Replace with static progress line: "Check page 3 of 12: /contact"',
        });
      }
    }

    // No redraw sequences
    for (const pattern of REDRAW_PATTERNS) {
      if (pattern.test(line)) {
        violations.push({
          rule: 'no-spinners',
          line: lineNum,
          message: 'Terminal redraw sequence detected. Screenreaders announce "blank" or wrong content.',
          severity: 'error',
          suggestion: 'Use additive output only (append lines, never redraw)',
        });
      }
    }

    // No framed tables / ASCII art
    for (const pattern of TABLE_PATTERNS) {
      if (pattern.test(line)) {
        violations.push({
          rule: 'no-tables-ascii',
          line: lineNum,
          message: 'Table/ASCII art detected. Screenreaders cannot navigate terminal tables.',
          severity: 'error',
          suggestion: 'Use flat lines: "Label: Value" format per finding',
        });
      }
    }

    // No emoji-only meaning
    const emojiMatches = line.match(EMOJI_PATTERN);
    if (emojiMatches) {
      const hasLabel = /^(ERROR|WARNING|OK|INFO|CRITICAL|HIGH|MEDIUM|LOW|FEHLER|WARNUNG|KRITISCH|HOCH|MITTEL|NIEDRIG):/i.test(line.trim());
      if (!hasLabel) {
        violations.push({
          rule: 'no-color-only-meaning',
          line: lineNum,
          message: `Emoji found without text label: ${emojiMatches.join(', ')}. Meaning conveyed only via emoji.`,
          severity: 'warning',
          suggestion: 'Prefix every line with text label: "ERROR:", "WARNING:", "OK:"',
        });
      }
    }

    // Color-only meaning
    if (new RegExp(`${ESC}\\[[0-9;]*m`).test(line)) {
      const hasLabel = /^(ERROR|WARNING|OK|INFO|CRITICAL|HIGH|MEDIUM|LOW|FEHLER|WARNUNG|KRITISCH|HOCH|MITTEL|NIEDRIG):/i.test(line.trim());
      if (!hasLabel && line.trim().length > 0) {
        violations.push({
          rule: 'no-color-only-meaning',
          line: lineNum,
          message: 'ANSI color codes found without text label prefix.',
          severity: 'warning',
          suggestion: 'Add text label prefix: "ERROR:", "WARNING:", "OK:"',
        });
      }
    }
  }

  // Progress reported
  const hasProgress = lines.some(line =>
    /Prüfe Seite \d+ von \d+/.test(line) ||
    /Check page \d+ of \d+/.test(line) ||
    /Processing \d+\/\d+/.test(line)
  );
  const hasSummary = lines.some(line => /Ergebnis:|Result:|Summary:|Ergebnis:/.test(line));

  if (lines.length > 10 && !hasProgress) {
    violations.push({
      rule: 'progress-reported',
      line: lines.length,
      message: 'Long output without progress indicators. Users cannot tell if process is running.',
      severity: 'warning',
      suggestion: 'Add progress lines: "Check page 3 of 12: /contact"',
    });
  }

  // Important info at end
  if (!hasSummary && lines.length > 5) {
    violations.push({
      rule: 'important-at-end',
      line: lines.length,
      message: 'No summary line at end. Most important info should be at cursor position.',
      severity: 'warning',
      suggestion: 'Add final line: "Result: 12 violations, 3 critical. Report: report.html"',
    });
  }

  // Long output export
  if (lines.length > 50 && !/(--json|--html|\.json|\.html)/.test(text)) {
    violations.push({
      rule: 'long-output-export',
      line: lines.length,
      message: 'Long output (>50 lines) without export option mention.',
      severity: 'info',
      suggestion: 'Provide --json and --html flags; mention in help: "Report: report.html"',
    });
  }

  // Plain error messages
  const jargonPatterns = [/\bRegex\b/i, /\bSelector\b/i, /\bXPath\b/i, /\bAST\b/i, /\bDOM\b/i];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    if (/^(ERROR|FEHLER):/i.test(line.trim())) {
      for (const pattern of jargonPatterns) {
        if (pattern.test(line)) {
          violations.push({
            rule: 'plain-error-messages',
            line: lineIndex + 1,
            message: `Technical jargon in error message: ${pattern.source}.`,
            severity: 'warning',
            suggestion: 'Use plain language: "Selector not found" instead of "Regex selector match failed"',
          });
        }
      }
    }
  }

  const errors = violations.filter(violation => violation.severity === 'error').length;
  const warnings = violations.filter(violation => violation.severity === 'warning').length;

  return {
    passed: errors === 0,
    violations,
    summary: { errors, warnings },
  };
}

const PROJECT_ROOT = process.cwd();
const SCRIPTS_DIR = join(PROJECT_ROOT, 'scripts');

function findScriptFiles(dir: string, baseDir = dir): string[] {
  const files: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });

  const skipDirs = new Set(['test', 'eval', 'node_modules', 'dist', '.git', 'ci']);

  for (const entry of entries) {
    if (skipDirs.has(entry.name)) continue;

    const fullPath = join(dir, entry.name);
    const relPath = fullPath.slice(baseDir.length + 1);

    if (entry.isDirectory()) {
      files.push(...findScriptFiles(fullPath, baseDir));
    } else if (entry.isFile() && extname(entry.name) === '.ts') {
      if (!relPath.includes('.test.ts') &&
          !relPath.includes('.spec.ts') &&
          !relPath.includes('validate-all-outputs.ts') &&
          !relPath.includes('debug-') &&
          !relPath.includes('quick-') &&
          !relPath.includes('generate-') &&
          !relPath.includes('test-at-manual') &&
          !relPath.includes('automated-checks.ts') &&  // Library, not CLI
          !relPath.includes('record-earl.ts') &&       // Library, not CLI
          !relPath.includes('accessible-output.ts')) { // Library, not CLI
        files.push(relPath);
      }
    }
  }

  return files;
}

async function main() {
  console.log('Running CLI scripts and validating their output for accessibility...\n');

  const scriptFiles = findScriptFiles(SCRIPTS_DIR);
  console.log(`Found ${scriptFiles.length} CLI scripts to validate\n`);

  let totalErrors = 0;
  let totalWarnings = 0;
  let scriptsWithIssues = 0;
  let scriptsRun = 0;

  for (const scriptFile of scriptFiles) {
    const fullPath = join(SCRIPTS_DIR, scriptFile);

    // Run script with --help to get its output (safe, no side effects)
    const result = spawnSync('npx', ['tsx', fullPath, '--help'], {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000,
      maxBuffer: 1024 * 1024,
    });

    const output = (result.stdout || '') + (result.stderr || '');

    if (output.trim().length === 0) {
      console.log(`⊘ ${scriptFile}: No output (skipped)`);
      continue;
    }

    scriptsRun++;

    const validation = validateOutput(output);

    if (!validation.passed || validation.summary.warnings > 0) {
      scriptsWithIssues++;
      totalErrors += validation.summary.errors;
      totalWarnings += validation.summary.warnings;

      console.log(`\n⚠ ${scriptFile}:`);
      console.log(`   Errors: ${validation.summary.errors}, Warnings: ${validation.summary.warnings}`);

      for (const violation of validation.violations) {
        const prefix = violation.severity === 'error' ? '  ✗' : '  ⚠';
        console.log(`${prefix} [${violation.severity}] Line ${violation.line}: ${violation.message}`);
        if (violation.suggestion) console.log(`      Suggestion: ${violation.suggestion}`);
      }
    } else {
      console.log(`✓ ${scriptFile}: Passed`);
    }
  }

  console.log(`\n=== Validation Summary ===`);
  console.log(`Scripts run: ${scriptsRun}`);
  console.log(`Scripts with issues: ${scriptsWithIssues}`);
  console.log(`Total errors: ${totalErrors}`);
  console.log(`Total warnings: ${totalWarnings}`);

  if (totalErrors > 0) {
    console.log('\n✗ Some scripts have accessibility violations');
    process.exit(1);
  } else {
    console.log('\n✓ All scripts pass accessible output validation');
  }
}

main().catch(console.error);