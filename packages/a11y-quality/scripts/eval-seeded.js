"use strict";
/**
 * @bit-a11y/a11y-quality – eval-seeded.ts
 * Evaluates toolkit against seeded error pages (GOV.UK style)
 * Known errors injected, measures detection rate
 */
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const path_1 = require("path");
const url_1 = require("url");
const __dirname = dirname((0, url_1.fileURLToPath)(import.meta.url));
const PROJECT_ROOT = (0, path_1.join)(__dirname, '..', '..', '..');
const SEEDED_DIR = (0, path_1.join)(PROJECT_ROOT, 'evals', 'seeded-pages');
const OUTPUT_DIR = (0, path_1.join)(PROJECT_ROOT, 'eval-results');
async function loadSeededPages() {
    if (!(0, fs_1.existsSync)(SEEDED_DIR)) {
        console.warn(`Seeded pages directory not found: ${SEEDED_DIR}`);
        return [];
    }
    const pages = [];
    const files = (0, fs_1.readdirSync)(SEEDED_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
        try {
            const content = (0, fs_1.readFileSync)((0, path_1.join)(SEEDED_DIR, file), 'utf-8');
            const data = JSON.parse(content);
            pages.push(data);
        }
        catch (e) {
            console.warn(`Failed to parse ${file}:`, e);
        }
    }
    return pages;
}
async function runToolOnPage(page) {
    // This would run axe-core/playwright on the page HTML
    // For scaffold, return empty
    return [];
}
function matchInjectedToAssertions(injected, assertions) {
    const detected = [];
    const matchedAssertions = new Set();
    const missed = [];
    for (const error of injected) {
        // Try to find matching assertion
        let matched = false;
        for (const assertion of assertions) {
            const assertionSelector = assertion.result.pointer || '';
            const assertionRule = assertion.test.actRule || '';
            // Match by selector (contains) or rule ID
            const selectorMatch = assertionSelector && assertionSelector.includes(error.selector);
            const ruleMatch = error.axeRuleId && assertionRule.includes(error.axeRuleId);
            if (selectorMatch || ruleMatch) {
                detected.push({
                    injectedError: error,
                    assertion,
                    matched: true
                });
                matchedAssertions.add(assertion.assertionId);
                matched = true;
                break;
            }
        }
        if (!matched) {
            missed.push(error);
        }
    }
    const falsePositives = assertions.filter(a => !matchedAssertions.has(a.assertionId));
    return { detected, missed, falsePositives };
}
async function evaluateSeededPages() {
    const pages = await loadSeededPages();
    console.log(`Loaded ${pages.length} seeded pages`);
    const results = [];
    for (const page of pages) {
        console.log(`Evaluating ${page.name} (${page.injectedErrors.length} injected errors)...`);
        const assertions = await runToolOnPage(page);
        const { detected, missed, falsePositives } = matchInjectedToAssertions(page.injectedErrors, assertions);
        const detectionRate = page.injectedErrors.length > 0
            ? detected.length / page.injectedErrors.length
            : 1;
        const result = {
            pageId: page.id,
            pageName: page.name,
            totalInjected: page.injectedErrors.length,
            detected,
            missed,
            falsePositives,
            detectionRate,
            timestamp: new Date().toISOString()
        };
        results.push(result);
        console.log(`  Detection rate: ${(detectionRate * 100).toFixed(1)}%`);
        console.log(`  Detected: ${detected.length}/${page.injectedErrors.length}`);
        console.log(`  Missed: ${missed.length}`);
        console.log(`  False positives: ${falsePositives.length}`);
        if (missed.length > 0) {
            console.log('  Missed errors:');
            for (const m of missed) {
                console.log(`    - ${m.wcagCriterion} (${m.category}) @ ${m.selector}`);
            }
        }
    }
    return results;
}
function writeResults(results, outputDir) {
    (0, fs_1.mkdirSync)(outputDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filepath = (0, path_1.join)(outputDir, `seeded-eval-${timestamp}.json`);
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
  tsx scripts/eval-seeded.ts [options]

Options:
  --seeded-dir <dir>  Seeded pages directory (default: evals/seeded-pages/)
  --output-dir <dir>  Output directory (default: eval-results/)
  --help, -h          Show this help
`);
        return;
    }
    console.log('🌱 Running Seeded Pages Evaluation (GOV.UK style)...\n');
    const results = await evaluateSeededPages();
    const filepath = writeResults(results, (0, path_1.join)(__dirname, '..', '..', '..', 'eval-results'));
    // Overall summary
    const totalInjected = results.reduce((sum, r) => sum + r.totalInjected, 0);
    const totalDetected = results.reduce((sum, r) => sum + r.detected.length, 0);
    const totalMissed = results.reduce((sum, r) => sum + r.missed.length, 0);
    const totalFalsePositives = results.reduce((sum, r) => sum + r.falsePositives.length, 0);
    const overallDetectionRate = totalInjected > 0 ? totalDetected / totalInjected : 1;
    console.log(`\n📊 Seeded Evaluation Summary:`);
    console.log(`   Pages evaluated: ${results.length}`);
    console.log(`   Total injected errors: ${totalInjected}`);
    console.log(`   Detected: ${totalDetected} (${(overallDetectionRate * 100).toFixed(1)}%)`);
    console.log(`   Missed: ${totalMissed}`);
    console.log(`   False positives: ${totalFalsePositives}`);
    console.log(`\n✅ Results written to: ${filepath}`);
    // Per-category breakdown
    console.log('\n📋 By Category:');
    const categoryStats = {};
    for (const r of results) {
        for (const d of r.detected) {
            const cat = d.injectedError.category;
            if (!categoryStats[cat])
                categoryStats[cat] = { injected: 0, detected: 0 };
            categoryStats[cat].detected++;
        }
        for (const m of r.missed) {
            const cat = m.category;
            if (!categoryStats[cat])
                categoryStats[cat] = { injected: 0, detected: 0 };
            categoryStats[cat].injected++;
        }
    }
    for (const [cat, stats] of Object.entries(categoryStats)) {
        const rate = stats.injected > 0 ? (stats.detected / stats.injected * 100).toFixed(1) : 'N/A';
        console.log(`   ${cat}: ${stats.detected}/${stats.injected} (${rate}%)`);
    }
}
main().catch(console.error);
//# sourceMappingURL=eval-seeded.js.map