/**
 * Eval: checking-screen-reader-support (K-10)
 *
 * K-10 requirements:
 * - Baseline is button.sr-protokoll.json (JSON, spokenPhraseLog), not YAML
 * - Baseline + identical run yields 0 deviations (all unchanged)
 * - Orca: own experimental fixture exists (not from guidepup), Orca
 *   results are marked experimental: true
 */

import { describe, it, expect } from 'vitest';
import { mkdtempSync, existsSync, readFileSync, copyFileSync } from 'fs';
import path from 'path';
import os from 'os';

import {
  saveBaseline,
  loadBaseline,
  generateDiffReport,
  generateEARLReport,
} from '../src/core/runner.js';
import {
  mergeSRCheckConfig,
  generateMatrixCombinations,
  getFixtureName,
} from '../src/config.js';
import { orcaTest } from '../src/orca-test.js';
import type { SRTestResult } from '../src/types.js';

const fixturePath = path.join(__dirname, 'fixtures', 'button.sr-protokoll.json');

function makeResult(): SRTestResult {
  const baseline = JSON.parse(readFileSync(fixturePath, 'utf-8')) as {
    screenreader: SRTestResult['screenreader'];
    version: string;
    os: SRTestResult['os'];
    browser: SRTestResult['browser'];
    element: SRTestResult['element'];
    spokenPhraseLog: SRTestResult['spokenPhraseLog'];
  };
  return {
    screenreader: baseline.screenreader,
    version: baseline.version,
    os: baseline.os,
    browser: baseline.browser,
    url: 'https://example.ch/',
    selector: baseline.element.selector,
    element: baseline.element,
    spokenPhraseLog: baseline.spokenPhraseLog,
    timestamp: new Date().toISOString(),
    commit: 'test-commit',
  };
}

describe('K-10: sr-protokoll.json baselines and orca fixture', () => {
  it('saveBaseline writes <slug>-<sr>-<version>.sr-protokoll.json (JSON)', async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'sr-baseline-'));
    const config = mergeSRCheckConfig({ baselineDir: 'baselines' });
    const result = makeResult();

    await saveBaseline(result, config, root);

    const expected = path.join(root, 'baselines', 'submit-nvda-2025.1.sr-protokoll.json');
    expect(existsSync(expected)).toBe(true);
    const parsed = JSON.parse(readFileSync(expected, 'utf-8')) as {
      screenreader?: string;
      spokenPhraseLog?: unknown;
    };
    expect(parsed.screenreader).toBe('nvda');
    expect(Array.isArray(parsed.spokenPhraseLog)).toBe(true);
  });

  it('loadBaseline reads back the .sr-protokoll.json written by saveBaseline', async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'sr-baseline-'));
    const config = mergeSRCheckConfig({ baselineDir: 'baselines' });
    const result = makeResult();

    await saveBaseline(result, config, root);
    const baseline = await loadBaseline(result, config, root);

    expect(baseline).not.toBeNull();
    expect(baseline?.element.selector).toBe('#submit');
    expect(baseline?.spokenPhraseLog).toHaveLength(1);
  });

  it('button.sr-protokoll.json baseline + identical run yields 0 deviations', async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'sr-baseline-'));
    const config = mergeSRCheckConfig({ baselineDir: 'baselines' });
    const result = makeResult();

    const { mkdirSync } = await import('fs');
    mkdirSync(path.join(root, 'baselines'), { recursive: true });
    copyFileSync(fixturePath, path.join(root, 'baselines', 'submit-nvda-2025.1.sr-protokoll.json'));

    const report = await generateDiffReport([result], config, root);
    expect(report.summary.unchanged).toBe(1);
    expect(report.summary.regressions).toBe(0);
    expect(report.summary.new).toBe(0);
    expect(report.summary.fixed).toBe(0);
    expect(report.entries[0]?.experimental).toBe(false);
  });

  it('orcaTest fixture exists and is exported (guidepup, experimental, opt-in)', () => {
    expect(typeof orcaTest).toBe('function');
  });

  it('orca matrix combos require opt-in linux + chrome/firefox', () => {
    const config = mergeSRCheckConfig({
      matrix: { screenreaders: ['orca'], os: ['linux'], browsers: ['chrome', 'firefox'] },
    });
    const combos = generateMatrixCombinations(config.matrix);
    expect(combos).toHaveLength(2);
    expect(combos.map((combo) => combo.os)).toEqual(['linux', 'linux']);

    // orca is never combined with macos/windows or safari
    const invalid = generateMatrixCombinations({
      screenreaders: ['orca'],
      os: ['macos-14'],
      browsers: ['chrome'],
    });
    expect(invalid).toHaveLength(0);

    expect(getFixtureName('orca')).toBe('orcaTest');
  });

  it('orca results are marked experimental in EARL and diff entries', async () => {
    const result = makeResult();
    result.screenreader = 'orca';
    result.os = 'linux';
    result.experimental = true;

    const earl = generateEARLReport([result]);
    expect(earl.assertions[0]?.testedBy?.experimental).toBe(true);

    const root = mkdtempSync(path.join(os.tmpdir(), 'sr-baseline-'));
    const config = mergeSRCheckConfig({ baselineDir: 'baselines' });
    const report = await generateDiffReport([result], config, root);
    expect(report.entries[0]?.experimental).toBe(true);
  });
});
