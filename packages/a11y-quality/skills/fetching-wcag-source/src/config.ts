/**
 * @bit-a11y/fetching-wcag-source
 * Configuration for WCAG source fetching
 */

import type { WCAGVersion, ConformanceLevel } from './types.js';

// ============================================
// GitHub Repository Configuration
// ============================================

export const GITHUB_REPO = {
  owner: 'w3c',
  repo: 'wcag',
  branch: 'main',
} as const;

export const GITHUB_RAW_BASE = `https://raw.githubusercontent.com/${GITHUB_REPO.owner}/${GITHUB_REPO.repo}/${GITHUB_REPO.branch}`;
export const GITHUB_API_BASE = `https://api.github.com/repos/${GITHUB_REPO.owner}/${GITHUB_REPO.repo}`;

// ============================================
// File Path Patterns
// ============================================

export const FILE_PATTERNS = {
  // Success Criteria: guidelines/sc/{version}/{handle}.html
  sc: (version: WCAGVersion, handle: string) =>
    `${GITHUB_RAW_BASE}/guidelines/sc/${versionToFolder(version)}/${handle}.html`,

  // Understanding: understanding/{version}/{handle}.html
  understanding: (version: WCAGVersion, handle: string) =>
    `${GITHUB_RAW_BASE}/understanding/${versionToFolder(version)}/${handle}.html`,

  // Techniques: techniques/{technology}/{technique-id}.html
  technique: (technology: string, techniqueId: string) =>
    `${GITHUB_RAW_BASE}/techniques/${technology}/${techniqueId}.html`,

  // Index file for listing all SC
  index: (_version: WCAGVersion) =>
    `${GITHUB_RAW_BASE}/guidelines/index.html`,

  // GitHub API for directory listing
  apiScDir: (version: WCAGVersion) =>
    `${GITHUB_API_BASE}/contents/guidelines/sc/${versionToFolder(version)}`,
  apiUnderstandingDir: (version: WCAGVersion) =>
    `${GITHUB_API_BASE}/contents/understanding/${versionToFolder(version)}`,
  apiTechniquesDir: (technology: string) =>
    `${GITHUB_API_BASE}/contents/techniques/${technology}`,
} as const;

export function versionToFolder(version: WCAGVersion): string {
  switch (version) {
    case '2.0': return '20';
    case '2.1': return '21';
    case '2.2': return '22';
    default: return '22';
  }
}

// Criteria introduced in WCAG 2.1 (not in 2.0)
const WCAG_21_NEW_CRITERIA = new Set([
  '1.3.4', '1.3.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
  '2.1.4', '2.2.6', '2.3.3',
  '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6',
  '3.2.5',
  '4.1.3',
]);

// Criteria introduced in WCAG 2.2 (not in 2.1)
// Only A/AA criteria listed here. 2.4.12, 2.4.13, 3.3.9 are AAA.
const WCAG_22_NEW_CRITERIA = new Set([
  '2.4.11',
  '2.5.7', '2.5.8',
  '3.2.6', '3.3.7', '3.3.8',
]);

// AAA criteria introduced in WCAG 2.2
const WCAG_22_NEW_AAA_CRITERIA = new Set([
  '2.4.12', '2.4.13',
  '3.3.9',
]);

// Criteria removed in WCAG 2.2
export const WCAG_22_REMOVED_CRITERIA = new Set([
  '4.1.1', // Parsing - removed in WCAG 2.2 (obsolete)
]);

export function getCriterionSourceVersion(criterion: string): '20' | '21' | '22' | 'removed' {
  if (WCAG_22_REMOVED_CRITERIA.has(criterion)) return 'removed';
  if (WCAG_22_NEW_CRITERIA.has(criterion)) return '22';
  if (WCAG_22_NEW_AAA_CRITERIA.has(criterion)) return '22';
  if (WCAG_21_NEW_CRITERIA.has(criterion)) return '21';
  return '20';
}

export function isCriterionRemovedInVersion(criterion: string, version: WCAGVersion): boolean {
  if (version === '2.2') {
    return WCAG_22_REMOVED_CRITERIA.has(criterion);
  }
  return false;
}

// ============================================
// Cache Configuration
// ============================================

export const CACHE_CONFIG = {
  // Base cache directory
  baseDir: (() => {
    const home = process.env['HOME'] || process.env['USERPROFILE'] || '.';
    return `${home}/.cache/bit-a11y/wcag-source`;
  })(),

  // TTL in milliseconds
  ttl: {
    sc: 7 * 24 * 60 * 60 * 1000,           // 7 days
    understanding: 7 * 24 * 60 * 60 * 1000, // 7 days
    techniques: 30 * 24 * 60 * 60 * 1000,   // 30 days
    index: 24 * 60 * 60 * 1000,             // 1 day
  },

  // Subdirectories
  subDirs: {
    sc: 'sc',
    understanding: 'understanding',
    techniques: 'techniques',
    manifest: 'manifest.json',
    verification: 'verification-report.json',
  },

  // Manifest file
  manifestFile: 'manifest.json',
} as const;

// ============================================
// Fetch Defaults
// ============================================

export const FETCH_DEFAULTS = {
  version: '2.2' as WCAGVersion,
  level: 'AA' as ConformanceLevel,
  includeUnderstanding: true,
  includeTechniques: false,
  technologies: ['html', 'aria', 'css', 'general'] as const,
  timeout: 60000, // 60 seconds
  maxRetries: 3,
  retryDelay: 1000,
} as const;

