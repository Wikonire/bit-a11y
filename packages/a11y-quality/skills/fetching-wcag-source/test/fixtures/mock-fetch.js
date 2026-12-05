/**
 * Mock fetch implementation for offline testing
 * Serves fixture HTML files instead of making network requests
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');
const FIXTURE_DIR = join(__dirname, 'fixtures/html');
function resolveFixture(url) {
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
export function createMockFetch() {
    return async function mockFetch(url, options) {
        const urlStr = url.toString();
        const fixtureName = resolveFixture(urlStr);
        if (fixtureName) {
            const fixturePath = join(FIXTURE_DIR, fixtureName);
            try {
                const content = readFileSync(fixturePath, 'utf-8');
                return new Response(content, {
                    status: 200,
                    headers: { 'Content-Type': 'text/html' },
                });
            }
            catch {
                return new Response('Fixture not found', { status: 404 });
            }
        }
        // GitHub API calls - return empty array or error
        if (urlStr.includes('api.github.com')) {
            return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        // Not found
        return new Response('Not Found', { status: 404 });
    };
}
// Global mock fetch for tests
export const mockFetch = createMockFetch();
