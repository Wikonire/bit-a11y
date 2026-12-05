/**
 * @bit-a11y/a11y-quality – fact-check.ts
 * Validates that explanation texts only contain facts present in EARL data
 * Prevents hallucinated rule IDs, criterion numbers, statistics
 */
import { FactCheckResult } from '../src/types.js';
interface FactCheckOptions {
    explanationFile: string;
    earlFile: string;
    outputFile?: string;
    strict?: boolean;
}
/**
 * Main fact-check function
 */
export declare function factCheck(options: FactCheckOptions): Promise<FactCheckResult>;
export {};
//# sourceMappingURL=fact-check.d.ts.map