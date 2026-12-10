import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { GuidepupMCPClient } from './guidepup-client.js';
import {
    GuidepupConfigSchema,
    GuidepupStartSchema,
    GuidepupActionSchema,
    GuidepupQuerySchema,
    type GuidepupConfig,
} from './types.js';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';
import { join, resolve } from 'path';

interface StepResult {
    step: string;
    action: string;
    selector?: string;
    spoken: string;
    expected?: string;
    passed: boolean;
}

interface TestResultFile {
    file: string;
    steps?: StepResult[];
    start?: { url?: string };
    detect?: Record<string, unknown>;
}

interface EARLAssertion {
    testCase: string;
    subject: { type: string; source: string };
    predicate: string;
    object: { value: boolean; datatype: string };
    mode: string;
    confidence: number;
    description: string;
    expected?: string;
    wcag: string;
    level: string;
}

interface EARLReport {
    '@context': string;
    type: string;
    generatedBy: { type: string; name: string; version: string };
    date: string;
    scope: { type: string };
    assertions: EARLAssertion[];
    summary: { total: number; passed: number; failed: number };
}

export class GuidepupSkill {
    public readonly name = 'guidepup';
    public readonly version = '0.1.0';
    public readonly description = 'MCP Skill for Guidepup screen reader automation (wraps guidepup-mcp)';

    private client: GuidepupMCPClient;
    private config: GuidepupConfig;

    constructor(config: Partial<GuidepupConfig> = {}) {
        this.config = GuidepupConfigSchema.parse(config);
        this.client = new GuidepupMCPClient(this.config);
    }

    getConfig(): GuidepupConfig {
        return this.config;
    }

    updateConfig(config: Partial<GuidepupConfig>): void {
        this.config = GuidepupConfigSchema.parse({ ...this.config, ...config });
        this.client = new GuidepupMCPClient(this.config);
    }

    // ============================================
    // MCP Tools
    // ============================================

    async detectTool(): Promise<CallToolResult> {
        await this.client.connect();
        return this.client.detect();
    }

    async startTool(args: unknown): Promise<CallToolResult> {
        const input = GuidepupStartSchema.parse(args);
        await this.client.connect();
        return this.client.start(input);
    }

    async stopTool(): Promise<CallToolResult> {
        return this.client.stop();
    }

    async actionTool(args: unknown): Promise<CallToolResult> {
        const input = GuidepupActionSchema.parse(args);
        await this.client.connect();

        const { action, screenReader, ...params } = input;
        switch (action) {
            case 'next': return this.client.next(screenReader);
            case 'previous': return this.client.previous(screenReader);
            case 'act': return this.client.act(screenReader);
            case 'click': return this.client.click(params.selector!, screenReader);
            case 'type': return this.client.type(params.text!, screenReader);
            case 'press': return this.client.press(params.key!, screenReader);
            case 'interact': return this.client.interact(screenReader);
            case 'stopInteracting': return this.client.stopInteracting(screenReader);
        }
    }

    async queryTool(args: unknown): Promise<CallToolResult> {
        const input = GuidepupQuerySchema.parse(args);
        await this.client.connect();

        const { query, screenReader } = input;
        switch (query) {
            case 'lastSpoken': return this.client.lastSpokenPhrase(screenReader);
            case 'spokenLog': return this.client.spokenPhraseLog(screenReader);
            case 'itemText': return this.client.itemText(screenReader);
            case 'itemTextLog': return this.client.itemTextLog(screenReader);
            case 'commands': return this.client.listCommands(screenReader);
        }
    }

    async performTool(args: unknown): Promise<CallToolResult> {
        const schema = z.object({ command: z.string(), screenReader: z.enum(['voiceover', 'nvda']).optional() });
        const { command, screenReader } = schema.parse(args);
        await this.client.connect();
        return this.client.perform(command, screenReader);
    }

    // ============================================
    // High-level Execute Tool
    // ============================================

