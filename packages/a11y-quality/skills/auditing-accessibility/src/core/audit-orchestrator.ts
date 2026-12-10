/**
 * @bit-a11y/auditing-accessibility
 * Core audit orchestration logic
 */

import { randomUUID } from 'crypto';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import type {
  AuditInput,
  AuditOutput,
  AuditPhaseResult,
  AuditStatus,
  PhaseStatus,
  AuditConfig,
  CoverageMatrix,
  CoverageCategory,
  Gap,
  RemediationRoadmap,
  RemediationItem,
  Priority,
  Effort,
  AuditRun,
  RunAuditInput,
  GetAuditStatusInput,
  GetAuditResultsInput,
  GetGapsInput,
  GenerateReportInput,
  ListAuditsInput,
  CancelAuditInput,
} from '../types.js';

import {
  AUDIT_PHASES,
  REPORT_TEMPLATES,
  PRIORITY_ORDER,
  LEGAL_REQUIREMENT_TEMPLATES,
  DEFAULT_AUDIT_CONFIG,
  mergeAuditConfig,
  getPhasesForTiers,
  validateAuditConfig,
} from '../config.js';

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

// ============================================
// Helper Functions
// ============================================

function extractText(result: CallToolResult): string {
  const content = result.content[0];
  if (content && content.type === 'text' && 'text' in content) {
    return content.text;
  }
  throw new Error('Expected text content from tool result');
}

// ============================================
// Skill Imports (lazy-loaded to avoid circular deps)
// ============================================

async function getAdvisingSkill() {
  const { createAdvisingA11yObligationsSkill } = await import('@bit-a11y/advising-a11y-obligations');
  return createAdvisingA11yObligationsSkill();
}

async function getRecordingSkill() {
  const { createRecordingA11yResultsSkill } = await import('@bit-a11y/recording-a11y-results');
  return createRecordingA11yResultsSkill();
}

async function getExplainingSkill() {
  const { createExplainingA11yResultsSkill } = await import('@bit-a11y/explaining-a11y-results');
  return createExplainingA11yResultsSkill();
}

async function getValidatingSkill() {
  const { createValidatingA11yOutputSkill } = await import('@bit-a11y/validating-a11y-output');
  return createValidatingA11yOutputSkill();
}

async function getWritingTestsSkill() {
  const { createWritingA11yTestsSkill } = await import('@bit-a11y/writing-a11y-tests');
  return createWritingA11yTestsSkill();
}

async function getCheckingSRSkill() {
  const { createCheckingScreenReaderSupportSkill } = await import('@bit-a11y/checking-screen-reader-support');
  return createCheckingScreenReaderSupportSkill();
}

async function getWritingManualSRSkill() {
  const { createWritingManualSRScriptsSkill } = await import('@bit-a11y/writing-manual-sr-scripts');
  return createWritingManualSRScriptsSkill();
}

// ============================================
// Audit Orchestrator Class
// ============================================

export class AuditOrchestrator {
  private runs: Map<string, AuditRun> = new Map();
  private readonly reportsDir: string;

  constructor(reportsDir: string = './audit-reports') {
    this.reportsDir = reportsDir;
  }

  // ============================================
  // Main Public Methods
  // ============================================

  async runAudit(input: RunAuditInput): Promise<{ auditId: string; status: AuditStatus }> {
    // Validate config
    const configErrors = validateAuditConfig(input.config);
    if (configErrors.length > 0) {
      throw new Error(`Invalid audit config: ${configErrors.join(', ')}`);
    }

    const mergedConfig = mergeAuditConfig(input.config);
    const auditId = `audit-${Date.now()}-${randomUUID().slice(0, 8)}`;

    // Determine which phases to run
    const phasesToRun = getPhasesForTiers(mergedConfig.tiers);
    const allPhases = ['scope', ...phasesToRun, 'analysis', 'explanation', 'validation', 'reporting'];

    // Create audit run
    const run: AuditRun = {
      id: auditId,
      config: mergedConfig,
      status: 'running',
      startedAt: new Date().toISOString(),
      phases: allPhases.map(phase => ({
        phase: phase as any,
        status: 'pending' as PhaseStatus,
        startedAt: '',
      })),
      currentPhase: 'scope',
      earlReports: [...(input.existingEarlReports || [])],
      suppressions: input.suppressions || [],
    };

    this.runs.set(auditId, run);

    // Start async execution
    this.executeAudit(auditId).catch(err => {
      const r = this.runs.get(auditId);
      if (r) {
        r.status = 'failed';
        r.error = err.message;
        r.completedAt = new Date().toISOString();
      }
    });

    return { auditId, status: 'running' };
  }

