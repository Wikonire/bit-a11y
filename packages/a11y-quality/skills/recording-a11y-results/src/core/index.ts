/**
 * Core Module - Public API
 */

export {
  createEARLReport,
  mergeEARLReports,
  loadEARLReport,
  listEARLReports,
  generateCoverageMatrix,
} from './recorder.js';

export {
  diffReports,
  writeDiffOutput,
  loadReport,
  assertionKey,
  normalizeLocation,
} from './diff.js';

export { } from './cli.js';