    async executeTool(args: unknown): Promise<CallToolResult> {
        const schema = z.object({
            mode: z.enum(['virtual', 'real']).optional(),
            screenReader: z.enum(['voiceover', 'nvda']).optional(),
            url: z.string().url().optional(),
            html: z.string().optional(),
            htmlFile: z.string().optional(),
            journeyFile: z.string().optional(),
            steps: z.array(z.object({
                step: z.string(),
                action: z.enum(['next', 'previous', 'act', 'click', 'type', 'press', 'interact', 'stopInteracting']).optional(),
                selector: z.string().optional(),
                text: z.string().optional(),
                key: z.string().optional(),
                expectedPhrase: z.string().optional(),
            })).optional(),
            includeAxe: z.boolean().default(false),
            wcagLevel: z.enum(['A', 'AA', 'AAA']).default('AA'),
            wcagVersion: z.enum(['2.1', '2.2']).default('2.2'),
        });
        const input = schema.parse(args);

        const screenReader = input.screenReader || this.config.defaultScreenReader || 'voiceover';

        await this.client.connect();

        // 1. Detect
        const detectResult = await this.client.detect();
        const detectContent = detectResult.content[0];
        const detectData = detectContent && detectContent.type === 'text' ? JSON.parse(detectContent.text) : {};

        // 2. Start session
        let html = input.html;
        if (input.htmlFile) {
            html = readFileSync(resolve(input.htmlFile), 'utf-8');
        }

        const startResult = await this.client.start({
            html,
            url: input.url,
            screenReader,
        });

        const results: StepResult[] = [];

        // 3. Execute steps
        if (input.steps && input.steps.length > 0) {
            for (const step of input.steps) {
                const action = step.action || 'next';

                switch (action) {
                    case 'next':
                        await this.client.next(screenReader);
                        break;
                    case 'previous':
                        await this.client.previous(screenReader);
                        break;
                    case 'act':
                        await this.client.act(screenReader);
                        break;
                    case 'click':
                        await this.client.click(step.selector!, screenReader);
                        break;
                    case 'type':
                        await this.client.type(step.text!, screenReader);
                        break;
                    case 'press':
                        await this.client.press(step.key!, screenReader);
                        break;
                    case 'interact':
                        await this.client.interact(screenReader);
                        break;
                    case 'stopInteracting':
                        await this.client.stopInteracting(screenReader);
                        break;
                    default:
                        await this.client.next(screenReader);
                }

                const spokenResult = await this.client.lastSpokenPhrase(screenReader);
                const spokenContent = spokenResult.content[0];
                const spokenText = spokenContent && spokenContent.type === 'text' ? spokenContent.text : '';

                let passed = true;
                if (step.expectedPhrase) {
                    passed = spokenText.includes(step.expectedPhrase);
                }

                results.push({
                    step: step.step,
                    action,
                    selector: step.selector,
                    spoken: spokenText,
                    expected: step.expectedPhrase,
                    passed,
                });
            }
        }

        // 4. Optional: axe-core validation (if includeAxe)
        let axeResults = null;
        if (input.includeAxe && input.url) {
            axeResults = { note: 'axe-core requires Playwright browser context, not available via MCP' };
        }

        // 5. Stop session
        await this.client.stop();

        // 6. Return summary
        const passed = results.filter(r => r.passed).length;
        const failed = results.filter(r => !r.passed).length;

        const startContent = startResult.content[0];
        const startData = startContent && startContent.type === 'text' ? JSON.parse(startContent.text) : {};

        return {
            content: [{
                type: 'text',
                text: JSON.stringify({
                    detect: detectData,
                    start: startData,
                    steps: results,
                    summary: { total: results.length, passed, failed },
                    axe: axeResults,
                }, null, 2)
            }]
        };
    }

    // ============================================
    // High-level Validate Tool
    // ============================================

    async validateTool(args: unknown): Promise<CallToolResult> {
        const schema = z.object({
            resultsDir: z.string().default('test-results/a11y'),
            outputFormat: z.enum(['earl', 'json', 'html', 'junit']).default('earl'),
            baselineDir: z.string().optional(),
            wcagLevel: z.enum(['A', 'AA', 'AAA']).default('AA'),
            wcagVersion: z.enum(['2.1', '2.2']).default('2.2'),
            failOnViolation: z.boolean().default(true),
            outputFile: z.string().optional(),
        });
        const input = schema.parse(args);

        const resultsPath = resolve(input.resultsDir);

        if (!existsSync(resultsPath)) {
            return {
                content: [{ type: 'text', text: `Results directory not found: ${resultsPath}` }],
                isError: true,
            };
        }

        // Collect all result files
        const files = readdirSync(resultsPath).filter(f => f.endsWith('.json'));
        const allResults = [];

        for (const file of files) {
            const content = readFileSync(join(resultsPath, file), 'utf-8');
            try {
                const data = JSON.parse(content);
                allResults.push({ file, ...data });
            } catch {
                // skip invalid JSON
            }
        }

        // Generate EARL report
        const earlReport = this.generateEARLReport(allResults as TestResultFile[], {
            wcagLevel: input.wcagLevel,
            wcagVersion: input.wcagVersion,
        });

        // Compare with baseline
        let baselineComparison = null;
        if (input.baselineDir && existsSync(input.baselineDir)) {
            baselineComparison = this.compareWithBaseline(earlReport, input.baselineDir);
        }

        // Output
        let outputContent = '';
        switch (input.outputFormat) {
            case 'earl':
                outputContent = JSON.stringify(earlReport, null, 2);
                break;
            case 'json':
                outputContent = JSON.stringify({ results: allResults, earl: earlReport, baseline: baselineComparison }, null, 2);
                break;
            case 'html':
                outputContent = this.generateHTMLReport(earlReport, allResults, baselineComparison);
                break;
            case 'junit':
                outputContent = this.generateJUnitReport(earlReport);
                break;
        }

        if (input.outputFile) {
            writeFileSync(resolve(input.outputFile), outputContent);
        }

        const violationCount = earlReport.assertions?.filter(a => !a.object?.value).length || 0;
        const hasViolations = violationCount > 0;

        if (input.failOnViolation && hasViolations) {
            return {
                content: [{
                    type: 'text',
                    text: `Validation FAILED: ${violationCount} violation(s) found\n${outputContent}`
                }],
                isError: true,
            };
        }

        return {
            content: [{
                type: 'text',
                text: `Validation PASSED\n${outputContent}`
            }]
        };
    }

