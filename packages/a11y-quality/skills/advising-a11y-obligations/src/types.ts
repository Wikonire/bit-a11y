/**
 * @bit-a11y/advising-a11y-obligations
 * Types for legal obligation checking skill
 */

import type { FedlexReference } from '@bit-a11y/fedlex-lookup';

// ============================================
// Organization Types
// ============================================

export type OrganizationType =
  | 'bund'
  | 'kanton'
  | 'gemeinde'
  | 'oeffentliches-unternehmen'
  | 'privat';

export type ProjectType = 'new' | 'existing' | 'redesign';
export type ProjectScope = 'website' | 'webapp' | 'mobile' | 'document' | 'kiosk' | 'mixed';
export type WCAGTarget = '2.1-aa' | '2.2-aa';
export type Language = 'de' | 'fr' | 'it';

// ============================================
// Input Types
// ============================================

export interface OrganizationInfo {
  type: OrganizationType;
  name: string;
  canton?: string;
  legalForm?: string;
  mandate?: string;
}

export interface ProjectInfo {
  type: ProjectType;
  scope: ProjectScope;
  wcagTarget: WCAGTarget;
}

export interface ObligationCheckInput {
  organization: OrganizationInfo;
  project?: ProjectInfo;
  language?: Language;
}

export interface DeadlinesInput {
  laws?: string[];
  organization?: OrganizationInfo;
  language?: Language;
}

export interface GapAnalysisInput {
  earlReportPath: string;
  organization: OrganizationInfo;
  project?: ProjectInfo;
  language?: Language;
}

export interface LawDetailsInput {
  srNumber: string;
  article?: string;
  language?: Language;
  date?: string;
}

export interface ListLawsInput {
  category?: 'all' | 'at-crp' | 'ict' | 'procurement' | 'social';
  language?: Language;
}

// ============================================
// Output Types
// ============================================

export interface ApplicableArticle {
  number: string;
  title: { de: string; fr: string; it: string };
  text: { de: string; fr: string; it: string };
  requirement: 'mandatory' | 'recommended' | 'conditional';
  wcagMapping?: string[];
  eliId?: string;
}

export interface ApplicableLaw {
  srNumber: string;
  eliId: string;
  title: { de: string; fr: string; it: string };
  abbreviation: { de: string; fr: string; it: string };
  articles: ApplicableArticle[];
  status: 'in_force' | 'upcoming' | 'repealed';
  category: 'at-crp' | 'ict' | 'procurement' | 'social' | 'general';
}

export interface Deadline {
  law: string;
  lawAbbreviation: { de: string; fr: string; it: string };
  article: string;
  requirement: string;
  deadline: string;
  status: 'passed' | 'upcoming' | 'ongoing';
  daysRemaining?: number;
  source: string;
  unverified?: boolean;
}

export interface WCAGCriterionRef {
  criterion: string;
  title: string;
  level: 'A' | 'AA' | 'AAA';
  legalBasis: string[];
  mandatory: boolean;
  sourceArticles: string[];
}

export interface Gap {
  criterion: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  legalBasis: string;
  recommendation: string;
  effort: 'low' | 'medium' | 'high';
}

export interface Recommendation {
  priority: 'immediate' | 'short-term' | 'medium-term' | 'long-term';
  action: string;
  legalBasis: string;
  effort: 'low' | 'medium' | 'high';
  wcagCriteria?: string[];
}

export type DataQuality =
  | 'complete'                    // All applicable laws found (federal + canton if in DB)
  | 'partial'                     // Some laws found but gaps remain (e.g. Fedlex fetch failed for one law)
  | 'kein-kantonales-gesetz'      // Canton explicitly has no own accessibility law (EBGB source, e.g. ZH)
  | 'kanton-nicht-erfasst'        // Canton not in CANTONAL_LAW_MAPPINGS yet (data gap)
  | 'bund-ohne-treffer'           // Federal laws expected but none found (error - BehiG Art. 6/8, DigiV, W013)
  | 'kanton-ohne-angabe'          // Type kanton/gemeinde but no canton specified (input error)
  | 'privat-mit-oeffentlicher-aufgabe'; // Private with public mandate - BehiG Art. 6 applies

