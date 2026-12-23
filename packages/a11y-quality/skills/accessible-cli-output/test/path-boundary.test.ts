import { describe, it, expect } from 'vitest';
import { spawnSync } from 'child_process';
import { resolve } from 'path';

describe('accessible-cli-output path boundary', () => {
  it('exits non-zero when --file is outside the workspace', () => {
    const tsx = resolve(__dirname, '../../../node_modules/.bin/tsx');
    const result = spawnSync(tsx, ['src/core/cli.ts', 'validate', '--file', '/etc/passwd'], {
      cwd: resolve(__dirname, '..'),
      encoding: 'utf-8',
      timeout: 15000,
    });

    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain('Path outside allowed root');
  });
});