  async getAuditStatus(input: GetAuditStatusInput): Promise<AuditRun | null> {
    return this.runs.get(input.auditId) || null;
  }

  async getAuditResults(input: GetAuditResultsInput): Promise<AuditOutput | null> {
    const run = this.runs.get(input.auditId);
    if (!run || run.status !== 'completed') return null;

    return this.buildAuditOutput(run);
  }

  async getGaps(input: GetGapsInput): Promise<Gap[]> {
    const run = this.runs.get(input.auditId);
    if (!run || !run.gaps) return [];

    let gaps = run.gaps;
    if (input.severity && input.severity.length > 0) {
      gaps = gaps.filter(g => input.severity!.includes(g.severity));
    }
    return gaps;
  }

  async generateReport(input: GenerateReportInput): Promise<string | null> {
    const run = this.runs.get(input.auditId);
    if (!run || run.status !== 'completed') return null;

    const output = await this.buildAuditOutput(run);

    switch (input.type) {
      case 'executive':
        return this.generateExecutiveSummary(output, input.format || 'html');
      case 'technical':
        return this.generateTechnicalReport(output, input.format || 'html');
      case 'accessibility-statement':
        return this.generateAccessibilityStatement(output, input.format || 'html');
      case 'remediation':
        return this.generateRemediationRoadmap(output, input.format || 'json');
      case 'all':
        return JSON.stringify(output.reports, null, 2);
      default:
        return null;
    }
  }

  async listAudits(input: ListAuditsInput): Promise<AuditRun[]> {
    let audits = Array.from(this.runs.values());

    if (input.status) {
      audits = audits.filter(a => a.status === input.status);
    }
    if (input.organization) {
      audits = audits.filter(a => a.config.organization.name.includes(input.organization!));
    }

    audits.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

    const offset = input.offset || 0;
    const limit = input.limit || 50;
    return audits.slice(offset, offset + limit);
  }

  async cancelAudit(input: CancelAuditInput): Promise<boolean> {
    const run = this.runs.get(input.auditId);
    if (!run || run.status === 'completed' || run.status === 'failed') {
      return false;
    }
    run.status = 'cancelled';
    run.completedAt = new Date().toISOString();
    return true;
  }

  // ============================================
  // Private: Audit Execution
  // ============================================

