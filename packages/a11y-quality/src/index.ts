/**
 * @bit-a11y/a11y-quality
 * Accessibility Quality Assurance Toolkit
 * WCAG 2.2 AA compliance testing, auditing, and reporting for BIT/FOITT projects
 * 
 * Features:
 * - 7 Skills + 1 Subagent for complete a11y QA workflow
 * - EARL 1.0 JSON-LD as single source of truth
 * - Playwright + axe-core + Guidepup (VSR + real SR) integration
 * - ACT Rules & Seeded Pages evaluation
 * - Legal compliance (CH Bund + Kantone)
 * - Fact-checked explanations
 */

// Types
export * from './types.js';

// WCAG Criteria Registry
export {
  WCAG_CRITERIA,
  WCAG_22_AA_CRITERIA,
  WCAG_22_AA_BASELINE,
  WCAG_22_ACTIVE_CRITERIA,
  ALL_WCAG_CRITERIA,
  ECH0059_V3_BASELINE,
  getCriterion,
  getCriterionWithProfile,
  getCriteriaByLevel,
  getCriteriaByPrinciple,
  getCriteriaByProfile,
  isAdditionalCriterion,
  isCriterionActiveInWCAG22,
  isCriterionInProfile,
} from './wcag-criteria.js';
// WCAGProfile is re-exported from types.ts (which gets it from shared)

// Shared Utilities (types are re-exported from types.ts which imports from shared)
export * from '@bit-a11y/a11y-quality-shared';

// Skills
export { WritingA11yTestsSkill, createWritingA11yTestsSkill } from '@bit-a11y/writing-a11y-tests';
export type {
  CodeInput,
  JourneyInput,
  GenerationInput,
  WritingTestsSkillConfig,
  JourneyDefinition,
  JourneyFile,
  JourneyStep,
  GeneratedTestFile,
  SelectorValidationResult
} from '@bit-a11y/writing-a11y-tests';

export { CheckingScreenReaderSupportSkill, createCheckingScreenReaderSupportSkill } from '@bit-a11y/checking-screen-reader-support';
export type {
  SRCheckInput,
  SRCheckConfig,
  SRTestResult,
  SRDiffReport,
  SRDiffEntry,
  SRSnapshot,
  ScreenreaderName,
  OSName,
  BrowserName,
} from '@bit-a11y/checking-screen-reader-support';

export { WritingManualSRScriptsSkill, createWritingManualSRScriptsSkill } from '@bit-a11y/writing-manual-sr-scripts';
export type {
  ManualSRScript,
  ManualSRScriptInput,
  SRScriptMetadata,
  SRScriptCombination,
  SRScriptStep,
  SRCombination,
  OutputFormatConfig,
  Priority,
} from '@bit-a11y/writing-manual-sr-scripts';

export { RecordingA11yResultsSkill, createRecordingA11yResultsSkill } from '@bit-a11y/recording-a11y-results';
export type {
  EARLReport,
  EARLAssertion,
  RecordingInput,
  SuppressionEntry,
  TestMode,
  AgentType,
  CoverageSummary,
  TestSubject,
  TestCriterion,
  Result,
  Agent,
  TestEnvironment,
} from '@bit-a11y/recording-a11y-results';

export { ExplainingA11yResultsSkill, createExplainingA11yResultsSkill } from '@bit-a11y/explaining-a11y-results';
export type {
  ExplainInput,
  ExplanationOutput,
  ExplanationEntry,
  ExplainAssertionInput,
  Audience,
  Language,
  Template,
  ExplanationType,
  Severity,
} from '@bit-a11y/explaining-a11y-results';

export { ValidatingA11yOutputSkill, createValidatingA11yOutputSkill } from '@bit-a11y/validating-a11y-output';
export type {
  ValidateInput,
  ValidateOutput,
  Violation,
  Rule,
  RuleConfig,
} from '@bit-a11y/validating-a11y-output';

export { AdvisingA11yObligationsSkill, createAdvisingA11yObligationsSkill } from '@bit-a11y/advising-a11y-obligations';
export type {
  ObligationCheckInput,
  DeadlinesInput,
  GapAnalysisInput,
  LawDetailsInput,
  ListLawsInput,
  ObligationResult,
  DeadlinesResult,
  GapAnalysisResult,
  LawDetailsResult,
  ListLawsResult,
  // Language is re-exported from @bit-a11y/explaining-a11y-results to avoid duplicate
} from '@bit-a11y/advising-a11y-obligations';

export { AuditingAccessibilitySkill, createAuditingAccessibilitySkill } from '@bit-a11y/auditing-accessibility';
export type {
  RunAuditInput,
  GetAuditStatusInput,
  GetAuditResultsInput,
  GetGapsInput,
  GenerateReportInput,
  ListAuditsInput,
  CancelAuditInput,
  AuditRun,
  AuditOutput,
  AuditConfig,
} from '@bit-a11y/auditing-accessibility';

export { FetchingWCAGSourceSkill, createFetchingWCAGSourceSkill } from '@bit-a11y/fetching-wcag-source';
export type {
  FetchInput,
  FetchResult,
  FetchAllCriteriaResult,
  VerifyToolkitResult,
  CheckUpdatesResult,
  CacheStatus,
  WCAGVersion,
} from '@bit-a11y/fetching-wcag-source';

export { AccessibleCLIOutputSkill, createAccessibleCLIOutputSkill } from '@bit-a11y/accessible-cli-output';
export type {
  AccessibleCLIConfig,
  Finding,
  ProgressInfo,
  SummaryInfo,
  FormattedOutput,
  ValidationResult,
  ValidationViolation,
  ValidationRuleId,
  JSONReport,
  HTMLReportOptions,
  ColorPreferences,
} from '@bit-a11y/accessible-cli-output';

