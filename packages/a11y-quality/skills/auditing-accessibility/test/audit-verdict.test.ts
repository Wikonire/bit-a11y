import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { buildAuditVerdict, applicableAuditCriteria } from '../src/core/audit-verdict.js';
import type { AuditOutput, AuditRun } from '../src/types.js';
import { AuditOrchestrator } from '../src/core/audit-orchestrator.js';
import { WCAG_22_AA_BASELINE } from '@bit-a11y/a11y-quality-shared';

const allCriteria = applicableAuditCriteria('2.2-aa');

function fullVerdictInput() {
  return {
    tiers: { automated: true, screenReader: true, manual: true },
    automatedExecuted: true,
    screenReaderExecuted: true,
    manualExpertEvidence: true,
    testedCriteria: allCriteria,
    wcagTarget: '2.2-aa' as const,
  };
}

function outputFixture(overrides: Partial<AuditOutput> = {}): AuditOutput {
  return {
    auditId: 'audit-test',
    startedAt: '2026-01-01T00:00:00Z',
    completedAt: '2026-01-01T01:00:00Z',
    status: 'completed',
    config: {
      organization: { type: 'bund', name: 'Testamt' },
      project: { type: 'existing', scope: 'website', wcagTarget: '2.2-aa', urls: ['https://example.ch'] },
      tiers: { automated: true, screenReader: true, manual: true },
      output: { formats: ['html'], executiveSummary: true, technicalReport: true, accessibilityStatement: true, remediationRoadmap: true },
    },
    phases: [],
    coverageMatrix: {
      categories: [],
      summary: { totalCriteria: 0, totalTested: 0, totalPassed: 0, totalFailed: 0, totalGaps: 0, coveragePercent: 0 },
    },
    gaps: [],
    suppressions: [],
    reports: { earlReport: '' },
    explanations: {
      generatedAt: '2026-01-01T00:00:00Z',
      audience: 'developer',
      language: 'de',
      summary: { totalAssertions: 0, passed: 0, failed: 0, cantTell: 0, inapplicable: 0, suppressed: 0 },
      explanations: [],
      factCheck: { checked: 0, verified: 0, flagged: 0, hallucinated: [] },
    },
    overallState: 'needs_human_review',
    missingMandatoryChecks: [
      { id: 'tier:screenReader', state: 'not_run', reason: 'Screen reader tests not executed' },
      { id: 'tier:manual', state: 'needs_human_review', reason: 'Manual AT expert results not provided' },
    ],
    incompleteChecks: [
      { id: 'tier:screenReader', state: 'not_run', reason: 'Screen reader tests not executed' },
      { id: 'tier:manual', state: 'needs_human_review', reason: 'Manual AT expert results not provided' },
    ],
    ...overrides,
  };
}

