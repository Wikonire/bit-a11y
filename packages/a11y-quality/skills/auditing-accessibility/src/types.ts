/**
 * @bit-a11y/auditing-accessibility
 * Types for accessibility audit orchestration skill
 */

import type { SuppressionEntry } from '@bit-a11y/recording-a11y-results';
import type { CheckResult, CheckState } from '@bit-a11y/a11y-quality-shared';

export type { CheckResult, CheckState } from '@bit-a11y/a11y-quality-shared';
import type { ExplanationOutput } from '@bit-a11y/explaining-a11y-results';
import type { Gap, Recommendation, ObligationResult } from '@bit-a11y/advising-a11y-obligations/types';

// Re-export Gap and Recommendation for consumers
export type { Gap, Recommendation, ObligationResult };
export type { ExplanationOutput } from '@bit-a11y/explaining-a11y-results';

// ============================================
// Configuration Types
// ============================================

export type OrganizationType = 'bund' | 'kanton' | 'gemeinde' | 'oeffentliches-unternehmen' | 'privat';
export type ProjectType = 'new' | 'existing' | 'redesign';
export type ProjectScope = 'website' | 'webapp' | 'mobile' | 'document' | 'kiosk' | 'mixed';
export type WCAGTarget = '2.2-aa';
export type AuditTier = 'automated' | 'screenReader' | 'manual';
export type OutputFormat = 'html' | 'pdf' | 'json' | 'earl' | 'sarif';
export type AuditPhase = 'scope' | 'automated' | 'screenReader' | 'manual' | 'analysis' | 'explanation' | 'validation' | 'reporting';
export type AuditStatus = 'running' | 'completed' | 'failed' | 'partial' | 'cancelled';
export type PhaseStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'not_run' | 'needs_human_review';

export interface OrganizationInfo {
  type: OrganizationType;
  name: string;
  canton?: string;
  legalForm?: string;
}

export interface ProjectInfo {
  type: ProjectType;
  scope: ProjectScope;
  wcagTarget: WCAGTarget;
  urls: string[];
  components?: string[];
  journeys?: JourneyDefinition[];
  testSelectors?: string[];
  wcagCriteria?: string[];
}

export interface JourneyDefinition {
  name: string;
  description: string;
  steps: JourneyStep[];
}

export interface JourneyStep {
  action: 'navigate' | 'click' | 'fill' | 'select' | 'wait' | 'assert';
  target?: string;
  value?: string;
  expected?: string;
}

export interface TiersConfig {
  automated: boolean;
  screenReader: boolean;
  manual: boolean;
}

export interface ScheduleConfig {
  automatedFrequency?: 'commit' | 'daily' | 'weekly';
  screenReaderFrequency?: 'nightly' | 'weekly';
  manualFrequency?: 'pre-release' | 'quarterly';
}

export interface AuditReportOutputConfig {
  formats: OutputFormat[];
  executiveSummary: boolean;
  technicalReport: boolean;
  accessibilityStatement: boolean;
  remediationRoadmap: boolean;
}

export interface AuditConfig {
  organization: OrganizationInfo;
  project: ProjectInfo;
  tiers: TiersConfig;
  schedule?: ScheduleConfig;
  output: AuditReportOutputConfig;
}

// ============================================
// Input/Output Types
// ============================================

export interface AuditInput {
  config: AuditConfig;
  existingEarlReports?: string[];
  suppressions?: SuppressionEntry[];
}

export interface AuditOutput {
  auditId: string;
  startedAt: string;
  completedAt?: string;
  status: AuditStatus;
  config: AuditConfig;
  phases: AuditPhaseResult[];
  coverageMatrix: CoverageMatrix;
  gaps: Gap[];
  suppressions: SuppressionEntry[];
  reports: AuditReports;
  explanations: ExplanationOutput;
  obligations?: ObligationResult;
  overallState: CheckState;
  missingMandatoryChecks: CheckResult[];
  incompleteChecks: CheckResult[];
}

export interface AuditPhaseResult {
  phase: AuditPhase;
  status: PhaseStatus;
  startedAt: string;
  completedAt?: string;
  earlReportPath?: string;
  errors?: string[];
  warnings?: string[];
  state?: CheckState;
  reason?: string;
}

