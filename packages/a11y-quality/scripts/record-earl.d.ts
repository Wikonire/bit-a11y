/**
 * @bit-a11y/a11y-quality – record-earl.ts
 * EARL 1.0 JSON-LD Writer & Validator
 * Single source of truth for all test results
 */
import { EARLReport, EARLAssertion, EARLOutcome, TestRun } from '../src/types.js';
export interface RecordEARLOptions {
    run: TestRun;
    outputDir?: string;
    filename?: string;
}
export declare function recordEARLReport(options: RecordEARLOptions): Promise<string>;
export interface ToolResult {
    tool: string;
    toolVersion: string;
    ruleId: string;
    wcagCriterion: string;
    selector: string;
    outcome: EARLOutcome;
    message?: string;
    url: string;
    snippet?: string;
    mode?: EARLAssertion['mode'];
    confidence?: number;
    screenreader?: TestRun['screenreader'];
}
export declare function createAssertionsFromToolResults(results: ToolResult[], run: TestRun): EARLAssertion[];
export declare function validateEARLReport(report: EARLReport): {
    valid: boolean;
    errors: string[];
};
//# sourceMappingURL=record-earl.d.ts.map