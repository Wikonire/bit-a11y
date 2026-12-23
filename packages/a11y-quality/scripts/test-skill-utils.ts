/**
 * @bit-a11y/a11y-quality – test-skill-utils.ts
 * Shared helpers for standalone fetching-wcag-source test scripts.
 */

import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';
import { createFetchingWCAGSourceSkill } from '../skills/fetching-wcag-source/src/index.js';

const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEST_SNAPSHOT = join(PACKAGE_ROOT, 'references', 'wcag-snapshot-2026-12-11.json');

export interface ToolContentLike {
  type: string;
  text?: string;
}

export function parseSource(result: { content: ToolContentLike[] }): { source?: unknown } {
  return JSON.parse(result.content[0]?.text ?? '') as { source?: unknown };
}

export function createTestSkill(prefix: string) {
  return createFetchingWCAGSourceSkill({
    snapshotPath: TEST_SNAPSHOT,
    cacheDir: join(tmpdir(), `${prefix}-${Date.now()}`),
  });
}
