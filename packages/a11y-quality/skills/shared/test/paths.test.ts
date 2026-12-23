import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, rmSync, symlinkSync } from 'fs';
import { join } from 'path';
import { assertSafeGlobPattern, PathAccessError, resolveSafePath } from '../src/utils/paths.js';

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('path safety helpers', () => {
  it('allows existing files inside the workspace', async () => {
    const resolved = await resolveSafePath('packages/a11y-quality/package.json');
    expect(resolved.endsWith('package.json')).toBe(true);
  });

  it('rejects parent directory traversal and absolute paths outside the workspace', async () => {
    await expect(resolveSafePath('../outside-file.txt', { mustExist: false })).rejects.toBeInstanceOf(PathAccessError);
    await expect(resolveSafePath('/etc/passwd')).rejects.toBeInstanceOf(PathAccessError);
  });

  it('rejects glob patterns with parent traversal and absolute outside patterns', async () => {
    await expect(assertSafeGlobPattern('../**/*.md')).rejects.toBeInstanceOf(PathAccessError);
    await expect(assertSafeGlobPattern('/etc/*')).rejects.toBeInstanceOf(PathAccessError);
    await expect(assertSafeGlobPattern('skills/**/*.ts')).resolves.toBeUndefined();
  });

  it('rejects a symlink that escapes the workspace root', async () => {
    const root = mkdtempSync(join(__dirname, '.tmp-paths-'));
    tempDirs.push(root);
    symlinkSync('/tmp', join(root, 'escape'));

    await expect(resolveSafePath('escape/new-file.txt', { root, mustExist: false }))
      .rejects.toBeInstanceOf(PathAccessError);
  });

  it('rejects paths with NUL bytes and backslash traversal patterns', async () => {
    await expect(resolveSafePath('safe\0file.txt', { mustExist: false }))
      .rejects.toBeInstanceOf(PathAccessError);
    await expect(assertSafeGlobPattern('..\\outside\\*.md'))
      .rejects.toBeInstanceOf(PathAccessError);
  });
});
