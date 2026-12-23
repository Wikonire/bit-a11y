import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { factCheck } from '../cli/fact-check.js';
import type { EARLReport } from '../../src/types.js';

function makeReport(overrides?: Partial<EARLReport>): EARLReport {
  return {
    '@context': 'http://www.w3.org/ns/earl#',
    '@type': 'Report',
    assertions: [
      {
        '@context': 'http://www.w3.org/ns/earl#',
        '@type': 'Assertion',
        assertionId: 'urn:uuid:11111111-1111-4111-8111-111111111111',
        subject: { '@type': 'TestSubject', title: 'Page', url: 'https://example.ch/' },
        test: { '@type': 'TestCriterion', title: 'Reflow', wcagCriterion: '1.4.10', actRule: 'axe-core:reflow' },
        result: { '@type': 'Result', outcome: 'failed', description: 'Content clipped' },
        mode: 'automatic',
        testedBy: { '@type': 'Agent', name: 'axe-core', type: 'Software', version: '4.8.0' },
        date: '2026-01-01T00:00:00.000Z',
      },
      {
        '@context': 'http://www.w3.org/ns/earl#',
        '@type': 'Assertion',
        assertionId: 'urn:uuid:22222222-2222-4222-8222-222222222222',
        subject: { '@type': 'TestSubject', title: 'Page', url: 'https://example.ch/' },
        test: { '@type': 'TestCriterion', title: 'Focus not obscured', wcagCriterion: '2.4.11', actRule: 'axe-core:focus-order-semantics' },
        result: { '@type': 'Result', outcome: 'passed', description: 'Focus visible' },
        mode: 'automatic',
        testedBy: { '@type': 'Agent', name: 'axe-core', type: 'Software', version: '4.8.0' },
        date: '2026-01-01T00:00:00.000Z',
      },
    ],
    generatedAt: '2026-01-01T00:00:00.000Z',
    generatedBy: { '@type': 'Agent', name: 'test', type: 'Software' },
    toolVersions: { 'axe-core': '4.8.0' },
    commit: 'abc123',
    branch: 'main',
    ...overrides,
  };
}

describe('fact-check CLI', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'fact-check-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function run(earl: EARLReport, explanation: string) {
    const earlFile = join(dir, 'earl.json');
    const explanationFile = join(dir, 'explanation.md');
    writeFileSync(earlFile, JSON.stringify(earl));
    writeFileSync(explanationFile, explanation);
    return factCheck({ explanationFile, earlFile, strict: false });
  }

  it('compares violations and assertion counts with the failed and total_assertions facts', async () => {
    const result = await run(
      makeReport(),
      '0 violations and 0 failed checks in 2 assertions. Reflow 1.4.10 and focus 2.4.11 were tested and are fine. Detects 100% of all errors.'
    );

    expect(result.passed).toBe(false);
    const numberMismatch = result.issues.find(issue => issue.type === 'missing-number' && issue.message.includes('"failed"'));
    expect(numberMismatch?.message).toContain('claimed 0, EARL shows 1');
    expect(result.issues.some(issue => issue.type === 'missing-criterion')).toBe(false);
    expect(result.issues.some(issue => issue.type === 'unverified-claim' && issue.message.includes('Detects 100% of all errors'))).toBe(true);
  });

  it('does not treat a tool version as a WCAG criterion', async () => {
    const result = await run(makeReport(), 'Checked with axe-core 4.8.0.');

    expect(result.passed).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('flags a tool version mismatch without inventing a WCAG criterion', async () => {
    const result = await run(makeReport(), 'Checked with axe-core 4.9.0.');

    expect(result.issues.some(issue => issue.type === 'missing-number' && issue.message.includes('Tool version mismatch'))).toBe(true);
    expect(result.issues.some(issue => issue.message.includes('WCAG criterion'))).toBe(false);
  });

  it('recognises WCAG criteria with two-digit suffixes such as 1.4.10 and 2.4.11', async () => {
    const report = makeReport();
    report.assertions = report.assertions.filter(assertion => assertion.test.wcagCriterion !== '2.4.11');
    const result = await run(report, 'Reflow 1.4.10 and focus 2.4.11 were tested.');

    const missing = result.issues.find(issue => issue.type === 'missing-criterion');
    expect(missing?.message).toContain('WCAG criterion "2.4.11" claimed but not tested in this run');
    expect(result.issues.some(issue => issue.type === 'missing-criterion' && issue.message.includes('1.4.10'))).toBe(false);
  });

  it('compares claimed assertion counts with total_assertions', async () => {
    const result = await run(makeReport(), 'The run produced 99 assertions.');

    const mismatch = result.issues.find(issue => issue.type === 'missing-number' && issue.message.includes('"total_assertions"'));
    expect(mismatch?.message).toContain('claimed 99, EARL shows 2');
  });

  it('reports other unverifiable claims instead of ignoring them', async () => {
    const result = await run(makeReport(), 'The tool covers 5 of 10 WCAG criteria.');

    expect(result.issues.some(issue => issue.type === 'unverified-claim' && issue.message.includes('covers 5 of 10 WCAG'))).toBe(true);
  });

  it('reports unverifiable numeric claims such as a detection rate', async () => {
    const result = await run(makeReport(), 'The audit reports a 95% detection rate.');

    expect(result.issues.some(issue => issue.type === 'unverified-claim' && issue.message.includes('"rate"'))).toBe(true);
  });

  it('collects all claimed numbers instead of keeping only the last one', async () => {
    const result = await run(makeReport(), 'We found 0 violations on the start page. In total 5 failed.');

    const failedIssues = result.issues.filter(issue => issue.type === 'missing-number' && issue.message.includes('"failed"'));
    expect(failedIssues.some(issue => issue.message.includes('claimed 0, EARL shows 1'))).toBe(true);
    expect(failedIssues.some(issue => issue.message.includes('claimed 5, EARL shows 1'))).toBe(true);
  });

  it('reports when no verifiable claims were found instead of claiming all verified', async () => {
    const result = await run(makeReport(), 'The page is described here without any figures or identifiers.');

    expect(result.issues.some(issue => issue.type === 'unverified-claim' && issue.message.includes('No verifiable claims found'))).toBe(true);
  });

  it('flags no-violations and conformant wording when EARL contains failures', async () => {
    const result = await run(makeReport(), 'There are no violations. The page has no accessibility problems and is fully conformant.');

    expect(result.passed).toBe(false);
    const contradictions = result.issues.filter(issue => issue.type === 'contradiction');
    expect(contradictions.length).toBeGreaterThanOrEqual(2);
    expect(contradictions.every(issue => issue.severity === 'error')).toBe(true);
  });

  it('does not treat tests run by hand as assertion count', async () => {
    const result = await run(makeReport(), '5 failed. We ran 3 tests by hand.');

    expect(result.issues.some(issue => issue.message.includes('"failed"'))).toBe(true);
    expect(result.issues.some(issue => issue.message.includes('total_assertions'))).toBe(false);
  });
});
