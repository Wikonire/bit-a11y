/**
 * File System Utilities
 * Safe file writing with directory creation (sync + async)
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { readFile, writeFile as writeFilePromises, mkdir, access } from 'fs/promises';
import { dirname, resolve } from 'path';

/**
 * Ensures directory exists (sync)
 */
export function ensureDir(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Ensures directory exists (async)
 */
export async function ensureDirAsync(dirPath: string): Promise<void> {
  try {
    await access(dirPath);
  } catch {
    await mkdir(dirPath, { recursive: true });
  }
}

/**
 * Writes file with automatic directory creation (sync)
 */
export function writeFile(filePath: string, content: string): void {
  ensureDir(dirname(filePath));
  writeFileSync(filePath, content, 'utf-8');
}

/**
 * Writes file with automatic directory creation (async)
 */
export async function writeFileAsync(filePath: string, content: string): Promise<void> {
  await ensureDirAsync(dirname(filePath));
  await writeFilePromises(filePath, content, 'utf-8');
}

/**
 * Reads file as string (async)
 */
export async function readFileAsync(filePath: string, encoding: 'utf-8' = 'utf-8'): Promise<string> {
  return readFile(filePath, encoding);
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