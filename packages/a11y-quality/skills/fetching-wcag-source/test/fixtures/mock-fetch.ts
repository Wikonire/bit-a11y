/**
 * Mock fetch implementation for offline testing
 * Serves fixture HTML files instead of making network requests
 */

import { readFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';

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
const __dirnameFixtures = join(__dirname, 'fixtures');
const FIXTURE_DIR = join(__dirnameFixtures, 'html');

function resolveFixture(url: string): string | null {
  // Match SC files: guidelines/sc/{20|21|22}/{handle}.html
  const scMatch = url.match(/guidelines\/sc\/(20|21|22)\/([^.]+)\.html/);
  if (scMatch) {
    return 'contrast-minimum.html'; // reuse for all SC
  }

  // Match Understanding files: understanding/{20|21|22}/{handle}.html
  const understandingMatch = url.match(/understanding\/(20|21|22)\/([^.]+)\.html/);
  if (understandingMatch) {
    return 'contrast-minimum-understanding.html';
  }

  // Match Index
  if (url.includes('guidelines/index.html')) {
    return 'index.html';
  }

  return null;
}

export function createMockFetch(): typeof fetch {
  return function mockFetch(url: string | URL | Request, _options?: RequestInit): Promise<Response> {
    const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
    const fixtureName = resolveFixture(urlStr);

    if (fixtureName) {
      const fixturePath = join(FIXTURE_DIR, fixtureName);
      try {
        const content = readFileSync(fixturePath, 'utf-8');
        return Promise.resolve(new Response(content, {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }));
      } catch {
        return Promise.resolve(new Response('Fixture not found', { status: 404 }));
      }
    }

    // GitHub API calls - return empty array or error
    if (urlStr.includes('api.github.com')) {
      return Promise.resolve(new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }

    // Not found
    return Promise.resolve(new Response('Not Found', { status: 404 }));
  };
}

// Global mock fetch for tests
export const mockFetch = createMockFetch();