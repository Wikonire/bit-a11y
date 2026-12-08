/**
 * @bit-a11y/fetching-wcag-source
 * Core fetching and parsing logic for WCAG source documents
 */

import { readFile, writeFile, mkdir, stat, readdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

import type {
  WCAGVersion,
  WCAGSuccessCriterion,
  WCAGUnderstandingDoc,
  FetchInput,
  FetchResult,
  FetchAllCriteriaResult,
  VerifyToolkitResult,
  VerificationMismatch,
  CheckUpdatesResult,
  CacheStatus,
  CacheManifest,
  CacheEntry,
  GitHubFile,
} from '../types.js';
import { WcagSourceError, isWcagSourceError } from '../types.js';

import {
  GITHUB_RAW_BASE,
  FILE_PATTERNS,
  CACHE_CONFIG,
  FETCH_DEFAULTS,
  WCAG_22_AA_CRITERIA,
  WCAG_22_ALL_CRITERIA,
  HTTP_HEADERS,
  RATE_LIMITS,
  ERROR_MESSAGES,
  criterionNumberToHandle,
  getCriterionSourceVersion,
  isCriterionRemovedInVersion,
  criterionExistsInVersion,
  WCAG_22_REMOVED_CRITERIA,
} from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ============================================
// Cache Manager
// ============================================

export class CacheManager {
  private cacheDir: string;
  private manifestPath: string;

  constructor(cacheDir?: string) {
    this.cacheDir = cacheDir || CACHE_CONFIG.baseDir;
    this.manifestPath = join(this.cacheDir, CACHE_CONFIG.manifestFile);
  }

  async initialize(): Promise<void> {
    await mkdir(this.cacheDir, { recursive: true });
    await mkdir(join(this.cacheDir, CACHE_CONFIG.subDirs.sc), { recursive: true });
    await mkdir(join(this.cacheDir, CACHE_CONFIG.subDirs.understanding), { recursive: true });
    await mkdir(join(this.cacheDir, CACHE_CONFIG.subDirs.techniques), { recursive: true });
  }

  async getManifest(): Promise<CacheManifest | null> {
    try {
      const data = await readFile(this.manifestPath, 'utf-8');
      return JSON.parse(data) as CacheManifest;
    } catch {
      return null;
    }
  }

  async saveManifest(manifest: CacheManifest): Promise<void> {
    await writeFile(this.manifestPath, JSON.stringify(manifest, null, 2));
  }

  getScPath(handle: string): string {
    return join(this.cacheDir, CACHE_CONFIG.subDirs.sc, `${handle}.html`);
  }

  getUnderstandingPath(handle: string): string {
    return join(this.cacheDir, CACHE_CONFIG.subDirs.understanding, `${handle}.html`);
  }

  getTechniquePath(technology: string, techniqueId: string): string {
    const techDir = join(this.cacheDir, CACHE_CONFIG.subDirs.techniques, technology);
    return join(techDir, `${techniqueId}.html`);
  }

  async readSc(handle: string): Promise<string | null> {
    try {
      return await readFile(this.getScPath(handle), 'utf-8');
    } catch {
      return null;
    }
  }

  async writeSc(handle: string, content: string): Promise<void> {
    await writeFile(this.getScPath(handle), content, 'utf-8');
  }

  async readUnderstanding(handle: string): Promise<string | null> {
    try {
      return await readFile(this.getUnderstandingPath(handle), 'utf-8');
    } catch {
      return null;
    }
  }

  async writeUnderstanding(handle: string, content: string): Promise<void> {
    await writeFile(this.getUnderstandingPath(handle), content, 'utf-8');
  }

  async isFresh(handle: string, type: 'sc' | 'understanding' | 'techniques', maxAgeMs: number): Promise<boolean> {
    try {
      const path = type === 'sc'
        ? this.getScPath(handle)
        : type === 'understanding'
          ? this.getUnderstandingPath(handle)
          : join(this.cacheDir, CACHE_CONFIG.subDirs.techniques, handle);
      const stats = await stat(path);
      return Date.now() - stats.mtimeMs < maxAgeMs;
    } catch {
      return false;
    }
  }

  async getCacheStatus(version: WCAGVersion): Promise<CacheStatus> {
    const manifest = await this.getManifest();
    const scDir = join(this.cacheDir, CACHE_CONFIG.subDirs.sc);
    const understandingDir = join(this.cacheDir, CACHE_CONFIG.subDirs.understanding);
    const techniquesDir = join(this.cacheDir, CACHE_CONFIG.subDirs.techniques);

    let totalSize = 0;
    for (const dir of [scDir, understandingDir, techniquesDir]) {
      try {
        const files = await readdir(dir, { recursive: true });
        for (const file of files) {
          if (typeof file === 'string') {
            const stats = await stat(join(dir, file));
            totalSize += stats.size;
          }
        }
      } catch {
        // Directory might not exist
      }
    }

    return {
      version,
      criteriaCount: manifest?.criteria.length || 0,
      understandingCount: manifest?.understanding.length || 0,
      techniquesCount: manifest?.techniques.length || 0,
      cacheSizeBytes: totalSize,
      fetchedAt: manifest?.fetchedAt || 'never',
      lastVerifiedAt: manifest?.lastModified,
      cacheDir: this.cacheDir,
    };
  }

  async clearCache(): Promise<void> {
    const fs = await import('fs/promises');
    await fs.rm(this.cacheDir, { recursive: true, force: true });
    await this.initialize();
  }
}

// ============================================
// HTTP Client with Retry
// ============================================

interface FetchOptions {
  headers?: Record<string, string>;
  timeout?: number;
  signal?: AbortSignal;
}

// ============================================
// HTML Parsing
// ============================================

function parseSuccessCriterion(html: string, handle: string, number: string): WCAGSuccessCriterion | null {
  const $ = cheerio.load(html);

  const scSection = $('section.sc').first();
  if (!scSection.length) {
    return null;
  }

  const title = scSection.find('h4').first().text().trim();
  const levelRaw = scSection.find('.conformance-level').first().text().trim();
  // Extract level without "Level " prefix: "Level AA" -> "AA", "Level A" -> "A", "Level AAA" -> "AAA"
  // Order matters: AAA before AA before A to match longest first
  const levelMatch = levelRaw.match(/Level\s+(AAA|AA|A)/);
  const level = (levelMatch ? levelMatch[1] : levelRaw) as 'A' | 'AA' | 'AAA';
  const change = scSection.find('.change').first().text().trim() as 'Unchanged' | 'Changed' | 'New';

  // Main text: first <p> that's not .conformance-level, .change, or .note
  let mainText = '';
  scSection.find('p').each((_, el) => {
    const $el = $(el);
    if (!$el.hasClass('conformance-level') && !$el.hasClass('change') && !$el.hasClass('note') && !mainText) {
      mainText = $el.text().trim();
    }
  });

  // Sub-points from <dl>
  const subPoints: WCAGSuccessCriterion['subPoints'] = [];
  scSection.find('dl > dt').each((_, dt) => {
    const $dt = $(dt);
    const $dd = $dt.next('dd');
    subPoints.push({
      handle: $dt.text().trim(),
      text: $dd.text().trim(),
    });
  });

  // Notes
  const notes: string[] = [];
  scSection.find('p.note').each((_, el) => {
    notes.push($(el).text().trim());
  });

  // Techniques would be linked from understanding doc, not in SC itself
  // We'll fetch those separately

  return {
    number,
    handle,
    title,
    level,
    change: change || 'Unchanged',
    text: mainText,
    subPoints,
    notes,
    understandingUrl: `https://www.w3.org/WAI/WCAG22/Understanding/${handle}`,
    techniques: [],
  };
}

function parseUnderstandingDoc(html: string): WCAGUnderstandingDoc['sections'] {
  const $ = cheerio.load(html);
  const sections: WCAGUnderstandingDoc['sections'] = [];

  $('section[id]').each((_, el) => {
    const $el = $(el);
    const id = $el.attr('id') || '';
    const title = $el.find('h1, h2, h3').first().text().trim();
    // Clone and remove instructions
    const $clone = $el.clone();
    $clone.find('.instructions, .note').remove();
    const content = $clone.html()?.trim() || '';
    if (title || content) {
      sections.push({ id, title, content });
    }
  });

  return sections;
}

// ============================================
// Main Fetcher Class
// ============================================

export interface FetcherOptions {
  cacheDir?: string;
  githubToken?: string;
  fetch?: typeof fetch;
}

export class WCAGSourceFetcher {
  private cache: CacheManager;
  private githubToken?: string;
  private customFetch: typeof fetch;

  constructor(options: FetcherOptions = {}) {
    this.cache = new CacheManager(options.cacheDir);
    this.githubToken = options.githubToken || process.env.GITHUB_TOKEN;
    this.customFetch = options.fetch || globalThis.fetch;
  }

  async initialize(): Promise<void> {
    await this.cache.initialize();
  }

  // --------------------------------------------
  // Private Methods
  // --------------------------------------------

  private async fetchWithRetry(
    url: string,
    options: FetchOptions = {},
    retries: number = FETCH_DEFAULTS.maxRetries
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout || FETCH_DEFAULTS.timeout);

    const headers = { ...HTTP_HEADERS, ...options.headers };

    try {
      const response = await this.customFetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : FETCH_DEFAULTS.retryDelay * 2;
        if (retries > 0) {
          await new Promise(r => setTimeout(r, delay));
          return this.fetchWithRetry(url, options, retries - 1);
        }
        throw new Error(ERROR_MESSAGES.RATE_LIMITED);
      }

      if (!response.ok) {
        throw new Error(`${ERROR_MESSAGES.NETWORK_ERROR}: ${response.status} ${response.statusText}`);
      }

      return response;
    } catch (error) {
      // Don't retry on 404 (permanent error)
      if (error instanceof Error && error.message.includes('404')) {
        throw error;
      }
      if (retries > 0 && error instanceof Error && error.name !== 'AbortError') {
        await new Promise(r => setTimeout(r, FETCH_DEFAULTS.retryDelay));
        return this.fetchWithRetry(url, options, retries - 1);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // --------------------------------------------
  // Public API
  // --------------------------------------------

  async fetchCriterion(input: FetchInput): Promise<FetchResult> {
    const version = input.version || FETCH_DEFAULTS.version;
    const criteria = input.criteria || WCAG_22_AA_CRITERIA;
    const includeUnderstanding = input.includeUnderstanding ?? FETCH_DEFAULTS.includeUnderstanding;
    const forceRefresh = input.forceRefresh || false;

    const results: WCAGSuccessCriterion[] = [];
    const errors: string[] = [];
    let cacheStatus: 'hit' | 'miss' | 'updated' = 'hit';

    for (const criterionNumber of criteria) {
      try {
        const sc = await this.fetchSingleCriterion(criterionNumber, version, includeUnderstanding, forceRefresh);
        results.push(sc);
        if (cacheStatus === 'hit') cacheStatus = 'miss';
      } catch (error) {
        if (isWcagSourceError(error) && error.code === 'CRITERION_NOT_FOUND') {
          // Version pre-check failed - propagate to caller
          throw error;
        }
        // Network, parse, cache, rate limit errors - collect in errors array, continue
        errors.push(`Criterion ${criterionNumber}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return {
      version,
      fetchedAt: new Date().toISOString(),
      criteria: results,
      cacheStatus,
      errors,
    };
  }

  async fetchAllCriteria(input: { version?: WCAGVersion; level?: 'A' | 'AA' | 'AAA'; forceRefresh?: boolean } = {}): Promise<FetchAllCriteriaResult> {
    const version = input.version || FETCH_DEFAULTS.version;
    const level = input.level || FETCH_DEFAULTS.level;
    const forceRefresh = input.forceRefresh || false;

    // For AA, use the predefined list
    let criteria = WCAG_22_AA_CRITERIA;
    if (level === 'A') {
      // A includes all AA plus some AAA? No, A is subset.
      // For simplicity, fetch all and filter by level
      criteria = WCAG_22_AA_CRITERIA; // We'll filter after fetch
    }

    const result = await this.fetchCriterion({
      version,
      criteria: [...criteria],
      includeUnderstanding: true,
      forceRefresh,
    });

    // Filter by conformance level
    const filtered = level === 'AA'
      ? result.criteria.filter(c => c.level === 'A' || c.level === 'AA')
      : level === 'A'
        ? result.criteria.filter(c => c.level === 'A')
        : result.criteria;

    return {
      version,
      level,
      criteria: filtered,
      count: filtered.length,
      fetchedAt: result.fetchedAt,
      errors: result.errors,
    };
  }

  async fetchUnderstanding(input: { criterion: string; version?: WCAGVersion }): Promise<WCAGUnderstandingDoc | null> {
    const handle = criterionNumberToHandle(input.criterion);
    const sourceFolder = getCriterionSourceVersion(input.criterion);

    const url = `${GITHUB_RAW_BASE}/understanding/${sourceFolder}/${handle}.html`;
    const html = await this.fetchWithCache(url, this.cache.getUnderstandingPath(handle), CACHE_CONFIG.ttl.understanding);

    if (!html) return null;

    const sections = parseUnderstandingDoc(html);

    return {
      criterionNumber: input.criterion,
      criterionHandle: handle,
      sections,
    };
  }

  async fetchTechniques(input: { criterion: string; version?: WCAGVersion; technologies?: string[] }): Promise<WCAGSuccessCriterion['techniques']> {
    // Techniques are listed in the Understanding document
    // For now, return empty - would need to parse understanding doc for technique links
    // or fetch from techniques/ directory
    return [];
  }

  async verifyToolkit(input: { version?: WCAGVersion; level?: 'A' | 'AA' | 'AAA' } = {}): Promise<VerifyToolkitResult> {
    // Import toolkit's criteria from shared package (avoids circular dependency)
    const { WCAG_CRITERIA, getCriteriaByProfile } = await import('@bit-a11y/a11y-quality-shared');

    const version = input.version || FETCH_DEFAULTS.version;
    const sourceResult = await this.fetchAllCriteria(input);
    const sourceCriteria = new Map(sourceResult.criteria.map((c: WCAGSuccessCriterion) => [c.number, c]));

    // Use shared package's profile-based filtering
    const profile = input.level === 'AA' ? 'wcag22-aa' : input.level === 'A' ? 'wcag22-aa' : 'wcag22-aaa';
    const toolkitCriteria = getCriteriaByProfile(profile);

    const mismatches: VerificationMismatch[] = [];
    const missing: string[] = [];
    const extra: string[] = [];
    const expectedRemovals: string[] = [];

    // Check each toolkit criterion against source
    for (const tc of toolkitCriteria) {
      const sc = sourceCriteria.get(tc.id);
      if (!sc) {
        // Check if this is an expected removal (e.g., 4.1.1 in WCAG 2.2)
        if (isCriterionRemovedInVersion(tc.id, version)) {
          expectedRemovals.push(tc.id);
          continue;
        }
        missing.push(tc.id);
        continue;
      }

      // Compare fields
      if (sc.title !== tc.title) {
        mismatches.push({ criterion: tc.id, field: 'title', expected: sc.title, actual: tc.title, severity: 'error' });
      }
      if (sc.level !== tc.level) {
        mismatches.push({ criterion: tc.id, field: 'level', expected: sc.level, actual: tc.level, severity: 'error' });
      }
      // Toolkit doesn't have 'change' field, skip
      // Toolkit doesn't have full text, skip text comparison
      // Toolkit doesn't have handle, skip
    }

    // Check for extra criteria in toolkit not in source (excluding expected removals)
    for (const sc of sourceCriteria.values()) {
      if (!toolkitCriteria.find((tc: { id: string }) => tc.id === sc.number)) {
        extra.push(sc.number);
      }
    }

    // Remove expected removals from missing/extra if they appear there
    const filteredMissing = missing.filter(m => !expectedRemovals.includes(m));
    const filteredExtra = extra.filter(e => !expectedRemovals.includes(e));

    return {
      version: input.version || FETCH_DEFAULTS.version,
      level: input.level || FETCH_DEFAULTS.level,
      totalExpected: sourceCriteria.size + expectedRemovals.length, // Include expected removals in expected count
      totalActual: toolkitCriteria.length,
      matches: toolkitCriteria.length - mismatches.length - filteredMissing.length,
      mismatches,
      missing: filteredMissing,
      extra: filteredExtra,
      expectedRemovals,
      verifiedAt: new Date().toISOString(),
    };
  }

  async checkUpdates(version: WCAGVersion = FETCH_DEFAULTS.version): Promise<CheckUpdatesResult> {
    // Use GitHub API to check if files have changed
    const apiUrl = FILE_PATTERNS.apiScDir(version);

    try {
      const response = await this.fetchWithRetry(apiUrl, {
        headers: this.githubToken ? { Authorization: `token ${this.githubToken}` } : {},
      });

      const files = await response.json() as GitHubFile[];
      const manifest = await this.cache.getManifest();

      if (!manifest) {
        return { version, checkedAt: new Date().toISOString(), hasUpdates: true, updatedCriteria: [] };
      }

      // Compare ETags or last-modified
      const updatedCriteria: string[] = [];
      for (const file of files) {
        const handle = file.name.replace('.html', '');
        const cached = manifest.criteria.find(c => c.key === handle);
        if (!cached || cached.etag !== file.sha) {
          const number = handleToCriterionNumber(handle);
          if (number) updatedCriteria.push(number);
        }
      }

      return {
        version,
        checkedAt: new Date().toISOString(),
        hasUpdates: updatedCriteria.length > 0,
        updatedCriteria,
      };
    } catch {
      // If API fails, assume no updates
      return { version, checkedAt: new Date().toISOString(), hasUpdates: false, updatedCriteria: [] };
    }
  }

  async getCacheStatus(version: WCAGVersion = FETCH_DEFAULTS.version): Promise<CacheStatus> {
    return this.cache.getCacheStatus(version);
  }

  // --------------------------------------------
  // Private Methods
  // --------------------------------------------

  private async fetchSingleCriterion(
    number: string,
    version: WCAGVersion,
    includeUnderstanding: boolean,
    forceRefresh: boolean
  ): Promise<WCAGSuccessCriterion> {
    // Check if criterion was removed in this version
    if (isCriterionRemovedInVersion(number, version)) {
      throw WcagSourceError.criterionNotFound(number, version);
    }

    // Check if criterion is in WCAG 2.2 (A, AA, AAA) - profile filtering happens after fetching
    // If not in WCAG 2.2, it's an unknown criterion -> CRITERION_NOT_FOUND without network call
    const isKnownCriterion = WCAG_22_ALL_CRITERIA.includes(number);
    if (!isKnownCriterion) {
      throw WcagSourceError.criterionNotFound(number, version);
    }

    // Check if criterion exists in the requested version
    if (!criterionExistsInVersion(number, version)) {
      throw WcagSourceError.criterionNotFound(number, version);
    }

    const handle = criterionNumberToHandle(number);
    const sourceFolder = getCriterionSourceVersion(number);
    const url = `${GITHUB_RAW_BASE}/guidelines/sc/${sourceFolder}/${handle}.html`;
    const cachePath = this.cache.getScPath(handle);
    const ttl = CACHE_CONFIG.ttl.sc;

    let html: string | null = null;

    if (!forceRefresh) {
      html = await this.cache.readSc(handle);
    }

    if (!html) {
      try {
        const response = await this.fetchWithRetry(url);
        html = await response.text();
        await this.cache.writeSc(handle, html);
      } catch (error) {
        // Any network/fetch error for a known criterion -> FETCH_FAILED
        // (Version pre-check already passed, so 404 means network/server issue, not "unknown criterion")
        throw WcagSourceError.networkError(`Fetch failed for ${number}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    const sc = parseSuccessCriterion(html, handle, number);
    if (!sc) {
      throw WcagSourceError.parseError(number, 'Failed to parse HTML');
    }

    // Fetch understanding if requested
    if (includeUnderstanding) {
      const understanding = await this.fetchUnderstanding({ criterion: number, version });
      if (understanding) {
        // Could extract techniques from understanding here
      }
    }

    return sc;
  }

  private async fetchWithCache(url: string, cachePath: string, ttl: number): Promise<string | null> {
    // Check cache freshness
    try {
      const stats = await stat(cachePath);
      if (Date.now() - stats.mtimeMs < ttl) {
        return await readFile(cachePath, 'utf-8');
      }
    } catch {
      // Cache miss or expired
    }

    // Fetch from network
    const response = await this.fetchWithRetry(url);
    const content = await response.text();

    // Write to cache
    await mkdir(dirname(cachePath), { recursive: true });
    await writeFile(cachePath, content, 'utf-8');

    return content;
  }
}

// ============================================
// Helper Functions
// ============================================

function handleToCriterionNumber(handle: string): string | null {
  // Reverse of criterionNumberToHandle - simplified for common cases
  const map: Record<string, string> = {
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
    'accessible-authentication': '3.3.7',
    'accessible-authentication-enhanced': '3.3.8',
    'parsing': '4.1.1',
    'name-role-value': '4.1.2',
    'status-messages': '4.1.3',
  };
  return map[handle] || null;
}