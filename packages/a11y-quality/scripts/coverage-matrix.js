"use strict";
/**
 * @bit-a11y/a11y-quality – coverage-matrix.ts
 * Generates WCAG coverage matrix from EARL reports
 * Shows per criterion: automatic / manual / screenreader / untested
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCoverageMatrix = generateCoverageMatrix;
exports.writeCoverageOutputs = writeCoverageOutputs;
const fs_1 = require("fs");
const path_1 = require("path");
const url_1 = require("url");
const wcag_criteria_js_1 = require("./wcag-criteria.js");
const __dirname = dirname((0, url_1.fileURLToPath)(import.meta.url));
const PROJECT_ROOT = (0, path_1.join)(__dirname, '..', '..', '..');
const EARL_DIR = (0, path_1.join)(PROJECT_ROOT, 'earl-reports');
const OUTPUT_DIR = (0, path_1.join)(PROJECT_ROOT, 'coverage-reports');
function loadWCAGCriteria() {
    return wcag_criteria_js_1.WCAG_CRITERIA;
}
function loadEARLReports(dir) {
    if (!(0, fs_1.existsSync)(dir))
        return [];
    const files = (0, fs_1.readdirSync)(dir).filter(f => f.endsWith('.json') && f.startsWith('earl-'));
    return files.map(f => JSON.parse((0, fs_1.readFileSync)((0, path_1.join)(dir, f), 'utf-8')));
}
function mapAssertionToCoverage(assertion) {
    const wcag = assertion.test.wcagCriterion;
    if (!wcag)
        return null;
    let type;
    switch (assertion.mode) {
        case 'automatic':
            type = 'automatic';
            break;
        case 'manual':
            type = 'manual';
            break;
        case 'screenreader':
        case 'semiAuto':
            type = 'screenreader';
            break;
        default: type = 'untested';
    }
    return { criterion: wcag, type };
}
function getHighestCoverageType(types) {
    // Priority: screenreader > automatic > manual > untested
    if (types.includes('screenreader'))
        return 'screenreader';
    if (types.includes('automatic'))
        return 'automatic';
    if (types.includes('manual'))
        return 'manual';
    return 'untested';
}
function generateCoverageMatrix(reports, criteria) {
    const criterionMap = new Map(criteria.map(c => [c.id, c]));
    // Aggregate coverage per criterion
    const coverageMap = new Map();
    for (const report of reports) {
        for (const assertion of report.assertions) {
            const mapped = mapAssertionToCoverage(assertion);
            if (!mapped)
                continue;
            const existing = coverageMap.get(mapped.criterion) || { types: new Set(), tools: new Set(), srCombos: new Set() };
            existing.types.add(mapped.type);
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
    const entries = [];
    for (const criterion of criteria) {
        const cov = coverageMap.get(criterion.id);
        const coverage = cov ? getHighestCoverageType(Array.from(cov.types)) : 'untested';
        entries.push({
            wcagCriterion: criterion.id,
            title: criterion.title,
            level: criterion.level,
            coverage,
            automaticTools: cov ? Array.from(cov.tools).filter(t => ['axe-core', 'playwright', 'guidepup'].some(k => t.includes(k))) : undefined,
            screenreaderCombos: cov && cov.srCombos.size > 0 ? Array.from(cov.srCombos).map(s => {
                const [name, version] = s.split('-');
                return { name: name, version, os: 'unknown', browser: 'chromium' };
            }) : undefined,
            notes: coverage === 'untested' ? 'Not covered in current test runs' : undefined
        });
    }
    // Count by coverage type
    const byCoverage = {
        automatic: 0,
        manual: 0,
        screenreader: 0,
        untested: 0
    };
    const byLevel = {
        A: { automatic: 0, manual: 0, screenreader: 0, untested: 0 },
        AA: { automatic: 0, manual: 0, screenreader: 0, untested: 0 },
        AAA: { automatic: 0, manual: 0, screenreader: 0, untested: 0 }
    };
    for (const entry of entries) {
        byCoverage[entry.coverage]++;
        byLevel[entry.level][entry.coverage]++;
    }
    return {
        generatedAt: new Date().toISOString(),
        totalCriteria: criteria.length,
        byCoverage,
        byLevel,
        entries
    };
}
function writeCoverageOutputs(matrix, outputDir = OUTPUT_DIR) {
    (0, fs_1.mkdirSync)(outputDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const files = [];
    // JSON
    const jsonPath = (0, path_1.join)(outputDir, `coverage-matrix-${timestamp}.json`);
    (0, fs_1.writeFileSync)(jsonPath, JSON.stringify(matrix, null, 2));
    files.push(jsonPath);
    // CSV
    const csvPath = (0, path_1.join)(outputDir, `coverage-matrix-${timestamp}.csv`);
    const csvHeader = 'WCAG Criterion,Title,Level,Coverage,Automatic Tools,Screenreader Combos,Notes\n';
    const csvRows = matrix.entries.map(e => `"${e.wcagCriterion}","${e.title}","${e.level}","${e.coverage}","${e.automaticTools?.join(';') || ''}","${e.screenreaderCombos?.map(c => `${c.name}-${c.version}`).join(';') || ''}","${e.notes || ''}"`).join('\n');
    (0, fs_1.writeFileSync)(csvPath, csvHeader + csvRows);
    files.push(csvPath);
    // Markdown
    const mdPath = (0, path_1.join)(outputDir, `coverage-matrix-${timestamp}.md`);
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
    md += `| Criterion | Title | Level | Coverage | Tools | SR Combos | Notes |\n|---|---|---|---|---|---|---|\n`;
    for (const entry of matrix.entries) {
        md += `| ${entry.wcagCriterion} | ${entry.title} | ${entry.level} | ${entry.coverage} | ${entry.automaticTools?.join(', ') || '-'} | ${entry.screenreaderCombos?.map(c => `${c.name} ${c.version}`).join(', ') || '-'} | ${entry.notes || '-'} |\n`;
    }
    (0, fs_1.writeFileSync)(mdPath, md);
    files.push(mdPath);
    return files;
}
// ============================================
// CLI
// ============================================
async function main() {
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
        console.log(`
Usage:
  tsx scripts/coverage-matrix.ts [options]

Options:
  --earl-dir <dir>    Directory with EARL reports (default: earl-reports/)
  --output-dir <dir>  Output directory (default: coverage-reports/)
  --help, -h          Show this help
`);
        return;
    }
    let earlDir = EARL_DIR;
    let outputDir = OUTPUT_DIR;
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--earl-dir')
            earlDir = args[++i];
        if (args[i] === '--output-dir')
            outputDir = args[++i];
    }
    console.log('📊 Generating coverage matrix...');
    const criteria = loadWCAGCriteria();
    console.log(`Loaded ${criteria.length} WCAG criteria`);
    const reports = loadEARLReports(earlDir);
    console.log(`Loaded ${reports.length} EARL reports`);
    const matrix = generateCoverageMatrix(reports, criteria);
    const files = writeCoverageOutputs(matrix, outputDir);
    console.log('\n✅ Coverage matrix generated:');
    files.forEach(f => console.log(`   ${f}`));
    console.log('\nSummary:');
    console.log(`  Total criteria: ${matrix.totalCriteria}`);
    for (const [type, count] of Object.entries(matrix.byCoverage)) {
        const pct = ((count / matrix.totalCriteria) * 100).toFixed(1);
        console.log(`  ${type}: ${count} (${pct}%)`);
    }
}
main().catch(console.error);
//# sourceMappingURL=coverage-matrix.js.map