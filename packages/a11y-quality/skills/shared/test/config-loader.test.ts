import { describe, it, expect } from 'vitest';
import { loadConfig } from '../src/config/loader.js';
import { PathAccessError } from '../src/utils/paths.js';

describe('config loader path boundary', () => {
  it('loads config from the workspace root', async () => {
    const config = await loadConfig({}, process.cwd());
    expect(config).toBeDefined();
  });

  it('rejects a project root outside the workspace', async () => {
    await expect(loadConfig({}, '/tmp/outside-workspace')).rejects.toBeInstanceOf(PathAccessError);
  });
});
