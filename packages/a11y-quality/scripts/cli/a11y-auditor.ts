/**
 * @bit-a11y/a11y-quality – a11y-auditor.ts
 * End-to-end accessibility audit automation agent
 * Uses all 10 MCP skills for complete audit workflow
 */

import { writeFile, readFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Command } from 'commander';

import {
  createAuditingAccessibilitySkill,
  type RunAuditInput,
  type AuditConfig,
  type GenerateReportInput,
  type TiersConfig,
} from '@bit-a11y/auditing-accessibility';

import type { AuditReportOutputConfig } from '@bit-a11y/auditing-accessibility';

import {
  createAdvisingA11yObligationsSkill,
} from '@bit-a11y/advising-a11y-obligations';

import {
  createWritingA11yTestsSkill,
} from '@bit-a11y/writing-a11y-tests';

import {
  createCheckingScreenReaderSupportSkill,
} from '@bit-a11y/checking-screen-reader-support';

import {
  createWritingManualSRScriptsSkill,
} from '@bit-a11y/writing-manual-sr-scripts';

import {
  createExplainingA11yResultsSkill,
} from '@bit-a11y/explaining-a11y-results';

import {
  createValidatingA11yOutputSkill,
} from '@bit-a11y/validating-a11y-output';

import {
  formatProgress,
  formatSummary,
} from '@bit-a11y/accessible-cli-output';
import {parseJsonResult, getTextContentOrEmpty} from '@bit-a11y/a11y-quality-shared';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const DEFAULT_OUTPUT_DIR = join(PROJECT_ROOT, 'audit-reports');

interface AuditorConfig {
  project: {
    name: string;
    urls: string[];
    type: 'new' | 'existing' | 'redesign';
    scope: 'website' | 'webapp' | 'mobile' | 'document' | 'kiosk' | 'mixed';
    wcagTarget: '2.2-aa';
    testSelectors?: string[];
    wcagCriteria?: string[];
  };
  organization: {
    type: 'bund' | 'kanton' | 'gemeinde' | 'oeffentliches-unternehmen' | 'privat';
    name: string;
    canton?: string;
    legalForm?: string;
    mandate?: string;
  };
  tiers: TiersConfig;
  execution?: {
    ciMode?: boolean;
    generateOnly?: boolean;
    outputDir?: string;
  };
  output?: AuditReportOutputConfig;
}

const DEFAULT_SELECTORS = [
  'main',
  'nav',
  'header',
  'footer',
  'form',
  'button',
  'a[href]',
  'input, select, textarea',
  '[role]',
  '[aria-label]',
];

async function loadConfig(configPath: string): Promise<AuditorConfig> {
  const content = await readFile(configPath, 'utf-8');
  return JSON.parse(content) as AuditorConfig;
}

function printProgress(current: number, total: number, message: string): void {
  const progress = formatProgress({ current, total, url: message });
  console.log(progress.lines[0]);
}

function printSummary(total: number, critical: number, high: number, medium: number, low: number, reportPath: string): void {
  const summary = formatSummary({
    total,
    critical,
    high,
    medium,
    low,
    info: 0,
    reportPath,
  });
  console.log('');
  console.log(summary.lines[0]);
}