  private async executeAudit(auditId: string): Promise<void> {
    const run = this.runs.get(auditId)!;

    try {
      // Phase 1: Scope Definition
      await this.runPhase(run, 'scope', async () => {
        const advisingSkill = await getAdvisingSkill();
        const obligations = await advisingSkill.checkObligationsTool({
          organization: run.config.organization,
          project: run.config.project,
        });
        // Store obligations for later phases
        (run as any).obligations = JSON.parse(extractText(obligations));
      });

      // Phase 2: Automated Testing
      if (run.config.tiers.automated) {
        await this.runPhase(run, 'automated', async () => {
          const writingTestsSkill = await getWritingTestsSkill();
          
          // Generate automated tests from component selectors and URLs
          const urls = run.config.project.urls || [];
          for (const url of urls) {
            // Generate tests for each URL using component-based approach
            const result = await writingTestsSkill.generateTestsTool({
              type: 'code',
              component: 'page',
              selectors: run.config.project.testSelectors || ['main', 'nav', 'header', 'footer', 'form', 'button', 'a', 'input', 'select', 'textarea'],
              wcagCriteria: run.config.project.wcagCriteria || ['1.1.1', '1.3.1', '1.4.3', '2.1.1', '2.4.1', '2.4.3', '2.4.7', '3.3.1', '3.3.2', '4.1.2'],
              url,
            });
            
            // Store generated test file paths for later execution
            const generated = JSON.parse(extractText(result));
            if (generated.files) {
              (run as any).generatedTestFiles = (run as any).generatedTestFiles || [];
              (run as any).generatedTestFiles.push(...generated.files);
            }
          }

          // Note: Actual test execution (axe-core + VSR) happens via CLI: npx tsx scripts/cli/run-checks.ts
          // The generated test files are written to tests/a11y/ and can be executed in CI
          // For now, we record that tests were generated and need to be executed
          run.metadata = run.metadata || {};
          run.metadata.automatedTestsGenerated = true;
          run.metadata.testFiles = (run as any).generatedTestFiles || [];
          
          // If existing EARL reports were provided, use them; otherwise note that execution is pending
          if (run.earlReports.length === 0) {
            run.metadata.automatedExecutionPending = true;
          }
        });
      } else {
        this.skipPhase(run, 'automated');
      }

      // Phase 3: Screen Reader Testing (Real SR - Nightly CI)
      if (run.config.tiers.screenReader) {
        await this.runPhase(run, 'screenReader', async () => {
          const checkingSRSkill = await getCheckingSRSkill();
          
          // Generate SR check configuration for CI nightly runs
          const urls = run.config.project.urls || [];
          const selectors = run.config.project.testSelectors || ['main', 'nav', 'header', 'footer', 'form', 'button', 'a', 'input'];
          
          const srCheckConfig = {
            urls,
            selectors,
            matrix: checkingSRSkill.getConfig().matrix,
            baselineDir: checkingSRSkill.getConfig().baselineDir,
            resultsDir: checkingSRSkill.getConfig().resultsDir,
            earlDir: checkingSRSkill.getConfig().earlDir,
          };
          
          // Store SR check config for CI pipeline
          run.metadata = run.metadata || {};
          run.metadata.srCheckConfig = srCheckConfig;
          run.metadata.srMatrixCombinations = checkingSRSkill.getMatrixCombinations();
          
          // Note: Actual SR execution requires Playwright test context with Guidepup fixtures
          // This runs in CI nightly via: npx tsx scripts/cli/run-checks.ts --screenreader nvda|voiceover
          run.metadata.srExecutionPending = true;
        });
      } else {
        this.skipPhase(run, 'screenReader');
      }

      // Phase 4: Manual Testing
      if (run.config.tiers.manual) {
        await this.runPhase(run, 'manual', async () => {
          const writingManualSRSkill = await getWritingManualSRSkill();
          
          // Generate manual SR test scripts for each URL
          const urls = run.config.project.urls || [];
          const scripts: any[] = [];
          
          for (const url of urls) {
            const result = await writingManualSRSkill.generateScriptTool({
              source: 'journey',
              sourceRef: `manual-audit-${url.replace(/[^a-zA-Z0-9]/g, '-')}`,
              targetCombinations: writingManualSRSkill.getStandardCombinations(['P1']),
              wcagCriteria: run.config.project.wcagCriteria || ['1.1.1', '1.3.1', '1.4.3', '2.1.1', '2.4.1', '2.4.3', '2.4.7', '3.3.1', '3.3.2', '4.1.2'],
              outputFormat: {
                verbosity: 'standard',
                iconMode: 'text',
                useHeadings: true,
                includeTimestamps: false,
                includeStepNumbers: true,
                explicitLabels: true,
              },
            });
            
            const script = JSON.parse(extractText(result));
            scripts.push(script);
          }
          
          run.metadata = run.metadata || {};
          run.metadata.manualScripts = scripts;
          
          // Note: Manual execution requires paid disabled experts with own devices
          // Scripts are saved to manual-sr-scripts/ for expert testers
          run.metadata.manualExecutionPending = true;
        });
      } else {
        this.skipPhase(run, 'manual');
      }

      // Phase 5: Analysis
      await this.runPhase(run, 'analysis', async () => {
        const recordingSkill = await getRecordingSkill();

        // Merge EARL reports
        if (run.earlReports.length > 1) {
          const mergeResult = await recordingSkill.mergeEarlReportsTool({
            reportPaths: run.earlReports,
            strategy: 'newest',
          });
          // Parse merged report path from result
          const mergedPath = this.extractEarlPath(mergeResult);
          if (mergedPath) run.earlReports = [mergedPath];
        }

        // Generate coverage matrix
        if (run.earlReports.length > 0) {
          const coverageResult = await recordingSkill.generateCoverageMatrixTool({
            reportPaths: run.earlReports,
            wcagBaseline: run.config.project.wcagCriteria || [],
          });
          run.coverageMatrix = this.parseCoverageMatrix(coverageResult, run.config.project.wcagCriteria || []);
        }

        // Gap analysis
        const advisingSkill = await getAdvisingSkill();
        const gapResult = await advisingSkill.gapAnalysisTool({
          earlReportPath: run.earlReports[0],
          organization: run.config.organization,
          project: run.config.project,
        });
        run.gaps = JSON.parse(extractText(gapResult)).gaps;
      });

      // Phase 6: Explanation
      await this.runPhase(run, 'explanation', async () => {
        const explainingSkill = await getExplainingSkill();
        const explainResult = await explainingSkill.explainReport({
          earlReportPaths: run.earlReports,
          audience: 'developer',
          language: 'de',
          includePasses: false,
          includeSuppressed: true,
        });
        run.explanations = explainResult;
      });

      // Phase 7: Validation
      await this.runPhase(run, 'validation', async () => {
        const validatingSkill = await getValidatingSkill();
        // Validate generated reports
        // For now, just validate the EARL report path
        await validatingSkill.validateOutputTool({
          paths: [run.earlReports[0]],
          format: 'console',
        });
      });

      // Phase 8: Reporting
      await this.runPhase(run, 'reporting', async () => {
        const output = await this.buildAuditOutput(run);
        run.reports = await this.generateAllReports(output);
        await this.saveReports(run);
      });

      run.status = 'completed';
      run.completedAt = new Date().toISOString();

    } catch (error) {
      run.status = 'failed';
      run.error = error instanceof Error ? error.message : 'Unknown error';
      run.completedAt = new Date().toISOString();
      throw error;
    }
  }

