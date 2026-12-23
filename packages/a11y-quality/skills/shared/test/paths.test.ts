import { describe, it, expect } from 'vitest';
import { assertSafeGlobPattern, PathAccessError, resolveSafePath } from '../src/utils/paths.js';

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
});
