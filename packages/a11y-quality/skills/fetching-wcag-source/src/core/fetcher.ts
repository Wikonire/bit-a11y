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
} from '../types.js';
import { WcagSourceError, isWcagSourceError } from '../types.js';

import {
  CACHE_CONFIG,
  FETCH_DEFAULTS,
  WCAG_22_AA_CRITERIA,
  WCAG_22_ALL_CRITERIA,
  criterionNumberToHandle,
  isCriterionRemovedInVersion,
  criterionExistsInVersion,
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
      this.snapshot = new Map(data.criteria.map(criterion => [criterion.number, criterion]));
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
      ? result.criteria.filter(criterion => criterion.level === 'A' || criterion.level === 'AA')
      : level === 'A'
        ? result.criteria.filter(criterion => criterion.level === 'A')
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
    await Promise.resolve();
    const handle = criterionNumberToHandle(input.criterion);
    const snapshotEntry = this.getFromSnapshot(input.criterion);
    
    if (!snapshotEntry) return null;

    // Build minimal understanding doc from snapshot
    const sections = [
      { id: 'brief', title: 'In brief', content: snapshotEntry.subPoints.map(point => `${point.handle}: ${point.text}`).join('\n') },
      { id: 'intent', title: 'Intent', content: snapshotEntry.text },
    ];

    return {
      criterionNumber: input.criterion,
      criterionHandle: handle,
      sections,
    };
  }

  async fetchTechniques(_input: { criterion: string; version?: WCAGVersion; technologies?: string[] }): Promise<WCAGSuccessCriterion['techniques']> {
    await Promise.resolve();
    return [];
  }

  async verifyToolkit(input: { version?: WCAGVersion; level?: 'A' | 'AA' | 'AAA' } = {}): Promise<VerifyToolkitResult> {
    const { getCriteriaByProfile } = await import('@bit-a11y/a11y-quality-shared');

    const version = input.version || FETCH_DEFAULTS.version;
    const sourceResult = await this.fetchAllCriteria(input);
    const sourceCriteria = new Map(sourceResult.criteria.map((criterion: WCAGSuccessCriterion) => [criterion.number, criterion]));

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

    const filteredMissing = missing.filter(missingEntry => !expectedRemovals.includes(missingEntry));
    const filteredExtra = extra.filter(extraEntry => !expectedRemovals.includes(extraEntry));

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

  async checkUpdates(version: WCAGVersion = FETCH_DEFAULTS.version): Promise<CheckUpdatesResult> {
    await Promise.resolve();
    return {
      version,
      checkedAt: new Date().toISOString(),
      state: 'not_run',
      implemented: false,
      reason: 'Upstream WCAG update checking is not implemented; the skill uses a local snapshot',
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
    await Promise.resolve();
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