export interface AuditReports {
  executiveSummary?: string;
  technicalReport?: string;
  accessibilityStatement?: string;
  remediationRoadmap?: string;
  earlReport: string;
  earlReportContent?: Record<string, unknown>; // Inline EARL content for environments without filesystem
  sarifReport?: string;
}

// ============================================
// Coverage Matrix Types
// ============================================

export interface CoverageCategory {
  category: 'automatic' | 'manual' | 'screenReader' | 'mixed' | 'untested';
  criteriaCount: number;
  tested: number;
  passed: number;
  failed: number;
  gaps: number;
  criteria: string[];
}

export interface CoverageMatrix {
  categories: CoverageCategory[];
  summary: {
    totalCriteria: number;
    totalTested: number;
    totalPassed: number;
    totalFailed: number;
    totalGaps: number;
    coveragePercent: number;
  };
}

// ============================================
// Remediation Roadmap Types
// ============================================

export type Priority = 'critical' | 'high' | 'medium' | 'low';
export type Effort = 'low' | 'medium' | 'high';

export interface RemediationItem {
  priority: Priority;
  criteria: string[];
  legalBasis: string[];
  effort: Effort;
  owner?: string;
  targetDate?: string;
  description: string;
}

export interface RemediationRoadmap {
  items: RemediationItem[];
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

// ============================================
// MCP Tool Types
// ============================================

export interface RunAuditInput {
  config: AuditConfig;
  allowedOrigins?: string[];
  existingEarlReports?: string[];
  suppressions?: SuppressionEntry[];
  execute?: boolean;  // If true, actually run Playwright/axe-core/Guidepup tests inline
  executionOptions?: {
    timeout?: number;        // Test timeout in ms (default: 60000)
    headless?: boolean;      // Run headless (default: true)
    workers?: number;        // Parallel workers (default: 1)
    retries?: number;        // Retry failed tests (default: 0)
  };
}

export interface GetAuditStatusInput {
  auditId: string;
}

export interface GetAuditResultsInput {
  auditId: string;
  format?: 'json' | 'summary';
}

export interface GetGapsInput {
  auditId: string;
  severity?: Priority[];
}

export interface GenerateReportInput {
  auditId: string;
  type: 'executive' | 'technical' | 'accessibility-statement' | 'remediation' | 'all';
  format?: OutputFormat;
}

export interface ListAuditsInput {
  status?: AuditStatus;
  organization?: string;
  limit?: number;
  offset?: number;
}

export interface CancelAuditInput {
  auditId: string;
}

// ============================================
// Internal Types
// ============================================

export interface AuditRun {
  id: string;
  config: AuditConfig;
  status: AuditStatus;
  startedAt: string;
  completedAt?: string;
  phases: AuditPhaseResult[];
  currentPhase?: AuditPhase;
  earlReports: string[];
  earlReportContent?: Record<string, unknown>; // Inline EARL report content for environments without filesystem
  suppressions: SuppressionEntry[];
  coverageMatrix?: CoverageMatrix;
  gaps?: Gap[];
  explanations?: ExplanationOutput;
  reports?: AuditReports;
  error?: string;
  metadata?: Record<string, unknown>;
  // Extended properties for audit orchestration
  obligations?: ObligationResult;
  generatedTestFiles?: string[];
  input?: Pick<RunAuditInput, 'execute' | 'executionOptions' | 'allowedOrigins'>;
}

// ============================================
// Factory Functions
// ============================================

export const DEFAULT_AUDIT_CONFIG: AuditConfig = {
  organization: {
    type: 'bund',
    name: 'Unknown',
  },
  project: {
    type: 'new',
    scope: 'website',
    wcagTarget: '2.2-aa',
    urls: [],
  },
  tiers: {
    automated: true,
    screenReader: true,
    manual: true,
  },
  output: {
    formats: ['html', 'json', 'earl'],
    executiveSummary: true,
    technicalReport: true,
    accessibilityStatement: true,
    remediationRoadmap: true,
  },
};

export function createDefaultAuditConfig(overrides: Partial<AuditConfig> = {}): AuditConfig {
  return { ...DEFAULT_AUDIT_CONFIG, ...overrides };
}