// References (loaded from markdown files at runtime)
export const REFERENCES = {
  wcagMap: 'references/wcag-map.md',
  methodology: 'references/methodology.md',
  limits: 'references/limits.md',
  legalCHBund: 'references/legal-ch-bund.md',
  legalCHKantone: 'references/legal-ch-kantone.md'
};

// Skill entry points (implemented skills point to their Skill class, others to SKILL.md)
export const SKILLS = {
  'writing-a11y-tests': {
    implemented: true,
    entryPoint: '../skills/writing-a11y-tests/src/index.js',
    className: 'WritingA11yTestsSkill',
    description: 'Generates accessibility tests from component code or user journey descriptions'
  },
  'checking-screen-reader-support': {
    implemented: true,
    entryPoint: '../skills/checking-screen-reader-support/src/index.js',
    className: 'CheckingScreenReaderSupportSkill',
    description: 'Runs real screenreader regression tests (NVDA, VoiceOver, Orca via Guidepup fixtures)'
  },
  'writing-manual-sr-scripts': {
    implemented: true,
    entryPoint: '../skills/writing-manual-sr-scripts/src/index.js',
    className: 'WritingManualSRScriptsSkill',
    description: 'Generates human-executable manual screenreader test scripts with screenreader-friendly output options'
  },
  'recording-a11y-results': {
    implemented: true,
    entryPoint: '../skills/recording-a11y-results/src/index.js',
    className: 'RecordingA11yResultsSkill',
    description: 'Records and aggregates accessibility test results into EARL 1.0 JSON-LD'
  },
  'explaining-a11y-results': {
    implemented: true,
    entryPoint: '../skills/explaining-a11y-results/src/index.js',
    className: 'ExplainingA11yResultsSkill',
    description: 'Generates fact-checked explanations from EARL accessibility test results'
  },
  'validating-a11y-output': {
    implemented: true,
    entryPoint: '../skills/validating-a11y-output/src/index.js',
    className: 'ValidatingA11yOutputSkill',
    description: 'Validates accessibility of code, documentation, and CLI output (no ALL CAPS, no brackets, no emoji, etc.)'
  },
  'advising-a11y-obligations': {
    implemented: true,
    entryPoint: '../skills/advising-a11y-obligations/src/index.js',
    className: 'AdvisingA11yObligationsSkill',
    description: 'Checks accessibility legal obligations using Swiss Federal Law (Fedlex) - BehiG, EMBAG, W013, eCH-0059, kantonale Gesetze'
  },
  'auditing-accessibility': {
    implemented: true,
    entryPoint: '../skills/auditing-accessibility/src/index.js',
    className: 'AuditingAccessibilitySkill',
    description: 'Orchestrates full accessibility audits using all a11y skills (automated, screen reader, manual)'
  },
  'fetching-wcag-source': {
    implemented: true,
    entryPoint: '../skills/fetching-wcag-source/src/index.js',
    className: 'FetchingWCAGSourceSkill',
    description: 'Fetches and verifies WCAG source documents from W3C GitHub repository (w3c/wcag)'
  },
  'accessible-cli-output': {
    implemented: true,
    entryPoint: '../skills/accessible-cli-output/src/index.js',
    className: 'AccessibleCLIOutputSkill',
    description: 'Formats and validates screenreader-accessible CLI output (linear, flat text stream per CHI 2021 study)'
  }
};

// ============================================
// Version
// ============================================

export const VERSION = '0.1.0';
export const PACKAGE_NAME = '@bit-a11y/a11y-quality';

// ============================================
// Quick Start
// ============================================

/*
import { 
  generateCoverageMatrix, 
  WCAG_22_AA_BASELINE,
  WritingA11yTestsSkill,
  createWritingA11yTestsSkill
} from '@bit-a11y/a11y-quality';

// 1. Create skill instance
const skill = createWritingA11yTestsSkill({
  output: { baseDir: 'tests/a11y' },
  vsr: { enabled: true, separateFile: true, inlineSteps: true }
});

// 2. Generate tests from component code
const { files } = await skill.generateFromCode({
  type: 'code',
  component: 'LoginForm',
  selectors: ['[data-testid="email"]', '[data-testid="password"]', '[data-testid="submit"]'],
  wcagCriteria: ['1.3.1', '2.1.1', '4.1.2'],
  url: '/login'
});

// 3. Write test files
await skill.writeTestFiles(files);

// 4. Generate tests from journey description
const { files: journeyFiles } = await skill.generateFromJourney({
  type: 'journey',
  name: 'User Login',
  description: 'Navigate to login page. Fill email field. Fill password field. Click submit button.',
  wcagCriteria: ['1.3.1', '2.1.1', '3.3.2'],
  url: '/login'
});
await skill.writeTestFiles(journeyFiles);

// Scripts are run via tsx directly:
// npx tsx scripts/cli/run-checks.ts --url https://example.ch
// npx tsx scripts/cli/record-earl.ts create-sample
// npx tsx scripts/cli/fact-check.ts --explanation explanation.md --earl earl-report.json
// npx tsx scripts/cli/coverage-matrix.ts
// npx tsx scripts/cli/diff-runs.ts baseline.json current.json
// npx tsx scripts/cli/suppression-register.ts list
// npx tsx scripts/eval/eval-act.ts
// npx tsx scripts/eval/eval-seeded.ts

// 1. Generate coverage matrix from EARL reports (WCAG 2.2 AA baseline = 59 criteria)
const reports = loadEARLReports('earl-reports/');
const matrix = generateCoverageMatrix(reports, WCAG_22_AA_BASELINE);
*/