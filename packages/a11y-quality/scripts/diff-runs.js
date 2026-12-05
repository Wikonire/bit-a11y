"use strict";
/**
 * @bit-a11y/a11y-quality – diff-runs.ts
 * Compares two EARL reports and identifies regressions, fixes, flaky tests
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.diffReports = diffReports;
const fs_1 = require("fs");
const path_1 = require("path");
const url_1 = require("url");
const __dirname = dirname((0, url_1.fileURLToPath)(import.meta.url));
const PROJECT_ROOT = (0, path_1.join)(__dirname, '..', '..', '..');
const OUTPUT_DIR = (0, path_1.join)(PROJECT_ROOT, 'diff-reports');
function loadReport(filepath) {
    return JSON.parse((0, fs_1.readFileSync)(filepath, 'utf-8'));
}
function assertionKey(assertion) {
    // Unique key per test case: criterion + selector + tool
    const criterion = assertion.test.wcagCriterion || assertion.test.actRule || 'unknown';
    const selector = assertion.result.pointer || 'document';
    const tool = assertion.testedBy.name;
    return `${tool}|${criterion}|${selector}`;
}
function getOutcome(assertion) {
    return assertion.result.outcome;
}
function diffReports(report1, report2) {
    const map1 = new Map(report1.assertions.map(a => [assertionKey(a), a]));
    const map2 = new Map(report2.assertions.map(a => [assertionKey(a), a]));
    const allKeys = new Set([...map1.keys(), ...map2.keys()]);
    const newFailures = [];
    const fixedFailures = [];
    const newPasses = [];
    const regressions = [];
    const flaky = [];
    for (const key of allKeys) {
        const a1 = map1.get(key);
        const a2 = map2.get(key);
        if (!a1 && a2) {
            // New assertion in report2
            if (getOutcome(a2) === 'failed')
                newFailures.push(a2);
            else if (getOutcome(a2) === 'passed')
                newPasses.push(a2);
        }
        else if (a1 && !a2) {
            // Removed assertion
            if (getOutcome(a1) === 'failed')
                fixedFailures.push(a1);
            else if (getOutcome(a1) === 'passed')
                newFailures.push(a1); // passed -> gone = regression
        }
        else if (a1 && a2) {
            const o1 = getOutcome(a1);
            const o2 = getOutcome(a2);
            if (o1 !== o2) {
                // Outcome changed
                if (o1 === 'passed' && o2 === 'failed') {
                    regressions.push(a2);
                }
                else if (o1 === 'failed' && o2 === 'passed') {
                    fixedFailures.push(a2);
                }
                else if ((o1 === 'cantTell' || o1 === 'inapplicable') && (o2 === 'failed' || o2 === 'passed')) {
                    // Previously inconclusive, now definitive
                    if (o2 === 'failed')
                        newFailures.push(a2);
                    else
                        newPasses.push(a2);
                }
                else if ((o2 === 'cantTell' || o2 === 'inapplicable') && (o1 === 'failed' || o1 === 'passed')) {
                    // Now inconclusive
                    if (o1 === 'failed')
                        fixedFailures.push(a1);
                    else
                        newFailures.push(a1);
                }
                else {
                    // Other changes (e.g., passed <-> cantTell)
                    flaky.push(a2);
                }
            }
        }
    }
    const summary = {
        totalBefore: report1.assertions.length,
        totalAfter: report2.assertions.length,
        passedBefore: report1.assertions.filter(a => getOutcome(a) === 'passed').length,
        passedAfter: report2.assertions.filter(a => getOutcome(a) === 'passed').length,
        failedBefore: report1.assertions.filter(a => getOutcome(a) === 'failed').length,
        failedAfter: report2.assertions.filter(a => getOutcome(a) === 'failed').length
    };
    return {
        runId1: report1.assertions[0]?.assertionId?.split(':')[2] || 'unknown',
        runId2: report2.assertions[0]?.assertionId?.split(':')[2] || 'unknown',
        comparedAt: new Date().toISOString(),
        newFailures,
        fixedFailures,
        newPasses,
        regressions,
        flaky,
        summary
    };
}
function writeDiffOutput(diff, outputDir = (0, path_1.join)(__dirname, '..', '..', '..', 'diff-reports')) {
    (0, fs_1.mkdirSync)(outputDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filepath = (0, path_1.join)(outputDir, `diff-${timestamp}.json`);
    (0, fs_1.writeFileSync)(filepath, JSON.stringify(diff, null, 2), 'utf-8');
    return filepath;
}
// ============================================
// CLI
// ============================================
async function main() {
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h') || args.length < 2) {
        console.log(`
Usage:
  tsx scripts/diff-runs.ts <earl-file-1> <earl-file-2> [--output <dir>]

Arguments:
  earl-file-1    Baseline EARL report (older)
  earl-file-2    New EARL report (newer)

Options:
  --output <dir>  Output directory (default: diff-reports/)
  --help, -h      Show this help
`);
        return;
    }
    const [file1, file2] = args.filter(a => !a.startsWith('--'));
    let outputDir = (0, path_1.join)(__dirname, '..', '..', '..', 'diff-reports');
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--output') {
            outputDir = args[++i];
        }
    }
    if (!file1 || !file2) {
        console.error('❌ Two EARL files required');
        process.exit(1);
    }
    console.log(`🔍 Comparing EARL reports:`);
    console.log(`   Baseline: ${file1}`);
    console.log(`   New:      ${file2}`);
    const report1 = loadReport(file1);
    const report2 = loadReport(file2);
    const diff = diffReports(report1, report2);
    const filepath = writeDiffOutput(diff);
    console.log(`\n✅ Diff written to: ${filepath}`);
    console.log(`\n📊 Summary:`);
    console.log(`   Total assertions: ${diff.summary.totalBefore} → ${diff.summary.totalAfter}`);
    console.log(`   Passed: ${diff.summary.passedBefore} → ${diff.summary.passedAfter}`);
    console.log(`   Failed: ${diff.summary.failedBefore} → ${diff.summary.failedAfter}`);
    console.log(`\n🔴 New failures: ${diff.newFailures.length}`);
    console.log(`🟢 Fixed failures: ${diff.fixedFailures.length}`);
    console.log(`🟢 New passes: ${diff.newPasses.length}`);
    console.log(`🔴 Regressions: ${diff.regressions.length}`);
    console.log(`🟡 Flaky: ${diff.flaky.length}`);
    if (diff.regressions.length > 0) {
        console.log(`\n⚠️  REGRESSIONS DETECTED:`);
        for (const r of diff.regressions.slice(0, 5)) {
            const criterion = r.test.wcagCriterion || r.test.actRule;
            const selector = r.result.pointer || 'document';
            console.log(`   - ${criterion} @ ${selector}: passed → failed`);
        }
        if (diff.regressions.length > 5)
            console.log(`   ... and ${diff.regressions.length - 5} more`);
    }
}
function loadReport(filepath) {
    return JSON.parse((0, fs_1.readFileSync)(filepath, 'utf-8'));
}
main().catch(console.error);
//# sourceMappingURL=diff-runs.js.map