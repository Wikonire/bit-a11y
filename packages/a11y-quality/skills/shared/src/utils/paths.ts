/**
 * Common path validation helpers for all MCP tools.
 * Resolves paths with realpath() (CWE-22) and rejects anything outside the
 * configured workspace root.
 */

import { existsSync } from 'fs';
import { access, realpath } from 'fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'path';

export class PathAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PathAccessError';
  }
}

export interface SafePathOptions {
  /** Workspace root. Defaults to process.cwd(). */
  root?: string;
  /** Require the resolved path to exist. Defaults to true. */
  mustExist?: boolean;
}

function findWorkspaceRoot(startDir: string = process.cwd()): string {
  let current = resolve(startDir);
  let parent = dirname(current);
  while (current !== parent) {
    if (existsSync(join(current, '.git')) || existsSync(join(current, 'opencode.json'))) {
      return current;
    }
    current = parent;
    parent = dirname(current);
  }
  if (existsSync(join(current, '.git')) || existsSync(join(current, 'opencode.json'))) {
    return current;
  }
  return resolve(process.cwd());
}

async function resolveRoot(root?: string): Promise<string> {
  return realpath(resolve(root ?? findWorkspaceRoot()));
}

function assertInsideRoot(root: string, resolvedPath: string, originalPath: string): void {
  const relativePath = relative(root, resolvedPath);
  if (
    relativePath === '..' ||
    relativePath.startsWith(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    throw new PathAccessError(`Path outside allowed root: ${originalPath}`);
  }
}

async function realpathWithExistingAncestor(inputPath: string): Promise<string> {
  const absolute = resolve(inputPath);
  try {
    return await realpath(absolute);
  } catch {
    // New output files do not exist yet. Resolve the nearest existing parent
    // through realpath() so symlinks cannot escape the root.
  }

  const parent = dirname(absolute);
  if (parent === absolute) {
    throw new PathAccessError(`Path cannot be resolved: ${inputPath}`);
  }
  const realParent = await realpathWithExistingAncestor(parent);
  return join(realParent, basename(absolute));
}

/**
 * Resolves a user-supplied path and verifies that its real path stays inside
 * the workspace root. Symlinks and non-existing output paths are handled.
 */
export async function resolveSafePath(
  inputPath: string,
  options: SafePathOptions = {}
): Promise<string> {
  if (typeof inputPath !== 'string' || inputPath.trim() === '' || inputPath.includes('\0')) {
    throw new PathAccessError('Invalid path');
  }

  const root = await resolveRoot(options.root);
  const candidate = resolve(root, inputPath);
  const resolvedPath = await realpathWithExistingAncestor(candidate);
  assertInsideRoot(root, resolvedPath, inputPath);

  if (options.mustExist !== false) {
    try {
      await access(resolvedPath);
    } catch {
      throw new PathAccessError(`Path does not exist: ${inputPath}`);
    }
  }

  return resolvedPath;
}

/**
 * Checks a glob pattern before expanding it. Relative patterns are checked
 * again for every matched file through resolveSafePath(). Parent traversal
 * segments and absolute patterns outside the root are rejected.
 */
export async function assertSafeGlobPattern(
  pattern: string,
  options: { root?: string } = {}
): Promise<void> {
  if (typeof pattern !== 'string' || pattern.trim() === '' || pattern.includes('\0')) {
    throw new PathAccessError('Invalid glob pattern');
  }

  const root = await resolveRoot(options.root);
  const normalized = pattern.replace(/\\/g, '/');
  if (normalized.split('/').includes('..')) {
    throw new PathAccessError(`Parent directory traversal in pattern: ${pattern}`);
  }

  if (isAbsolute(pattern)) {
    const magicIndex = pattern.search(/[*?[\]{}()!]/);
    const literalPrefix = magicIndex === -1 ? pattern : pattern.slice(0, magicIndex);
    const base = literalPrefix === '' ? dirname(pattern) : resolve(literalPrefix);
    const resolvedBase = await realpathWithExistingAncestor(base);
    assertInsideRoot(root, resolvedBase, pattern);
  }
}
