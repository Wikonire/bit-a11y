import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, readdirSync, readFileSync, rmSync } from 'fs';
import { join } from 'path';
import { createCheckingScreenReaderSupportSkill } from '../src/index.js';

function parseText(result: { content: Array<{ type: string; text?: string }> }): {
  state?: unknown;
  approved?: unknown;
  candidatePath?: unknown;
} {
  const content = result.content.find(entry => entry.type === 'text');
  return JSON.parse(content?.text ?? '{}') as {
    state?: unknown;
    approved?: unknown;
    candidatePath?: unknown;
  };
}

const cleanupDirs: string[] = [];
afterEach(() => {
  for (const dir of cleanupDirs.splice(0)) {
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('baseline approval', () => {
  it('ignores approved:true and only writes a pending candidate', async () => {
    const relativeDir = `.tmp-baseline-${process.pid}-${Date.now()}`;
    const baselineDir = join(process.cwd(), relativeDir);
    cleanupDirs.push(baselineDir);
    const skill = createCheckingScreenReaderSupportSkill({ baselineDir: relativeDir });
    const result = await skill.saveBaselineTool({
      selector: 'button.primary',
      screenreader: 'voiceover',
      version: '15.0',
      os: 'macos-15',
      browser: 'safari',
      url: 'https://example.ch',
      role: 'button',
      name: 'Submit',
      state: 'enabled',
      spokenPhraseLog: [{ phrase: 'Submit, button' }],
      approved: true,
    });

    expect(result.isError).toBe(true);
    const data = parseText(result);
    expect(data.state).toBe('needs_human_review');
    expect(data.approved).toBe(false);
    const candidatePath = String(data.candidatePath);
    expect(candidatePath.endsWith('.pending.json')).toBe(true);
    expect(existsSync(candidatePath)).toBe(true);
    const candidate = JSON.parse(readFileSync(candidatePath, 'utf-8')) as {
      status: string;
      state: string;
      approved: boolean;
      sha256: string;
    };
    expect(candidate.status).toBe('pending');
    expect(candidate.state).toBe('needs_human_review');
    expect(candidate.approved).toBe(false);
    expect(typeof candidate.sha256).toBe('string');

    const finalFiles = readdirSync(baselineDir).filter(file => file.endsWith('.sr-protokoll.json'));
    expect(finalFiles).not.toContain('button-primary-voiceover-15.0.sr-protokoll.json');
  });
});