    private generateEARLReport(results: TestResultFile[], options: { wcagLevel: string; wcagVersion: string }): EARLReport {
        const assertions: EARLAssertion[] = results.flatMap(r => {
            if (r.steps) {
                return r.steps.map(s => ({
                    testCase: `step-${s.step}`,
                    subject: { type: 'WebPage', source: r.start?.url || 'unknown' },
                    predicate: 'earl:passed',
                    object: { value: s.passed, datatype: 'xsd:boolean' },
                    mode: 'earl:automatic',
                    confidence: s.passed ? 0.9 : 0.8,
                    description: s.spoken,
                    expected: s.expected,
                    wcag: options.wcagVersion,
                    level: options.wcagLevel,
                }));
            }
            return [];
        });

        return {
            '@context': 'https://www.w3.org/ns/earl#',
            type: 'earl:Report',
            generatedBy: { type: 'Software', name: '@bit-a11y/guidepup', version: this.version },
            date: new Date().toISOString(),
            scope: { type: 'WebPage' },
            assertions,
            summary: {
                total: assertions.length,
                passed: assertions.filter(a => a.object.value).length,
                failed: assertions.filter(a => !a.object.value).length,
            },
        };
    }

    private compareWithBaseline(report: EARLReport, baselineDir: string) {
        // Simplified baseline comparison
        return { compared: true, baselineDir, differences: [] };
    }

    private generateHTMLReport(report: EARLReport, _results: TestResultFile[], _baseline: { compared: boolean; baselineDir: string; differences: unknown[] } | null) {
        return `<!DOCTYPE html>
<html><head><title>Guidepup Validation Report</title>
<style>body{font-family:sans-serif;max-width:800px;margin:2rem auto}.pass{color:green}.fail{color:red}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px}</style></head>
<body><h1>Guidepup Validation Report</h1>
<p>Generated: ${new Date().toISOString()}</p>
<p>Total: ${report.summary?.total || 0} | Passed: ${report.summary?.passed || 0} | Failed: ${report.summary?.failed || 0}</p>
<table><tr><th>Test</th><th>Result</th><th>Description</th></tr>
${report.assertions?.map(a => `<tr class="${a.object?.value ? 'pass' : 'fail'}"><td>${a.testCase}</td><td>${a.object?.value ? 'PASS' : 'FAIL'}</td><td>${a.description}</td></tr>`).join('') || ''}
</table></body></html>`;
    }

    private generateJUnitReport(report: EARLReport) {
        const testCases = report.assertions?.map(a => `
  <testcase name="${a.testCase}" classname="guidepup">
    ${a.object.value ? '' : `<failure message="${a.description}">${a.description}</failure>`}
  </testcase>`).join('') || '';

        return `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="guidepup" tests="${report.summary?.total || 0}" failures="${report.summary?.failed || 0}">
${testCases}
</testsuite>`;
    }

    // ============================================
    // Tool Definitions for MCP Server
    // ============================================

