import { describe, it, expect } from 'vitest';
import { buildAuditVerdict, applicableAuditCriteria, collectCriterionOutcomes, resolveCriterionState, type CriterionOutcomes } from '../src/core/audit-verdict.js';
import type { AuditOutput, AuditRun, CoverageMatrix } from '../src/types.js';
import { AuditOrchestrator } from '../src/core/audit-orchestrator.js';
import { WCAG_22_AA_BASELINE } from '@bit-a11y/a11y-quality-shared';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

const allCriteria = applicableAuditCriteria('2.2-aa');

function allPassedOutcomes(): CriterionOutcomes {
  return Object.fromEntries(
    allCriteria.map(criterion => [criterion, [{ outcome: 'passed' as const, mode: 'manual' as const }]])
  );
}

function fullVerdictInput() {
  return {
    tiers: { automated: true, screenReader: true, manual: true },
    automatedExecuted: true,
    screenReaderExecuted: true,
    manualExpertEvidence: true,
    criterionOutcomes: allPassedOutcomes(),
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
      criterionOutcomes: {},
      wcagTarget: '2.2-aa',
    });

    expect(verdict.overallState).not.toBe('passed');
    expect(verdict.overallState).toBe('needs_human_review');
    const ids = verdict.missingMandatoryChecks.map(check => check.id);
    expect(ids).toEqual(expect.arrayContaining(['tier:automated', 'tier:screenReader', 'tier:manual']));
    expect(verdict.missingMandatoryChecks.find(check => check.id === 'tier:manual')?.state).toBe('needs_human_review');
    expect(verdict.incompleteChecks.length).toBeGreaterThan(verdict.missingMandatoryChecks.length);
  });

  it('requires a result for every applicable criterion in the shared WCAG registry', () => {
    const missingCriterion = allCriteria[0]!;
    const outcomes = allPassedOutcomes();
    delete outcomes[missingCriterion];
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      criterionOutcomes: outcomes,
    });

    expect(verdict.overallState).toBe('not_run');
    expect(verdict.incompleteChecks.some(check => check.id === `criterion:${missingCriterion}`)).toBe(true);
    expect(verdict.missingMandatoryChecks).toEqual([]);
  });

  it('reports passed only with all tiers and every applicable criterion passed', () => {
    const verdict = buildAuditVerdict(fullVerdictInput());

    expect(verdict.overallState).toBe('passed');
    expect(verdict.incompleteChecks).toEqual([]);
    expect(allCriteria).toHaveLength(WCAG_22_AA_BASELINE.length);
  });

  it('reports failed when a criterion has a failed outcome, even with passed outcomes', () => {
    const failedCriterion = allCriteria[0]!;
    const outcomes = allPassedOutcomes();
    outcomes[failedCriterion] = [
      { outcome: 'passed', mode: 'manual' },
      { outcome: 'failed', mode: 'automatic' },
    ];
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      criterionOutcomes: outcomes,
    });

    expect(verdict.overallState).toBe('failed');
    const check = verdict.incompleteChecks.find(item => item.id === `criterion:${failedCriterion}`);
    expect(check?.state).toBe('failed');
    expect(check?.reason).toBe('Test result failed');
    expect(verdict.incompleteChecks.some(item => item.id.startsWith('criterion:'))).toBe(true);
  });

  it('reports needs_human_review when a criterion has a cantTell outcome', () => {
    const reviewCriterion = allCriteria[1]!;
    const outcomes = allPassedOutcomes();
    outcomes[reviewCriterion] = [{ outcome: 'cantTell', mode: 'automatic' }];
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      criterionOutcomes: outcomes,
    });

    expect(verdict.overallState).toBe('needs_human_review');
    const check = verdict.incompleteChecks.find(item => item.id === `criterion:${reviewCriterion}`);
    expect(check?.state).toBe('needs_human_review');
  });

  it('does not treat a tested criterion without an outcome as passed', () => {
    const untestedCriterion = allCriteria[2]!;
    const outcomes = allPassedOutcomes();
    delete outcomes[untestedCriterion];
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      criterionOutcomes: outcomes,
    });

    expect(verdict.overallState).not.toBe('passed');
    const check = verdict.incompleteChecks.find(item => item.id === `criterion:${untestedCriterion}`);
    expect(check?.state).toBe('not_run');
    expect(check?.reason).toBe('No test result recorded');
  });

  it('collects per-criterion outcomes from raw and normalised EARL reports', () => {
    const rawReport = {
      '@type': 'earl:Report',
      '@graph': [
        { '@type': 'earl:Assertion', 'earl:test': { wcagCriterion: '1.1.1' }, 'earl:result': { 'earl:outcome': 'earl:failed' }, 'earl:mode': 'earl:automatic' },
        { '@type': 'earl:Assertion', 'earl:test': { wcagCriterion: '1.1.1' }, 'earl:result': { 'earl:outcome': 'earl:passed' }, 'earl:mode': 'earl:manual' },
      ],
    };
    const normalizedReport = {
      '@type': 'Report',
      assertions: [
        { test: { wcagCriterion: '1.4.3' }, result: { outcome: 'cantTell' }, mode: 'automatic' },
      ],
    };

    const outcomes = collectCriterionOutcomes([rawReport, normalizedReport]);

    expect(outcomes['1.1.1']).toEqual([
      { outcome: 'failed', mode: 'automatic' },
      { outcome: 'passed', mode: 'manual' },
    ]);
    expect(outcomes['1.4.3']).toEqual([{ outcome: 'cantTell', mode: 'automatic' }]);
    expect(resolveCriterionState(outcomes['1.1.1'] ?? []).state).toBe('failed');
  });

  it('requires a manual result before a criterion counts as passed', () => {
    const automatedOnly = resolveCriterionState([{ outcome: 'passed', mode: 'automatic' }]);
    expect(automatedOnly.state).toBe('needs_human_review');

    const withManual = resolveCriterionState([
      { outcome: 'passed', mode: 'automatic' },
      { outcome: 'passed', mode: 'manual' },
    ]);
    expect(withManual.state).toBe('passed');

    const outcomes = allPassedOutcomes();
    const criterion = allCriteria[0]!;
    outcomes[criterion] = [{ outcome: 'passed', mode: 'automatic' }];
    const verdict = buildAuditVerdict({
      ...fullVerdictInput(),
      criterionOutcomes: outcomes,
    });
    expect(verdict.overallState).toBe('needs_human_review');
    expect(verdict.incompleteChecks.find(check => check.id === `criterion:${criterion}`)?.state).toBe('needs_human_review');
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

  it('extracts WCAG criteria with two-digit suffixes from axe tags', async () => {
    const orchestrator = new AuditOrchestrator();
    const convert = (orchestrator as unknown as {
      convertAxeToEarl(axeResults: unknown, url: string): Promise<Record<string, unknown>>;
    }).convertAxeToEarl.bind(orchestrator);

    const report = await convert(
      {
        violations: [{
          id: 'avoid-inline-spacing',
          help: 'Inline spacing',
          tags: ['wcag21aa', 'wcag1412'],
          nodes: [{ target: ['p'] }],
        }],
      },
      'https://example.ch'
    );
    const assertions = report['earl:assertions'] as Array<{ 'earl:test': { wcagCriterion: string | null } }>;

    expect(assertions[0]?.['earl:test'].wcagCriterion).toBe('1.4.12');
  });

  it('records every WCAG criterion of a rule with multiple criteria tags', async () => {
    const orchestrator = new AuditOrchestrator();
    const convert = (orchestrator as unknown as {
      convertAxeToEarl(axeResults: unknown, url: string): Promise<Record<string, unknown>>;
    }).convertAxeToEarl.bind(orchestrator);

    const report = await convert(
      {
        violations: [{
          id: 'link-name',
          help: 'Links must have discernible text',
          tags: ['wcag2a', 'wcag244', 'wcag412'],
          nodes: [{ target: ['a'] }],
        }],
      },
      'https://example.ch'
    );
    const assertions = report['earl:assertions'] as Array<{ 'earl:test': { wcagCriterion: string | null } }>;

    expect(assertions.map(assertion => assertion['earl:test'].wcagCriterion)).toEqual(['2.4.4', '4.1.2']);
  });

  it('marks the audit as failed when an EARL report cannot be read', async () => {
    const orchestrator = new AuditOrchestrator();
    const internal = orchestrator as unknown as {
      buildAuditOutput(run: AuditRun): Promise<AuditOutput>;
    };
    const run: AuditRun = {
      id: 'audit-test',
      config: outputFixture().config,
      status: 'completed',
      startedAt: '2026-01-01T00:00:00Z',
      completedAt: '2026-01-01T01:00:00Z',
      phases: [],
      earlReports: ['definitely-missing-earl-report.json'],
      suppressions: [],
      metadata: {
        automatedExecutionCompleted: true,
        srExecutionCompleted: true,
        manualExpertEvidence: true,
      },
    };

    const output = await internal.buildAuditOutput(run);

    expect(output.incompleteChecks.find(check => check.id === 'tier:automated')?.state).toBe('failed');
    expect(output.overallState).toBe('failed');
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

  it('reports failed and real failure counts when the EARL report contains violations', async () => {
    const orchestrator = new AuditOrchestrator();
    const internal = orchestrator as unknown as {
      buildAuditOutput(run: AuditRun): Promise<AuditOutput>;
      parseCoverageMatrix(result: CallToolResult, wcagCriteria: string[], outcomes: CriterionOutcomes): CoverageMatrix;
    };
    const rawEarl = {
      '@type': 'earl:Report',
      '@graph': [
        { '@type': 'earl:Assertion', 'earl:test': { wcagCriterion: '1.4.3' }, 'earl:result': { 'earl:outcome': 'earl:failed' }, 'earl:mode': 'earl:automatic' },
        { '@type': 'earl:Assertion', 'earl:test': { wcagCriterion: '4.1.2' }, 'earl:result': { 'earl:outcome': 'earl:passed' }, 'earl:mode': 'earl:manual' },
      ],
    };
    const coverageResult = {
      content: [{
        type: 'text',
        text: JSON.stringify({
          summary: { byCriterion: { '1.4.3': { automatic: 1 }, '4.1.2': { automatic: 1 } } },
        }),
      }],
    } as unknown as CallToolResult;
    const outcomes = collectCriterionOutcomes([rawEarl]);
    const coverageMatrix = internal.parseCoverageMatrix(coverageResult, ['1.4.3', '4.1.2'], outcomes);

    expect(coverageMatrix.summary.totalPassed).toBe(1);
    expect(coverageMatrix.summary.totalFailed).toBe(1);
    const automatic = coverageMatrix.categories.find(category => category.category === 'automatic');
    expect(automatic?.passed).toBe(1);
    expect(automatic?.failed).toBe(1);

    const run: AuditRun = {
      id: 'audit-test',
      config: outputFixture().config,
      status: 'completed',
      startedAt: '2026-01-01T00:00:00Z',
      completedAt: '2026-01-01T01:00:00Z',
      phases: [],
      earlReports: [],
      suppressions: [],
      earlReportContent: rawEarl,
      metadata: { automatedExecutionCompleted: true, srExecutionCompleted: true, manualExpertEvidence: true },
      coverageMatrix,
    };

    const output = await internal.buildAuditOutput(run);

    expect(output.overallState).toBe('failed');
    const failedCheck = output.incompleteChecks.find(check => check.id === 'criterion:1.4.3');
    expect(failedCheck?.state).toBe('failed');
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
