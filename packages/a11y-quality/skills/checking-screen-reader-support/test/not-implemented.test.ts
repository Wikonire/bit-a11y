import { describe, it, expect } from 'vitest';
import { spawnSync } from 'child_process';
import { resolve } from 'path';
import { createCheckingScreenReaderSupportSkill } from '../src/index.js';

const SKILL_ROOT = resolve(__dirname, '..');
const TSX = resolve(__dirname, '../../../node_modules/.bin/tsx');

function parseText(result: { content: Array<{ type: string; text?: string }> }): {
  state?: unknown;
  implemented?: unknown;
} {
  const content = result.content.find(entry => entry.type === 'text');
  return JSON.parse(content?.text ?? '{}') as {
    state?: unknown;
    implemented?: unknown;
  };
}

describe('unimplemented run_sr_checks', () => {
  it('is not registered as a tool on the skill', () => {
    const skill = createCheckingScreenReaderSupportSkill();
    expect(skill.getTools().map(tool => tool.name)).not.toContain('run_sr_checks');
  });

  it('direct call returns not_run and an error', async () => {
    const skill = createCheckingScreenReaderSupportSkill();
    const result = await skill.runSrChecksTool({
      urls: ['https://example.com'],
      selectors: ['button.primary'],
    });

    expect(result.isError).toBe(true);
    const data = parseText(result);
    expect(data.state).toBe('not_run');
    expect(data.implemented).toBe(false);
  });

  it('CLI exits non-zero and reports not_run', () => {
    const result = spawnSync(TSX, ['src/core/cli.ts'], {
      cwd: SKILL_ROOT,
      encoding: 'utf-8',
      timeout: 15000,
    });

    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain('not_run');
  });
});