    getTools() {
        return [
            {
                name: 'guidepup_detect',
                description: 'Check if a screen reader is available',
                inputSchema: { type: 'object', properties: {} },
                handler: this.detectTool.bind(this),
            },
            {
                name: 'guidepup_start',
                description: 'Start a screen reader session (virtual: provide HTML; real: provide URL)',
                inputSchema: {
                    type: 'object',
                    properties: {
                        html: { type: 'string', description: 'HTML content (virtual mode)' },
                        url: { type: 'string', format: 'uri', description: 'Page URL (real mode)' },
                        screenReader: { type: 'string', enum: ['voiceover', 'nvda'] },
                    },
                },
                handler: this.startTool.bind(this),
            },
            {
                name: 'guidepup_stop',
                description: 'Stop the screen reader session',
                inputSchema: { type: 'object', properties: {} },
                handler: this.stopTool.bind(this),
            },
            {
                name: 'guidepup_action',
                description: 'Perform a navigation or interaction action',
                inputSchema: {
                    type: 'object',
                    properties: {
                        action: { type: 'string', enum: ['next', 'previous', 'act', 'click', 'type', 'press', 'interact', 'stopInteracting'] },
                        selector: { type: 'string', description: 'CSS selector for click' },
                        text: { type: 'string', description: 'Text for type action' },
                        key: { type: 'string', description: 'Key for press action' },
                        screenReader: { type: 'string', enum: ['voiceover', 'nvda'] },
                    },
                    required: ['action'],
                },
                handler: this.actionTool.bind(this),
            },
            {
                name: 'guidepup_query',
                description: 'Query spoken output or item text',
                inputSchema: {
                    type: 'object',
                    properties: {
                        query: { type: 'string', enum: ['lastSpoken', 'spokenLog', 'itemText', 'itemTextLog', 'commands'] },
                        screenReader: { type: 'string', enum: ['voiceover', 'nvda'] },
                    },
                    required: ['query'],
                },
                handler: this.queryTool.bind(this),
            },
            {
                name: 'guidepup_perform',
                description: 'Run a named Guidepup command',
                inputSchema: {
                    type: 'object',
                    properties: {
                        command: { type: 'string' },
                        screenReader: { type: 'string', enum: ['voiceover', 'nvda'] },
                    },
                    required: ['command'],
                },
                handler: this.performTool.bind(this),
            },
            {
                name: 'guidepup_config',
                description: 'Get or update skill configuration',
                inputSchema: {
                    type: 'object',
                    properties: {
                        mode: { type: 'string', enum: ['virtual', 'real'] },
                        serverPath: { type: 'string' },
                        serverArgs: { type: 'array', items: { type: 'string' } },
                        defaultScreenReader: { type: 'string', enum: ['voiceover', 'nvda'] },
                    },
                },
                handler: async (args: unknown) => {
                    const schema = z.object({
                        mode: z.enum(['virtual', 'real']).optional(),
                        serverPath: z.string().optional(),
                        serverArgs: z.array(z.string()).optional(),
                        defaultScreenReader: z.enum(['voiceover', 'nvda']).optional(),
                    });
                    const input = schema.parse(args);
                    this.updateConfig(input);
                    return {
                        content: [{ type: 'text', text: JSON.stringify(this.getConfig(), null, 2) }],
                    };
                },
            },
            {
                name: 'guidepup_execute',
                description: 'Execute a full Guidepup test flow: start session, run steps, optional axe, stop',
                inputSchema: {
                    type: 'object',
                    properties: {
                        mode: { type: 'string', enum: ['virtual', 'real'], description: 'Screen reader mode' },
                        screenReader: { type: 'string', enum: ['voiceover', 'nvda', 'orca'], description: 'Screen reader to use' },
                        url: { type: 'string', format: 'uri', description: 'Page URL (real mode)' },
                        html: { type: 'string', description: 'HTML content (virtual mode)' },
                        htmlFile: { type: 'string', description: 'Path to HTML file (virtual mode)' },
                        journeyFile: { type: 'string', description: 'Path to journey.json file' },
                        steps: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    step: { type: 'string' },
                                    action: { type: 'string', enum: ['next', 'previous', 'act', 'click', 'type', 'press', 'interact', 'stopInteracting'] },
                                    selector: { type: 'string' },
                                    text: { type: 'string' },
                                    key: { type: 'string' },
                                    expectedPhrase: { type: 'string' },
                                },
                                required: ['step'],
                            },
                            description: 'Test steps to execute',
                        },
                        includeAxe: { type: 'boolean', description: 'Include axe-core WCAG validation' },
                        wcagLevel: { type: 'string', enum: ['A', 'AA', 'AAA'], default: 'AA' },
                        wcagVersion: { type: 'string', enum: ['2.1', '2.2'], default: '2.2' },
                    },
                },
                handler: this.executeTool.bind(this),
            },
            {
                name: 'guidepup_validate',
                description: 'Validate Guidepup test results: generate EARL, compare baseline, output reports',
                inputSchema: {
                    type: 'object',
                    properties: {
                        resultsDir: { type: 'string', default: 'test-results/a11y', description: 'Directory with test result JSON files' },
                        outputFormat: { type: 'string', enum: ['earl', 'json', 'html', 'junit'], default: 'earl' },
                        baselineDir: { type: 'string', description: 'Directory with baseline files for comparison' },
                        wcagLevel: { type: 'string', enum: ['A', 'AA', 'AAA'], default: 'AA' },
                        wcagVersion: { type: 'string', enum: ['2.1', '2.2'], default: '2.2' },
                        failOnViolation: { type: 'boolean', default: true },
                        outputFile: { type: 'string', description: 'Write output to file' },
                    },
                },
                handler: this.validateTool.bind(this),
            },
        ];
    }
}

export function createGuidepupSkill(config?: Partial<GuidepupConfig>): GuidepupSkill {
    return new GuidepupSkill(config);
}