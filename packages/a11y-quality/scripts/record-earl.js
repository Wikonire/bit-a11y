"use strict";
/**
 * @bit-a11y/a11y-quality – record-earl.ts
 * EARL 1.0 JSON-LD Writer & Validator
 * Single source of truth for all test results
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordEARLReport = recordEARLReport;
exports.createAssertionsFromToolResults = createAssertionsFromToolResults;
exports.validateEARLReport = validateEARLReport;
const fs_1 = require("fs");
const path_1 = require("path");
const url_1 = require("url");
const crypto_1 = require("crypto");
const __dirname = (0, path_1.dirname)((0, url_1.fileURLToPath)(import.meta.url));
const PROJECT_ROOT = (0, path_1.join)(__dirname, '..', '..', '..');
const EARL_DIR = (0, path_1.join)(PROJECT_ROOT, 'earl-reports');
// ============================================
// Tool Version Detection
// ============================================
async function getToolVersions() {
    const versions = {};
    try {
        const { execSync } = await import('child_process');
        const pkg = JSON.parse((0, fs_1.readFileSync)((0, path_1.join)(PROJECT_ROOT, 'package.json'), 'utf-8'));
        // Direct dependencies
        for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
            if (['axe-core', 'playwright', '@guidepup/playwright', '@guidepup/virtual-screen-reader', 'earl.js'].includes(name)) {
                versions[name] = version;
            }
        }
        // Git info
        try {
            versions.gitCommit = execSync('git rev-parse HEAD', { cwd: PROJECT_ROOT, encoding: 'utf-8' }).trim();
            versions.gitBranch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: PROJECT_ROOT, encoding: 'utf-8' }).trim();
        }
        catch {
            versions.gitCommit = 'unknown';
            versions.gitBranch = 'unknown';
        }
        // Browser/OS (from env or defaults)
        versions.browser = process.env.PLAYWRIGHT_BROWSER || 'chromium';
        versions.os = process.platform;
        versions.node = process.version;
    }
    catch {
        // Fallback
    }
    return versions;
}
// ============================================
// EARL Builders
// ============================================
function createAgent(name, type, version, homepage) {
    return {
        '@type': 'Agent',
        name,
        type,
        ...(version && { version }),
        ...(homepage && { homepage })
    };
}
function createTestSubject(url, title, snippet) {
    return {
        '@type': 'TestSubject',
        title,
        url,
        ...(snippet && { snippet })
    };
}
function createTestCriterion(wcagCriterion, actRule, description) {
    return {
        '@type': 'TestCriterion',
        title: wcagCriterion,
        description,
        wcagCriterion,
        ...(actRule && { actRule })
    };
}
function createResult(outcome, description, pointer, confidence) {
    return {
        '@type': 'Result',
        outcome,
        ...(description && { description }),
        ...(pointer && { pointer }),
        ...(confidence !== undefined && { confidence })
    };
}
function createAssertion(subject, test, result, mode, testedBy) {
    return {
        '@context': 'http://www.w3.org/ns/earl#',
        '@type': 'Assertion',
        assertionId: `urn:uuid:${(0, crypto_1.randomUUID)()}`,
        subject,
        test,
        result,
        mode,
        testedBy,
        date: new Date().toISOString()
    };
}
async function recordEARLReport(options) {
    const { run, outputDir = EARL_DIR, filename } = options;
    // Ensure directory exists
    (0, fs_1.mkdirSync)(outputDir, { recursive: true });
    const toolVersions = await getToolVersions();
    const report = {
        '@context': 'http://www.w3.org/ns/earl#',
        '@type': 'Report',
        assertions: run.assertions,
        generatedAt: new Date().toISOString(),
        generatedBy: createAgent('@bit-a11y/a11y-quality', 'Software', '0.1.0', 'https://github.com/bit-a11y/a11y-quality'),
        toolVersions,
        commit: run.commit,
        branch: run.branch
    };
    const fname = filename || `earl-${run.id}.json`;
    const filepath = (0, path_1.join)(outputDir, fname);
    (0, fs_1.writeFileSync)(filepath, JSON.stringify(report, null, 2), 'utf-8');
    return filepath;
}
function createAssertionsFromToolResults(results, run) {
    const subject = createTestSubject(run.url, `Page: ${run.url}`, `Viewport: ${run.viewport?.width}x${run.viewport?.height}`);
    const testedByAgent = createAgent(results[0]?.tool || 'unknown', 'Software', results[0]?.toolVersion);
    return results.map(r => {
        const test = createTestCriterion(r.wcagCriterion, `${r.tool}:${r.ruleId}`);
        const result = createResult(r.outcome, r.message, r.selector, r.confidence);
        const mode = r.mode || (r.screenreader ? 'screenreader' : 'automatic');
        return createAssertion(subject, test, result, mode, testedByAgent);
    });
}
// ============================================
// Validation
// ============================================
function validateEARLReport(report) {
    const errors = [];
    if (!report['@context']?.includes('earl')) {
        errors.push('Missing or invalid @context');
    }
    if (report['@type'] !== 'Report') {
        errors.push('Invalid @type: must be "Report"');
    }
    if (!Array.isArray(report.assertions)) {
        errors.push('Assertions must be an array');
    }
    else {
        report.assertions.forEach((assertion, i) => {
            if (!assertion.assertionId)
                errors.push(`Assertion ${i}: missing assertionId`);
            if (!assertion.subject)
                errors.push(`Assertion ${i}: missing subject`);
            if (!assertion.test)
                errors.push(`Assertion ${i}: missing test`);
            if (!assertion.result)
                errors.push(`Assertion ${i}: missing result`);
            if (!assertion.testedBy)
                errors.push(`Assertion ${i}: missing testedBy`);
            if (!['automatic', 'manual', 'semiAuto', 'heuristic', 'heuristicAuto', 'heuristicManual'].includes(assertion.mode)) {
                errors.push(`Assertion ${i}: invalid mode "${assertion.mode}"`);
            }
            if (!['passed', 'failed', 'cantTell', 'inapplicable'].includes(assertion.result.outcome)) {
                errors.push(`Assertion ${i}: invalid outcome "${assertion.result.outcome}"`);
            }
        });
    }
    if (!report.generatedAt)
        errors.push('Missing generatedAt');
    if (!report.generatedBy)
        errors.push('Missing generatedBy');
    if (!report.toolVersions)
        errors.push('Missing toolVersions');
    return { valid: errors.length === 0, errors };
}
// ============================================
// CLI Entry Point
// ============================================
async function main() {
    const args = process.argv.slice(2);
    const command = args[0];
    if (command === 'validate') {
        const filepath = args[1];
        if (!filepath) {
            console.error('Usage: tsx record-earl.ts validate <filepath>');
            process.exit(1);
        }
        const content = (0, fs_1.readFileSync)(filepath, 'utf-8');
        const report = JSON.parse(content);
        const validation = validateEARLReport(report);
        if (validation.valid) {
            console.log('✅ EARL report is valid');
            console.log(`Assertions: ${report.assertions.length}`);
            console.log(`Generated: ${report.generatedAt}`);
            console.log(`Tool versions: ${Object.entries(report.toolVersions).map(([k, v]) => `${k}@${v}`).join(', ')}`);
        }
        else {
            console.error('❌ EARL report validation failed:');
            validation.errors.forEach(e => console.error(`  - ${e}`));
            process.exit(1);
        }
        return;
    }
    if (command === 'create-sample') {
        // Create a sample run for testing
        const sampleRun = {
            id: (0, crypto_1.randomUUID)(),
            timestamp: new Date().toISOString(),
            commit: 'abc123',
            branch: 'main',
            toolVersions: { 'axe-core': '4.8.0', 'playwright': '1.40.0' },
            browser: 'chromium',
            os: 'linux',
            url: 'https://example.ch',
            viewport: { width: 1280, height: 720 },
            mode: 'automatic',
            assertions: []
        };
        const results = [
            { tool: 'axe-core', toolVersion: '4.8.0', ruleId: 'color-contrast', wcagCriterion: '1.4.3', selector: 'h1', outcome: 'passed', url: 'https://example.ch' },
            { tool: 'axe-core', toolVersion: '4.8.0', ruleId: 'label', wcagCriterion: '1.3.1', selector: 'input[type="email"]', outcome: 'failed', message: 'Form element missing label', url: 'https://example.ch' },
            { tool: 'axe-core', toolVersion: '4.8.0', ruleId: 'keyboard', wcagCriterion: '2.1.1', selector: 'button.submit', outcome: 'cantTell', url: 'https://example.ch' }
        ];
        sampleRun.assertions = createAssertionsFromToolResults(results, sampleRun);
        const filepath = await recordEARLReport({ run: sampleRun, filename: 'sample-earl.json' });
        console.log(`Sample EARL report created: ${filepath}`);
        return;
    }
    console.log(`
Usage:
  tsx scripts/record-earl.ts create-sample
  tsx scripts/record-earl.ts validate <filepath>
`);
}
main().catch(console.error);
//# sourceMappingURL=record-earl.js.map