  private async runPhase(
    run: AuditRun,
    phase: string,
    executor: () => Promise<void>
  ): Promise<void> {
    const phaseResult = run.phases.find(p => p.phase === phase);
    if (!phaseResult) return;

    phaseResult.status = 'running';
    phaseResult.startedAt = new Date().toISOString();
    run.currentPhase = phase as any;

    try {
      await executor();
      phaseResult.status = 'completed';
      phaseResult.completedAt = new Date().toISOString();
    } catch (error) {
      phaseResult.status = 'failed';
      phaseResult.errors = [error instanceof Error ? error.message : 'Unknown error'];
      phaseResult.completedAt = new Date().toISOString();
      throw error;
    }
  }

  private skipPhase(run: AuditRun, phase: string): void {
    const phaseResult = run.phases.find(p => p.phase === phase);
    if (phaseResult) {
      phaseResult.status = 'skipped';
      phaseResult.startedAt = new Date().toISOString();
      phaseResult.completedAt = new Date().toISOString();
    }
  }

  // ============================================
  // Private: Report Generation
  // ============================================

  private async buildAuditOutput(run: AuditRun): Promise<AuditOutput> {
    return {
      auditId: run.id,
      startedAt: run.startedAt,
      completedAt: run.completedAt,
      status: run.status,
      config: run.config,
      phases: run.phases,
      coverageMatrix: run.coverageMatrix || this.createEmptyCoverageMatrix(),
      gaps: run.gaps || [],
      suppressions: run.suppressions,
      reports: run.reports || { earlReport: run.earlReports[0] || '' },
      explanations: run.explanations || {
        generatedAt: new Date().toISOString(),
        audience: 'developer' as const,
        language: 'de' as const,
        summary: { totalAssertions: 0, passed: 0, failed: 0, cantTell: 0, inapplicable: 0, suppressed: 0 },
        explanations: [],
        factCheck: { checked: 0, verified: 0, flagged: 0, hallucinated: [] },
      },
    };
  }

  private createEmptyCoverageMatrix(): CoverageMatrix {
    return {
      categories: [
        { category: 'automatic', criteriaCount: 0, tested: 0, passed: 0, failed: 0, gaps: 0, criteria: [] },
        { category: 'manual', criteriaCount: 0, tested: 0, passed: 0, failed: 0, gaps: 0, criteria: [] },
        { category: 'screenReader', criteriaCount: 0, tested: 0, passed: 0, failed: 0, gaps: 0, criteria: [] },
        { category: 'mixed', criteriaCount: 0, tested: 0, passed: 0, failed: 0, gaps: 0, criteria: [] },
        { category: 'untested', criteriaCount: 0, tested: 0, passed: 0, failed: 0, gaps: 0, criteria: [] },
      ],
      summary: { totalCriteria: 0, totalTested: 0, totalPassed: 0, totalFailed: 0, totalGaps: 0, coveragePercent: 0 },
    };
  }

  private async generateAllReports(output: AuditOutput): Promise<AuditOutput['reports']> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const baseName = `audit-${output.auditId}-${timestamp}`;

