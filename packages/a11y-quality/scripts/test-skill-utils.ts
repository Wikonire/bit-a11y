/**
 * @bit-a11y/a11y-quality – test-skill-utils.ts
 * Shared helpers for standalone fetching-wcag-source test scripts.
 */

import { existsSync } from 'fs';
import { join, resolve } from 'path';
import { tmpdir } from 'os';
import { createFetchingWCAGSourceSkill } from '../skills/fetching-wcag-source/src/index.js';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const PACKAGE_ROOT = __packageRoot;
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
