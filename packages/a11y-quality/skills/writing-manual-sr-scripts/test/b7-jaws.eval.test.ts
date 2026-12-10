/**
 * Eval: writing-manual-sr-scripts (K-11)
 *
 * K-11 requirement: Input screenreader=jaws produces a script
 * with the JAWS announcement profile (e.g. role 'Button', state 'Unavailable',
 * verbose announcements), not the NVDA/VoiceOver profiles.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, readFileSync, existsSync } from 'fs';
import path from 'path';
import os from 'os';

import { createWritingManualSRScriptsSkill } from '../src/index.js';
import type { SRCombination } from '../src/types.js';
import { getTextContentOrEmpty } from '@bit-a11y/a11y-quality-shared/utils';

const jawsCombination: SRCombination = {
  screenreader: 'jaws',
  browser: 'chrome',
  os: 'windows',
  priority: 'P2',
  label: 'JAWS + Chrome (Windows)',
  announcementNotes: 'Enterprise standard',
};

describe('K-11: JAWS input produces a JAWS-profiled script', () => {
  let workDir: string;
  let previousCwd: string;

  beforeEach(() => {
    previousCwd = process.cwd();
    workDir = mkdtempSync(path.join(os.tmpdir(), 'sr-scripts-'));
    process.chdir(workDir);
  });

  afterEach(() => {
    process.chdir(previousCwd);
  });

  it('jaws combination yields steps with JAWS announcement profile', async () => {
    const skill = createWritingManualSRScriptsSkill();
    const script = await skill.generateScript({
      source: 'component',
      sourceRef: 'button',
      targetCombinations: [jawsCombination],
    });

    expect(script.combinations).toHaveLength(1);
    const combo = script.combinations[0];
    expect(combo).toBeDefined();
    if (combo) {
      expect(combo.combination.screenreader).toBe('jaws');
      expect(combo.steps.length).toBeGreaterThan(0);
    }
  });

  it('JAWS profile is verbose with JAWS-specific state mapping (Unavailable)', async () => {
    const { SR_ANNOUNCEMENT_PROFILES } = await import('../src/types.js');
    expect(SR_ANNOUNCEMENT_PROFILES.jaws.verbosity).toBe('verbose');
    expect(SR_ANNOUNCEMENT_PROFILES.jaws.stateMappings['disabled']).toBe('Unavailable');
    // NVDA differs, proving we did not silently fall back
    expect(SR_ANNOUNCEMENT_PROFILES.nvda.stateMappings['disabled']).not.toBe('Unavailable');
  });

  it('written markdown script is labelled JAWS and cites JAWS announcements', async () => {
    const skill = createWritingManualSRScriptsSkill();
    const script = await skill.generateScript({
      source: 'component',
      sourceRef: 'button',
      targetCombinations: [jawsCombination],
    });

    const outputDir = path.join(workDir, 'sr-scripts');
    const markdownPath = path.join(outputDir, `${script.metadata.scriptId}.md`);
    expect(existsSync(markdownPath)).toBe(true);
    const markdown = readFileSync(markdownPath, 'utf-8');
    expect(markdown).toContain('JAWS');
  });

  it('MCP boundary accepts jaws and does not set isError', async () => {
    const skill = createWritingManualSRScriptsSkill();
    const result = await skill.generateScriptTool({
      source: 'component',
      sourceRef: 'button',
      targetCombinations: [jawsCombination],
    });
    expect(result.isError).toBeFalsy();
    const text = getTextContentOrEmpty(result);
    expect(text).toContain('combinations');
  });

  it('MCP boundary rejects an unknown screenreader with a Zod error', async () => {
    const skill = createWritingManualSRScriptsSkill();
    await expect(
      skill.generateScriptTool({
        source: 'component',
        sourceRef: 'button',
        targetCombinations: [{ ...jawsCombination, screenreader: 'not-a-screenreader' }],
      })
    ).rejects.toThrow();
  });
});
