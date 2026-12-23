/**
 * @bit-a11y/a11y-quality – coverage-matrix.ts
 * Generates WCAG coverage matrix from EARL reports
 * Shows per criterion: automatic / manual / screenreader / untested
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { CoverageMatrix, CoverageEntry, WCAGCriterion, TestCoverageType, EARLReport, EARLAssertion, ScreenreaderConfig } from '../../src/types.js';
import { WCAG_22_AA_BASELINE } from '../../src/wcag-criteria.js';
import { printOkay, printError } from './accessible-output.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const EARL_DIR = join(PROJECT_ROOT, 'earl-reports');
const OUTPUT_DIR = join(PROJECT_ROOT, 'coverage-reports');

function loadWCAGCriteria(): WCAGCriterion[] {
  return WCAG_22_AA_BASELINE;
}

function loadEARLReports(dir: string): EARLReport[] {
  if (!existsSync(dir)) return [];
  const files = readdirSync(dir).filter(file => file.endsWith('.json') && file.startsWith('earl-'));
  return files.map(file => JSON.parse(readFileSync(join(dir, file), 'utf-8')) as EARLReport);
}

function mapAssertionToCoverage(assertion: EARLAssertion): { criterion: string; type: TestCoverageType } | null {
  const wcag = assertion.test.wcagCriterion;
  if (!wcag) return null;

  let type: TestCoverageType;
  switch (assertion.mode) {
    case 'automatic': type = 'automatic'; break;
    case 'manual': type = 'manual'; break;
    case 'screenreader':
    case 'semiAuto': type = 'screenreader'; break;
    default: type = 'untested';
  }

  return { criterion: wcag, type };
}

export function generateCoverageMatrix(
  reports: EARLReport[],
  criteria: WCAGCriterion[]
): CoverageMatrix {
  // Aggregate coverage per criterion
  const coverageMap = new Map<string, { types: Set<TestCoverageType>; tools: Set<string>; srCombos: Set<string>; evidence: string[] }>();

  for (const report of reports) {
    for (const assertion of report.assertions) {
      const mapped = mapAssertionToCoverage(assertion);
      if (!mapped) continue;

      const existing = coverageMap.get(mapped.criterion) || { types: new Set(), tools: new Set(), srCombos: new Set(), evidence: [] as string[] };
      existing.types.add(mapped.type);
      existing.evidence.push(assertion.assertionId);

      // Track tools
      if (assertion.testedBy.type === 'Software') {
        existing.tools.add(assertion.testedBy.name);
      }

      // Track SR combos
      if (assertion.mode === 'screenreader' || assertion.mode === 'semiAuto') {
        const srInfo = `${assertion.testedBy.name}-${assertion.testedBy.version || 'latest'}`;
        existing.srCombos.add(srInfo);
      }

      coverageMap.set(mapped.criterion, existing);
    }
  }

  // Build entries
  const entries: CoverageEntry[] = [];
  for (const criterion of criteria) {
    const coverage = coverageMap.get(criterion.id);
    const testTypes: TestCoverageType[] = coverage ? Array.from(coverage.types).sort() : ['untested'];

    entries.push({
      wcagCriterion: criterion.id,
      title: criterion.title,
      level: criterion.level,
      testTypes,
      evidence: coverage && coverage.evidence.length > 0 ? coverage.evidence : undefined,
      automaticTools: coverage ? Array.from(coverage.tools).filter(tool => ['axe-core', 'playwright', 'guidepup'].some(toolName => tool.includes(toolName))) : undefined,
      screenreaderCombos: coverage && coverage.srCombos.size > 0 ? Array.from(coverage.srCombos).map(combo => {
        const [name, version] = combo.split('-');
        return { name: name as ScreenreaderConfig['name'], version: version ?? 'unknown', os: 'unknown', browser: 'chromium' };
      }) : undefined,
      notes: testTypes.includes('untested') ? 'Not covered in current test runs' : undefined
    });
  }

  // Count by coverage type
  const byCoverage: Record<TestCoverageType, number> = {
    automatic: 0,
    manual: 0,
    screenreader: 0,
    untested: 0
  };

  const byLevel: Record<string, Record<TestCoverageType, number>> = {
    // eslint-disable-next-line id-length
    A: { automatic: 0, manual: 0, screenreader: 0, untested: 0 },
    AA: { automatic: 0, manual: 0, screenreader: 0, untested: 0 },
    AAA: { automatic: 0, manual: 0, screenreader: 0, untested: 0 }
  };

  for (const entry of entries) {
    for (const type of entry.testTypes) {
      byCoverage[type]++;
      const levelCounts = byLevel[entry.level];
      if (levelCounts) levelCounts[type]++;
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    totalCriteria: criteria.length,
    byCoverage,
    byLevel,
    entries
  };
}

export function writeCoverageOutputs(matrix: CoverageMatrix, outputDir: string = OUTPUT_DIR): string[] {
  mkdirSync(outputDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const files: string[] = [];

  // JSON
  const jsonPath = join(outputDir, `coverage-matrix-${timestamp}.json`);
  writeFileSync(jsonPath, JSON.stringify(matrix, null, 2));
  files.push(jsonPath);

  // CSV
  const csvPath = join(outputDir, `coverage-matrix-${timestamp}.csv`);
  const csvHeader = 'WCAG Criterion,Title,Level,Test Types,Automatic Tools,Screenreader Combos,Notes\n';
  const csvRows = matrix.entries.map(coverageEntry =>
    `"${coverageEntry.wcagCriterion}","${coverageEntry.title}","${coverageEntry.level}","${coverageEntry.testTypes.join(';') || 'untested'}","${coverageEntry.automaticTools?.join(';') || ''}","${coverageEntry.screenreaderCombos?.map(screenreaderConfig => `${screenreaderConfig.name}-${screenreaderConfig.version}`).join(';') || ''}","${coverageEntry.notes || ''}"`
  ).join('\n');
  writeFileSync(csvPath, csvHeader + csvRows);
  files.push(csvPath);

  // Markdown
  const mdPath = join(outputDir, `coverage-matrix-${timestamp}.md`);
  let md = `# WCAG Coverage Matrix\n\nGenerated: ${matrix.generatedAt}\n\n`;
  md += `## Summary\n\n`;
  md += `| Coverage Type | Count |\n|---|---|\n`;
  for (const [type, count] of Object.entries(matrix.byCoverage)) {
    md += `| ${type} | ${count} |\n`;
  }
  md += `\n## By Level\n\n`;
  md += `| Level | Automatic | Manual | Screenreader | Untested |\n|---|---|---|---|---|\n`;
  for (const [level, counts] of Object.entries(matrix.byLevel)) {
    md += `| ${level} | ${counts.automatic} | ${counts.manual} | ${counts.screenreader} | ${counts.untested} |\n`;
  }
  md += `\n## Details\n\n`;
  md += `| Criterion | Title | Level | Test Types | Tools | SR Combos | Notes |\n|---|---|---|---|---|---|---|\n`;
  for (const entry of matrix.entries) {
    md += `| ${entry.wcagCriterion} | ${entry.title} | ${entry.level} | ${entry.testTypes.join(', ') || 'untested'} | ${entry.automaticTools?.join(', ') || '-'} | ${entry.screenreaderCombos?.map(screenreaderConfig => `${screenreaderConfig.name} ${screenreaderConfig.version}`).join(', ') || '-'} | ${entry.notes || '-'} |\n`;
  }
  writeFileSync(mdPath, md);
  files.push(mdPath);

  return files;
}

// ============================================
// CLI
// ============================================

function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/cli/coverage-matrix.ts [options]

Options:
  --earl-dir <dir>    Directory with EARL reports (default: earl-reports/)
  --output-dir <dir>  Output directory (default: coverage-reports/)
  --help, -h          Show this help
`);
    return;
  }

  let earlDir = EARL_DIR;
  let outputDir = OUTPUT_DIR;

  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    if (args[argIndex] === '--earl-dir') {
      const value = args[++argIndex];
      if (!value || value.startsWith('--')) {
        printError('--earl-dir requires a value');
        process.exit(1);
      }
      earlDir = value;
    }
    if (args[argIndex] === '--output-dir') {
      const value = args[++argIndex];
      if (!value || value.startsWith('--')) {
        printError('--output-dir requires a value');
        process.exit(1);
      }
      outputDir = value;
    }
  }

  console.log('Generating coverage matrix...');

  const criteria = loadWCAGCriteria();
  console.log(`Loaded: ${criteria.length} WCAG criteria`);

  const reports = loadEARLReports(earlDir);
  console.log(`Loaded: ${reports.length} EARL reports`);

  const matrix = generateCoverageMatrix(reports, criteria);
  const files = writeCoverageOutputs(matrix, outputDir);

  printOkay('Coverage matrix generated:');
  files.forEach(file => console.log(`   ${file}`));

  console.log('\nSummary:');
  console.log(`  Total criteria: ${matrix.totalCriteria}`);
  for (const [type, count] of Object.entries(matrix.byCoverage)) {
    const pct = ((count / matrix.totalCriteria) * 100).toFixed(1);
    console.log(`  ${type}: ${count} (${pct}%)`);
  }
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (error) {
    console.error(error);
  }
}