async function runAuditor(config: AuditorConfig, existingEarlReport?: string): Promise<void> {
  const auditor = createAuditingAccessibilitySkill();
  const advisingSkill = createAdvisingA11yObligationsSkill();
  const writingTestsSkill = createWritingA11yTestsSkill();
  const checkingSRSkill = createCheckingScreenReaderSupportSkill();
  const writingManualSRSkill = createWritingManualSRScriptsSkill();
  const explainingSkill = createExplainingA11yResultsSkill();
  const validatingSkill = createValidatingA11yOutputSkill();

  const outputDir = config.execution?.outputDir || DEFAULT_OUTPUT_DIR;
  await mkdir(outputDir, { recursive: true });
  
  const existingEarlReports = existingEarlReport ? [existingEarlReport] : [];

  console.log('Starting a11y-auditor...');
  console.log(`Project: ${config.project.name}`);
  console.log(`Organization: ${config.organization.name} (${config.organization.type})`);
  console.log(`URLs: ${config.project.urls.length}`);
  console.log(`Tiers: Automated=${config.tiers.automated}, ScreenReader=${config.tiers.screenReader}, Manual=${config.tiers.manual}`);
  console.log('');

  // Phase 1: Scope Definition - Check legal obligations
  printProgress(1, 8, 'Phase 1: Scope Definition - Checking legal obligations');
  
  const obligations = await advisingSkill.checkObligationsTool({
    organization: config.organization,
    project: config.project,
  });

  const obligationsData = parseJsonResult<{ requiredCriteria?: { criterion: string }[]; applicableLaws?: unknown[]; deadlines?: unknown[] }>(obligations);
  
  const requiredCriteria = (obligationsData.requiredCriteria?.map((criterion: { criterion?: string }) => criterion.criterion).filter((criterion): criterion is string => typeof criterion === 'string') || []);
  console.log(`   Required WCAG criteria: ${requiredCriteria.length}`);
  console.log(`   Applicable laws: ${obligationsData.applicableLaws?.length || 0}`);
  console.log(`   Deadlines: ${obligationsData.deadlines?.length || 0}`);

  // Phase 2: Generate automated tests
  printProgress(2, 8, 'Phase 2: Generating automated tests');
  
  if (config.tiers.automated) {
    const testSelectors = config.project.testSelectors || DEFAULT_SELECTORS;
    const wcagCriteria = config.project.wcagCriteria || requiredCriteria || [
      '1.1.1', '1.3.1', '1.4.3', '2.1.1', '2.4.1', '2.4.3', '2.4.7', '3.3.1', '3.3.2', '4.1.2'
    ];

    for (const url of config.project.urls) {
      const generated = await writingTestsSkill.generateTests({
        type: 'code',
        component: 'page',
        selectors: testSelectors,
        wcagCriteria,
        url,
      });
      
      if (generated.files) {
        console.log(`   Generated ${generated.files.length} test files for ${url}`);
      }
    }
    
    if (config.execution?.generateOnly) {
      console.log('   Generate-only mode: Skipping test execution');
    } else {
      console.log('   Test files generated. Execute via: npx tsx scripts/cli/run-checks.ts --url <url>');
    }
  } else {
    console.log('   Automated tier disabled, skipping');
  }

  // Phase 3: Configure screen reader testing
  printProgress(3, 8, 'Phase 3: Configuring screen reader regression tests');
  
  if (config.tiers.screenReader) {
    const matrix = checkingSRSkill.getMatrixCombinations();
    console.log(`   Matrix combinations: ${matrix.length}`);
    console.log('   SR/OS/Browser combinations:');
    for (const combo of matrix) {
      console.log(`     - ${combo.screenreader} / ${combo.os} / ${combo.browser}`);
    }
    console.log('   Execute in CI nightly via: npx tsx scripts/cli/run-checks.ts --screenreader nvda|voiceover');
  } else {
    console.log('   Screen reader tier disabled, skipping');
  }

  // Phase 4: Generate manual test scripts
  printProgress(4, 8, 'Phase 4: Generating manual test scripts for expert testers');
  
  if (config.tiers.manual) {
    const wcagCriteria = config.project.wcagCriteria || requiredCriteria || [
      '1.1.1', '1.3.1', '1.4.3', '2.1.1', '2.4.1', '2.4.3', '2.4.7', '3.3.1', '3.3.2', '4.1.2'
    ];

    for (const url of config.project.urls) {
      const result = await writingManualSRSkill.generateScriptTool({
        source: 'journey',
        sourceRef: `manual-audit-${url.replace(/[^a-zA-Z0-9]/g, '-')}`,
        targetCombinations: writingManualSRSkill.getStandardCombinations(['P1']),
        wcagCriteria,
        outputFormat: {
          verbosity: 'standard',
          iconMode: 'text',
          useHeadings: true,
          includeTimestamps: false,
          includeStepNumbers: true,
          explicitLabels: true,
        },
      });
      
      const script = parseJsonResult<{ scriptId: string; combinations: number; totalSteps: number }>(result);
      
      console.log(`   Script generated: ${script.scriptId} (${script.combinations} combinations, ${script.totalSteps} steps)`);
    }
    console.log('   Scripts saved to manual-sr-scripts/ for expert testers');
  } else {
    console.log('   Manual tier disabled, skipping');
  }

  // Phase 5: Run full audit orchestration
  printProgress(5, 8, 'Phase 5: Running full audit orchestration');
  
  const auditConfig: AuditConfig = {
    organization: config.organization,
    project: {
      ...config.project,
      wcagCriteria: config.project.wcagCriteria || requiredCriteria || [],
    },
    tiers: config.tiers,
    output: config.output || {
      formats: ['html', 'json', 'earl'],
      executiveSummary: true,
      technicalReport: true,
      accessibilityStatement: true,
      remediationRoadmap: true,
    },
  };

  const auditInput: RunAuditInput = {
    config: auditConfig,
    existingEarlReports: existingEarlReports,
    suppressions: [],
  };

  const auditResult = await auditor.runAuditTool(auditInput);
  const auditResultData = parseJsonResult<{ auditId: string; status: string }>(auditResult);
  const auditId = auditResultData.auditId;
  console.log(`   Audit started: ${auditId} (${auditResultData.status})`);

  // Poll for completion
  let auditRun = await auditor.getAuditStatusTool({ auditId });
  let auditRunData = parseJsonResult<{ status: string; currentPhase?: string; phases?: { phase: string; status: string }[]; earlReports?: string[]; reports?: Record<string, string>; coverageMatrix?: { summary: { totalCriteria: number } }; gaps?: { severity?: string }[]; error?: string }>(auditRun);
  
  let pollCount = 0;
  const maxPolls = 30; // 5 minutes max
  
  while (auditRunData && auditRunData.status === 'running' && pollCount < maxPolls) {
    await new Promise(resolve => setTimeout(resolve, 10000));
    auditRun = await auditor.getAuditStatusTool({ auditId });
    auditRunData = parseJsonResult<{ status: string; currentPhase?: string; phases?: { phase: string; status: string }[]; earlReports?: string[]; reports?: Record<string, string>; coverageMatrix?: { summary: { totalCriteria: number } }; gaps?: { severity?: string }[]; error?: string }>(auditRun);
    pollCount++;
    
    if (auditRunData) {
      console.log(`   Status: ${auditRunData.status} | Phase: ${auditRunData.currentPhase || 'unknown'}`);
      if (auditRunData.phases) {
        for (const phase of auditRunData.phases) {
          if (phase.status === 'running') {
            console.log(`   > ${phase.phase}: running`);
          }
        }
      }
    }
  }

  if (!auditRunData || auditRunData.status === 'running') {
    console.log('   Audit still running - check status with: npx tsx scripts/cli/a11y-auditor.ts status <auditId>');
    return;
  }

  if (auditRunData.status === 'failed') {
    console.log(`   Audit failed: ${auditRunData.error}`);
    return;
  }

  // Phase 6: Generate explanations
  printProgress(6, 8, 'Phase 6: Generating fact-checked explanations');
  
  if (auditRunData.earlReports && auditRunData.earlReports.length > 0) {
    const explainResult = await explainingSkill.explainReportTool({
      earlReportPath: auditRunData.earlReports[0],
      audience: 'developer',
      language: 'en',
      includePasses: false,
      includeSuppressed: true,
    });
    
    const explanations = parseJsonResult<{ explanations?: unknown[]; factCheck?: { verified: number; checked: number } }>(explainResult);
    
    console.log(`   Explanations generated: ${explanations.explanations?.length || 0} entries`);
    console.log(`   Fact-check: ${explanations.factCheck?.verified || 0}/${explanations.factCheck?.checked || 0} verified`);
  }

  // Phase 7: Validate outputs
  printProgress(7, 8, 'Phase 7: Validating all outputs');
  
  if (auditRunData.reports) {
    const reportPaths = Object.values(auditRunData.reports).filter(Boolean);
    
    for (const reportPath of reportPaths) {
      const validateResult = await validatingSkill.validateOutputTool({
        paths: [reportPath],
        format: 'console',
      });
      
      const validation = parseJsonResult<{ summary?: { errors: number } }>(validateResult);
      
      if ((validation.summary?.errors ?? 0) > 0) {
        console.log(`   Validation errors in ${reportPath}: ${validation.summary?.errors}`);
      } else {
        console.log(`   ${reportPath}: OK`);
      }
    }
  }

  // Phase 8: Generate final reports
  printProgress(8, 8, 'Phase 8: Generating final reports');
  
  const reportTypes = ['executive', 'technical', 'accessibility-statement', 'remediation'] as const;
  
  for (const type of reportTypes) {
    const reportResult = await auditor.generateReportTool({
      auditId,
      type,
      format: 'html',
    });
    
    if (reportResult) {
      const reportPath = join(outputDir, `${auditId}-${type}.html`);
      await writeFile(reportPath, getTextContentOrEmpty(reportResult));
      console.log(`   ${type}: ${reportPath}`);
    }
  }

  // Also generate JSON remediation roadmap
  const remediationJson = await auditor.generateReportTool({
    auditId,
    type: 'remediation',
    format: 'json',
  });
  
  if (remediationJson) {
    const reportPath = join(outputDir, `${auditId}-remediation.json`);
    await writeFile(reportPath, getTextContentOrEmpty(remediationJson));
    console.log(`   remediation (JSON): ${reportPath}`);
  }

  // Generate combined JSON report
  const finalResult = await auditor.getAuditResultsTool({ 
    auditId,
    format: 'json',
  });
  
  if (finalResult) {
    const finalResultData = parseJsonResult<Record<string, unknown>>(finalResult);
    const jsonPath = join(outputDir, `${auditId}-full-report.json`);
    await writeFile(jsonPath, JSON.stringify(finalResultData, null, 2));
    console.log(`   Full report (JSON): ${jsonPath}`);
  }

  // Final summary
  const coverage = auditRunData.coverageMatrix;
  if (coverage) {
    const total = coverage.summary.totalCriteria;
    const critical = auditRunData.gaps?.filter((gap: { severity?: string }) => gap.severity === 'critical').length || 0;
    const high = auditRunData.gaps?.filter((gap: { severity?: string }) => gap.severity === 'high').length || 0;
    const medium = auditRunData.gaps?.filter((gap: { severity?: string }) => gap.severity === 'medium').length || 0;
    const low = auditRunData.gaps?.filter((gap: { severity?: string }) => gap.severity === 'low').length || 0;
    
    printSummary(total, critical, high, medium, low, outputDir);
  }

  console.log('');
  console.log('Audit completed successfully!');
  console.log(`Reports available in: ${outputDir}`);
  console.log(`Audit ID: ${auditId}`);
}

