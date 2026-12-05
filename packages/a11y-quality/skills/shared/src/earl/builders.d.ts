/**
 * EARL 1.0 Builders
 * Helper functions to create valid EARL assertions and reports
 */
import { EARLAssertion, EARLReport, EARLTestSubject, EARLTestCriterion, EARLResult, EARLAgent, EARLOutcome, TestRun } from '@bit-a11y/a11y-quality';
/**
 * Tool result from axe-core, Playwright, or other testing tools
 */
export interface ToolResult {
    tool: string;
    toolVersion: string;
    ruleId: string;
    wcagCriterion: string;
    outcome: EARLOutcome;
    message: string;
    selector: string;
    confidence?: number;
    mode?: EARLAssertion['mode'];
    screenreader?: boolean;
}
/**
 * Creates an EARL Agent (tool or person)
 */
export declare function createAgent(name: string, type: 'Software' | 'Person' | 'Organization', version?: string, homepage?: string): EARLAgent;
/**
 * Creates an EARL Test Subject (the page/element being tested)
 */
export declare function createTestSubject(url: string, title: string, snippet?: string): EARLTestSubject;
/**
 * Creates an EARL Test Criterion (WCAG criterion or ACT rule)
 */
export declare function createTestCriterion(wcagCriterion: string, actRule?: string, description?: string): EARLTestCriterion;
/**
 * Creates an EARL Result
 */
export declare function createResult(outcome: EARLOutcome, description?: string, pointer?: string, confidence?: number): EARLResult;
/**
 * Creates an EARL Assertion
 */
export declare function createAssertion(subject: EARLTestSubject, test: EARLTestCriterion, result: EARLResult, mode: EARLAssertion['mode'], testedBy: EARLAgent): EARLAssertion;
/**
 * Converts tool results to EARL assertions
 */
export declare function createAssertionsFromToolResults(results: ToolResult[], run: TestRun): EARLAssertion[];
/**
 * Creates a complete EARL Report
 */
export declare function createEARLReport(run: TestRun, toolVersions: Record<string, string>): EARLReport;
/**
 * Validates an EARL report
 */
export declare function validateEARLReport(report: EARLReport): {
    valid: boolean;
    errors: string[];
};
//# sourceMappingURL=builders.d.ts.map