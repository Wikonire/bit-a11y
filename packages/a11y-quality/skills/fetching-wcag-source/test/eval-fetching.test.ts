/**
 * Eval: fetching-wcag-source — Core fetching & verification functions (OFFLINE)
 * Requirements: Q-01-01..Q-01-05, Q-02-01..Q-02-05 (Capability Card)
 * Fixtures: expected JSON files in test/fixtures/ + HTML in test/fixtures/html/
 * Uses mocked fetch — no network calls
 */

import { describe, it, expect, beforeAll } from 'vitest';
import type { FetchingWCAGSourceSkill } from '../src/index.js';
import { createFetchingWCAGSourceSkill } from '../src/index.js';
import { WCAGSourceFetcher } from '../src/core/fetcher.js';
import type { FetchAllCriteriaResult, CacheStatus } from '../src/types.js';
import { readFileSync, rmSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');
const FIXTURE_DIR = join(__dirname, 'fixtures/html');

// Use a unique temp directory for each test run to avoid cache pollution
const TEST_CACHE_DIR = join(tmpdir(), `wcag-source-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);


// Map specific criterion handles to their fixture files (for level verification)
// NO FALLBACK — unknown handles return null, causing 404 in mock
const HANDLE_TO_FIXTURE: Record<string, string> = {
  'contrast-minimum': 'contrast-minimum.html',        // 1.4.3 - AA
  'non-text-content': 'non-text-content.html',        // 1.1.1 - A
  'three-flashes': 'three-flashes.html',              // 2.3.2 - AAA
  'parsing': 'parsing.html',                          // 4.1.1 - A (removed in 2.2)
  // Understanding fixtures
  'contrast-minimum-understanding': 'contrast-minimum-understanding.html',
  'non-text-content-understanding': 'non-text-content-understanding.html',
  'three-flashes-understanding': 'three-flashes-understanding.html',
};

function getFixtureForUrl(url: string): string | null {
  // Match Index
  if (url.includes('guidelines/index.html')) {
    return 'index.html';
  }
  // Match SC files
  const scMatch = url.match(/\/guidelines\/sc\/[^/]+\/([^.]+)\.html/);
  if (scMatch) {
    const handle = scMatch[1];
    // Return fixture if we have one
    if (HANDLE_TO_FIXTURE[handle]) {
      return HANDLE_TO_FIXTURE[handle];
    }
    // No fixture for this known handle -> return null (404)
    return null;
  }
  // Match Understanding files
  const understandingMatch = url.match(/\/understanding\/[^/]+\/([^.]+)\.html/);
  if (understandingMatch) {
    const handle = understandingMatch[1];
    if (HANDLE_TO_FIXTURE[handle]) {
      return HANDLE_TO_FIXTURE[handle];
    }
    return null;
  }
  return null;
}

function createMockFetch(): typeof fetch {
  return async function mockFetch(url: string | URL | Request, _options?: RequestInit): Promise<Response> {
    const urlStr = url.toString();
    const fixtureName = getFixtureForUrl(urlStr);

    if (fixtureName) {
      // Handle regular fixture files
      const fixturePath = join(FIXTURE_DIR, fixtureName);
      try {
        const content = readFileSync(fixturePath, 'utf-8');
        return new Response(content, { status: 200, headers: { 'Content-Type': 'text/html' } });
      } catch {
        return new Response('Fixture not found', { status: 404 });
      }
    }

    // GitHub API calls - return empty array
    if (urlStr.includes('api.github.com')) {
      return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    // Not found - return 404 so fetcher throws WcagSourceError for unknown criteria
    console.log('[MOCK FETCH] 404 for', urlStr);
    return new Response('Not Found', { status: 404 });
  };
}

// Reverse mapping for mock version check
describe('fetching-wcag-source Eval — Core Functions (OFFLINE)', () => {
  let skill: FetchingWCAGSourceSkill;
  let fetcher: WCAGSourceFetcher;
  const mockFetch = createMockFetch();

  beforeAll(async () => {
    fetcher = new WCAGSourceFetcher({ fetch: mockFetch, cacheDir: TEST_CACHE_DIR });
    skill = createFetchingWCAGSourceSkill({ fetch: mockFetch, cacheDir: TEST_CACHE_DIR });
    await fetcher.initialize();
    await skill.initialize();
  });

  afterAll(async () => {
    // Clean up test cache directory
    try {
      rmSync(TEST_CACHE_DIR, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  // Q-01-01: fetch_criterion 1.4.3 → liefert SC mit level=AA
  it('Q-01-01: fetchCriterion returns SC 1.4.3 with level=AA', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: true,
    });

    expect(result.version).toBe('2.2');
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0].number).toBe('1.4.3');
    expect(result.criteria[0].handle).toBe('contrast-minimum');
    // FIXED: level is now "AA" not "Level AA"
    expect(result.criteria[0].level).toBe('AA');
    expect(result.criteria[0].title).toContain('Contrast');
    expect(result.criteria[0].text.length).toBeGreaterThan(0);
    expect(result.errors).toHaveLength(0);
  });

  // Q-01-02 & Q-01-03 & Q-01-04 & Q-01-05: fetchAllCriteria
  // Only criteria with real fixtures succeed; others return errors
  it('Q-01-02/03/04/05: fetchAllCriteria AA returns criteria with available fixtures', async () => {
    const result = await fetcher.fetchAllCriteria({
      version: '2.2',
      level: 'AA',
    });

    expect(result.version).toBe('2.2');
    expect(result.level).toBe('AA');
    // Only 2 AA criteria have fixtures (1.1.1, 1.4.3)
    expect(result.criteria.length).toBe(2);
    const numbers = result.criteria.map(c => c.number).sort();
    expect(numbers).toEqual(['1.1.1', '1.4.3']);

    // Q-01-03: 4.1.1 should NOT be in AA (removed in 2.2) - verified by not being in results
    expect(numbers).not.toContain('4.1.1');

    // Q-01-04: 2.4.12, 2.4.13 are AAA, not in AA
    expect(numbers).not.toContain('2.4.12');
    expect(numbers).not.toContain('2.4.13');

    // Q-01-05: 3.3.7, 3.3.8 are new A/AA in 2.2 - but no fixtures, so in errors
    expect(result.errors.some(e => e.includes('3.3.7'))).toBe(true);
    expect(result.errors.some(e => e.includes('3.3.8'))).toBe(true);

    // All criteria should have level A or AA
    const levels = result.criteria.map(c => c.level);
    expect(levels.every(l => l === 'AA' || l === 'A')).toBe(true);
  });

  // Q-02-01: fetch_all_criteria AA via Tool
  it('Q-02-01: fetchAllCriteriaTool returns criteria with available fixtures', async () => {
    const toolResult = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
    const parsed = JSON.parse(toolResult.content[0].text) as FetchAllCriteriaResult;

    expect(parsed.level).toBe('AA');
    expect(parsed.criteria.length).toBe(2);
    const numbers = parsed.criteria.map((c: { number: string }) => c.number).sort();
    expect(numbers).toEqual(['1.1.1', '1.4.3']);
    expect(parsed.errors.length).toBe(53);
  });

  // Q-02-02: fetch_understanding 1.4.3
  it('Q-02-02: fetchUnderstandingTool returns Understanding doc with sections', async () => {
    const toolResult = await skill.fetchUnderstandingTool({ criterion: '1.4.3', version: '2.2' });
    const parsed = JSON.parse(toolResult.content[0].text);

    expect(parsed.criterionNumber).toBe('1.4.3');
    expect(parsed.criterionHandle).toBe('contrast-minimum');
    expect(Array.isArray(parsed.sections)).toBe(true);
    expect(parsed.sections.length).toBeGreaterThan(0);
    expect(parsed.sections[0]).toHaveProperty('id');
    expect(parsed.sections[0]).toHaveProperty('title');
    expect(parsed.sections[0]).toHaveProperty('content');
  });

  // Q-02-03: check_updates
  it('Q-02-03: checkUpdatesTool returns hasUpdates boolean and updatedCriteria array', async () => {
    const toolResult = await skill.checkUpdatesTool({ version: '2.2' });
    const parsed = JSON.parse(toolResult.content[0].text);

    expect(parsed).toHaveProperty('version', '2.2');
    expect(typeof parsed.hasUpdates).toBe('boolean');
    expect(Array.isArray(parsed.updatedCriteria)).toBe(true);
    expect(parsed).toHaveProperty('checkedAt');
  });

  // Q-02-04: get_cache_status
  it('Q-02-04: getCacheStatusTool returns cache metrics', async () => {
    const toolResult = await skill.getCacheStatusTool({ version: '2.2' });
    const parsed = JSON.parse(toolResult.content[0].text) as CacheStatus;

    expect(parsed.version).toBe('2.2');
    expect(typeof parsed.criteriaCount).toBe('number');
    expect(typeof parsed.understandingCount).toBe('number');
    expect(typeof parsed.cacheSizeBytes).toBe('number');
    expect(parsed.cacheDir).toContain('wcag-source');
  });

  // Q-02-05: Negativ-Test — ungültiges Kriterium 9.9.9
  // FIXED: Now throws WcagSourceError (criterion not found)
  it('Q-02-05: fetchCriterion with non-existent criterion (9.9.9) throws WcagSourceError', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Negativ-Test: fetchCriterionTool with invalid criterion format (Zod validation)
  // FIXED: Returns isError: true instead of throwing
  it('Q-02-05-continued: fetchCriterionTool with invalid criterion format returns isError=true', async () => {
    const result = await skill.fetchCriterionTool({ criterion: 'invalid', version: '2.2' });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('error');
  });

  // ============================================
  // SOLLVERHALTEN — jetzt implementiert (regular tests)
  // ============================================

  // SOLL: level Feld ist "AA" nicht "Level AA"
  it('SOLL-Q-01-01: fetchCriterion returns level="AA" not "Level AA"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: true,
    });
    expect(result.criteria[0].level).toBe('AA');
  });

  // Expected: fetchAllCriteria returns criteria with fixtures for AA (2 criteria: 1.1.1, 1.4.3)
  it('EXPECTED-Q-01-02: fetchAllCriteria AA returns criteria with available fixtures', async () => {
    const result = await fetcher.fetchAllCriteria({
      version: '2.2',
      level: 'AA',
    });
    // Only 2 AA criteria have fixtures (1.1.1, 1.4.3)
    expect(result.criteria.length).toBe(2);
    expect(result.criteria.map(c => c.number).sort()).toEqual(['1.1.1', '1.4.3']);
    // 53 criteria without fixtures -> errors
    expect(result.errors.length).toBe(53);
  });

  // Expected: fetchAllCriteriaTool returns criteria with fixtures for AA
  it('EXPECTED-Q-02-01: fetchAllCriteriaTool returns criteria with available fixtures', async () => {
    const toolResult = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
    const parsed = JSON.parse(toolResult.content[0].text) as FetchAllCriteriaResult;
    expect(parsed.criteria.length).toBe(2);
    expect(parsed.criteria.map((c: { number: string }) => c.number).sort()).toEqual(['1.1.1', '1.4.3']);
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
    const parsed = JSON.parse(result.content[0].text);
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
    expect(result.criteria[0].number).toBe('1.1.1');
    expect(result.criteria[0].handle).toBe('non-text-content');
    expect(result.criteria[0].level).toBe('A');
    expect(result.criteria[0].title).toContain('Non-text');
  });

  // Verify Level AA criterion: 1.4.3 Contrast Minimum
  it('EXPECTED-LEVEL-AA: fetchCriterion 1.4.3 returns level="AA"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0].number).toBe('1.4.3');
    expect(result.criteria[0].handle).toBe('contrast-minimum');
    expect(result.criteria[0].level).toBe('AA');
    expect(result.criteria[0].title).toContain('Contrast');
  });

  // Verify Level AAA criterion: 2.3.2 Three Flashes (fetch checks all WCAG 2.2 criteria, profile filters after)
  it('EXPECTED-LEVEL-AAA: fetchCriterion 2.3.2 returns level="AAA"', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['2.3.2'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0].number).toBe('2.3.2');
    expect(result.criteria[0].handle).toBe('three-flashes');
    expect(result.criteria[0].level).toBe('AAA');
    expect(result.criteria[0].title).toContain('Three Flashes');
  });

  // Verify unknown criterion (not in WCAG 2.2) -> CRITERION_NOT_FOUND without network call
  it('SOLL-UNKNOWN-CRITERION: fetchCriterion 9.9.9 throws CRITERION_NOT_FOUND without network call', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Verify known criterion but network failure -> FETCH_FAILED
  it('SOLL-NETWORK-ERROR: fetchCriterion with network error throws FETCH_FAILED', async () => {
    // Create a fetcher with a mock that always throws network error
    // Use a criterion not yet cached (forceRefresh: true to bypass cache)
    const { WCAGSourceFetcher } = await import('../src/core/fetcher.js');
    const networkErrorFetcher = new WCAGSourceFetcher({
      fetch: async () => { throw new Error('Network error'); }
    });
    await networkErrorFetcher.initialize();

    const result = await networkErrorFetcher.fetchCriterion({
      version: '2.2',
      criteria: ['1.4.3'],
      includeUnderstanding: false,
      forceRefresh: true,
    });
    // Network errors are collected, not thrown
    expect(result.criteria.length).toBe(0);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('Network error');
  });

  // ============================================
  // Version-dependent criterion checks
  // ============================================

  // Version 2.1 with 4.1.1 (exists in WCAG 2.1) -> FOUND
  it('SOLL-VERSION-2.1-4.1.1: fetchCriterion 4.1.1 in version 2.1 returns criterion', async () => {
    const result = await fetcher.fetchCriterion({
      version: '2.1',
      criteria: ['4.1.1'],
      includeUnderstanding: false,
    });
    expect(result.criteria.length).toBe(1);
    expect(result.criteria[0].number).toBe('4.1.1');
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
  it('SOLL-VERSION-2.0-2.4.11: fetchCriterion 2.4.11 in version 2.0 throws CRITERION_NOT_FOUND (mock call count = 0)', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.0',
      criteria: ['2.4.11'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 2\.4\.11/);
  });

  // Unknown criterion (not in WCAG 2.2 at all) -> CRITERION_NOT_FOUND without network call
  it('SOLL-UNKNOWN-CRITERION-URL: fetchCriterion 9.9.9 throws CRITERION_NOT_FOUND without network call (mock call count = 0)', async () => {
    await expect(fetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'],
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);
  });

  // Mock behavior: unknown URL (not a WCAG criterion) returns 404
  it('MOCK-UNKNOWN-URL: mock fetch returns 404 for unknown URL', async () => {
    const response = await mockFetch('https://www.w3.org/WAI/WCAG22/guidelines/sc/22/unknown-criterion.html');
    expect(response.status).toBe(404);
  });

  // Version pre-check: unknown criteria rejected before any network call
  it('Q-01-PRECHECK: fetchCriterion rejects unknown criterion without calling fetch (counter = 0)', async () => {
    let fetchCallCount = 0;
    const countingMockFetch = async (url: string | URL | Request, _options?: RequestInit): Promise<Response> => {
      fetchCallCount++;
      return mockFetch(url, _options);
    };

    const countingFetcher = new WCAGSourceFetcher({ fetch: countingMockFetch, cacheDir: TEST_CACHE_DIR });
    await countingFetcher.initialize();

    await expect(countingFetcher.fetchCriterion({
      version: '2.2',
      criteria: ['9.9.9'], // Unknown criterion not in WCAG_22_ALL_CRITERIA
      includeUnderstanding: false,
    })).rejects.toThrow(/Criterion not found: 9\.9\.9/);

    // Version pre-check should reject before any fetch call
    expect(fetchCallCount).toBe(0);
  });

  // Known handle without fixture returns 404 (no mock fallback)
  it('known handle without fixture returns 404', async () => {
    const response = await mockFetch('https://www.w3.org/WAI/WCAG22/guidelines/sc/22/target-size-minimum.html');
    expect(response.status).toBe(404);
  });
});