export interface ObligationResult {
  organization: OrganizationInfo;
  project?: ProjectInfo;
  applicableLaws: ApplicableLaw[];
  deadlines: Deadline[];
  requiredCriteria: WCAGCriterionRef[];
  gaps: Gap[];
  recommendations: Recommendation[];
  checkedAt: string;
  language: Language;
  dataQuality: DataQuality;
}

export interface DeadlinesResult {
  deadlines: Deadline[];
  summary: {
    total: number;
    passed: number;
    upcoming: number;
    ongoing: number;
  };
}

export interface GapAnalysisResult {
  organization: OrganizationInfo;
  project?: ProjectInfo;
  earlReportPath: string;
  gaps: Gap[];
  passedCriteria: WCAGCriterionRef[];
  missingCriteria: WCAGCriterionRef[];
  recommendations: Recommendation[];
  summary: {
    totalRequired: number;
    passed: number;
    failed: number;
    notTested: number;
    criticalGaps: number;
    highGaps: number;
  };
}

export interface LawDetailsResult {
  law: ApplicableLaw;
  article?: ApplicableArticle;
  references?: FedlexReference[];
}

export interface ListLawsResult {
  laws: {
    srNumber: string;
    title: { de: string; fr: string; it: string };
    abbreviation: { de: string; fr: string; it: string };
    category: string;
    status: string;
  }[];
}

// ============================================
// Configuration Types
// ============================================

export interface AdvisingConfig {
  cacheTtlMs: number;
  defaultLanguage: Language;
  includeUpcomingDeadlines: boolean;
  includeCantonalLaws: boolean;
  wcagBaseline: WCAGTarget;
  fedlexBaseUrl: string;
}

export const DEFAULT_ADVISING_CONFIG: AdvisingConfig = {
  cacheTtlMs: 1000 * 60 * 60 * 24, // 24 hours
  defaultLanguage: 'de',
  includeUpcomingDeadlines: true,
  includeCantonalLaws: true,
  wcagBaseline: '2.2-aa',
  fedlexBaseUrl: 'https://www.fedlex.admin.ch',
};

// ============================================
// Internal Mapping Types
// ============================================

export interface LawArticleMapping {
  srNumber: string;
  articleNumber: string;
  requirement: 'mandatory' | 'recommended' | 'conditional';
  wcagCriteria: string[];
  appliesTo: OrganizationType[];
  projectTypes: ProjectType[];
  scopes: ProjectScope[];
  note?: string;
  unverified?: boolean;
}

export interface DeadlineMapping {
  srNumber: string;
  articleNumber: string;
  requirement: string;
  deadline: string;
  status: 'fixed' | 'relative-to-project-start';
  appliesTo: OrganizationType[];
  note?: string;
  unverified?: boolean;
}

export interface CantonalLawMapping {
  canton: string;
  srNumber: string;
  title: { de: string; fr: string; it: string };
  abbreviation: { de: string; fr: string; it: string };
  keyArticles: string[];
  eliId?: string;
  url?: string;
  verified?: boolean;
  note?: string;
}

// ============================================
// EARL 1.0 Types (for gap analysis)
// ============================================

export interface EARLReport {
  '@context': string | Record<string, string | Record<string, string>>;
  '@graph': EARLAssertion[];
}

export interface EARLAssertion {
  '@type': 'earl:Assertion';
  '@id'?: string;
  'earl:subject': EARLSubject;
  'earl:test': EARLTestCase;
  'earl:result': EARLResult;
  'earl:mode': string;
  'dct:date': string;
}

export interface EARLSubject {
  '@type': string;
  '@id'?: string;
  'dct:title'?: string;
  'dct:description'?: string;
}

export interface EARLTestCase {
  '@type': 'earl:TestCase';
  '@id'?: string;
  'dct:title'?: string;
  'dct:description'?: string;
}

export interface EARLResult {
  '@type': 'earl:TestResult';
  'earl:outcome': 'earl:passed' | 'earl:failed' | 'earl:cantTell' | 'earl:inapplicable' | 'earl:untested';
  'earl:pointer'?: string;
  'earl:info'?: string;
}

export interface EARLOutcome {
  'earl:outcome': string;
}