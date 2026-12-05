/**
 * File System Utilities
 * Safe file writing with directory creation
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';

/**
 * Ensures directory exists
 */
export function ensureDir(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Writes file with automatic directory creation
 */
export function writeFile(filePath: string, content: string): void {
  ensureDir(dirname(filePath));
  writeFileSync(filePath, content, 'utf-8');
}

/**
 * Generates unique test file name
 */
export function generateTestFileName(
  baseName: string,
  suffix: string = 'spec',
  extension: string = 'ts'
): string {
  const sanitized = baseName.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
  return `${sanitized}.${suffix}.${extension}`;
}

/**
 * Resolves output paths from config
 */
export function resolveOutputPaths(
  config: { output: { baseDir: string; testsDir: string; snapshotsDir: string; journeysDir: string; vsrDir: string } },
  projectRoot: string
): { tests: string; snapshots: string; journeys: string; vsr: string } {
  const base = resolve(projectRoot, config.output.baseDir);
  return {
    tests: resolve(base, config.output.testsDir),
    snapshots: resolve(base, config.output.snapshotsDir),
    journeys: resolve(base, config.output.journeysDir),
    vsr: resolve(base, config.output.vsrDir),
  };
}