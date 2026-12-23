import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import {
  createRecordingA11yResultsSkill,
  type EARLReport,
  type SuppressionEntry,
} from '../src/index.js';
import { createEARLReport } from '../src/core/recorder.js';

const context = {
  url: 'https://example.ch/form',
  commit: 'abc123',
  branch: 'main',
  toolVersions: { axe: '4.8.0' },
  environment: { os: 'linux', browser: 'chrome' },
  wcagBaseline: ['1.4.3'],
};

const manualResults = [{
  passed: false,
  wcagCriterion: '1.4.3',
  title: 'Contrast check',
  description: 'Contrast too low',
  selector: '#submit',
}];

function suppression(overrides: Partial<SuppressionEntry> = {}): SuppressionEntry {
  return {
    id: 'sup-1',
    ruleId: '1.4.3',
    tool: 'axe-core',
    selector: '#submit',
    justification: 'Temporary contrast exception',
    responsible: 'a11y-team',
    createdAt: '2026-01-01T00:00:00Z',
    expiresAt: '2999-01-01T00:00:00Z',
    status: 'active',
    ...overrides,
  };
}

function parseText(result: { content: Array<{ type: string; text?: string }> }): { state?: unknown } {
  const content = result.content.find(entry => entry.type === 'text');
  return JSON.parse(content?.text ?? '{}') as { state?: unknown };
}

describe('suppression states', () => {
  let workDir: string;
  let skill: ReturnType<typeof createRecordingA11yResultsSkill>;

  beforeEach(() => {
    workDir = mkdtempSync(resolve(__dirname, '.tmp-suppression-'));
    skill = createRecordingA11yResultsSkill();
  });

  afterEach(() => {
    rmSync(workDir, { recursive: true, force: true });
  });

  it('does not apply an expired suppression and reports it as expired', async () => {
    const { report } = await createReporting(skill, workDir, suppression({
      expiresAt: '2000-01-01T00:00:00Z',
    }));

    expect(report.assertions[0]!.result.outcome).toBe('failed');
    const entry = report.suppressionReport?.find(candidateEntry => candidateEntry.id === 'sup-1');
    expect(entry?.state).toBe('expired');
  });

  it('applies a valid suppression and stores the original outcome', async () => {
    const { report } = await createReporting(skill, workDir, suppression());

    expect(report.assertions[0]!.result.outcome).toBe('cantTell');
    expect(report.assertions[0]!.result.suppression?.originalOutcome).toBe('failed');
    const entry = report.suppressionReport?.find(candidateEntry => candidateEntry.id === 'sup-1');
    expect(entry?.state).toBe('applied');
  });

  it('treats a suppression without expiresAt as invalid', async () => {
    const { report } = await createReporting(skill, workDir, suppression({ expiresAt: undefined }));

    expect(report.assertions[0]!.result.outcome).toBe('failed');
    const entry = report.suppressionReport?.find(candidateEntry => candidateEntry.id === 'sup-1');
    expect(entry?.state).toBe('invalid');
  });

  it('restores the original outcome when the suppression has expired', async () => {
    const { filepath } = await createReporting(skill, workDir, suppression());
    const stored = JSON.parse(readFileSync(filepath, 'utf-8')) as EARLReport;
    stored.assertions[0]!.result.suppression!.expiresAt = '2000-01-01T00:00:00Z';
    writeFileSync(filepath, JSON.stringify(stored, null, 2));

    const result = await skill.addSuppressionTool({
      reportPath: filepath,
      suppression: suppression({ expiresAt: '2000-01-01T00:00:00Z' }),
    });

    const updated = JSON.parse(readFileSync(filepath, 'utf-8')) as EARLReport;
    expect(updated.assertions[0]!.result.outcome).toBe('failed');
    expect(parseText(result).state).toBe('expired');
    const entry = updated.suppressionReport?.find(candidateEntry => candidateEntry.id === 'sup-1');
    expect(entry?.state).toBe('expired');
    expect(entry?.restoredOutcome).toBe('failed');
  });

  it('does not apply add_suppression when the entry is expired', async () => {
    const { report, filepath } = await createReporting(skill, workDir);

    const result = await skill.addSuppressionTool({
      reportPath: filepath,
      suppression: suppression({
        id: 'sup-old',
        expiresAt: '2000-01-01T00:00:00Z',
      }),
    });

    expect(report.assertions[0]!.result.outcome).toBe('failed');
    const updated = JSON.parse(readFileSync(filepath, 'utf-8')) as EARLReport;
    expect(updated.assertions[0]!.result.outcome).toBe('failed');
    expect(parseText(result).state).toBe('expired');
  });

  it('reports existing suppressed entries with unknown original outcome without guessing', async () => {
    const legacyAssertion = {
      '@type': 'Assertion',
      assertionId: 'legacy-1',
      subject: { title: 'Legacy', url: context.url },
      test: { title: 'Contrast', wcagCriterion: '1.4.3' },
      result: {
        outcome: 'cantTell',
        description: '[SUPPRESSED] legacy suppression (legacy-sup)',
        pointer: '#submit',
      },
      mode: 'manual',
      testedBy: { name: 'Manual Tester', type: 'Person' },
      date: '2026-01-01T00:00:00Z',
    };
    const { report } = await skill.createReport({
      source: 'merged',
      rawResults: [legacyAssertion],
      context,
    });

    expect(report.assertions[0]!.result.outcome).toBe('cantTell');
    const entry = report.suppressionReport?.find(candidateEntry => candidateEntry.originalOutcomeUnknown === true);
    expect(entry).toBeDefined();
    expect(entry?.state).toBe('invalid');
    expect(entry?.assertionIds).toContain('legacy-1');
  });
});

async function createReporting(
  _skill: ReturnType<typeof createRecordingA11yResultsSkill>,
  workDir: string,
  suppressionEntry?: SuppressionEntry
): Promise<{ report: EARLReport; filepath: string }> {
  const outputPath = `earl-${Math.random().toString(36).slice(2)}.json`;
  return createEARLReport({
    input: {
      source: 'manual',
      rawResults: manualResults,
      context,
      suppressions: suppressionEntry ? [suppressionEntry] : undefined,
    },
    outputPath,
    projectRoot: workDir,
  });
}
