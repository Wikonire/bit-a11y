"use strict";
/**
 * @bit-a11y/a11y-quality – eval-act.ts
 * Evaluates toolkit against W3C ACT Rules test cases
 * Measures precision, recall, F1 per rule
 */
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const path_1 = require("path");
const url_1 = require("url");
const __dirname = dirname((0, url_1.fileURLToPath)(import.meta.url));
const PROJECT_ROOT = (0, path_1.join)(__dirname, '..', '..', '..');
const ACT_DIR = (0, path_1.join)(PROJECT_ROOT, 'evals', 'act-cases');
const OUTPUT_DIR = (0, path_1.join)(PROJECT_ROOT, 'eval-results');
function loadACTCases() {
    if (!(0, fs_1.existsSync)(ACT_DIR)) {
        console.warn(`ACT directory not found: ${ACT_DIR}`);
        return [];
    }
    const suites = [];
    const files = (0, fs_1.readdirSync)(ACT_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
        try {
            const content = (0, fs_1.readFileSync)((0, path_1.join)(ACT_DIR, file), 'utf-8');
            const data = JSON.parse(content);
            // W3C ACT format or our simplified format
            if (data.ruleId && data.testCases) {
                suites.push(data);
            }
        }
        catch (e) {
            console.warn(`Failed to parse ${file}:`, e);
        }
    }
    return suites;
}
async function runToolOnHTML(html, url = 'data:text/html,' + encodeURIComponent(html)) {
    // This would run axe-core/playwright on the HTML
    // For scaffold, return mock
    return [];
}
function evaluateRule(ruleSuite, toolResults) {
    const details = [];
    let truePositives = 0;
    let falsePositives = 0;
    let falseNegatives = 0;
    let trueNegatives = 0;
    for (const tc of ruleSuite.testCases) {
        const toolResult = toolResults.get(tc.testCaseId);
        const actual = toolResult?.[0]?.result?.outcome || 'cantTell';
        const expected = tc.expected;
        const correct = actual === expected ||
            (expected === 'inapplicable' && actual === 'cantTell') ||
            (expected === 'passed' && actual === 'passed') ||
            (expected === 'failed' && actual === 'failed');
        if (expected === 'passed' && actual === 'passed')
            truePositives++;
        else if (expected === 'failed' && actual === 'failed')
            trueNegatives++;
        else if (expected === 'passed' && actual === 'failed')
            falseNegatives++;
        else if (expected === 'failed' && actual === 'passed')
            falsePositives++;
        else if (expected === 'inapplicable' && actual === 'cantTell')
            trueNegatives++;
        else if (expected === 'inapplicable' && actual !== 'cantTell')
            falsePositives++;
        details.push({
            ruleId: tc.ruleId,
            expected,
            actual,
            correct
        });
    }
    const precision = truePositives / (truePositives + falsePositives) || 0;
    const recall = truePositives / (truePositives + falseNegatives) || 0;
    const f1 = precision + recall > 0 ? 2 * precision * recall / (precision + recall) : 0;
    return {
        scenarioId: ruleSuite.ruleId,
        model: 'toolkit',
        skill: 'writing-a11y-tests',
        timestamp: new Date().toISOString(),
        passed: falsePositives === 0 && falseNegatives === 0,
        metrics: { precision, recall, f1, falsePositives, falseNegatives },
        details
    };
}
async function runACTEvaluation() {
    const suites = loadACTCases();
    console.log(`Loaded ${suites.length} ACT rule suites`);
    const results = [];
    for (const suite of suites) {
        console.log(`Evaluating ${suite.ruleId} (${suite.testCases.length} test cases)...`);
        // In real implementation, run tool on each test case HTML
        // For now, create empty tool results
        const toolResults = new Map();
        const result = evaluateRule(suite, toolResults);
        results.push(result);
        console.log(`  Precision: ${(result.metrics.precision * 100).toFixed(1)}%`);
        console.log(`  Recall:    ${(result.metrics.recall * 100).toFixed(1)}%`);
        console.log(`  F1:        ${(result.metrics.f1 * 100).toFixed(1)}%`);
    }
    return results;
}
function writeResults(results, outputDir = OUTPUT_DIR) {
    (0, fs_1.mkdirSync)(outputDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filepath = (0, path_1.join)(outputDir, `act-eval-${timestamp}.json`);
    (0, fs_1.writeFileSync)(filepath, JSON.stringify(results, null, 2), 'utf-8');
    return filepath;
}
// ============================================
// CLI
// ============================================
async function main() {
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
        console.log(`
Usage:
  tsx scripts/eval-act.ts [options]

Options:
  --act-dir <dir>     ACT test cases directory (default: evals/act-cases/)
  --output-dir <dir>  Output directory (default: eval-results/)
  --help, -h          Show this help
`);
        return;
    }
    console.log('🧪 Running ACT Rules Evaluation...\n');
    const results = await runACTEvaluation();
    const filepath = writeResults(results);
    // Summary
    const totalRules = results.length;
    const passedRules = results.filter(r => r.passed).length;
    const avgPrecision = results.reduce((sum, r) => sum + r.metrics.precision, 0) / results.length;
    const avgRecall = results.reduce((sum, r) => sum + r.metrics.recall, 0) / results.length;
    const avgF1 = results.reduce((sum, r) => sum + r.metrics.f1, 0) / results.length;
    console.log(`\n📊 ACT Evaluation Summary:`);
    console.log(`   Rules evaluated: ${totalRules}`);
    console.log(`   Perfect rules: ${passedRules}/${totalRules}`);
    console.log(`   Avg Precision: ${(avgPrecision * 100).toFixed(1)}%`);
    console.log(`   Avg Recall:    ${(avgRecall * 100).toFixed(1)}%`);
    console.log(`   Avg F1:        ${(avgF1 * 100).toFixed(1)}%`);
    console.log(`\n✅ Results written to: ${filepath}`);
}
main().catch(console.error);
//# sourceMappingURL=eval-act.js.map