/**
 * @bit-a11y/auditing-accessibility
 * Core audit orchestration logic
 */

import { randomUUID } from 'crypto';
import { mkdir, readFile, writeFile, readdir } from 'fs/promises';
import { dirname, join } from 'path';
import { DEFAULT_WCAG22_AA_TAGS, ENABLED_AXE_RULES, escapeHtml, getWcagCriteriaFromAxeTags } from '@bit-a11y/a11y-quality-shared';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import type {
  ObligationResult,
  AuditOutput,
  AuditStatus,
  PhaseStatus,
  AuditRun,
  RunAuditInput,
  GetAuditStatusInput,
  GetAuditResultsInput,
  GetGapsInput,
  GenerateReportInput,
  ListAuditsInput,
  CancelAuditInput,
  AuditPhase,
  Gap,
  CoverageMatrix,
  RemediationItem,
  RemediationRoadmap,
  Priority,
  Effort,
  CheckResult,
  CheckState,
} from '../types.js';
import { buildAuditVerdict, collectCriterionOutcomes, resolveCriterionState, type CriterionOutcomes } from './audit-verdict.js';
import { resolveSafePath, logWriteAccess } from '@bit-a11y/a11y-quality-shared';

import {
  mergeAuditConfig,
  getPhasesForTiers,
  validateAuditConfig,
  resolveAllowedOrigins,
  validateAuditUrl,
} from '../config.js';

// ============================================
// File-based Persistence
// ============================================

const DEFAULT_STORAGE_DIR = join(process.cwd(), '.a11y-audits');

async function ensureStorageDir(storageDir: string): Promise<void> {
  await mkdir(await resolveSafePath(storageDir, { mustExist: false }), { recursive: true });
}

async function saveAuditRun(run: AuditRun, storageDir: string): Promise<void> {
  if (!/^[a-zA-Z0-9_-]+$/.test(run.id)) throw new Error('Invalid audit ID');
  const filePath = await resolveSafePath(join(storageDir, `${run.id}.json`), { mustExist: false });
  await writeFile(filePath, JSON.stringify(run, null, 2));
}

async function loadAuditRun(auditId: string, storageDir: string): Promise<AuditRun | null> {
  if (!/^[a-zA-Z0-9_-]+$/.test(auditId)) return null;
  const filePath = await resolveSafePath(join(storageDir, `${auditId}.json`), { mustExist: false });
  try {
    const content = await readFile(filePath, 'utf-8');
    return JSON.parse(content) as AuditRun;
  } catch {
    return null;
  }
}

async function listAuditRuns(storageDir: string): Promise<AuditRun[]> {
  try {
    const files = await readdir(await resolveSafePath(storageDir, { mustExist: false }));
    const runs: AuditRun[] = [];
    for (const file of files) {
      if (file.endsWith('.json')) {
        const run = await loadAuditRun(file.replace('.json', ''), storageDir);
        if (run) runs.push(run);
      }
    }
    // Sort by startedAt descending (newest first)
    runs.sort((first, second) => new Date(second.startedAt).getTime() - new Date(first.startedAt).getTime());
    return runs;
  } catch {
    return [];
  }
}

interface AxeNodeResult {
  target: unknown;
}

interface AxeRuleResult {
  id: string;
  help: string;
  description?: string;
  tags?: string[];
  nodes: AxeNodeResult[];
}