interface RunCommandOptions {
  config?: string;
  outputDir?: string;
  generateOnly?: boolean;
  earlReport?: string;
}

interface ReportCommandOptions {
  type?: string;
  format?: string;
  output?: string;
}

interface InitCommandOptions {
  output?: string;
}

// CLI
const program = new Command();

program
  .name('a11y-auditor')
  .description('End-to-end accessibility audit automation agent')
  .version('0.1.0');

program
  .command('run')
  .description('Run full accessibility audit')
  .option('-c, --config <path>', 'Path to auditor config JSON')
  .option('-o, --output-dir <path>', 'Output directory for reports')
  .option('--generate-only', 'Only generate tests, do not execute')
  .option('--earl-report <path>', 'Path to existing EARL report for analysis')
  .action(async (options: RunCommandOptions) => {
    let config: AuditorConfig;
    
    if (options.config) {
      config = await loadConfig(options.config);
    } else {
      // Interactive or default config
      console.error('Error: --config is required');
      process.exit(1);
    }
    
    if (options.outputDir) {
      config.execution = config.execution || {};
      config.execution.outputDir = options.outputDir;
    }
    
    if (options.generateOnly) {
      config.execution = config.execution || {};
      config.execution.generateOnly = true;
    }
    
    await runAuditor(config, options.earlReport);
  });

