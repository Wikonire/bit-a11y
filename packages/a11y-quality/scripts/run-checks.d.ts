/**
 * @bit-a11y/a11y-quality – run-checks.ts
 * Orchestrates all accessibility checks and produces EARL report
 * Runs in CI (every commit) and locally
 */
import { TestRun, TestMode } from '../src/types.js';
interface RunChecksOptions {
    url: string;
    viewport?: {
        width: number;
        height: number;
    };
    mode?: TestMode;
    screenreader?: 'nvda' | 'voiceover';
    outputDir?: string;
    failOnViolations?: boolean;
    tags?: string[];
}
export declare function runChecks(options: RunChecksOptions): Promise<TestRun>;
export {};
//# sourceMappingURL=run-checks.d.ts.map