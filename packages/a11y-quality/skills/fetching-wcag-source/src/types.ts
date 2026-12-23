/**
 * @bit-a11y/fetching-wcag-source
 * Types for fetching and verifying WCAG source documents
 */

// ============================================
// Snapshot Types
// ============================================

export interface WCAGSnapshotCriterion {
  number: string;
  handle: string;
  title: string;
  level: 'A' | 'AA' | 'AAA';
  text: string;
  subPoints: Array<{ handle: string; text: string }>;
  notes: string[];
  sourceFile: string;
  sourceVersion: '20' | '21' | '22';
}

// ============================================
// Core WCAG Types
// ============================================

export type WCAGVersion = '2.0' | '2.1' | '2.2';
export type ConformanceLevel = 'A' | 'AA' | 'AAA';
export type ChangeStatus = 'Unchanged' | 'Changed' | 'New' | 'Removed';

// ============================================
// Error Types (Decision 11.1)
// ============================================

export class WcagSourceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly criterion?: string,
    public readonly version?: WCAGVersion
  ) {
    super(message);
    this.name = 'WcagSourceError';
  }

  static criterionNotFound(criterion: string, version: WCAGVersion): WcagSourceError {
    return new WcagSourceError(
      `Criterion not found: ${criterion} in WCAG ${version}`,
      'CRITERION_NOT_FOUND',
      criterion,
      version
    );
  }

  static invalidCriterionFormat(input: string): WcagSourceError {
    return new WcagSourceError(
      `Invalid criterion format: ${input}. Expected format: X.Y.Z`,
      'INVALID_CRITERION_FORMAT',
      input
    );
  }

  static networkError(message: string): WcagSourceError {
    return new WcagSourceError(message, 'NETWORK_ERROR');
  }

  static parseError(criterion: string, message: string): WcagSourceError {
    return new WcagSourceError(
      `Failed to parse criterion ${criterion}: ${message}`,
      'PARSE_ERROR',
      criterion
    );
  }

  static cacheError(message: string): WcagSourceError {
    return new WcagSourceError(message, 'CACHE_ERROR');
  }

  static rateLimited(retryAfter?: number): WcagSourceError {
    const msg = retryAfter
      ? `GitHub rate limit exceeded. Retry after ${retryAfter}s`
      : 'GitHub rate limit exceeded';
    return new WcagSourceError(msg, 'RATE_LIMITED');
  }
}

export function isWcagSourceError(error: unknown): error is WcagSourceError {
  return error instanceof WcagSourceError;
}

export interface WCAGSuccessCriterion {
  number: string;
  handle: string;
  title: string;
  level: ConformanceLevel;
  change: ChangeStatus;
  text: string;
  subPoints: SubPoint[];
  notes: string[];
  understandingUrl: string;
  techniques: TechniqueRef[];
}

export interface SubPoint {
  handle: string;
  text: string;
}

export interface TechniqueRef {
  id: string;
  technology: 'html' | 'css' | 'aria' | 'general' | 'svg' | 'pdf' | 'flash' | 'silverlight';
  type: 'sufficient' | 'advisory' | 'failure';
  title: string;
}

export interface WCAGUnderstandingDoc {
  criterionNumber: string;
  criterionHandle: string;
  sections: UnderstandingSection[];
}

export interface UnderstandingSection {
  id: string;
  title: string;
  content: string;
}

export interface WCAGTechnique {
  id: string;
  technology: string;
  type: 'sufficient' | 'advisory' | 'failure';
  title: string;
  description: string;
  applicability: string[];
  examples: TechniqueExample[];
  tests: TechniqueTest[];
  relatedTechniques: string[];
}

export interface TechniqueExample {
  title: string;
  code: string;
  description: string;
}

export interface TechniqueTest {
  procedure: string[];
  expectedResults: string[];
}

// ============================================
// Input/Output Types
// ============================================

