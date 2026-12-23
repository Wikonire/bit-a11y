import { describe, it, expect } from 'vitest';
import { spawnSync } from 'child_process';
import { resolve } from 'path';
import { createFetchingWCAGSourceSkill } from '../src/index.js';

const SKILL_ROOT = resolve(__dirname, '..');
const TSX = resolve(__dirname, '../../../node_modules/.bin/tsx');

function parseText(result: { content: Array<{ type: string; text?: string }> }): Record<string, unknown> {
  const content = result.content.find(entry => entry.type === 'text');
  const parsed: unknown = JSON.parse(content?.text ?? '{}');
  return parsed as Record<string, unknown>;
}

describe('unimplemented check_updates', () => {
  it('direct skill call returns not_run and an error', async () => {
    const skill = createFetchingWCAGSourceSkill();
    const result = await skill.checkUpdatesTool({ version: '2.2' });

    expect(result.isError).toBe(true);
    const data = parseText(result);
    expect(data['state']).toBe('not_run');
    expect(data['implemented']).toBe(false);
  });

  it('CLI check-updates exits non-zero and reports not_run', () => {
    const result = spawnSync(TSX, ['src/core/cli.ts', 'check-updates'], {
      cwd: SKILL_ROOT,
      encoding: 'utf-8',
      timeout: 15000,
    });

    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain('not_run');
  });
});
