import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { AriaSnapshotGenerator } from '../src/generators/aria-snapshot.js';
import type { WritingTestsSkillConfig } from '../src/types.js';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function config(): WritingTestsSkillConfig {
  return {
    output: {
      baseDir: '.',
      testsDir: 'tests',
      snapshotsDir: 'snapshots',
      journeysDir: 'journeys',
      vsrDir: 'vsr',
      guidepupDir: 'guidepup',
      earlDir: 'earl-reports',
    },
  } as unknown as WritingTestsSkillConfig;
}

describe('ARIA snapshot approval', () => {
  it('does not grant approval from a local approval record', async () => {
    const root = mkdtempSync(join(tmpdir(), 'a11y-snapshot-'));
    dirs.push(root);
    const generator = new AriaSnapshotGenerator(config(), root);

    const result = await generator.createApprovalRecord('button', 'Jane Doe');

    expect(result.state).toBe('needs_human_review');
    expect(result.approved).toBe(false);
    expect(await generator.isApproved('button')).toBe(false);
  });

  it('does not treat an existing local approvedAt record as approval', async () => {
    const root = mkdtempSync(join(tmpdir(), 'a11y-snapshot-'));
    dirs.push(root);
    const generator = new AriaSnapshotGenerator(config(), root);
    const dir = generator.getSnapshotDir();
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'button.approval.json'), JSON.stringify({
      snapshotName: 'button',
      approvedAt: '2026-01-01T00:00:00Z',
      approvedBy: 'Jane Doe',
    }));

    expect(await generator.isApproved('button')).toBe(false);
  });
});