export interface FetchInput {
  version?: WCAGVersion;
  criteria?: string[];
  includeUnderstanding?: boolean;
  includeTechniques?: boolean;
  technologies?: string[];
  forceRefresh?: boolean;
}

export interface FetchResult {
  version: string;
  fetchedAt: string;
  criteria: WCAGSuccessCriterion[];
  cacheStatus: 'hit' | 'miss' | 'updated';
  errors: string[];
  source: {
    origin: 'wcag-snapshot';
    source: string;
    sourceUrl: string;
    extractedAt: string;
    wcagVersion: string;
    totalCriteriaInSnapshot: number;
    versionsScanned: string[];
  };
}

export interface FetchAllCriteriaInput {
  version?: WCAGVersion;
  level?: ConformanceLevel;
  forceRefresh?: boolean;
}

export interface FetchAllCriteriaResult {
  version: string;
  level: ConformanceLevel;
  criteria: WCAGSuccessCriterion[];
  count: number;
  fetchedAt: string;
  errors: string[];
  source: {
    origin: 'wcag-snapshot';
    source: string;
    sourceUrl: string;
    extractedAt: string;
    wcagVersion: string;
    totalCriteriaInSnapshot: number;
    versionsScanned: string[];
  };
}

export interface FetchUnderstandingInput {
  criterion: string;
  version?: WCAGVersion;
}

export interface FetchTechniquesInput {
  criterion: string;
  version?: WCAGVersion;
  technologies?: string[];
}

export interface VerifyToolkitInput {
  version?: WCAGVersion;
  level?: ConformanceLevel;
}

export interface VerifyToolkitResult {
  version: string;
  level: ConformanceLevel;
  totalExpected: number;
  totalActual: number;
  matches: number;
  mismatches: VerificationMismatch[];
  missing: string[];
  extra: string[];
  expectedRemovals: string[]; // Criteria intentionally removed in this version (e.g., 4.1.1 in WCAG 2.2)
  verifiedAt: string;
}

export interface VerificationMismatch {
  criterion: string;
  field: 'number' | 'title' | 'level' | 'text' | 'change' | 'handle';
  expected: string;
  actual: string;
  severity: 'error' | 'warning';
}

export interface CheckUpdatesResult {
  version: string;
  checkedAt: string;
  state: 'not_run';
  implemented: false;
  reason: string;
}

export interface CacheStatus {
  version: string;
  criteriaCount: number;
  understandingCount: number;
  techniquesCount: number;
  cacheSizeBytes: number;
  fetchedAt: string;
  lastVerifiedAt?: string;
  cacheDir: string;
}

// ============================================
// MCP Tool Input Types
// ============================================

export interface FetchCriterionInput {
  criterion: string;
  version?: WCAGVersion;
  includeUnderstanding?: boolean;
}

export interface FetchAllCriteriaInputMCP {
  version?: WCAGVersion;
  level?: ConformanceLevel;
  forceRefresh?: boolean;
}

export interface FetchUnderstandingInputMCP {
  criterion: string;
  version?: WCAGVersion;
}

export interface FetchTechniquesInputMCP {
  criterion: string;
  version?: WCAGVersion;
  technologies?: string[];
}

export interface VerifyToolkitInputMCP {
  version?: WCAGVersion;
  level?: ConformanceLevel;
}

export interface CheckUpdatesInputMCP {
  version?: WCAGVersion;
}

export interface GetCacheStatusInputMCP {
  version?: WCAGVersion;
}

// ============================================
// GitHub Source Types
// ============================================

export interface GitHubFile {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string;
  type: 'file' | 'dir';
}

export interface GitHubRepoInfo {
  name: string;
  full_name: string;
  default_branch: string;
  updated_at: string;
}

// ============================================
// Cache Types
// ============================================

export interface CacheManifest {
  version: string;
  fetchedAt: string;
  etag?: string;
  lastModified?: string;
  criteria: CacheEntry[];
  understanding: CacheEntry[];
  techniques: CacheEntry[];
}