describe('audit verdict', () => {
  it('lists all mandatory missing checks without execution and never reports passed', () => {
    const verdict = buildAuditVerdict({
      tiers: { automated: true, screenReader: true, manual: true },
      automatedExecuted: false,
      screenReaderExecuted: false,
      manualExpertEvidence: false,
      testedCriteria: [],
      wcagTarget: '2.2-aa',
    });

    expect(verdict.overallState).not.toBe('passed');
    expect(verdict.overallState).toBe('needs_human_review');
    const ids = verdict.missingMandatoryChecks.map(check => check.id);
    expect(ids).toEqual(expect.arrayContaining(['tier:automated', 'tier:screenReader', 'tier:manual']));
    expect(verdict.missingMandatoryChecks.find(c => c.id === 'tier:manual')?.state).toBe('needs_human_review');
    expect(verdict.incompleteChecks.length).toBeGreaterThan(verdict.missingMandatoryChecks.length);
  });

  it('requires a result for every applicable criterion in the shared WCAG registry', () => {
    const missingCriterion = allCriteria[0]!;
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      testedCriteria: allCriteria.filter(criterion => criterion !== missingCriterion),
    });

    expect(verdict.overallState).toBe('not_run');
    expect(verdict.incompleteChecks.some(check => check.id === `criterion:${missingCriterion}`)).toBe(true);
    expect(verdict.missingMandatoryChecks).toEqual([]);
  });

  it('reports passed only with all tiers and every applicable criterion covered', () => {
    const verdict = buildAuditVerdict(fullVerdictInput());

    expect(verdict.overallState).toBe('passed');
    expect(verdict.incompleteChecks).toEqual([]);
    expect(allCriteria).toHaveLength(WCAG_22_AA_BASELINE.length);
  });

  it('does not let a disabled mandatory tier downgrade or pass the audit', () => {
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      tiers: { automated: true, screenReader: true, manual: false },
    });

    const manual = verdict.missingMandatoryChecks.find(check => check.id === 'tier:manual');
    expect(manual?.state).toBe('not_run');
    expect(manual?.reason).toBe('disabled');
    expect(verdict.overallState).not.toBe('passed');
  });

  it('builds audit output with overall state and incomplete checks from the run', async () => {
    const orchestrator = new AuditOrchestrator();
    const build = (orchestrator as unknown as {
      buildAuditOutput(run: AuditRun): Promise<AuditOutput>;
    }).buildAuditOutput.bind(orchestrator);
    const run: AuditRun = {
      id: 'audit-test',
      config: outputFixture().config,
      status: 'completed',
      startedAt: '2026-01-01T00:00:00Z',
      completedAt: '2026-01-01T01:00:00Z',
      phases: [],
      earlReports: [],
      suppressions: [],
      metadata: { srExecutionPending: true, manualExecutionPending: true },
    };

    const output = await build(run);

    expect(output.overallState).not.toBe('passed');
    expect(output.missingMandatoryChecks.map(check => check.id)).toEqual(
      expect.arrayContaining(['tier:automated', 'tier:screenReader', 'tier:manual'])
    );
  });
});

describe('audit reports state block and accessibility statement', () => {
  const orchestrator = new AuditOrchestrator();
  const reports = orchestrator as unknown as {
    generateExecutiveSummary(output: AuditOutput, format: string): Promise<string>;
    generateTechnicalReport(output: AuditOutput, format: string): Promise<string>;
    generateAccessibilityStatement(output: AuditOutput, format: string): Promise<string>;
  };

  it('places missing checks above summary and findings in the executive summary', async () => {
    const html = await reports.generateExecutiveSummary(outputFixture(), 'html');

    const bodyIndex = html.indexOf('<body>');
    const statusIndex = html.indexOf('Gesamtstatus:');
    const notCheckedIndex = html.indexOf('Nicht geprüft:');
    const coverageIndex = html.indexOf('Coverage Overview');
    const findingsIndex = html.indexOf('Critical Findings');

    expect(statusIndex).toBeGreaterThan(bodyIndex);
    expect(notCheckedIndex).toBeGreaterThan(statusIndex);
    expect(statusIndex).toBeLessThan(coverageIndex);
    expect(statusIndex).toBeLessThan(findingsIndex);
    expect(html).toContain('needs_human_review');
    expect(html).toContain('tier:screenReader');
  });

  it('places missing checks at the top of the technical report', async () => {
    const report = await reports.generateTechnicalReport(outputFixture(), 'html');

    expect(report.trimStart().startsWith('Gesamtstatus:')).toBe(true);
    expect(report).toContain('Nicht geprüft:');
    expect(report).toContain('tier:manual');
  });

  it('does not claim conformance unless overallState is passed', async () => {
    const statement = await reports.generateAccessibilityStatement(outputFixture({ gaps: [] }), 'html');

    expect(statement).toContain('Gesamtstatus:</strong> needs_human_review');
    expect(statement).toContain('Nicht geprüft:');
    expect(statement).toContain('nicht abschliessend geprüft');
    expect(statement).not.toContain('vollständig konform');
    expect(statement).not.toContain('Alle Inhalte erfüllen');
    expect(statement).not.toMatch(/ß/);
  });

  it('allows conformance only for a passed overallState', async () => {
    const statement = await reports.generateAccessibilityStatement(outputFixture({
      overallState: 'passed',
      missingMandatoryChecks: [],
      incompleteChecks: [],
      gaps: [],
    }), 'html');

    expect(statement).toContain('vollständig konform');
    expect(statement).not.toContain('nicht abschliessend geprüft');
    expect(statement).not.toMatch(/ß/);
  });
});
