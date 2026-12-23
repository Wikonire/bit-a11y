/**
 * Eval: fetching-wcag-source — Core fetching & verification functions (OFFLINE)
 * Uses pre-extracted JSON snapshot — no file I/O, no network calls
 */

import {describe, it, expect, beforeAll, afterAll} from 'vitest';
import type { FetchingWCAGSourceSkill } from '../src/index.js';
import { createFetchingWCAGSourceSkill } from '../src/index.js';
import { WCAGSourceFetcher } from '../src/core/fetcher.js';
import type { FetchAllCriteriaResult, CacheStatus, CheckUpdatesResult, WCAGUnderstandingDoc } from '../src/types.js';
import { rmSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { tmpdir } from 'os';
import { parseJsonResult } from '../../shared/src/utils';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'test'))
  ? join(__cwd, 'test')
  : join(__packageRoot, 'skills', 'fetching-wcag-source', 'test');
const TEST_SNAPSHOT = join(__dirname, 'fixtures/test-snapshot.json');

// Use a unique temp directory for each test run to avoid cache pollution
const TEST_CACHE_DIR = join(tmpdir(), `wcag-source-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);

describe('fetching-wcag-source Eval — Core Functions (OFFLINE)', () => {
  let skill: FetchingWCAGSourceSkill;
  let fetcher: WCAGSourceFetcher;

  beforeAll(async () => {
    fetcher = new WCAGSourceFetcher({ snapshotPath: TEST_SNAPSHOT, cacheDir: TEST_CACHE_DIR });
    skill = createFetchingWCAGSourceSkill({ snapshotPath: TEST_SNAPSHOT, cacheDir: TEST_CACHE_DIR });
    await fetcher.initialize();
    await skill.initialize();
  });

  afterAll(() => {
    // Clean up test cache directory
    try {
      rmSync(TEST_CACHE_DIR, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  it('Q-01-01: fetchCriterion returns SC 1.4.3 with level=AA', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: true,
    });

    expect(result.version).toBe('2.2');
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0]!.number).toBe('1.4.3');
    expect(result.criteria[0]!.handle).toBe('contrast-minimum');
    expect(result.criteria[0]!.level).toBe('AA');
    expect(result.criteria[0]!.title).toContain('Contrast');
    expect(result.criteria[0]!.text.length).toBeGreaterThan(0);
    expect(result.errors).toHaveLength(0);
  });

  it('Q-01-02/03/04/05: fetchAllCriteria AA returns criteria with available fixtures', async () => {
    const result = await fetcher.fetchAllCriteria({
      version: '2.2',
      level: 'AA',
    });

    expect(result.version).toBe('2.2');
    expect(result.level).toBe('AA');
    // Only 2 AA criteria have fixtures (1.1.1, 1.4.3)
    expect(result.criteria.length).toBe(2);
    const numbers = result.criteria.map(criterion => criterion.number).sort();
    expect(numbers).toEqual(['1.1.1', '1.4.3']);

    // 4.1.1 removed in WCAG 2.2
    expect(numbers).not.toContain('4.1.1');

    // 2.4.12, 2.4.13 are AAA only
    expect(numbers).not.toContain('2.4.12');
    expect(numbers).not.toContain('2.4.13');

    // 3.3.7, 3.3.8 new in 2.2 — no fixtures yet
    expect(result.errors.some(error => error.includes('3.3.7'))).toBe(true);
    expect(result.errors.some(error => error.includes('3.3.8'))).toBe(true);

    // All criteria should have level A or AA
    const levels = result.criteria.map(criterion => criterion.level);
    expect(levels.every(level => level === 'AA' || level === 'A')).toBe(true);
  });

  it('Q-02-01: fetchAllCriteriaTool returns criteria with available fixtures', async () => {
    const toolResult = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
    const parsed = parseJsonResult<FetchAllCriteriaResult>(toolResult);

    expect(parsed.level).toBe('AA');
    expect(parsed.criteria.length).toBe(2);
    const numbers = parsed.criteria.map((criterion: { number: string }) => criterion.number).sort();
    expect(numbers).toEqual(['1.1.1', '1.4.3']);
    expect(parsed.errors.length).toBe(53);
  });

  it('Q-02-02: fetchUnderstandingTool returns Understanding doc with sections', async () => {
    const toolResult = await skill.fetchUnderstandingTool({ criterion: '1.4.3', version: '2.2' });
    const parsed = parseJsonResult<WCAGUnderstandingDoc>(toolResult);

    expect(parsed.criterionNumber).toBe('1.4.3');
    expect(parsed.criterionHandle).toBe('contrast-minimum');
    expect(Array.isArray(parsed.sections)).toBe(true);
    expect(parsed.sections.length).toBeGreaterThan(0);
    expect(parsed.sections[0]).toHaveProperty('id');
    expect(parsed.sections[0]).toHaveProperty('title');
    expect(parsed.sections[0]).toHaveProperty('content');
  });

  it('Q-02-03: checkUpdatesTool reports not_run', async () => {
    const toolResult = await skill.checkUpdatesTool({ version: '2.2' });
    const textContent = toolResult.content.find(entry => entry.type === 'text');
    const parsed = JSON.parse(textContent?.text ?? '{}') as CheckUpdatesResult;

    expect(toolResult.isError).toBe(true);
    expect(parsed.state).toBe('not_run');
    expect(parsed.implemented).toBe(false);
  });

  it('Q-02-04: getCacheStatusTool returns cache metrics', async () => {
    const toolResult = await skill.getCacheStatusTool({ version: '2.2' });
    const parsed = parseJsonResult<CacheStatus>(toolResult);

    expect(parsed.version).toBe('2.2');
    expect(typeof parsed.criteriaCount).toBe('number');
    expect(typeof parsed.understandingCount).toBe('number');
    expect(typeof parsed.cacheSizeBytes).toBe('number');
    expect(parsed.cacheDir).toContain('wcag-source');
  });

  // Fixed: throws WcagSourceError for unknown criterion
  it('Q-02-05: fetchCriterion with non-existent criterion (9.9.9) throws WcagSourceError', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Fixed: Zod validation returns isError instead of throwing
  it('Q-02-05-continued: fetchCriterionTool with invalid criterion format returns isError=true', async () => {
    const result = await skill.fetchCriterionTool({ criterion: 'invalid', version: '2.2' });
    expect(result.isError).toBe(true);
    const textContent = result.content.find((content): content is { type: 'text'; text: string } => content.type === 'text');
    const parsed: unknown = JSON.parse(textContent?.text ?? '{}');
    expect(parsed).toHaveProperty('error');
  });

  it('SOLL-Q-01-01: fetchCriterion returns level="AA" not "Level AA"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: true,
    });
    expect(result.criteria[0]!.level).toBe('AA');
  });

  // Expected: fetchAllCriteria returns criteria with fixtures for AA (2 criteria: 1.1.1, 1.4.3)
  it('EXPECTED-Q-01-02: fetchAllCriteria AA returns criteria with available fixtures', async () => {
    const result = await fetcher.fetchAllCriteria({
      version: '2.2',
      level: 'AA',
    });
    // Only 2 AA criteria have fixtures (1.1.1, 1.4.3)
    expect(result.criteria.length).toBe(2);
    expect(result.criteria.map(criterion => criterion.number).sort()).toEqual(['1.1.1', '1.4.3']);
    // 53 criteria without fixtures -> errors
    expect(result.errors.length).toBe(53);
  });

  // Expected: fetchAllCriteriaTool returns criteria with fixtures for AA
  it('EXPECTED-Q-02-01: fetchAllCriteriaTool returns criteria with available fixtures', async () => {
    const toolResult = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
    const parsed = parseJsonResult<FetchAllCriteriaResult>(toolResult);
    expect(parsed.criteria.length).toBe(2);
    expect(parsed.criteria.map((criterion: { number: string }) => criterion.number).sort()).toEqual(['1.1.1', '1.4.3']);
    expect(parsed.errors.length).toBe(53);
  });

  // Expected: Unknown criterion throws WcagSourceError
  it('EXPECTED-Q-02-05: fetchCriterion with unknown criterion 9.9.9 throws WcagSourceError', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Expected: Zod validation returns isError: true
  it('EXPECTED-Q-02-05-continued: fetchCriterionTool with invalid criterion format returns isError=true', async () => {
    const result = await skill.fetchCriterionTool({ criterion: 'invalid', version: '2.2' });
    expect(result.isError).toBe(true);
    const resultContent = result.content.find((value) => value.type === 'text')
    const parsed: unknown = JSON.parse(resultContent?.text ?? '{}');
    expect(parsed).toHaveProperty('error');
  });

  // ============================================
  // Level Verification per Criterion (real fixtures)
  // ============================================

  // Verify Level A criterion: 1.1.1 Non-text Content
  it('SOLL-LEVEL-A: fetchCriterion 1.1.1 returns level="A"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.1.1'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0]!.number).toBe('1.1.1');
    expect(result.criteria[0]!.handle).toBe('non-text-content');
    expect(result.criteria[0]!.level).toBe('A');
    expect(result.criteria[0]!.title).toContain('Non-text');
  });

  // Verify Level AA criterion: 1.4.3 Contrast Minimum
  it('EXPECTED-LEVEL-AA: fetchCriterion 1.4.3 returns level="AA"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0]!.number).toBe('1.4.3');
    expect(result.criteria[0]!.handle).toBe('contrast-minimum');
    expect(result.criteria[0]!.level).toBe('AA');
    expect(result.criteria[0]!.title).toContain('Contrast');
  });

  // Verify Level AAA criterion: 2.3.2 Three Flashes (fetch checks all WCAG 2.2 criteria, profile filters after)
  it('EXPECTED-LEVEL-AAA: fetchCriterion 2.3.2 returns level="AAA"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['2.3.2'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0]!.number).toBe('2.3.2');
    expect(result.criteria[0]!.handle).toBe('three-flashes');
    expect(result.criteria[0]!.level).toBe('AAA');
    expect(result.criteria[0]!.title).toContain('Three Flashes');
  });

  // Verify unknown criterion (not in WCAG 2.2) -> CRITERION_NOT_FOUND without network call
  it('SOLL-UNKNOWN-CRITERION: fetchCriterion 9.9.9 throws CRITERION_NOT_FOUND without network call', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Verify initialization with non-existent snapshot path creates empty snapshot
  it('SOLL-INIT-ERROR: initialize warns when snapshot not found', async () => {
    const { WCAGSourceFetcher: FetcherClass } = await import('../src/core/fetcher.js');
    const missingSnapshotFetcher = new FetcherClass({
      snapshotPath: '/tmp/non-existent-snapshot.json'
    });
    
    // Should not throw, just warn and create empty snapshot
    await expect(missingSnapshotFetcher.initialize()).resolves.toBeUndefined();
    // Fetching should collect error for missing criterion (empty snapshot)
    const result = await missingSnapshotFetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(0);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('not found in snapshot');
  });

  // ============================================
  // Version-dependent criterion checks (uses snapshot data)
  // ============================================

  // Test snapshot has 4.1.1 (level A) - but it's removed in WCAG 2.2
  // Version 2.1 with 4.1.1 (exists in WCAG 2.1) -> FOUND
  it('SOLL-VERSION-2.1-4.1.1: fetchCriterion 4.1.1 in version 2.1 returns criterion', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.1',
      criteria: ['4.1.1'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0]!.number).toBe('4.1.1');
    expect(result.errors).toHaveLength(0);
  });

  // Version 2.1 with 2.5.8 (added in 2.2, not in 2.1) -> CRITERION_NOT_FOUND
  it('SOLL-VERSION-2.1-2.5.8: fetchCriterion 2.5.8 in version 2.1 throws CRITERION_NOT_FOUND', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.1',
      criteria: ['2.5.8'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 2\.5\.8/);
  });

  // Version 2.2 with 4.1.1 (removed in 2.2) -> CRITERION_NOT_FOUND
  it('SOLL-VERSION-2.2-4.1.1: fetchCriterion 4.1.1 in version 2.2 throws CRITERION_NOT_FOUND', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['4.1.1'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 4\.1\.1/);
  });

  // Version 2.0 with 2.4.11 (added in 2.2, not in 2.0) -> CRITERION_NOT_FOUND
  it('SOLL-VERSION-2.0-2.4.11: fetchCriterion 2.4.11 in version 2.0 throws CRITERION_NOT_FOUND', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.0',
      criteria: ['2.4.11'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 2\.4\.11/);
  });

  // Unknown criterion (not in WCAG 2.2 at all) -> CRITERION_NOT_FOUND
  it('SOLL-UNKNOWN-CRITERION-URL: fetchCriterion 9.9.9 throws CRITERION_NOT_FOUND', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Version pre-check: unknown criteria rejected before any snapshot access
  it('Q-01-PRECHECK: fetchCriterion rejects unknown criterion without snapshot access', async () => {
    let snapshotAccessCount = 0;
    const countingFetcher = new WCAGSourceFetcher({ 
      snapshotPath: TEST_SNAPSHOT, 
      cacheDir: TEST_CACHE_DIR 
    });
    // Override getFromSnapshot to count calls
    const originalGetFromSnapshot = countingFetcher['getFromSnapshot'].bind(countingFetcher);
    countingFetcher['getFromSnapshot'] = (number: string) => {
      snapshotAccessCount++;
      return originalGetFromSnapshot(number);
    };
    await countingFetcher.initialize();

    await expect(countingFetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'], // Unknown criterion not in WCAG_22_ALL_CRITERIA
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);

    // Version pre-check should reject before any snapshot access
    expect(snapshotAccessCount).toBe(0);
  });

  // Known criterion not in test snapshot collects error
  it('known criterion not in snapshot collects error', async () => {
    // Test snapshot only has: 1.1.1, 1.4.3, 2.3.2, 4.1.1
    // target-size-minimum (2.5.8) exists in real snapshot but not in test snapshot
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['2.5.8'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(0);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('not found in snapshot');
  });
});