#!/usr/bin/env tsx
/**
 * Template Validator — Ensures no emoji/Unicode symbols in generated templates
 * Rule: Default = screenreader-accessible. No emoji/Unicode in templates.
 * Exception: --icon-friendly opt-in only at runtime in accessible-cli-output.
 */

import { readFileSync, readdirSync } from 'fs';
import { join, extname, relative } from 'path';

const TEMPLATE_DIR = join(__dirname, '../templates');

// Emoji/Unicode ranges to flag (excluding common ASCII)
// Matches: Emoticons, Dingbats, Transport/Map, Supplemental Symbols, Symbols for Legacy Computing
const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/u;

function checkFile(filePath: string): { line: number; column: number; char: string; context: string }[] {
  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const violations: { line: number; column: number; char: string; context: string }[] = [];

  lines.forEach((line, lineIndex) => {
    let match;
    while ((match = EMOJI_REGEX.exec(line)) !== null) {
      const char = match[0];
      const column = match.index;
      violations.push({
        line: lineIndex + 1,
        column: column + 1,
        char,
        context: line.trim().substring(Math.max(0, column - 20), column + 20)
      });
    }
  });

  return violations;
}

function walkTemplates(dir: string): string[] {
  const files: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkTemplates(fullPath));
    } else if (extname(entry.name) === '.template') {
      files.push(fullPath);
    }
  }

  return files;
}

function main() {
  console.log('Validating templates for emoji/Unicode symbols...');
  console.log('Rule: Default = screenreader-accessible. No emoji in generated files.');
  console.log('Exception: --icon-friendly opt-in only at runtime (accessible-cli-output).');
  console.log('');

  const templateFiles = walkTemplates(TEMPLATE_DIR);
  let totalViolations = 0;
  const results = new Map<string, ReturnType<typeof checkFile>>();

  for (const file of templateFiles) {
    const violations = checkFile(file);
    if (violations.length > 0) {
      results.set(relative(TEMPLATE_DIR, file), violations);
      totalViolations += violations.length;
    }
  }

  if (totalViolations > 0) {
    console.error(`FAIL: ${totalViolations} emoji/Unicode violation(s) in ${results.size} file(s):`);
    console.error('');

    for (const [file, violations] of results) {
      console.error(`  ${file}:`);
      for (const v of violations) {
        console.error(`    Line ${v.line}, Col ${v.column}: '${v.char}' (U+${v.char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')})`);
        console.error(`      Context: ...${v.context}...`);
      }
      console.error('');
    }

    console.error('Fix: Replace with Title Case text labels (Pass:, Fail:, Warning:, Ok:, Info:, Step:)');
    process.exit(1);
  } else {
    console.log(`PASS: All ${templateFiles.length} template files are clean (no emoji/Unicode).`);
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Validator error:', err);
  process.exit(1);
});