// ============================================
// Rate Limiting
// ============================================

export const RATE_LIMITS = {
  // GitHub API: 5000 req/hour with token, 60 without
  githubApi: {
    authenticated: 5000,
    unauthenticated: 60,
    windowMs: 60 * 60 * 1000,
  },
  // Raw GitHub: no official limit but be respectful
  rawGitHub: {
    maxConcurrent: 5,
    delayBetweenBatches: 100,
  },
} as const;

// ============================================
// HTTP Headers
// ============================================

export const HTTP_HEADERS = {
  'User-Agent': 'bit-a11y/fetching-wcag-source (+https://github.com/bit-a11y)',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
} as const;

// ============================================
// Re-export helpers from types
// ============================================

import {
  WCAG_22_AA_BASELINE,
  ECH0059_V3_BASELINE,
  getAllWCAG22CriterionIds,
} from '@bit-a11y/a11y-quality-shared';

// WCAG 2.2 AA baseline: 55 criteria (31 A, 24 AA, 0 AAA)
export const WCAG_22_AA_CRITERIA = WCAG_22_AA_BASELINE.map(criterion => criterion.id);
export const WCAG_22_AA_COUNT = WCAG_22_AA_CRITERIA.length;

// eCH-0059 V3 baseline: 50 criteria (includes 4.1.1)
export const ECH0059_V3_CRITERIA = ECH0059_V3_BASELINE.map(criterion => criterion.id);
export const ECH0059_V3_COUNT = ECH0059_V3_CRITERIA.length;

// All WCAG 2.2 criteria (A, AA, AAA) - for fetch validation before network call
export const WCAG_22_ALL_CRITERIA = getAllWCAG22CriterionIds();
export const WCAG_22_ALL_COUNT = WCAG_22_ALL_CRITERIA.length;

export { criterionNumberToHandle, handleToCriterionNumber } from './types.js';
export { criterionExistsInVersion } from '@bit-a11y/a11y-quality-shared';

// ============================================
// Criterion Level Mapping (for GitHub Understanding docs which don't include level in title)
// ============================================

export const CRITERION_LEVEL: Record<string, 'A' | 'AA' | 'AAA'> = {
  // Level A (25 criteria)
  '1.1.1': 'A', '1.2.1': 'A', '1.2.2': 'A', '1.2.3': 'A', '1.3.1': 'A', '1.3.2': 'A', '1.3.3': 'A', '1.4.1': 'A', '1.4.2': 'A',
  '2.1.1': 'A', '2.1.2': 'A', '2.2.1': 'A', '2.2.2': 'A', '2.3.1': 'A', '2.4.1': 'A', '2.4.2': 'A', '2.4.3': 'A', '2.4.4': 'A', '2.5.1': 'A', '2.5.2': 'A', '2.5.3': 'A', '2.5.4': 'A',
  '3.1.1': 'A', '3.2.1': 'A', '3.2.2': 'A', '3.3.1': 'A', '3.3.2': 'A', '4.1.2': 'A', '4.1.3': 'A',
  // Level AA (13 criteria)
  '1.2.4': 'AA', '1.2.5': 'AA', '1.3.4': 'AA', '1.3.5': 'AA', '1.4.3': 'AA', '1.4.4': 'AA', '1.4.5': 'AA', '1.4.10': 'AA', '1.4.11': 'AA', '1.4.12': 'AA', '1.4.13': 'AA',
  '2.4.5': 'AA', '2.4.6': 'AA', '2.4.7': 'AA', '2.4.11': 'AA', '2.5.5': 'AA', '2.5.7': 'AA',
  '3.1.2': 'AA', '3.2.3': 'AA', '3.2.4': 'AA', '3.3.3': 'AA', '3.3.4': 'AA',
  // Level AAA (28 criteria)
  '1.2.6': 'AAA', '1.2.7': 'AAA', '1.2.8': 'AAA', '1.2.9': 'AAA',
  '1.3.6': 'AAA', '1.4.6': 'AAA', '1.4.7': 'AAA', '1.4.8': 'AAA', '1.4.9': 'AAA',
  '2.1.3': 'AAA', '2.2.3': 'AAA', '2.2.4': 'AAA', '2.2.5': 'AAA', '2.2.6': 'AAA', '2.3.2': 'AAA', '2.3.3': 'AAA',
  '2.4.8': 'AAA', '2.4.9': 'AAA', '2.4.10': 'AAA', '2.4.12': 'AAA', '2.4.13': 'AAA',
  '2.5.6': 'AAA', '2.5.8': 'AAA', '3.1.3': 'AAA', '3.1.4': 'AAA', '3.1.5': 'AAA',
  '3.2.5': 'AAA', '3.3.5': 'AAA', '3.3.6': 'AAA', '3.3.7': 'AAA', '3.3.8': 'AAA', '3.3.9': 'AAA',
  '4.1.1': 'A', // Removed in 2.2, was Level A
};

// ============================================
// Error Messages
// ============================================

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error fetching from GitHub',
  NOT_FOUND: 'Criterion not found in WCAG source',
  PARSE_ERROR: 'Failed to parse WCAG HTML',
  CACHE_ERROR: 'Cache read/write error',
  RATE_LIMITED: 'GitHub rate limit exceeded',
  INVALID_VERSION: 'Unsupported WCAG version',
  INVALID_CRITERION: 'Invalid criterion number format',
} as const;