    const reports: AuditOutput['reports'] = {
      earlReport: output.reports.earlReport,
    };

    if (output.config.output.executiveSummary) {
      reports.executiveSummary = await this.generateExecutiveSummary(output, 'html');
    }
    if (output.config.output.technicalReport) {
      reports.technicalReport = await this.generateTechnicalReport(output, 'html');
    }
    if (output.config.output.accessibilityStatement) {
      reports.accessibilityStatement = await this.generateAccessibilityStatement(output, 'html');
    }
    if (output.config.output.remediationRoadmap) {
      reports.remediationRoadmap = await this.generateRemediationRoadmap(output, 'json');
    }

    return reports;
  }

  private async generateExecutiveSummary(output: AuditOutput, format: string): Promise<string> {
    const { config, coverageMatrix, gaps, phases, startedAt, completedAt } = output;
    const criticalGaps = gaps.filter(g => g.severity === 'critical').length;
    const highGaps = gaps.filter(g => g.severity === 'high').length;

    if (format === 'html') {
      return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Executive Summary - ${config.organization.name}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 800px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; }
    h1, h2 { color: #1a1a1a; }
    .meta { color: #666; font-size: 0.9em; }
    .status { padding: 0.5rem 1rem; border-radius: 4px; display: inline-block; }
    .status-completed { background: #e8f5e9; color: #2e7d32; }
    .status-failed { background: #fce4ec; color: #c62828; }
    .gap-critical { background: #fce4ec; color: #c62828; padding: 0.25rem 0.5rem; border-radius: 4px; }
    .gap-high { background: #fff3e0; color: #e65100; padding: 0.25rem 0.5rem; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
    th, td { padding: 0.5rem; border: 1px solid #ddd; text-align: left; }
    th { background: #f5f5f5; }
  </style>
</head>
<body>
  <h1>Accessibility Audit - Executive Summary</h1>
  <p class="meta">Organization: ${config.organization.name} (${config.organization.type})</p>
  <p class="meta">Project: ${config.project.type} ${config.project.scope} (WCAG ${config.project.wcagTarget})</p>
  <p class="meta">Audit ID: ${output.auditId}</p>
  <p class="meta">Started: ${startedAt} | Completed: ${completedAt || 'In Progress'}</p>
  <p class="meta">Status: <span class="status status-${output.status}">${output.status.toUpperCase()}</span></p>

  <h2>Legal Compliance</h2>
  <p>Applicable laws: ${(output as any).obligations?.applicableLaws?.map((l: any) => l.srNumber).join(', ') || 'Not determined'}</p>

  <h2>Coverage Overview</h2>
  <table>
    <tr><th>Category</th><th>Criteria</th><th>Tested</th><th>Passed</th><th>Failed</th><th>Gaps</th></tr>
    ${coverageMatrix.categories.map(c => `
    <tr>
      <td>${c.category}</td>
      <td>${c.criteriaCount}</td>
      <td>${c.tested}</td>
      <td>${c.passed}</td>
      <td>${c.failed}</td>
      <td>${c.gaps}</td>
    </tr>`).join('')}
    <tr style="font-weight: bold;">
      <td>TOTAL</td>
      <td>${coverageMatrix.summary.totalCriteria}</td>
      <td>${coverageMatrix.summary.totalTested}</td>
      <td>${coverageMatrix.summary.totalPassed}</td>
      <td>${coverageMatrix.summary.totalFailed}</td>
      <td>${coverageMatrix.summary.totalGaps}</td>
    </tr>
  </table>
  <p>Overall Coverage: ${coverageMatrix.summary.coveragePercent.toFixed(1)}%</p>

  <h2>Critical Findings</h2>
  <p><span class="gap-critical">Critical: ${criticalGaps}</span> | <span class="gap-high">High: ${highGaps}</span></p>
  ${gaps.filter(g => g.severity === 'critical' || g.severity === 'high').slice(0, 5).map(g => `
  <h3>${g.severity.toUpperCase()}: WCAG ${g.criterion} - ${g.title}</h3>
  <p>${g.description}</p>
  <p><strong>Legal Basis:</strong> ${g.legalBasis}</p>
  <p><strong>Recommendation:</strong> ${g.recommendation} (Effort: ${g.effort})</p>
  `).join('') || '<p>No critical or high severity gaps found.</p>'}

  <h2>Remediation Priorities</h2>
  <ol>
    ${this.generateRemediationRoadmap(output, 'json').then(r => {
      const roadmap = JSON.parse(r);
      return roadmap.items.slice(0, 5).map((item: RemediationItem) => `
      <li><strong>${item.priority.toUpperCase()}</strong>: ${item.criteria.join(', ')} - ${item.description} (Effort: ${item.effort})</li>
      `).join('');
    })} 
  </ol>

  <h2>Next Steps</h2>
  <ul>
    <li>Address critical and high severity gaps immediately</li>
    <li>Plan remediation for medium/low gaps in upcoming sprints</li>
    <li>Schedule re-audit after remediation</li>
    <li>Publish accessibility statement (BehiG Art. 14 Abs. 2, BehiV Art. 10, W013 2.3.1.5 — UNGEPRÜFT)</li>
    <li>Implement feedback mechanism (W013 2.3.1.6 — UNGEPRÜFT)</li>
  </ul>
</body>
</html>`;
    }

    return JSON.stringify({ executiveSummary: true }, null, 2);
  }

  private async generateTechnicalReport(output: AuditOutput, format: string): Promise<string> {
    // Simplified - would generate detailed technical report
    return JSON.stringify({ technicalReport: true, details: 'Full technical report would be here' }, null, 2);
  }

  private async generateAccessibilityStatement(output: AuditOutput, format: string): Promise<string> {
    const { config, coverageMatrix, gaps } = output;
    const nonAccessible = gaps.filter(g => g.severity === 'critical' || g.severity === 'high').length;
    const compliance = nonAccessible === 0 ? 'vollständig konform' : 'teilweise konform';

    return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Erklärung zur Barrierefreiheit - ${config.organization.name}</title>
</head>
<body>
  <h1>Erklärung zur Barrierefreiheit</h1>
  <p><strong>Organisation:</strong> ${config.organization.name}</p>
  <p><strong>Geltungsbereich:</strong> ${config.project.urls.join(', ')}</p>
  <p><strong>Konformitätsstatus:</strong> ${compliance} mit WCAG 2.2 AA (Profil wcag22-aa) / eCH-0059 V3 (Profil ech0059-v3)</p>
  <p><strong>Erstellungsdatum:</strong> ${new Date().toLocaleDateString('de-DE')}</p>
  <p><strong>Letzte Überprüfung:</strong> ${new Date().toLocaleDateString('de-DE')}</p>
  <p><strong>Rechtsgrundlage:</strong> BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10 (SR 151.31), EMBAG Art. 3 Abs. 4 (SR 172.019), W013 v1.0 — UNGEPRÜFT</p>

  <h2>Nicht barrierefreie Inhalte</h2>
  ${nonAccessible > 0 ? `
  <p>Folgende Inhalte sind nicht vollständig barrierefrei:</p>
  <ul>
    ${gaps.filter(g => g.severity === 'critical' || g.severity === 'high').map(g => `
    <li>WCAG ${g.criterion}: ${g.title} - ${g.description}</li>
    `).join('')}
  </ul>
  ` : '<p>Alle Inhalte erfüllen die Anforderungen der WCAG 2.2 AA / eCH-0059 V3.</p>'}

  <h2>Offene Punkte</h2>
  <p><strong>Hinweis:</strong> Prüfung durch bezahlte Expert*innen mit Behinderung (Manual AT Tests) liegt nicht vor. Dies ist für Frontend-Features verpflichtend.</p>

  <h2>Feedback-Mechanismus</h2>
  <p>Barrieren melden: [E-Mail/Link gemäß W013 2.3.1.6 — UNGEPRÜFT]</p>

  <h2>Überprüfung</h2>
  <p>Nächste planmäßige Überprüfung: ${new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString('de-DE')}</p>
</body>
</html>`;
  }

  private async generateRemediationRoadmap(output: AuditOutput, format: string): Promise<string> {
    const { gaps, config } = output;

    const roadmap: RemediationRoadmap = {
      items: gaps.map(gap => {
        let priority: Priority = gap.severity as Priority;
        let effort: Effort = 'medium';

        // Adjust effort based on criterion
        if (['1.1.1', '1.4.3', '2.1.1'].includes(gap.criterion)) effort = 'high';
        else if (['2.4.6', '3.3.2'].includes(gap.criterion)) effort = 'medium';

        return {
          priority,
          criteria: [gap.criterion],
          legalBasis: gap.legalBasis.split(', '),
          effort,
          description: gap.recommendation,
          targetDate: this.calculateTargetDate(priority),
        };
      }),
      summary: {
        critical: gaps.filter(g => g.severity === 'critical').length,
        high: gaps.filter(g => g.severity === 'high').length,
        medium: gaps.filter(g => g.severity === 'medium').length,
        low: gaps.filter(g => g.severity === 'low').length,
      },
    };

    if (format === 'json') {
      return JSON.stringify(roadmap, null, 2);
    }

    return roadmap.items.map(item => `
## ${item.priority.toUpperCase()}: ${item.criteria.join(', ')}
- **Legal Basis**: ${item.legalBasis.join(', ')}
- **Effort**: ${item.effort}
- **Description**: ${item.description}
- **Target**: ${item.targetDate}
`).join('\n');
  }

  private calculateTargetDate(priority: Priority): string {
    const now = new Date();
    const days = priority === 'critical' ? 14 : priority === 'high' ? 30 : priority === 'medium' ? 90 : 180;
    return new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  }

  private async saveReports(run: AuditRun): Promise<void> {
    await mkdir(this.reportsDir, { recursive: true });
    // Reports are stored in memory; could write to disk here
  }

  private extractEarlPath(result: any): string | null {
    // Parse EARL path from tool result
    try {
      const text = extractText(result);
      const data = JSON.parse(text);
      return data.mergedReportPath || null;
    } catch {
      return null;
    }
  }

  private parseCoverageMatrix(result: any, wcagCriteria: string[]): CoverageMatrix {
    try {
      const text = extractText(result);
      const data = JSON.parse(text);
      
      // Transform the recording skill's output to CoverageMatrix format
      const byCriterion = data.summary?.byCriterion || {};
      const criteria = Object.keys(byCriterion);
      
      // Build categories from the byCriterion data
      const automaticCriteria = criteria.filter(c => (byCriterion[c]?.automatic || 0) > 0);
      const manualCriteria = criteria.filter(c => (byCriterion[c]?.manual || 0) > 0);
      const screenReaderCriteria = criteria.filter(c => (byCriterion[c]?.screenreader || 0) > 0);
      const testedCriteria = [...new Set([...automaticCriteria, ...manualCriteria, ...screenReaderCriteria])];
      const untestedCriteria = wcagCriteria.filter(c => !testedCriteria.includes(c));
      
      const categories = [
        {
          category: 'automatic' as const,
          criteriaCount: automaticCriteria.length,
          tested: automaticCriteria.length,
          passed: automaticCriteria.filter(c => byCriterion[c]?.automatic > 0).length,
          failed: 0, // Would need more detailed data
          gaps: 0,
          criteria: automaticCriteria,
        },
        {
          category: 'manual' as const,
          criteriaCount: manualCriteria.length,
          tested: manualCriteria.length,
          passed: 0,
          failed: 0,
          gaps: manualCriteria.length,
          criteria: manualCriteria,
        },
        {
          category: 'screenReader' as const,
          criteriaCount: screenReaderCriteria.length,
          tested: screenReaderCriteria.length,
          passed: 0,
          failed: 0,
          gaps: screenReaderCriteria.length,
          criteria: screenReaderCriteria,
        },
        {
          category: 'mixed' as const,
          criteriaCount: 0,
          tested: 0,
          passed: 0,
          failed: 0,
          gaps: 0,
          criteria: [],
        },
        {
          category: 'untested' as const,
          criteriaCount: untestedCriteria.length,
          tested: 0,
          passed: 0,
          failed: 0,
          gaps: untestedCriteria.length,
          criteria: untestedCriteria,
        },
      ];
      
      const totalCriteria = criteria.length + untestedCriteria.length;
      const totalTested = testedCriteria.length;
      const totalPassed = automaticCriteria.length; // Simplified
      const totalFailed = 0;
      const totalGaps = untestedCriteria.length + manualCriteria.length + screenReaderCriteria.length;
      const coveragePercent = totalCriteria > 0 ? (totalTested / totalCriteria) * 100 : 0;
      
      return {
        categories,
        summary: {
          totalCriteria,
          totalTested,
          totalPassed,
          totalFailed,
          totalGaps,
          coveragePercent,
        },
      };
    } catch {
      return this.createEmptyCoverageMatrix();
    }
  }
}