interface AxeResultsLike {
  violations?: AxeRuleResult[];
  passes?: AxeRuleResult[];
}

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
  private readonly storageDir: string;
  private initialized = false;

  constructor(reportsDir: string = './audit-reports', storageDir?: string) {
    this.reportsDir = reportsDir;
    this.storageDir = storageDir || DEFAULT_STORAGE_DIR;
  }

  private async init(): Promise<void> {
    if (this.initialized) return;
    await ensureStorageDir(this.storageDir);
    // Load existing runs from disk into memory
    const runs = await listAuditRuns(this.storageDir);
    for (const run of runs) {
      this.runs.set(run.id, run);
    }
    this.initialized = true;
  }

  private async getRun(auditId: string): Promise<AuditRun | null> {
    await this.init();
    // Check memory first
    const run: AuditRun | undefined = this.runs.get(auditId);
    if (run) return run;
    // Fallback to disk
    const diskRun = await loadAuditRun(auditId, this.storageDir);
    if (diskRun) {
      this.runs.set(auditId, diskRun);
      return diskRun;
    }
    return null;
  }

  private async setRun(run: AuditRun): Promise<void> {
    await this.init();
    this.runs.set(run.id, run);
    await saveAuditRun(run, this.storageDir);
  }

  // ============================================
  // Main Public Methods
  // ============================================

  async runAudit(input: RunAuditInput): Promise<{ auditId: string; status: AuditStatus }> {
    // Validate config
    const configErrors = validateAuditConfig(input.config, input.allowedOrigins);
    if (configErrors.length > 0) {
      throw new Error(`Invalid audit config: ${configErrors.join(', ')}`);
    }

    const mergedConfig = mergeAuditConfig(input.config);
    const safeExistingReports = await Promise.all((input.existingEarlReports || []).map(pathValue => resolveSafePath(pathValue)));
    const auditId = `audit-${Date.now()}-${randomUUID().slice(0, 8)}`;

    // Determine which phases to run
    const phasesToRun = getPhasesForTiers(mergedConfig.tiers);
    const allPhases: AuditPhase[] = ['scope', ...phasesToRun.map(phase => phase as AuditPhase), 'analysis', 'explanation', 'validation', 'reporting'];

    // Create audit run
    const run: AuditRun = {
      id: auditId,
      config: mergedConfig,
      status: 'running',
      startedAt: new Date().toISOString(),
      phases: allPhases.map(phase => ({
        phase,
        status: 'pending',
        startedAt: '',
      })),
      currentPhase: 'scope',
      earlReports: safeExistingReports,
      suppressions: input.suppressions || [],
    };
    
    // Store execute options for inline execution
    run.input = {
      execute: input.execute,
      executionOptions: input.executionOptions,
      allowedOrigins: input.allowedOrigins,
    };

    this.runs.set(auditId, run);
    await this.setRun(run);

    // Start async execution
    this.executeAudit(auditId).catch(async (err: unknown) => {
      const failedRun = this.runs.get(auditId);
      if (failedRun) {
        failedRun.status = 'failed';
        failedRun.error = err instanceof Error ? err.message : String(err);
        failedRun.completedAt = new Date().toISOString();
        await this.setRun(failedRun);
      }
    });

    return { auditId, status: 'running' };
  }

  async getAuditStatus(input: GetAuditStatusInput): Promise<AuditRun | null> {
    return this.getRun(input.auditId);
  }

  async getAuditResults(input: GetAuditResultsInput): Promise<AuditOutput | null> {
    const run = await this.getRun(input.auditId);
    if (!run || run.status !== 'completed') return null;

    return this.buildAuditOutput(run);
  }

  async getGaps(input: GetGapsInput): Promise<Gap[]> {
    const run = await this.getRun(input.auditId);
    if (!run || !run.gaps) return [];

    let gaps = run.gaps;
    if (input.severity && input.severity.length > 0) {
      gaps = gaps.filter(gap => input.severity!.includes(gap.severity));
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

  listAudits(input: ListAuditsInput): Promise<AuditRun[]> {
    let audits = Array.from(this.runs.values());

    if (input.status) {
      audits = audits.filter(audit => audit.status === input.status);
    }
    if (input.organization) {
      audits = audits.filter(audit => audit.config.organization.name.includes(input.organization!));
    }

    audits.sort((first, second) => new Date(second.startedAt).getTime() - new Date(first.startedAt).getTime());

    const offset = input.offset || 0;
    const limit = input.limit || 50;
    return Promise.resolve(audits.slice(offset, offset + limit));
  }

  cancelAudit(input: CancelAuditInput): Promise<boolean> {
    const run = this.runs.get(input.auditId);
    if (!run || run.status === 'completed' || run.status === 'failed') {
      return Promise.resolve(false);
    }
    run.status = 'cancelled';
    run.completedAt = new Date().toISOString();
    return Promise.resolve(true);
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
        run.obligations = JSON.parse(extractText(obligations)) as ObligationResult;
      });

      // Phase 2: Automated Testing
      if (run.config.tiers.automated) {
        await this.runPhase(run, 'automated', async () => {
          const writingTestsSkill = await getWritingTestsSkill();
          
          // Generate automated tests from component selectors and URLs
          const urls = run.config.project.urls || [];
          for (const url of urls) {
            // Generate tests for each URL using component-based approach
            const generated = await writingTestsSkill.generateTests({
              type: 'code',
              component: 'page',
              selectors: run.config.project.testSelectors || ['main', 'nav', 'header', 'footer', 'form', 'button', 'a', 'input', 'select', 'textarea'],
              wcagCriteria: run.config.project.wcagCriteria || ['1.1.1', '1.3.1', '1.4.3', '2.1.1', '2.4.1', '2.4.3', '2.4.7', '3.3.1', '3.3.2', '4.1.2'],
              url,
            });
            
            // Store generated test file paths for later execution
            if (generated.files) {
              run.generatedTestFiles = run.generatedTestFiles || [];
              run.generatedTestFiles.push(...generated.files.map(file => file.path));
            }
          }

          run.metadata = run.metadata || {};
          run.metadata['automatedTestsGenerated'] = true;
          run.metadata['testFiles'] = run.generatedTestFiles || [];
          
          // If execute=true, actually run the tests inline with Playwright + axe-core
          const executeInline = run.input?.execute === true;
          if (executeInline && run.earlReports.length === 0) {
            await this.executeAutomatedTests(run);
          } else if (run.earlReports.length === 0) {
            run.metadata['automatedExecutionPending'] = true;
          }

          const automatedMetadata = run.metadata || {};
          const automatedErrors = automatedMetadata['errors'];
          if (automatedMetadata['automatedExecutionError'] || (Array.isArray(automatedErrors) && automatedErrors.length > 0)) {
            return { status: 'failed' as PhaseStatus, state: 'failed' as CheckState, reason: 'Automated tests failed' };
          }
          if (!automatedMetadata['automatedExecutionCompleted'] && run.earlReports.length === 0) {
            return { status: 'not_run' as PhaseStatus, state: 'not_run' as CheckState, reason: 'Automated tests not executed' };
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
          run.metadata['srCheckConfig'] = srCheckConfig;
          run.metadata['srMatrixCombinations'] = checkingSRSkill.getMatrixCombinations();
          
          // Note: Actual SR execution requires Playwright test context with Guidepup fixtures
          // This runs in CI nightly via: npx tsx scripts/cli/run-checks.ts --screenreader nvda|voiceover
          run.metadata['srExecutionPending'] = true;
          return {
            status: 'not_run' as PhaseStatus,
            state: 'not_run' as CheckState,
            reason: 'Screen reader tests not executed',
          };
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
          const scripts: string[] = [];
          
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
            
            const script: unknown = JSON.parse(extractText(result));
            scripts.push(script as string);
          }
          
          run.metadata = run.metadata || {};
          run.metadata['manualScripts'] = scripts;
          
          // Note: Manual execution requires paid disabled experts with own devices
          // Scripts are saved to manual-sr-scripts/ for expert testers
          run.metadata['manualExecutionPending'] = true;
          return {
            status: 'needs_human_review' as PhaseStatus,
            state: 'needs_human_review' as CheckState,
            reason: 'Manual AT expert results not provided',
          };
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
          const criterionOutcomes = await this.collectCriterionOutcomes(run);
          run.coverageMatrix = this.parseCoverageMatrix(coverageResult, run.config.project.wcagCriteria || [], criterionOutcomes);
        }

        // Gap analysis
        const advisingSkill = await getAdvisingSkill();
        const gapResult = await advisingSkill.gapAnalysisTool({
          earlReportPath: run.earlReports[0],
          organization: run.config.organization,
          project: run.config.project,
        });
        run.gaps = (JSON.parse(extractText(gapResult)) as { gaps: Gap[] }).gaps;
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
      await this.setRun(run);

    } catch (error) {
      run.status = 'failed';
      run.error = error instanceof Error ? error.message : 'Unknown error';
      run.completedAt = new Date().toISOString();
      await this.setRun(run);
      throw error;
    }
  }

  private async runPhase(
    run: AuditRun,
    phase: AuditPhase,
    executor: () => Promise<{ status?: PhaseStatus; state?: CheckState; reason?: string } | void>
  ): Promise<void> {
    const phaseResult = run.phases.find(item => item.phase === phase);
    if (!phaseResult) return;

    phaseResult.status = 'running';
    phaseResult.startedAt = new Date().toISOString();
    run.currentPhase = phase;

    try {
      const outcome = await executor();
      phaseResult.status = outcome?.status ?? 'completed';
      phaseResult.state = outcome?.state ?? (phaseResult.status === 'completed' ? 'passed' : undefined);
      if (outcome?.reason) phaseResult.reason = outcome.reason;
      phaseResult.completedAt = new Date().toISOString();
    } catch (error) {
      phaseResult.status = 'failed';
      phaseResult.state = 'failed';
      phaseResult.errors = [error instanceof Error ? error.message : 'Unknown error'];
      phaseResult.completedAt = new Date().toISOString();
      throw error;
    }
  }

  private skipPhase(run: AuditRun, phase: string): void {
    const phaseResult = run.phases.find(item => item.phase === phase);
    if (phaseResult) {
      phaseResult.status = 'skipped';
      phaseResult.state = 'not_run';
      phaseResult.reason = 'disabled';
      phaseResult.startedAt = new Date().toISOString();
      phaseResult.completedAt = new Date().toISOString();
    }
  }

  // ============================================
  // Private: Report Generation
  // ============================================

  private async collectCriterionOutcomes(run: AuditRun): Promise<CriterionOutcomes> {
    const reports: unknown[] = [];
    if (run.earlReportContent) reports.push(run.earlReportContent);
    for (const reportPath of run.earlReports) {
      try {
        const safePath = await resolveSafePath(reportPath);
        const content = await readFile(safePath, 'utf-8');
        reports.push(JSON.parse(content) as unknown);
      } catch (error) {
        const metadata = run.metadata ?? {};
        const stored = metadata['earlReportReadErrors'];
        const readErrors: string[] = Array.isArray(stored)
          ? stored.filter((item): item is string => typeof item === 'string')
          : [];
        readErrors.push(`${reportPath}: ${error instanceof Error ? error.message : String(error)}`);
        run.metadata = { ...metadata, earlReportReadErrors: readErrors };
      }
    }
    return collectCriterionOutcomes(reports);
  }

  private async buildAuditOutput(run: AuditRun): Promise<AuditOutput> {
    const coverageMatrix = run.coverageMatrix || this.createEmptyCoverageMatrix();
    const criterionOutcomes = await this.collectCriterionOutcomes(run);
    const metadata = run.metadata || {};
    const automatedErrors = metadata['errors'];
    const readErrors = metadata['earlReportReadErrors'];
    const automatedFailed = Boolean(metadata['automatedExecutionError']) ||
      (Array.isArray(automatedErrors) && automatedErrors.length > 0) ||
      (Array.isArray(readErrors) && readErrors.length > 0);
    const verdict = buildAuditVerdict({
      tiers: run.config.tiers,
      automatedExecuted: metadata['automatedExecutionCompleted'] === true || run.earlReports.length > 0,
      automatedFailed,
      screenReaderExecuted: metadata['srExecutionCompleted'] === true,
      manualExpertEvidence: metadata['manualExpertEvidence'] === true || metadata['manualExecutionCompleted'] === true,
      criterionOutcomes,
      wcagTarget: run.config.project.wcagTarget,
    });

    return {
      auditId: run.id,
      startedAt: run.startedAt,
      completedAt: run.completedAt,
      status: run.status,
      config: run.config,
      phases: run.phases,
      coverageMatrix,
      gaps: run.gaps || [],
      suppressions: run.suppressions,
      reports: run.reports || { 
        earlReport: run.earlReports[0] || '',
        earlReportContent: run.earlReportContent, // Inline EARL content
      },
      explanations: run.explanations || {
        generatedAt: new Date().toISOString(),
        audience: 'developer' as const,
        language: 'de' as const,
        summary: { totalAssertions: 0, passed: 0, failed: 0, cantTell: 0, inapplicable: 0, suppressed: 0 },
        explanations: [],
        factCheck: { checked: 0, verified: 0, flagged: 0, hallucinated: [] },
      },
      obligations: run.obligations,
      overallState: verdict.overallState,
      missingMandatoryChecks: verdict.missingMandatoryChecks,
      incompleteChecks: verdict.incompleteChecks,
    };
  }

  private describeIncompleteCheck(check: CheckResult): string {
    const labels: Record<string, string> = {
      'tier:automated': 'Automatisierte Prüfungen',
      'tier:screenReader': 'Screenreader-Regressionstests',
      'tier:manual': 'Manuelle AT-Tests',
    };
    let label = labels[check.id] ?? check.id;
    if (check.id.startsWith('criterion:')) {
      label = `WCAG ${check.id.slice('criterion:'.length)}`;
    }
    const suffix = check.reason ? `: ${check.reason}` : '';
    return `${label} (${check.id}): ${check.state}${suffix}`;
  }

  private renderIncompleteChecks(output: AuditOutput): string {
    const checks = output.incompleteChecks ?? [];
    if (checks.length === 0) return 'keine';
    return checks.map(check => this.describeIncompleteCheck(check)).join('; ');
  }

  private renderStateBlockHtml(output: AuditOutput): string {
    const incomplete = this.renderIncompleteChecks(output);
    return `  <div class="audit-status" role="status">
    <p><strong>Gesamtstatus:</strong> ${output.overallState ?? 'not_run'}</p>
    <p><strong>Nicht geprüft:</strong> ${incomplete}</p>
  </div>`;
  }

  private renderStateBlockText(output: AuditOutput): string {
    return `Gesamtstatus: ${output.overallState ?? 'not_run'}\nNicht geprüft: ${this.renderIncompleteChecks(output)}`;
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
    const reports: AuditOutput['reports'] = {
      earlReport: output.reports.earlReport,
      earlReportContent: output.reports.earlReportContent,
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
    const { config, coverageMatrix, gaps, startedAt, completedAt } = output;
    const criticalGaps = gaps.filter(gap => gap.severity === 'critical').length;
    const highGaps = gaps.filter(gap => gap.severity === 'high').length;

    if (format === 'html') {
      const roadmap = JSON.parse(await this.generateRemediationRoadmap(output, 'json')) as RemediationRoadmap;
      const remediationHtml = roadmap.items.slice(0, 5).map((item: RemediationItem) => `
      <li><strong>${escapeHtml(item.priority.toUpperCase())}</strong>: ${escapeHtml(item.criteria.join(', '))} - ${escapeHtml(item.description)} (Effort: ${escapeHtml(item.effort)})</li>
      `).join('');
      const applicableLaws = output.obligations?.applicableLaws
        ?.map((law: { srNumber: string }) => law.srNumber)
        .join(', ');

      return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Executive Summary - ${escapeHtml(config.organization.name)}</title>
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
${this.renderStateBlockHtml(output)}
  <h1>Accessibility Audit - Executive Summary</h1>
  <p class="meta">Organization: ${escapeHtml(config.organization.name)} (${escapeHtml(config.organization.type)})</p>
  <p class="meta">Project: ${escapeHtml(config.project.type)} ${escapeHtml(config.project.scope)} (WCAG ${escapeHtml(config.project.wcagTarget)})</p>
  <p class="meta">Audit ID: ${escapeHtml(output.auditId)}</p>
  <p class="meta">Started: ${escapeHtml(startedAt)} | Completed: ${escapeHtml(completedAt || 'In Progress')}</p>
  <p class="meta">Status: <span class="status status-${escapeHtml(output.status)}">${escapeHtml(output.status.toUpperCase())}</span></p>

  <h2>Legal Compliance</h2>
  <p>Applicable laws: ${escapeHtml(applicableLaws || 'Not determined')}</p>

  <h2>Coverage Overview</h2>
  <table>
    <tr><th>Category</th><th>Criteria</th><th>Tested</th><th>Passed</th><th>Failed</th><th>Gaps</th></tr>
    ${coverageMatrix.categories.map(category => `
    <tr>
      <td>${escapeHtml(category.category)}</td>
      <td>${escapeHtml(category.criteriaCount)}</td>
      <td>${escapeHtml(category.tested)}</td>
      <td>${escapeHtml(category.passed)}</td>
      <td>${escapeHtml(category.failed)}</td>
      <td>${escapeHtml(category.gaps)}</td>
    </tr>`).join('')}
    <tr style="font-weight: bold;">
      <td>TOTAL</td>
      <td>${escapeHtml(coverageMatrix.summary.totalCriteria)}</td>
      <td>${escapeHtml(coverageMatrix.summary.totalTested)}</td>
      <td>${escapeHtml(coverageMatrix.summary.totalPassed)}</td>
      <td>${escapeHtml(coverageMatrix.summary.totalFailed)}</td>
      <td>${escapeHtml(coverageMatrix.summary.totalGaps)}</td>
    </tr>
  </table>
  <p>Overall Coverage: ${escapeHtml(coverageMatrix.summary.coveragePercent.toFixed(1))}%</p>

  <h2>Critical Findings</h2>
  <p><span class="gap-critical">Critical: ${escapeHtml(criticalGaps)}</span> | <span class="gap-high">High: ${escapeHtml(highGaps)}</span></p>
  ${gaps.filter(gap => gap.severity === 'critical' || gap.severity === 'high').slice(0, 5).map(gap => `
  <h3>${escapeHtml(gap.severity.toUpperCase())}: WCAG ${escapeHtml(gap.criterion)} - ${escapeHtml(gap.title)}</h3>
  <p>${escapeHtml(gap.description)}</p>
  <p><strong>Legal Basis:</strong> ${escapeHtml(gap.legalBasis)}</p>
  <p><strong>Recommendation:</strong> ${escapeHtml(gap.recommendation)} (Effort: ${escapeHtml(gap.effort)})</p>
  `).join('') || '<p>No critical or high severity gaps found.</p>'}

  <h2>Remediation Priorities</h2>
  <ol>
    ${remediationHtml}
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

  private generateTechnicalReport(output: AuditOutput, _format: string): Promise<string> {
    // Simplified - would generate detailed technical report
    const header = this.renderStateBlockText(output);
    return Promise.resolve(`${header}\n\n${JSON.stringify({ technicalReport: true, details: 'Full technical report would be here' }, null, 2)}`);
  }

  private generateAccessibilityStatement(output: AuditOutput, _format: string): Promise<string> {
    const { config, gaps } = output;
    const nonAccessible = gaps.filter(gap => gap.severity === 'critical' || gap.severity === 'high').length;
    const passed = output.overallState === 'passed';
    const compliance = passed
      ? (nonAccessible === 0 ? 'vollständig konform' : 'teilweise konform')
      : 'nicht abschliessend geprüft';

    return Promise.resolve(`<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Erklärung zur Barrierefreiheit - ${escapeHtml(config.organization.name)}</title>
</head>
<body>
${this.renderStateBlockHtml(output)}
  <h1>Erklärung zur Barrierefreiheit</h1>
  <p><strong>Organisation:</strong> ${escapeHtml(config.organization.name)}</p>
  <p><strong>Geltungsbereich:</strong> ${escapeHtml(config.project.urls.join(', '))}</p>
  <p><strong>Konformitätsstatus:</strong> ${escapeHtml(compliance)} mit WCAG 2.2 AA (Profil wcag22-aa) / eCH-0059 V3 (Profil ech0059-v3)</p>
  <p><strong>Erstellungsdatum:</strong> ${escapeHtml(new Date().toLocaleDateString('de-DE'))}</p>
  <p><strong>Letzte Überprüfung:</strong> ${escapeHtml(new Date().toLocaleDateString('de-DE'))}</p>
  <p><strong>Rechtsgrundlage:</strong> BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10 (SR 151.31), EMBAG Art. 3 Abs. 4 (SR 172.019), W013 v1.0 — UNGEPRÜFT</p>

  <h2>Nicht barrierefreie Inhalte</h2>
  ${nonAccessible > 0 ? `
  <p>Folgende Inhalte sind nicht vollständig barrierefrei:</p>
  <ul>
    ${gaps.filter(gap => gap.severity === 'critical' || gap.severity === 'high').map(gap => `
    <li>WCAG ${escapeHtml(gap.criterion)}: ${escapeHtml(gap.title)} - ${escapeHtml(gap.description)}</li>
    `).join('')}
  </ul>
  ` : passed
    ? '<p>Alle Inhalte erfüllen die Anforderungen der WCAG 2.2 AA / eCH-0059 V3.</p>'
    : `<p>Die Konformität ist nicht abschliessend geprüft. Nicht geprüfte Kontrollen: ${this.renderIncompleteChecks(output)}</p>`}

  ${passed ? '' : `<h2>Offene Punkte</h2>
  <p><strong>Hinweis:</strong> Die Prüfung ist nicht abschliessend. Die Prüfung durch bezahlte Expert*innen mit Behinderung (Manual AT Tests) liegt nicht vor. Dies ist für Frontend-Features verpflichtend.</p>`}

  <h2>Feedback-Mechanismus</h2>
  <p>Barrieren melden: [E-Mail/Link gemäss W013 2.3.1.6 — UNGEPRÜFT]</p>

  <h2>Überprüfung</h2>
  <p>Nächste planmässige Überprüfung: ${escapeHtml(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString('de-DE'))}</p>
</body>
</html>`);
  }

  private generateRemediationRoadmap(output: AuditOutput, _format: string): Promise<string> {
    const { gaps } = output;

    const roadmap: RemediationRoadmap = {
      items: gaps.map(gap => {
        const priority: Priority = gap.severity;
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
        critical: gaps.filter(gap => gap.severity === 'critical').length,
        high: gaps.filter(gap => gap.severity === 'high').length,
        medium: gaps.filter(gap => gap.severity === 'medium').length,
        low: gaps.filter(gap => gap.severity === 'low').length,
      },
    };

    if (_format === 'json') {
      return Promise.resolve(JSON.stringify(roadmap, null, 2));
    }

    return Promise.resolve(roadmap.items.map((item: RemediationItem) => `
## ${item.priority.toUpperCase()}: ${item.criteria.join(', ')}
- **Legal Basis**: ${item.legalBasis.join(', ')}
- **Effort**: ${item.effort}
- **Description**: ${item.description}
- **Target**: ${item.targetDate}
`).join('\n'));
  }

  private calculateTargetDate(priority: Priority): string {
    const now = new Date();
    const days = priority === 'critical' ? 14 : priority === 'high' ? 30 : priority === 'medium' ? 90 : 180;
    return new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }

  private async saveReports(_run: AuditRun): Promise<void> {
    await mkdir(await resolveSafePath(this.reportsDir, { mustExist: false }), { recursive: true });
    // Reports are stored in memory; could write to disk here
  }

  private extractEarlPath(result: CallToolResult): string | null {
    // Parse EARL path from tool result
    try {
      const text = extractText(result);
      const data = JSON.parse(text) as { mergedReportPath?: string };
      return data.mergedReportPath ?? null;
    } catch {
      return null;
    }
  }

  private parseCoverageMatrix(result: CallToolResult, wcagCriteria: string[], criterionOutcomes: CriterionOutcomes): CoverageMatrix {
    try {
      const text = extractText(result);
      const data = JSON.parse(text) as {
        summary?: {
          byCriterion?: Record<string, { automatic?: number; manual?: number; screenreader?: number }>;
        };
      };
      
      // Transform the recording skill's output to CoverageMatrix format
      const byCriterion = data.summary?.byCriterion ?? {};
      const criteria = Object.keys(byCriterion);
      
      // Build categories from the byCriterion data
      const automaticCriteria = criteria.filter(criterion => (byCriterion[criterion]?.automatic || 0) > 0);
      const manualCriteria = criteria.filter(criterion => (byCriterion[criterion]?.manual || 0) > 0);
      const screenReaderCriteria = criteria.filter(criterion => (byCriterion[criterion]?.screenreader || 0) > 0);
      const testedCriteria = [...new Set([...automaticCriteria, ...manualCriteria, ...screenReaderCriteria])];
      const untestedCriteria = wcagCriteria.filter(criterion => !testedCriteria.includes(criterion));

      const stateOf = (criterion: string): CheckState => resolveCriterionState(criterionOutcomes[criterion] ?? []).state;
      const countPassed = (list: string[]): number => list.filter(criterion => stateOf(criterion) === 'passed').length;
      const countFailed = (list: string[]): number => list.filter(criterion => stateOf(criterion) === 'failed').length;
      
      const categories = [
        {
          category: 'automatic' as const,
          criteriaCount: automaticCriteria.length,
          tested: automaticCriteria.length,
          passed: countPassed(automaticCriteria),
          failed: countFailed(automaticCriteria),
          gaps: 0,
          criteria: automaticCriteria,
        },
        {
          category: 'manual' as const,
          criteriaCount: manualCriteria.length,
          tested: manualCriteria.length,
          passed: countPassed(manualCriteria),
          failed: countFailed(manualCriteria),
          gaps: manualCriteria.length,
          criteria: manualCriteria,
        },
        {
          category: 'screenReader' as const,
          criteriaCount: screenReaderCriteria.length,
          tested: screenReaderCriteria.length,
          passed: countPassed(screenReaderCriteria),
          failed: countFailed(screenReaderCriteria),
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
      const totalPassed = countPassed(testedCriteria);
      const totalFailed = countFailed(testedCriteria);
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

  /**
   * Execute automated accessibility tests inline using Playwright + axe-core
   */
  private async executeAutomatedTests(run: AuditRun): Promise<void> {
    try {
      // Dynamic import to avoid dependency issues if Playwright not installed
      const { chromium } = await import('playwright');
      const AxeBuilder = (await import('@axe-core/playwright')).default;
      
      const urls = run.config.project.urls || [];
      const timeout = run.input?.executionOptions?.timeout || 60000;
      const headless = run.input?.executionOptions?.headless !== false;
      
      const earlReports: string[] = [];
      
      const allowedOrigins = resolveAllowedOrigins(run.input?.allowedOrigins);
      for (const url of urls) {
        const urlError = validateAuditUrl(url, allowedOrigins);
        if (urlError) throw new Error(urlError);
        const browser = await chromium.launch({ headless });
        const context = await browser.newContext();
        const page = await context.newPage();
        
        try {
          // Check if URL is reachable before running full audit
          let response;
          try {
            response = await page.goto(url, { waitUntil: 'networkidle', timeout });
          } catch (gotoErr) {
            const msg = gotoErr instanceof Error ? gotoErr.message : String(gotoErr);
            if (msg.includes('ERR_CONNECTION_REFUSED') || msg.includes('ECONNREFUSED')) {
              throw new Error(
                `Connection refused: ${url}. ` +
                `No server reachable. Start the development server first (e.g., \`ng serve\`, \`npm run dev\`, \`vite\`, \`python -m http.server\`).`
              );
            }
            if (msg.includes('ERR_NAME_NOT_RESOLVED') || msg.includes('ENOTFOUND')) {
              throw new Error(
                `Host not found: ${url}. ` +
                `Check the URL (typo? VPN? /etc/hosts?).`
              );
            }
            if (msg.includes('ERR_CONNECTION_TIMED_OUT') || msg.includes('ETIMEDOUT')) {
              throw new Error(
                `Timeout: ${url} did not respond within ${timeout}ms. ` +
                `Server overloaded or firewall blocking.`
              );
            }
            throw gotoErr;
          }
          
          if (!response || response.status() >= 400) {
            throw new Error(
              `URL not reachable: ${url} (HTTP ${response?.status() || 'no response'}). ` +
              `Ensure the server is running (e.g., \`ng serve\`, \`npm run dev\`, \`python -m http.server\`).`
            );
          }
          
          if (!response || response.status() >= 400) {
            throw new Error(
              `URL nicht erreichbar: ${url} (HTTP ${response?.status() || 'keine Antwort'}). ` +
              `Stellen Sie sicher, dass der Server läuft (z. B. \`ng serve\`, \`npm run dev\`, \`python -m http.server\`).`
            );
          }
          
          // Run axe-core analysis
          const results = await new AxeBuilder({ page })
            .options({
              runOnly: { type: 'tag', values: [...DEFAULT_WCAG22_AA_TAGS, 'best-practice'] },
              rules: ENABLED_AXE_RULES,
            })
            .analyze();
          
          // Convert to EARL format
          const earlReport = await this.convertAxeToEarl(results, url);
          const reportPath = await resolveSafePath(`./reports/earl-${run.id}-${url.replace(/[^a-zA-Z0-9]/g, '-')}.json`, { mustExist: false });
          
          await mkdir(dirname(reportPath), { recursive: true });
          await writeFile(reportPath, JSON.stringify(earlReport, null, 2));
          logWriteAccess('auditing-accessibility:automated-tests', reportPath);
          
          earlReports.push(reportPath);
          run.earlReports = earlReports;
          // Store EARL content inline for environments without filesystem access
          run.earlReportContent = earlReport;
          
        } catch (err) {
          console.error(`Failed to audit ${url}:`, err);
          const metadata = run.metadata ?? {};
          const storedErrors = metadata['errors'];
          const errors: Array<{ url: string; error: string }> = Array.isArray(storedErrors)
            ? storedErrors as Array<{ url: string; error: string }>
            : [];
          errors.push({ url, error: err instanceof Error ? err.message : String(err) });
          run.metadata = { ...metadata, errors };
          throw err; // Re-throw to fail the automated phase
        } finally {
          await browser.close();
        }
      }
      
      run.metadata = {
        ...(run.metadata ?? {}),
        automatedExecutionCompleted: true,
        automatedExecutionPending: false,
      };
      
    } catch (err) {
      // Playwright or axe-core not available
      run.metadata = run.metadata || {};
      run.metadata['automatedExecutionError'] = err instanceof Error ? err.message : String(err);
      console.warn('Inline automated execution failed:', err);
    }
  }
  
  /**
   * Convert axe-core results to EARL 1.0 JSON-LD format
   */
  private convertAxeToEarl(axeResults: AxeResultsLike, url: string): Promise<Record<string, unknown>> {
    const reportId = randomUUID();
    const subjectId = randomUUID();
    
    // Build assertions for @graph format (compatible with gap analysis)
    const assertions: Record<string, unknown>[] = [];
    
    for (const violation of axeResults.violations ?? []) {
      const criteria = getWcagCriteriaFromAxeTags(violation.tags || []);
      const criteriaToRecord: Array<string | null> = criteria.length > 0 ? criteria : [null];
      for (const wcagCriterion of criteriaToRecord) {
        const testId = wcagCriterion
          ? `https://www.w3.org/WAI/WCAG21/Techniques/wcag${wcagCriterion.replace(/\./g, '')}`
          : `https://www.w3.org/WAI/WCAG21/Techniques/${violation.id}`;

        assertions.push({
          '@type': 'earl:Assertion',
          '@id': `urn:uuid:${randomUUID()}`,
          'earl:test': {
            '@type': 'earl:TestCase',
            '@id': testId,
            'dc:title': violation.description,
            'dc:description': violation.help,
            'dct:description': violation.help,
            // Include wcagCriterion for recording skill compatibility
            'wcagCriterion': wcagCriterion,
          },
          'earl:subject': { '@id': `urn:uuid:${subjectId}` },
          'earl:result': {
            '@type': 'earl:TestResult',
            'earl:outcome': 'earl:failed',
            'earl:description': violation.help,
            'earl:pointer': violation.nodes.map(node => Array.isArray(node.target) ? node.target.join(', ') : String(node.target)).join(', '),
          },
          'earl:mode': 'earl:automatic',
        });
      }
    }

    for (const pass of axeResults.passes ?? []) {
      const criteria = getWcagCriteriaFromAxeTags(pass.tags || []);
      const criteriaToRecord: Array<string | null> = criteria.length > 0 ? criteria : [null];
      for (const wcagCriterion of criteriaToRecord) {
        const testId = wcagCriterion
          ? `https://www.w3.org/WAI/WCAG21/Techniques/wcag${wcagCriterion.replace(/\./g, '')}`
          : `https://www.w3.org/WAI/WCAG21/Techniques/${pass.id}`;

        assertions.push({
          '@type': 'earl:Assertion',
          '@id': `urn:uuid:${randomUUID()}`,
          'earl:test': {
            '@type': 'earl:TestCase',
            '@id': testId,
            'dc:title': pass.description,
            'dct:description': pass.help,
            // Include wcagCriterion for recording skill compatibility
            'wcagCriterion': wcagCriterion,
          },
          'earl:subject': { '@id': `urn:uuid:${subjectId}` },
          'earl:result': {
            '@type': 'earl:TestResult',
            'earl:outcome': 'earl:passed',
          },
          'earl:mode': 'earl:automatic',
        });
      }
    }
    
    return Promise.resolve({
      '@context': 'http://www.w3.org/ns/earl#',
      '@type': 'earl:Report',
      '@id': `urn:uuid:${reportId}`,
      '@graph': assertions,
      'earl:assertedBy': {
        '@type': 'earl:Software',
        '@id': 'https://github.com/bit-a11y/auditing-accessibility',
        'dc:title': 'bit-a11y Auditing Accessibility',
        'dc:description': 'Automated accessibility audit using axe-core',
      },
      'earl:subject': {
        '@type': 'earl:WebContent',
        '@id': `urn:uuid:${subjectId}`,
        'earl:url': url,
      },
      // Also include earl:assertions for recording skill compatibility
      'earl:assertions': assertions,
      'dc:date': new Date().toISOString(),
      'dc:title': `Accessibility Audit: ${url}`,
    });
  }
}