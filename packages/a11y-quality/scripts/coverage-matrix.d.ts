/**
 * @bit-a11y/a11y-quality – coverage-matrix.ts
 * Generates WCAG coverage matrix from EARL reports
 * Shows per criterion: automatic / manual / screenreader / untested
 */
import { CoverageMatrix, WCAGCriterion, EARLReport } from '../src/types.js';
export declare function generateCoverageMatrix(reports: EARLReport[], criteria: WCAGCriterion[]): CoverageMatrix;
export declare function writeCoverageOutputs(matrix: CoverageMatrix, outputDir?: string): string[];
//# sourceMappingURL=coverage-matrix.d.ts.map