export interface CacheEntry {
  key: string;
  path: string;
  fetchedAt: string;
  etag?: string;
  size: number;
}

// ============================================
// Helper Functions
// ============================================

export function criterionNumberToHandle(number: string): string {
  const map: Record<string, string> = {
    '1.1.1': 'non-text-content',
    '1.2.1': 'audio-only-and-video-only-prerecorded',
    '1.2.2': 'captions-prerecorded',
    '1.2.3': 'audio-description-or-media-alternative-prerecorded',
    '1.2.4': 'captions-live',
    '1.2.5': 'audio-description-prerecorded',
    '1.2.6': 'sign-language-prerecorded',
    '1.2.7': 'extended-audio-description-prerecorded',
    '1.2.8': 'media-alternative-prerecorded',
    '1.3.1': 'info-and-relationships',
    '1.3.2': 'meaningful-sequence',
    '1.3.3': 'sensory-characteristics',
    '1.3.4': 'orientation',
    '1.3.5': 'identify-input-purpose',
    '1.3.6': 'identify-purpose',
    '1.4.1': 'use-of-color',
    '1.4.2': 'audio-control',
    '1.4.3': 'contrast-minimum',
    '1.4.4': 'resize-text',
    '1.4.5': 'images-of-text',
    '1.4.10': 'reflow',
    '1.4.11': 'non-text-contrast',
    '1.4.12': 'text-spacing',
    '1.4.13': 'content-on-hover-or-focus',
    '2.1.1': 'keyboard',
    '2.1.2': 'no-keyboard-trap',
    '2.1.4': 'character-key-shortcuts',
    '2.2.1': 'timing-adjustable',
    '2.2.2': 'pause-stop-hide',
    '2.2.3': 'no-timing',
    '2.2.4': 'interruptions',
    '2.2.5': 're-authenticating',
    '2.2.6': 'timeouts',
    '2.3.1': 'three-flashes-or-below-threshold',
    '2.3.2': 'three-flashes',
    '2.3.3': 'animation-from-interactions',
    '2.4.1': 'bypass-blocks',
    '2.4.2': 'page-titled',
    '2.4.3': 'focus-order',
    '2.4.4': 'link-purpose-in-context',
    '2.4.5': 'multiple-ways',
    '2.4.6': 'headings-and-labels',
    '2.4.7': 'focus-visible',
    '2.4.11': 'focus-not-obscured-minimum',
    '2.4.12': 'focus-not-obscured-enhanced',
    '2.4.13': 'focus-appearance',
    '2.5.1': 'pointer-gestures',
    '2.5.2': 'pointer-cancellation',
    '2.5.3': 'label-in-name',
    '2.5.4': 'motion-actuation',
    '2.5.5': 'target-size',
    '2.5.6': 'concurrent-input-mechanisms',
    '2.5.7': 'dragging-movements',
    '2.5.8': 'target-size-minimum',
    '3.1.1': 'language-of-page',
    '3.1.2': 'language-of-parts',
    '3.1.3': 'unusual-words',
    '3.1.4': 'abbreviations',
    '3.1.5': 'reading-level',
    '3.1.6': 'pronunciation',
    '3.2.1': 'on-focus',
    '3.2.2': 'on-input',
    '3.2.3': 'consistent-navigation',
    '3.2.4': 'consistent-identification',
    '3.2.5': 'change-on-request',
    '3.2.6': 'consistent-help',
    '3.3.1': 'error-identification',
    '3.3.2': 'labels-or-instructions',
    '3.3.3': 'error-suggestion',
    '3.3.4': 'error-prevention-legal-financial-data',
    '3.3.5': 'help',
    '3.3.6': 'error-prevention-all',
    '3.3.7': 'accessible-authentication-minimum',
    '3.3.8': 'accessible-authentication-enhanced',
    '4.1.1': 'parsing',
    '4.1.2': 'name-role-value',
    '4.1.3': 'status-messages',
  };
  return map[number] || number.replace(/\./g, '-').toLowerCase();
}

