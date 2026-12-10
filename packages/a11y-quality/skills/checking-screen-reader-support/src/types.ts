/**
 * Type definitions for checking-screen-reader-support skill
 */

export type ScreenreaderName = 'nvda' | 'voiceover' | 'orca';
export type OSName = 'macos-14' | 'macos-15' | 'windows-2022' | 'windows-2025' | 'linux';
export type BrowserName = 'chrome' | 'edge' | 'safari' | 'firefox';

export interface SRMatrixConfig {
  screenreaders: ScreenreaderName[];
  os: OSName[];
  browsers: BrowserName[];
}

export interface SRCheckInput {
  urls: string[];
  selectors: string[];
  matrix?: SRMatrixConfig;
  baselineDir?: string;
  resultsDir?: string;
  snapshotsDir?: string;
  earlDir?: string;
}

export interface SRElementCheck {
  selector: string;
  role?: string;
  name?: string;
  state?: string;
}

export interface SpokenPhraseEntry {
  phrase: string;
  role?: string;
  name?: string;
  state?: string;
}

export interface SRTestResult {
  screenreader: ScreenreaderName;
  version: string;
  os: OSName;
  browser: BrowserName;
  url: string;
  selector: string;
  element: SRElementCheck;
  spokenPhraseLog: SpokenPhraseEntry[];
  timestamp: string;
  commit: string;
  /** Always true for Orca results (experimental, opt-in). */
  experimental?: boolean;
}

export interface SRSnapshot {
  screenreader: ScreenreaderName;
  version: string;
  os: OSName;
  browser: BrowserName;
  commit: string;
  element: {
    selector: string;
    role: string;
    name: string;
    state: string;
  };
  spokenPhraseLog: SpokenPhraseEntry[];
}

export interface SRDiffEntry {
  type: 'regression' | 'fixed' | 'new' | 'unchanged';
  selector: string;
  screenreader: ScreenreaderName;
  version: string;
  os: OSName;
  browser: BrowserName;
  baseline?: SpokenPhraseEntry[];
  current?: SpokenPhraseEntry[];
  changeDescription?: string;
  impact?: 'semantic' | 'formulation' | 'unknown';
  status?: 'ok' | 'needs-review' | 'expected';
  /** Always true for Orca results (experimental, opt-in). */
  experimental?: boolean;
}

export interface SRDiffReport {
  generatedAt: string;
  commit: string;
  entries: SRDiffEntry[];
  summary: {
    regressions: number;
    fixed: number;
    new: number;
    unchanged: number;
    needsReview: number;
  };
}

export interface APGSupportEntry {
  pattern: string;
  description: string;
  nvda: 'supported' | 'partial' | 'unsupported';
  voiceover: 'supported' | 'partial' | 'unsupported';
  orca: 'supported' | 'partial' | 'unsupported';
  notes?: string;
}

export interface APGSupportReport {
  generatedAt: string;
  entries: APGSupportEntry[];
}

export interface EARLAssertion {
  '@context': string;
  '@type': 'Assertion';
  assertionId: string;
  subject: {
    '@type': 'TestSubject';
    title: string;
    url: string;
    snippet: string;
  };
  test: {
    '@type': 'TestCriterion';
    title: string;
    description: string;
  };
  result: {
    '@type': 'Result';
    outcome: string;
    description: string;
    pointer: string;
    confidence: number;
  };
  mode: 'screenreader';
  testedBy: {
    '@type': 'Agent';
    name: string;
    type: 'Software';
    version: string;
    experimental?: boolean;
  };
  date: string;
}

export interface EARLReport {
  '@context': string;
  '@type': 'Report';
  assertions: EARLAssertion[];
  generatedAt: string;
  generatedBy: {
    '@type': 'Agent';
    name: string;
    type: 'Software';
    version: string;
  };
  toolVersions: Record<string, string>;
  commit: string | undefined;
  branch: string;
}

export interface SRCheckConfig {
  baselineDir: string;
  resultsDir: string;
  snapshotsDir: string;
  earlDir: string;
  matrix: SRMatrixConfig;
  tccCheckEnabled: boolean;
  approvalRequired: boolean;
}

export interface SRCheckConfigInput {
  baselineDir?: string;
  resultsDir?: string;
  snapshotsDir?: string;
  earlDir?: string;
  matrix?: Partial<SRMatrixConfig>;
  tccCheckEnabled?: boolean;
  approvalRequired?: boolean;
}

export const DEFAULT_MATRIX: SRMatrixConfig = {
  screenreaders: ['nvda', 'voiceover'],
  os: ['macos-14', 'macos-15', 'windows-2022', 'windows-2025'],
  browsers: ['chrome', 'edge', 'safari', 'firefox'],
};