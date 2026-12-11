/**
 * @bit-a11y/fetching-wcag-source
 * Core fetching and parsing logic for WCAG source documents
 * 
 * Source: Pre-extracted JSON snapshot (generated from https://github.com/w3c/wcag)
 * Snapshot: references/wcag-snapshot-2026-12-11.json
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
  GitHubFile,
} from '../types.js';
import { WcagSourceError, isWcagSourceError } from '../types.js';

import {
  CACHE_CONFIG,
  FETCH_DEFAULTS,
  WCAG_22_AA_CRITERIA,
  WCAG_22_ALL_CRITERIA,
  ERROR_MESSAGES,
  criterionNumberToHandle,
  isCriterionRemovedInVersion,
  criterionExistsInVersion,
  CRITERION_LEVEL,
} from '../config.js';

// ============================================
// Snapshot Types
// ============================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
/** Path to pre-extracted JSON snapshot (relative to package root) */
const SNAPSHOT_PATH = join(__dirname, '..', '..', '..', 'references', 'wcag-snapshot-2026-12-11.json');

interface WCAGSnapshotCriterion {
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
// Cache Manager (kept for compatibility)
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
// Main Fetcher Class (Snapshot-only)
// ============================================

export interface FetcherOptions {
  cacheDir?: string;
  snapshotPath?: string; // Path to pre-extracted JSON snapshot
}

// Snapshot metadata interface
export interface SnapshotMetadata {
  source: string;
  sourceUrl: string;
  extractedAt: string;
  wcagVersion: string;
  totalCriteria: number;
  versionsScanned: string[];
}

export class WCAGSourceFetcher {
  private cache: CacheManager;
  private snapshotPath: string;
  private snapshot: Map<string, WCAGSnapshotCriterion> | null = null;
  private snapshotMetadata: SnapshotMetadata | null = null;

  constructor(options: FetcherOptions = {}) {
    this.cache = new CacheManager(options.cacheDir);
    this.snapshotPath = options.snapshotPath || SNAPSHOT_PATH;
  }

  async initialize(): Promise<void> {
    await this.cache.initialize();
    await this.loadSnapshot();
  }