export function handleToCriterionNumber(handle: string): string | null {
  const reverseMap: Record<string, string> = {
    'non-text-content': '1.1.1',
    'audio-only-and-video-only-prerecorded': '1.2.1',
    'captions-prerecorded': '1.2.2',
    'audio-description-or-media-alternative-prerecorded': '1.2.3',
    'captions-live': '1.2.4',
    'audio-description-prerecorded': '1.2.5',
    'sign-language-prerecorded': '1.2.6',
    'extended-audio-description-prerecorded': '1.2.7',
    'media-alternative-prerecorded': '1.2.8',
    'info-and-relationships': '1.3.1',
    'meaningful-sequence': '1.3.2',
    'sensory-characteristics': '1.3.3',
    'orientation': '1.3.4',
    'identify-input-purpose': '1.3.5',
    'identify-purpose': '1.3.6',
    'use-of-color': '1.4.1',
    'audio-control': '1.4.2',
    'contrast-minimum': '1.4.3',
    'resize-text': '1.4.4',
    'images-of-text': '1.4.5',
    'reflow': '1.4.10',
    'non-text-contrast': '1.4.11',
    'text-spacing': '1.4.12',
    'content-on-hover-or-focus': '1.4.13',
    'keyboard': '2.1.1',
    'no-keyboard-trap': '2.1.2',
    'character-key-shortcuts': '2.1.4',
    'timing-adjustable': '2.2.1',
    'pause-stop-hide': '2.2.2',
    'no-timing': '2.2.3',
    'interruptions': '2.2.4',
    're-authenticating': '2.2.5',
    'timeouts': '2.2.6',
    'three-flashes-or-below-threshold': '2.3.1',
    'three-flashes': '2.3.2',
    'animation-from-interactions': '2.3.3',
    'bypass-blocks': '2.4.1',
    'page-titled': '2.4.2',
    'focus-order': '2.4.3',
    'link-purpose-in-context': '2.4.4',
    'multiple-ways': '2.4.5',
    'headings-and-labels': '2.4.6',
    'focus-visible': '2.4.7',
    'focus-not-obscured-minimum': '2.4.11',
    'focus-not-obscured-enhanced': '2.4.12',
    'focus-appearance': '2.4.13',
    'pointer-gestures': '2.5.1',
    'pointer-cancellation': '2.5.2',
    'label-in-name': '2.5.3',
    'motion-actuation': '2.5.4',
    'target-size': '2.5.5',
    'concurrent-input-mechanisms': '2.5.6',
    'dragging-movements': '2.5.7',
    'target-size-minimum': '2.5.8',
    'language-of-page': '3.1.1',
    'language-of-parts': '3.1.2',
    'unusual-words': '3.1.3',
    'abbreviations': '3.1.4',
    'reading-level': '3.1.5',
    'pronunciation': '3.1.6',
    'on-focus': '3.2.1',
    'on-input': '3.2.2',
    'consistent-navigation': '3.2.3',
    'consistent-identification': '3.2.4',
    'change-on-request': '3.2.5',
    'consistent-help': '3.2.6',
    'error-identification': '3.3.1',
    'labels-or-instructions': '3.3.2',
    'error-suggestion': '3.3.3',
    'error-prevention-legal-financial-data': '3.3.4',
    'help': '3.3.5',
    'error-prevention-all': '3.3.6',
    'accessible-authentication-minimum': '3.3.7',
    'accessible-authentication-enhanced': '3.3.8',
    'parsing': '4.1.1',
    'name-role-value': '4.1.2',
    'status-messages': '4.1.3',
  };
  return reverseMap[handle] || null;
}

// WCAG_22_AA_CRITERIA and WCAG_22_AA_COUNT are re-exported from @bit-a11y/a11y-quality-shared
// See shared/src/wcag/criteria-registry.ts for the canonical definition
// wcag22-aa = 55 criteria (31 A, 24 AA, 0 AAA)
// ech0059-v3 = 50 criteria (includes 4.1.1)