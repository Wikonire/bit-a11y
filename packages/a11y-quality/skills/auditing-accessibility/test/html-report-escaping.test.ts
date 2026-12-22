import { describe, it, expect } from 'vitest';
import { AuditOrchestrator } from '../src/core/audit-orchestrator.js';
import type { AuditOutput } from '../src/types.js';

const payload = '<script>alert("xss")</script>';
const escaped = '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;';

type OrchestratorInternals = {
  generateExecutiveSummary: (output: AuditOutput, format: string) => Promise<string>;
  generateAccessibilityStatement: (output: AuditOutput, format: string) => Promise<string>;
};

function makeOutput(): AuditOutput {
  return {
    auditId: payload,
    startedAt: payload,
    completedAt: payload,
    status: 'completed',
    config: {
      organization: { type: 'bund', name: payload },
      project: {
        type: 'existing',
        scope: 'website',
        wcagTarget: '2.2-aa',
        urls: [payload, 'https://example.ch'],
      },
      tiers: { automated: true, screenReader: false, manual: false },
      output: {
        formats: ['html'],
        executiveSummary: true,
        technicalReport: false,
        accessibilityStatement: true,
        remediationRoadmap: true,
      },
    },
    phases: [],
    coverageMatrix: {
      categories: [
        { category: 'automatic', criteriaCount: 1, tested: 1, passed: 1, failed: 0, gaps: 0, criteria: [] },
      ],
      summary: { totalCriteria: 1, totalTested: 1, totalPassed: 1, totalFailed: 0, totalGaps: 0, coveragePercent: 100 },
    },
    gaps: [{
      criterion: payload,
      title: payload,
      description: payload,
      severity: 'critical',
      legalBasis: payload,
      recommendation: payload,
      effort: 'high',
    }],
    suppressions: [],
    reports: { earlReport: '' },
    explanations: {} as AuditOutput['explanations'],
    obligations: {
      applicableLaws: [{ srNumber: payload }],
    } as unknown as AuditOutput['obligations'],
  } as unknown as AuditOutput;
}

describe('auditing-accessibility HTML report escaping', () => {
  const orchestrator = new AuditOrchestrator('audit-reports', '.a11y-audits');
  const internals = orchestrator as unknown as OrchestratorInternals;

  it('generateExecutiveSummary escapes dynamic values and renders the roadmap list', async () => {
    const html = await internals.generateExecutiveSummary(makeOutput(), 'html');

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('alert("xss")');
    expect(html).not.toContain('[object Promise]');
    expect(html).toContain(`<title>Executive Summary - ${escaped}</title>`);
    expect(html).toContain(`Organization: ${escaped}`);
    expect(html).toContain(`Audit ID: ${escaped}`);
    expect(html).toContain(`Applicable laws: ${escaped}`);
    expect(html).toContain(`WCAG ${escaped} - ${escaped}`);
    expect(html).toContain(`Legal Basis:</strong> ${escaped}`);
    expect(html).toContain(`Recommendation:</strong> ${escaped}`);
    expect(html).toContain(`<li><strong>CRITICAL</strong>: ${escaped} - ${escaped} (Effort: medium)</li>`);
  });

  it('generateAccessibilityStatement escapes organization, URLs and gap content', async () => {
    const html = await internals.generateAccessibilityStatement(makeOutput(), 'html');

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('alert("xss")');
    expect(html).toContain(`<title>Erklärung zur Barrierefreiheit - ${escaped}</title>`);
    expect(html).toContain(`<strong>Organisation:</strong> ${escaped}`);
    expect(html).toContain(`<strong>Geltungsbereich:</strong> ${escaped}, https://example.ch`);
    expect(html).toContain(`<li>WCAG ${escaped}: ${escaped} - ${escaped}</li>`);
  });
});
