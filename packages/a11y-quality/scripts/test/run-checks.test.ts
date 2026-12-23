import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runAxeChecks, runChecksCore, runGuidepupVSR, runGuidepupRealSR } from '../cli/automated-checks.js';

const fixturePath = resolve(__dirname, '../../skills/auditing-accessibility/test/fixtures/seeded-pages/page-1-missing-alt.html');
const fixtureUrl = pathToFileURL(fixturePath).href;

describe('run-checks defaults', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'run-checks-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('runs the real axe-core runner against a URL instead of returning an empty mock', async () => {
    const result = await runAxeChecks(fixtureUrl, ['wcag2a', 'wcag2aa']);

    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.violations.some(violation => violation.id === 'image-alt')).toBe(true);
  });

  it('records real violations in the EARL run from runChecksCore', async () => {
    const run = await runChecksCore({
      url: fixtureUrl,
      mode: 'automatic',
      tags: ['wcag2a', 'wcag2aa'],
      outputDir: dir,
    });

    const failedAssertions = run.assertions.filter(assertion => assertion.result.outcome === 'failed');
    expect(failedAssertions.length).toBeGreaterThan(0);
    expect(failedAssertions.some(assertion => assertion.test.actRule === 'axe-core:image-alt')).toBe(true);
  });

  it('fails honestly with not_run when Guidepup VSR is requested', async () => {
    await expect(runGuidepupVSR(fixtureUrl)).rejects.toThrow(/not_run/);
  });

  it('fails honestly with not_run when real screen reader checks are requested', async () => {
    await expect(runGuidepupRealSR(fixtureUrl, 'nvda')).rejects.toThrow(/not_run/);
  });
});