program
  .command('status')
  .description('Check audit status')
  .argument('<auditId>', 'Audit ID to check')
  .action(async (auditId: string) => {
    const auditor = createAuditingAccessibilitySkill();
    const runResult = await auditor.getAuditStatusTool({ auditId });
    const run = parseJsonResult<{ id: string; status: string; startedAt: string; completedAt?: string; currentPhase?: string; phases?: { phase: string; status: string; startedAt: string; completedAt?: string }[] }>(runResult);
    
    if (!run) {
      console.log('Audit not found');
      return;
    }
    
    console.log(`Audit: ${run.id}`);
    console.log(`Status: ${run.status}`);
    console.log(`Started: ${run.startedAt}`);
    console.log(`Completed: ${run.completedAt || 'In Progress'}`);
    console.log(`Current Phase: ${run.currentPhase || 'N/A'}`);
    
    if (run.phases) {
      console.log('\nPhases:');
      for (const phase of run.phases) {
        console.log(`  ${phase.phase}: ${phase.status} (${phase.startedAt}${phase.completedAt ? ` - ${phase.completedAt}` : ''})`);
      }
    }
  });

program
  .command('report')
  .description('Generate report for completed audit')
  .argument('<auditId>', 'Audit ID')
  .option('-t, --type <type>', 'Report type (executive, technical, accessibility-statement, remediation, all)')
  .option('-f, --format <format>', 'Output format (html, json)')
  .option('-o, --output <path>', 'Output file path')
  .action(async (auditId: string, options: ReportCommandOptions) => {
    const auditor = createAuditingAccessibilitySkill();
    const type = options.type || 'all';
    const format = options.format || 'html';
    
    const reportResult = await auditor.generateReportTool({
      auditId,
      type: type as GenerateReportInput['type'],
      format: format as GenerateReportInput['format'],
    });
    
    const report = getTextContentOrEmpty(reportResult);
    
    if (!report) {
      console.error('Report not available (audit may not be completed)');
      process.exit(1);
    }
    
    if (options.output) {
      await writeFile(options.output, report);
      console.log(`Report written to: ${options.output}`);
    } else {
      console.log(report);
    }
  });

program
  .command('init')
  .description('Create example auditor config')
  .option('-o, --output <path>', 'Output path for config file')
  .action(async (options: InitCommandOptions) => {
    const exampleConfig: AuditorConfig = {
      project: {
        name: 'Example Project',
        urls: ['https://example.ch'],
        type: 'existing',
        scope: 'website',
        wcagTarget: '2.2-aa',
        testSelectors: DEFAULT_SELECTORS,
      },
      organization: {
        type: 'bund',
        name: 'Federal Office of Information Technology, Systems and Telecommunication',
      },
      tiers: {
        automated: true,
        screenReader: true,
        manual: true,
      },
      execution: {
        ciMode: false,
        generateOnly: false,
        outputDir: './audit-reports',
      },
      output: {
        formats: ['html', 'json', 'earl'],
        executiveSummary: true,
        technicalReport: true,
        accessibilityStatement: true,
        remediationRoadmap: true,
      },
    };
    
    const outputPath = options.output || './auditor-config.json';
    await writeFile(outputPath, JSON.stringify(exampleConfig, null, 2));
    console.log(`Example config written to: ${outputPath}`);
  });

program.parse(process.argv);

// If no command provided, show help
if (!process.argv.slice(2).length) {
  program.help();
}