  private async loadSnapshot(): Promise<void> {
    try {
      const content = await readFile(this.snapshotPath, 'utf-8');
      const data = JSON.parse(content) as { metadata: SnapshotMetadata; criteria: WCAGSnapshotCriterion[] };
      this.snapshot = new Map(data.criteria.map(c => [c.number, c]));
      this.snapshotMetadata = data.metadata || null;
    } catch (error) {
      console.warn(`[WCAGSourceFetcher] Could not load snapshot from ${this.snapshotPath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      this.snapshot = new Map();
      this.snapshotMetadata = null;
    }
  }

  getSnapshotMetadata(): SnapshotMetadata | null {
    return this.snapshotMetadata;
  }

  private getFromSnapshot(number: string): WCAGSnapshotCriterion | null {
    return this.snapshot?.get(number) || null;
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
          throw error;
        }
        errors.push(`Criterion ${criterionNumber}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    const sourceMeta = this.getSnapshotMetadata();
    return {
      version,
      fetchedAt: new Date().toISOString(),
      criteria: results,
      cacheStatus,
      errors,
      source: sourceMeta ? {
        origin: 'wcag-snapshot' as const,
        source: sourceMeta.source,
        sourceUrl: sourceMeta.sourceUrl,
        extractedAt: sourceMeta.extractedAt,
        wcagVersion: sourceMeta.wcagVersion,
        totalCriteriaInSnapshot: sourceMeta.totalCriteria,
        versionsScanned: sourceMeta.versionsScanned,
      } : {
        origin: 'wcag-snapshot' as const,
        source: 'W3C WCAG Repository (local clone)',
        sourceUrl: 'https://github.com/w3c/wcag',
        extractedAt: new Date().toISOString(),
        wcagVersion: '2.2',
        totalCriteriaInSnapshot: 0,
        versionsScanned: [],
      },
    };
  }

  async fetchAllCriteria(input: { version?: WCAGVersion; level?: 'A' | 'AA' | 'AAA'; forceRefresh?: boolean } = {}): Promise<FetchAllCriteriaResult> {
    const version = input.version || FETCH_DEFAULTS.version;
    const level = input.level || FETCH_DEFAULTS.level;
    const forceRefresh = input.forceRefresh || false;

    let criteria = WCAG_22_AA_CRITERIA;
    if (level === 'A') {
      criteria = WCAG_22_AA_CRITERIA;
    }

    const result = await this.fetchCriterion({
      version,
      criteria: [...criteria],
      includeUnderstanding: true,
      forceRefresh,
    });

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
      source: result.source,
    };
  }

  async fetchUnderstanding(input: { criterion: string; version?: WCAGVersion }): Promise<WCAGUnderstandingDoc | null> {
    const handle = criterionNumberToHandle(input.criterion);
    const snapshotEntry = this.getFromSnapshot(input.criterion);
    
    if (!snapshotEntry) return null;

    // Build minimal understanding doc from snapshot
    const sections = [
      { id: 'brief', title: 'In brief', content: snapshotEntry.subPoints.map(s => `${s.handle}: ${s.text}`).join('\n') },
      { id: 'intent', title: 'Intent', content: snapshotEntry.text },
    ];

    return {
      criterionNumber: input.criterion,
      criterionHandle: handle,
      sections,
    };
  }

  async fetchTechniques(_input: { criterion: string; version?: WCAGVersion; technologies?: string[] }): Promise<WCAGSuccessCriterion['techniques']> {
    return [];
  }

  async verifyToolkit(input: { version?: WCAGVersion; level?: 'A' | 'AA' | 'AAA' } = {}): Promise<VerifyToolkitResult> {
    const { getCriteriaByProfile } = await import('@bit-a11y/a11y-quality-shared');

    const version = input.version || FETCH_DEFAULTS.version;
    const sourceResult = await this.fetchAllCriteria(input);
    const sourceCriteria = new Map(sourceResult.criteria.map((c: WCAGSuccessCriterion) => [c.number, c]));

    const profile = input.level === 'AA' ? 'wcag22-aa' : input.level === 'A' ? 'wcag22-aa' : 'wcag22-aaa';
    const toolkitCriteria = getCriteriaByProfile(profile);

    const mismatches: VerificationMismatch[] = [];
    const missing: string[] = [];
    const extra: string[] = [];
    const expectedRemovals: string[] = [];

    for (const tc of toolkitCriteria) {
      const sc = sourceCriteria.get(tc.id);
      if (!sc) {
        if (isCriterionRemovedInVersion(tc.id, version)) {
          expectedRemovals.push(tc.id);
          continue;
        }
        missing.push(tc.id);
        continue;
      }

      if (sc.title !== tc.title) {
        mismatches.push({ criterion: tc.id, field: 'title', expected: sc.title, actual: tc.title, severity: 'error' });
      }
      if (sc.level !== tc.level) {
        mismatches.push({ criterion: tc.id, field: 'level', expected: sc.level, actual: tc.level, severity: 'error' });
      }
    }

    for (const sc of sourceCriteria.values()) {
      if (!toolkitCriteria.find((tc: { id: string }) => tc.id === sc.number)) {
        extra.push(sc.number);
      }
    }

    const filteredMissing = missing.filter(m => !expectedRemovals.includes(m));
    const filteredExtra = extra.filter(e => !expectedRemovals.includes(e));

    return {
      version: input.version || FETCH_DEFAULTS.version,
      level: input.level || FETCH_DEFAULTS.level,
      totalExpected: sourceCriteria.size + expectedRemovals.length,
      totalActual: toolkitCriteria.length,
      matches: toolkitCriteria.length - mismatches.length - filteredMissing.length,
      mismatches,
      missing: filteredMissing,
      extra: filteredExtra,
      expectedRemovals,
      verifiedAt: new Date().toISOString(),
    };
  }

  async checkUpdates(_version: WCAGVersion = FETCH_DEFAULTS.version): Promise<CheckUpdatesResult> {
    // Snapshot is static - no updates possible
    return { 
      version: _version, 
      checkedAt: new Date().toISOString(), 
      hasUpdates: false, 
      updatedCriteria: [] 
    };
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
    _includeUnderstanding: boolean,
    _forceRefresh: boolean
  ): Promise<WCAGSuccessCriterion> {
    if (isCriterionRemovedInVersion(number, version)) {
      throw WcagSourceError.criterionNotFound(number, version);
    }

    const isKnownCriterion = WCAG_22_ALL_CRITERIA.includes(number);
    if (!isKnownCriterion) {
      throw WcagSourceError.criterionNotFound(number, version);
    }

    if (!criterionExistsInVersion(number, version)) {
      throw WcagSourceError.criterionNotFound(number, version);
    }

    const snapshotEntry = this.getFromSnapshot(number);
    if (!snapshotEntry) {
      // Criterion is known (in WCAG 2.2) but not in snapshot - collect as error, don't throw
      throw new Error(`Criterion ${number} not found in snapshot`);
    }

    return {
      number: snapshotEntry.number,
      handle: snapshotEntry.handle,
      title: snapshotEntry.title,
      level: snapshotEntry.level,
      change: 'Unchanged',
      text: snapshotEntry.text,
      subPoints: snapshotEntry.subPoints,
      notes: snapshotEntry.notes,
      understandingUrl: `https://github.com/w3c/wcag/blob/main/${snapshotEntry.sourceFile}`,
      techniques: [],
    };
  }
}

// ============================================
// HTML Parsing (kept for potential future use)
// ============================================

function parseSuccessCriterion(html: string, handle: string, number: string): WCAGSuccessCriterion | null {
  const $doc = cheerio.load(html);

  const scSection = $doc('section.sc').first();
  if (!scSection.length) {
    return null;
  }

  const title = scSection.find('h4').first().text().trim();
  const levelRaw = scSection.find('.conformance-level').first().text().trim();
  const levelMatch = levelRaw.match(/Level\s+(AAA|AA|A)/);
  const level = (levelMatch ? levelMatch[1] : levelRaw) as 'A' | 'AA' | 'AAA';
  const change = scSection.find('.change').first().text().trim() as 'Unchanged' | 'Changed' | 'New';

  let mainText = '';
  scSection.find('p').each((_, el) => {
    const $el = $doc(el);
    if (!$el.hasClass('conformance-level') && !$el.hasClass('change') && !$el.hasClass('note') && !mainText) {
      mainText = $el.text().trim();
    }
  });

  const subPoints: WCAGSuccessCriterion['subPoints'] = [];
  scSection.find('dl > dt').each((_idx, dt) => {
    const $dt = $doc(dt);
    const $dd = $dt.next('dd');
    subPoints.push({
      handle: $dt.text().trim(),
      text: $dd.text().trim(),
    });
  });

  const notes: string[] = [];
  scSection.find('p.note').each((_, el) => {
    notes.push($doc(el).text().trim());
  });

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

function parseUnderstandingDocSC(html: string, handle: string, number: string): WCAGSuccessCriterion | null {
  const $doc = cheerio.load(html);

  const titleElement = $doc('h1').first();
  if (!titleElement.length) {
    return null;
  }
  const titleText = titleElement.text().trim();
  const levelMatch = titleText.match(/\(Level\s+(AAA|AA|A)\)/);
  const level = (levelMatch ? levelMatch[1] : 'A') as 'A' | 'AA' | 'AAA';
  const title = titleText
    .replace(/^Understanding\s+Success\s+Criterion\s+[\d.]+\s*:\s*/i, '')
    .replace(/\s*\(Level\s+(AAA|AA|A)\)\s*$/, '')
    .trim();

  const scSection = $doc('#success-criterion').first();
  if (!scSection.length) {
    const fallback = $doc('section[id="success-criterion"]').first();
    if (!fallback.length) {
      return null;
    }
  }

  let mainText = '';
  const boxI = scSection.find('.box-i').first();
  if (boxI.length) {
    boxI.find('p').each((_, el) => {
      const $el = $doc(el);
      if (!$el.hasClass('conformance-level') && !$el.hasClass('change') && !$el.hasClass('note') && !mainText) {
        mainText = $el.text().trim();
      }
    });
  } else {
    scSection.find('p').each((_, el) => {
      const $el = $doc(el);
      if (!$el.hasClass('conformance-level') && !$el.hasClass('change') && !$el.hasClass('note') && !mainText) {
        mainText = $el.text().trim();
      }
    });
  }

  const subPoints: WCAGSuccessCriterion['subPoints'] = [];
  const dlContainer = boxI.length ? boxI : scSection;
  dlContainer.find('dl > dt').each((_idx, dt) => {
    const $dt = $doc(dt);
    const $dd = $dt.next('dd');
    subPoints.push({
      handle: $dt.text().trim(),
      text: $dd.text().trim(),
    });
  });

  const notes: string[] = [];
  scSection.find('p.note').each((_, el) => {
    notes.push($doc(el).text().trim());
  });

  const change = 'Unchanged' as const;

  return {
    number,
    handle,
    title,
    level,
    change,
    text: mainText,
    subPoints,
    notes,
    understandingUrl: `https://www.w3.org/WAI/WCAG22/Understanding/${handle}`,
    techniques: [],
  };
}

function parseGitHubUnderstandingDoc(html: string, handle: string, number: string): WCAGSuccessCriterion | null {
  const $doc = cheerio.load(html);

  const titleElement = $doc('h1').first();
  if (!titleElement.length) {
    return null;
  }
  let titleText = titleElement.text().trim();
  titleText = titleText.replace(/^Understanding\s+/i, '');
  titleText = titleText.replace(/Understanding\s+SC\s+[\d.]+/i, '');
  titleText = titleText.replace(/\s*\(Level\s+(AAA|AA|A)\).*$/i, '');
  const title = titleText.replace(/\s+/g, ' ').trim();

  const level = (CRITERION_LEVEL[number] || 'A') as 'A' | 'AA' | 'AAA';

  let mainText = '';
  const intentSection = $doc('#intent').first();
  if (intentSection.length) {
    intentSection.find('p').each((_, el) => {
      const $el = $doc(el);
      if (!$el.hasClass('note') && !mainText) {
        mainText = $el.text().trim().replace(/\s+/g, ' ');
      }
    });
  }

  const subPoints: WCAGSuccessCriterion['subPoints'] = [];
  const briefSection = $doc('#brief').first();
  if (briefSection.length) {
    briefSection.find('dl > dt').each((_idx, dt) => {
      const $dt = $doc(dt);
      const $dd = $dt.next('dd');
      subPoints.push({
        handle: $dt.text().trim().replace(/\s+/g, ' '),
        text: $dd.text().trim().replace(/\s+/g, ' '),
      });
    });
  }

  const notes: string[] = [];
  if (intentSection.length) {
    intentSection.find('p.note').each((_, el) => {
      notes.push($doc(el).text().trim().replace(/\s+/g, ' '));
    });
  }

  const change = 'Unchanged' as const;

  return {
    number,
    handle,
    title,
    level,
    change,
    text: mainText,
    subPoints,
    notes,
    understandingUrl: `https://github.com/w3c/wcag/blob/main/understanding/20/${handle}.html`,
    techniques: [],
  };
}

function parseUnderstandingDoc(html: string): WCAGUnderstandingDoc['sections'] {
  const $doc = cheerio.load(html);
  const sections: WCAGUnderstandingDoc['sections'] = [];

  $doc('section[id]').each((_idx, el) => {
    const $el = $doc(el);
    const id = $el.attr('id') || '';
    const title = $el.find('h1, h2, h3').first().text().trim();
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
// Helper Functions
// ============================================

function handleToCriterionNumber(handle: string): string | null {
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
    'accessible-authentication-minimum': '3.3.7',
    'accessible-authentication-enhanced': '3.3.8',
    'parsing': '4.1.1',
    'name-role-value': '4.1.2',
    'status-messages': '4.1.3',
  };
  return map[handle] || null;
}