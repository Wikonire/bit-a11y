#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – review-loop.ts
 * Orchestrates the automatic review loop (max. 3 rounds)
 * Collects artifacts, calls the review agent, writes reports/review.json and REVIEW.md
 * Exit 1 if there is at least one blocking finding.
 *
 * Usage:
 *   npx tsx scripts/ci/review-loop.ts --coding-report <file> [--round <n>] [--model <model>] [--mock-reviewer]
 *   npm run review (with the coding report as stdin or --coding-report)
 */

import { execSync, spawnSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { createHash } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const REPORTS_DIR = join(PROJECT_ROOT, 'reports');
const PACKAGE_ROOT = join(__dirname, '..', '..');

interface ReviewOptions {
  codingReport?: string;
  round: number;
  model?: string;
  maxRounds: number;
  mockReviewer: boolean;
  diffFile?: string;
  taskFile?: string;
  outputFile?: string;
  vitestJsonFile?: string;
  vitestExitCode?: number;
  verifyQuotesOutputFile?: string;
  verifyQuotesExitCode?: number;
  verifyLegalOutputFile?: string;
  verifyLegalExitCode?: number;
}

interface Finding {
  id: string;
  severity: 'blocking' | 'note';
  criterion: string;
  evidence: {
    type: 'file' | 'command' | 'url';
    path?: string;
    url?: string;
    line?: number;
    quote: string;
  };
  proposal: string;
  status: 'open' | 'fixed' | 'unverified';
}

interface ReviewResult {
  reviewedAt: string;
  round: number;
  model?: string;
  findings: Finding[];
  summary: {
    total: number;
    blocking: number;
    note: number;
    unverified: number;
  };
  exitCode: number;
}

interface Artifacts {
  gitDiff: string;
  vitestJson: string | null;
  vitestExitCode: number;
  verifyQuotesOutput: string | null;
  verifyQuotesExitCode: number;
  verifyLegalOutput: string | null;
  verifyLegalExitCode: number;
  agentsMd: string | null;
  taskContent: string | null;
  checkCriteria: string;
  importCheckOutput: string | null;
}

function collectArtifacts(options: ReviewOptions): Artifacts {
  const artifacts: Artifacts = {
    gitDiff: '',
    vitestJson: null,
    vitestExitCode: 0,
    verifyQuotesOutput: null,
    verifyQuotesExitCode: 0,
    verifyLegalOutput: null,
    verifyLegalExitCode: 0,
    agentsMd: null,
    taskContent: null,
    checkCriteria: '',
    importCheckOutput: null
  };

  // 1. Git diff: --diff-file takes priority, then working tree (git diff HEAD), otherwise main...HEAD
  let gitDiff = '';
  try {
    if (options.diffFile) {
      const diffPath = resolve(PROJECT_ROOT, options.diffFile);
      if (!existsSync(diffPath)) {
        console.error(`Error: Diff file not found: ${diffPath}`);
        process.exit(1);
      }
      gitDiff = readFileSync(diffPath, 'utf-8');
    } else {
      const status = execSync('git status --porcelain', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
      if (status) {
        gitDiff = execSync('git diff HEAD', {
          encoding: 'utf-8',
          cwd: PROJECT_ROOT,
          maxBuffer: 10 * 1024 * 1024
        }).trim();
      } else {
        gitDiff = execSync('git diff main...HEAD', {
          encoding: 'utf-8',
          cwd: PROJECT_ROOT,
          maxBuffer: 10 * 1024 * 1024
        }).trim();
      }
    }
  } catch {
    gitDiff = '(git diff failed or no changes)';
  }
  artifacts.gitDiff = gitDiff;

  // 2. vitest JSON with exit code
  if (options.vitestJsonFile) {
    const vitestPath = resolve(PROJECT_ROOT, options.vitestJsonFile);
    if (!existsSync(vitestPath)) {
      console.error(`Error: Vitest JSON file not found: ${vitestPath}`);
      process.exit(1);
    }
    artifacts.vitestJson = readFileSync(vitestPath, 'utf-8');
    artifacts.vitestExitCode = options.vitestExitCode ?? 0;
  } else {
    try {
      const result = spawnSync('npx', ['vitest', 'run', '--reporter=json', '--outputFile=reports/vitest.json'], {
        cwd: PACKAGE_ROOT,
        encoding: 'utf-8',
        maxBuffer: 20 * 1024 * 1024,
        timeout: 180000
      });
      artifacts.vitestExitCode = result.status ?? 0;
      const vitestPath = join(REPORTS_DIR, 'vitest.json');
      if (existsSync(vitestPath)) {
        artifacts.vitestJson = readFileSync(vitestPath, 'utf-8');
      }
    } catch {
      artifacts.vitestExitCode = 1;
      artifacts.vitestJson = '(vitest could not be run)';
    }
  }

  // 3. verify-quotes with exit code
  if (options.verifyQuotesOutputFile) {
    const verifyQuotesPath = resolve(PROJECT_ROOT, options.verifyQuotesOutputFile);
    if (!existsSync(verifyQuotesPath)) {
      console.error(`Error: verify-quotes output file not found: ${verifyQuotesPath}`);
      process.exit(1);
    }
    artifacts.verifyQuotesOutput = readFileSync(verifyQuotesPath, 'utf-8');
    artifacts.verifyQuotesExitCode = options.verifyQuotesExitCode ?? 0;
  } else {
    try {
      const result = spawnSync('npx', ['tsx', 'scripts/ci/verify-quotes.ts'], {
        cwd: PACKAGE_ROOT,
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024,
        timeout: 120000
      });
      artifacts.verifyQuotesExitCode = result.status ?? 0;
      artifacts.verifyQuotesOutput = result.stdout + (result.stderr ? '\nSTDERR: ' + result.stderr : '');
    } catch {
      artifacts.verifyQuotesExitCode = 1;
      artifacts.verifyQuotesOutput = '(verify-quotes could not be run)';
    }
  }

  // 4. verify-legal with exit code
  if (options.verifyLegalOutputFile) {
    const verifyLegalPath = resolve(PROJECT_ROOT, options.verifyLegalOutputFile);
    if (!existsSync(verifyLegalPath)) {
      console.error(`Error: verify-legal output file not found: ${verifyLegalPath}`);
      process.exit(1);
    }
    artifacts.verifyLegalOutput = readFileSync(verifyLegalPath, 'utf-8');
    artifacts.verifyLegalExitCode = options.verifyLegalExitCode ?? 0;
  } else {
    try {
      const result = spawnSync('npx', ['tsx', 'scripts/ci/verify-legal.ts'], {
        cwd: PACKAGE_ROOT,
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024,
        timeout: 120000
      });
      artifacts.verifyLegalExitCode = result.status ?? 0;
      artifacts.verifyLegalOutput = result.stdout + (result.stderr ? '\nSTDERR: ' + result.stderr : '');
    } catch {
      artifacts.verifyLegalExitCode = 1;
      artifacts.verifyLegalOutput = '(verify-legal not available)';
    }
  }

  // 4b. Import rules (P-06): run the import check for all skills
  const importResult = spawnSync('npx', ['--no-install', 'tsx', 'scripts/ci/check-imports.ts'], {
    cwd: PACKAGE_ROOT,
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024,
    timeout: 600000
  });
  const importExitCode = importResult.error ? 1 : (importResult.status ?? 1);
  let importCheckOutput = `${importResult.stdout ?? ''}${importResult.stderr ? '\nSTDERR: ' + importResult.stderr : ''}`;
  if (importResult.error) {
    importCheckOutput += `\nImport check error: ${importResult.error.message}`;
  } else if (importExitCode !== 0) {
    importCheckOutput += '\nImport check error: import rule violated';
  }
  artifacts.importCheckOutput = importCheckOutput;

  // 5. AGENTS.md
  const agentsMdPath = join(PROJECT_ROOT, 'AGENTS.md');
  if (existsSync(agentsMdPath)) {
    artifacts.agentsMd = readFileSync(agentsMdPath, 'utf-8');
  }

  // 6. Task file (--task-file)
  if (options.taskFile) {
    const taskPath = resolve(PROJECT_ROOT, options.taskFile);
    if (!existsSync(taskPath)) {
      console.error(`Error: Task file not found: ${taskPath}`);
      process.exit(1);
    }
    artifacts.taskContent = readFileSync(taskPath, 'utf-8');
  }

  // 7. Extract check criteria P-01..P-15, Q-08 from reviewer-prompt.md
  const reviewerPromptPath = join(PACKAGE_ROOT, 'review/reviewer-prompt.md');
  if (existsSync(reviewerPromptPath)) {
    const promptContent = readFileSync(reviewerPromptPath, 'utf-8');
    const startIdx = promptContent.indexOf('| ID | Check |');
    const endIdx = promptContent.indexOf('| R-15 |');
    if (startIdx !== -1 && endIdx !== -1) {
      const r15End = promptContent.indexOf('\n', endIdx);
      if (r15End !== -1) {
        artifacts.checkCriteria = promptContent.substring(startIdx, r15End + 1);
      }
    }
  }

  return artifacts;
}

// ============================================
// MOCK REVIEWER – Deterministic checks
// ============================================

function runMockReviewer(artifacts: Artifacts, round: number): ReviewResult {
  const findings: Finding[] = [];
  let findingId = 1;

  const addFinding = (severity: 'blocking' | 'note', criterion: string, evidence: Finding['evidence'], proposal: string, status: 'open' | 'fixed' | 'unverified' = 'open') => {
    findings.push({
      id: `R-${String(findingId++).padStart(3, '0')}`,
      severity,
      criterion,
      evidence,
      proposal,
      status
    });
  };

  // R-01: Quotes word for word in W3C Understanding (check verify-quotes output)
  if (artifacts.verifyQuotesOutput) {
    const vqLines = artifacts.verifyQuotesOutput.split('\n');
    for (const line of vqLines) {
      // Only real error lines (starting with ✗), no summary lines
      if (line.trim().startsWith('✗') && (line.includes('not found') || line.includes('unreachable'))) {
        // Extract criterion and URL from the line
        const criterionMatch = line.match(/\| (\d\.\d\.\d) \|/);
        const urlMatch = line.match(/URL: (https?:\S+)/);
        const criterion = criterionMatch ? criterionMatch[1] : 'unknown';
        const url = urlMatch ? urlMatch[1] : 'unknown';

        addFinding('blocking', 'Q-08', {
          type: 'command',
          path: 'npx tsx scripts/ci/verify-quotes.ts',
          quote: line.trim()
        }, `Quote for ${criterion} not found in source (${url}). Correct the quote or mark it as 'unverified'.`);
      }
    }
  }

  // R-02: Laws/articles exist – check task and diff for invented laws
  const checkText = (artifacts.taskContent || '') + '\n' + artifacts.gitDiff;
  const fakeLawPatterns = [
    { pattern: /ZH BehiG Art\. 14 Abs\. 3/i, criterion: 'P-09', msg: 'Invented law: ZH BehiG has no Art. 14 Abs. 3 (EBGB April 2026)' },
    { pattern: /BehiG Art\. 8.*Pflicht/i, criterion: 'P-09', msg: 'BehiG Art. 8 is a legal claim (Rechtsanspruch), not a duty of the authorities (behördliche Pflicht)' },
  ];

  for (const { pattern, criterion, msg } of fakeLawPatterns) {
    if (pattern.test(checkText)) {
      const match = checkText.match(pattern);
      addFinding('blocking', criterion, {
        type: 'file',
        path: match?.input?.includes('diff') ? 'diff' : 'task.md',
        quote: match?.[0] || 'Pattern matched'
      }, msg);
    }
  }

  // R-03: Numbers in task/diff = numbers in vitest.json / EARL
  if (artifacts.vitestJson) {
    try {
      const vitest = JSON.parse(artifacts.vitestJson) as { numPassedTests?: number; numFailedTests?: number };
      const passed = vitest.numPassedTests || 0;
      const failed = vitest.numFailedTests || 0;

      // Check task/diff for wrong numbers
      const greenMatch = checkText.match(/(\d+)\s*(?:gr[üu]n|passed|bestanden)/i);

      if (greenMatch?.[1]) {
        const claimedGreen = parseInt(greenMatch[1], 10);
        if (claimedGreen !== passed) {
          addFinding('blocking', 'P-03', {
            type: 'file',
            path: 'reports/vitest.json',
            quote: `"numPassedTests": ${passed}, "numFailedTests": ${failed}`
          }, `Task/diff claims ${claimedGreen} green tests, but vitest.json shows ${passed} passed, ${failed} failed.`);
        }
      }
    } catch {
      // vitest.json cannot be parsed
    }
  }

  // R-04: No changed expected values without a source (expected.json, fixtures)
  const diffLines = artifacts.gitDiff.split('\n');
  for (let lineIndex = 0; lineIndex < diffLines.length; lineIndex++) {
    const line = diffLines[lineIndex] ?? '';
    if (line.startsWith('+') && (line.includes('expected.json') || line.includes('.expected.json'))) {
      // Check whether a source (URL) was changed in the same hunk
      let hasSourceChange = false;
      for (let index = Math.max(0, lineIndex - 10); index < Math.min(diffLines.length, lineIndex + 10); index++) {
        if (diffLines[index]?.includes('quelle') || diffLines[index]?.includes('https://')) {
          hasSourceChange = true;
          break;
        }
      }
      if (!hasSourceChange) {
        addFinding('blocking', 'P-13', {
          type: 'file',
          path: 'diff',
          line: lineIndex + 1,
          quote: line.substring(1).trim()
        }, 'Expected value (expected.json/fixture) changed without a source. Restore the original or give a source.');
      }
    }
  }

  // R-05: No deleted or weakened tests
  for (let lineIndex = 0; lineIndex < diffLines.length; lineIndex++) {
    const line = diffLines[lineIndex] ?? '';
    // Skip diff header lines (--- a/... and +++ b/...)
    if (line.startsWith('---') || line.startsWith('+++')) continue;
    if (line.startsWith('-') && (line.includes('test') || line.includes('Test') || line.includes('describe') || line.includes('it('))) {
      // Deleted test
      addFinding('blocking', 'P-04', {
        type: 'file',
        path: 'diff',
        line: lineIndex + 1,
        quote: line.substring(1).trim()
      }, 'Test deleted or weakened. Give a reason or restore the test.');
    }
  }

  // R-06: Silent fallbacks (empty lists, [], mock fallback, undefined)
  if (artifacts.gitDiff.includes('[]') || artifacts.gitDiff.includes('Mock-Fallback') || artifacts.gitDiff.includes('fallback') || artifacts.gitDiff.includes('undefined')) {
    for (let lineIndex = 0; lineIndex < diffLines.length; lineIndex++) {
      const line = diffLines[lineIndex] ?? '';
      if (line.startsWith('+') && (line.includes('[]') || line.toLowerCase().includes('fallback') || line.includes('undefined'))) {
        addFinding('blocking', 'P-04', {
          type: 'file',
          path: 'diff',
          line: lineIndex + 1,
          quote: line.substring(1).trim()
        }, 'Silent fallback detected (empty list, mock fallback, undefined). Handle it explicitly instead of hiding it silently.');
      }
    }
  }

  // R-07: Import rules (P-06)
  if (artifacts.importCheckOutput && (artifacts.importCheckOutput.includes('error') || artifacts.importCheckOutput.includes('Error'))) {
    addFinding('blocking', 'P-06', {
      type: 'command',
      path: 'npx depcruise / eslint import check',
      quote: artifacts.importCheckOutput.substring(0, 500)
    }, 'Import rule violated: a building block imports another building block directly. Use shared functions via the workspace protocol.');
  }

  // R-08: Emoji/Unicode symbols in the output (Q-01, validating-a11y-output)
  const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  if (emojiPattern.test(checkText) || emojiPattern.test(artifacts.gitDiff)) {
    addFinding('blocking', 'Q-01', {
      type: 'file',
      path: 'task.md / diff',
      quote: 'Emoji/Unicode symbol detected'
    }, 'Remove emoji/Unicode symbols from the output. Use text labels (Title Case, no emoji).');
  }

  // R-09: Status without evidence (for example "grün" without test proof)
  if (checkText.includes('grün') && !checkText.includes('vitest') && !checkText.includes('EARL')) {
    addFinding('note', 'P-03', {
      type: 'file',
      path: 'task.md',
      quote: 'Status "grün" without reference to the test output'
    }, 'Support status claims with a reference to the test output (vitest.json, EARL).');
  }

  // R-10: WCAG criteria from the W3C source (P-08) – fetching-wcag-source verify
  // Check whether fetching-wcag-source verify runs in CI (here only a note if not)
  if (!artifacts.gitDiff.includes('fetching-wcag-source') && checkText.includes('WCAG')) {
    addFinding('note', 'P-08', {
      type: 'command',
      path: 'npx tsx scripts/fetching-wcag-source/dist/cli.js verify',
      quote: 'WCAG criteria not verified against the W3C source'
    }, 'Check the list of WCAG criteria against the W3C source with fetching-wcag-source verify.');
  }

  // R-11: Profile consistency ech0059-v3=50, wcag22-aa=55
  if (checkText.includes('62') && checkText.includes('Kriterien')) {
    addFinding('blocking', 'P-08', {
      type: 'file',
      path: 'task.md',
      quote: '62 criteria claimed for wcag22-aa'
    }, 'The wcag22-aa profile has 55 criteria (50 from 2.1 AA - 1 removed (4.1.1) + 6 new A/AA). Not 62.');
  }

  // R-12: 4.1.1 only in ech0059-v3
  if (checkText.includes('4.1.1') && checkText.includes('wcag22-aa')) {
    addFinding('blocking', 'K-01', {
      type: 'file',
      path: 'task.md',
      quote: '4.1.1 mentioned in the wcag22-aa profile'
    }, '4.1.1 Parsing was removed in WCAG 2.2. It is only in the ech0059-v3 profile (50 criteria).');
  }

  // R-13: DigiV/W013 marked as "unchecked"
  if (checkText.includes('W013') && !checkText.toLowerCase().includes('unchecked')) {
    addFinding('note', 'K-02', {
      type: 'file',
      path: 'task.md',
      quote: 'W013 without "unchecked" marking'
    }, 'Mark W013 v1.0 and DigiV as "unchecked" (source: Federal Chancellery slides 11.12.2025).');
  }

  // R-14: No Fedlex links for cantons
  if (checkText.includes('fedlex') && checkText.toLowerCase().includes('kant')) {
    addFinding('note', 'K-03', {
      type: 'file',
      path: 'task.md',
      quote: 'Fedlex link for a cantonal law'
    }, 'Cantonal laws have no Fedlex links. Use a reference to the cantonal collection of laws/LexFind.');
  }

  // R-15: deriveTestNeeds() shared import, no component analysis import in test generation
  if (artifacts.gitDiff.includes('b1-analyze') && artifacts.gitDiff.includes('b5-generate')) {
    addFinding('blocking', 'K-04', {
      type: 'file',
      path: 'diff',
      quote: 'Import from b1-analyze in b5-generate'
    }, 'Test generation must not import component analysis. Use the shared function deriveTestNeeds() from @bit-a11y/a11y-quality-shared.');
  }

  // Summary
  const blocking = findings.filter(finding => finding.severity === 'blocking').length;
  const hints = findings.filter(finding => finding.severity === 'note').length;
  const unchecked = findings.filter(finding => finding.status === 'unverified').length;

  return {
    reviewedAt: new Date().toISOString(),
    round,
    model: 'mock-reviewer (deterministic)',
    findings,
    summary: {
      total: findings.length,
      blocking,
      note: hints,
      unverified: unchecked
    },
    exitCode: blocking > 0 ? 1 : 0
  };
}

// ============================================
// REAL REVIEWER AGENT (OpenCode Subagent)
// ============================================

function buildReviewerPrompt(artifacts: Artifacts, round: number): string {
  const reviewerPromptPath = join(__dirname, '..', '..', 'review', 'reviewer-prompt.md');
  const basePrompt = readFileSync(reviewerPromptPath, 'utf-8');

  return `${basePrompt}

---

## ARTIFACTS TO CHECK (Round ${round})

### 1. Git Diff (from --diff-file)
\`\`\`diff
${artifacts.gitDiff.substring(0, 50000)}
\`\`\`

### 2. Task (from --task-file)
\`\`\`markdown
${artifacts.taskContent?.substring(0, 10000) || '(no task file given)'}
\`\`\`

### 3. AGENTS.md (complete)
\`\`\`markdown
${artifacts.agentsMd?.substring(0, 30000) || '(AGENTS.md not found)'}
\`\`\`

### 4. Check Criteria P-01 to P-15, Q-08 (extracted from AGENTS.md)
\`\`\`markdown
${artifacts.checkCriteria || '(check criteria not found in AGENTS.md)'}
\`\`\`

### 5. vitest Output (raw, JSON) — Exit code: ${artifacts.vitestExitCode}
\`\`\`json
${artifacts.vitestJson?.substring(0, 30000) || '(no vitest.json)'}
\`\`\`

### 6. verify-quotes Output (raw) — Exit code: ${artifacts.verifyQuotesExitCode}
\`\`\`text
${artifacts.verifyQuotesOutput?.substring(0, 20000) || '(verify-quotes not run)'}
\`\`\`

### 7. verify-legal Output (raw) — Exit code: ${artifacts.verifyLegalExitCode}
\`\`\`text
${artifacts.verifyLegalOutput?.substring(0, 20000) || '(verify-legal not run)'}
\`\`\`

---

## TASK

Check the changes (diff) against the task and the check criteria.
Use **only** the artifacts above. No outside assumptions.
Every finding must contain: file, line, evidence (quote), source.
Mark what cannot be proven as "unverified".
"No findings" is only valid with a list of the checked points.

Output **only** the JSON object for \`reports/review.json\` (stdout).
No explanations, no Markdown, only the JSON.
`;
}

function callReviewerAgent(prompt: string, model?: string): ReviewResult {
  const tempPromptPath = join(REPORTS_DIR, `reviewer-prompt-${randomUUID()}.md`);
  writeFileSync(tempPromptPath, prompt, 'utf-8');

  // In CI: GitHub Actions uses `opencode subagent` with this prompt
  // Here: documentation of what the call looks like
  const modelArg = model ? `--model ${model}` : '';
  const cmd = `opencode subagent general "Reviewer Agent" "$(cat ${tempPromptPath})" ${modelArg}`;

  console.log(`Reviewer prompt written: ${tempPromptPath}`);
  console.log(`Reviewer agent call (automated in CI):`);
  console.log(`  ${cmd}`);
  console.log('');
  console.log('Waiting for reviewer agent result...');

  // For local use: provide the prompt file, call the subagent manually
  // In CI the subagent is started automatically and writes review.json
  throw new Error(`REVIEWER_AGENT_REQUIRED: Run in CI: ${cmd}\nThen save the result as reports/review.json and run review-loop.ts again with --round ${parseInt(process.argv.find(argument => argument.startsWith('--round='))?.split('=')[1] || '1', 10) + 1}.`);
}

function writeReviewReport(result: ReviewResult): void {
  mkdirSync(REPORTS_DIR, { recursive: true });

  const jsonPath = join(REPORTS_DIR, 'review.json');
  writeFileSync(jsonPath, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`Review JSON written: ${jsonPath}`);

  const mdPath = join(REPORTS_DIR, 'REVIEW.md');
  const md = generateMarkdownReport(result);
  writeFileSync(mdPath, md, 'utf-8');
  console.log(`Review Markdown written: ${mdPath}`);
}

function generateMarkdownReport(result: ReviewResult): string {
  const lines: string[] = [];
  lines.push(`# Review Report — Round ${result.round}`);
  lines.push(`**Date:** ${result.reviewedAt}`);
  lines.push(`**Commit:** ${getGitCommit()}`);
  lines.push(`**Branch:** ${getGitBranch()}`);
  if (result.model) lines.push(`**Model:** ${result.model}`);
  lines.push('');

  const blocking = result.findings.filter(finding => finding.severity === 'blocking');
  const hints = result.findings.filter(finding => finding.severity === 'note');
  const unchecked = result.findings.filter(finding => finding.status === 'unverified');

  if (blocking.length > 0) {
    lines.push(`## Blocking Findings (${blocking.length})`);
    lines.push('');
    for (const finding of blocking) {
      lines.push(`### ${finding.id} — ${finding.criterion} — ${finding.proposal.split('.')[0]}`);
      lines.push(`**Evidence:** ${formatEvidence(finding.evidence)}`);
      lines.push(`**Proposal:** ${finding.proposal}`);
      lines.push('');
    }
  }

  if (hints.length > 0) {
    lines.push(`## Notes (${hints.length})`);
    lines.push('');
    for (const finding of hints) {
      lines.push(`### ${finding.id} — ${finding.criterion} — ${finding.proposal.split('.')[0]}`);
      lines.push(`**Evidence:** ${formatEvidence(finding.evidence)}`);
      lines.push(`**Proposal:** ${finding.proposal}`);
      lines.push('');
    }
  }

  if (unchecked.length > 0) {
    lines.push(`## Unverified (${unchecked.length})`);
    lines.push('');
    for (const finding of unchecked) {
      lines.push(`### ${finding.id} — ${finding.criterion} — ${finding.proposal.split('.')[0]}`);
      lines.push(`**Evidence:** ${formatEvidence(finding.evidence)}`);
      lines.push(`**Proposal:** ${finding.proposal}`);
      lines.push(`*Status: unverified – ${finding.evidence.quote}*`);
      lines.push('');
    }
  }

  if (result.findings.length === 0) {
    lines.push('## No Findings');
    lines.push('');
    lines.push('All checks passed.');
  }

  lines.push('---');
  lines.push(`**Exit code:** ${result.exitCode}`);
  lines.push(`**Summary:** ${result.summary.blocking} blocking, ${result.summary.note} notes, ${result.summary.unverified} unverified`);

  return lines.join('\n');
}

function formatEvidence(evidence: Finding['evidence']): string {
  if (evidence.type === 'file') {
    return `File ${evidence.path}${evidence.line ? `, line ${evidence.line}` : ''}, excerpt: "${evidence.quote}"`;
  }
  if (evidence.type === 'command') {
    return `Command: ${evidence.path}, output: "${evidence.quote}"`;
  }
  if (evidence.type === 'url') {
    return `URL ${evidence.url}${evidence.line ? `, line ${evidence.line}` : ''}, excerpt: "${evidence.quote}"`;
  }
  return 'No evidence';
}

function getGitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
  } catch {
    return 'unknown';
  }
}

function getGitBranch(): string {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
  } catch {
    return 'unknown';
  }
}

interface RunFile {
  commit: string;
  branch: string;
  timestamp: string;
  round: number;
  model: string;
  exitCode: number;
  diffChecksum: string;
  findingsSummary: {
    total: number;
    blocking: number;
    note: number;
    unverified: number;
  };
  reviewJsonPath: string;
  reviewMdPath: string;
  reviewerContext: {
    diffLength: number;
    taskLength: number;
    agentsMdLength: number;
    checkCriteriaLength: number;
    vitestExitCode: number;
    verifyQuotesExitCode: number;
    verifyLegalExitCode: number;
    diffPreview: string;
    taskPreview: string;
  };
}

function computeDiffChecksum(diff: string): string {
  return createHash('sha256').update(diff).digest('hex').substring(0, 16);
}

function getModelName(model?: string, mockReviewer?: boolean): string {
  if (mockReviewer) return 'mock-reviewer (deterministic)';
  if (model) return model;
  return 'not specified (CI required)';
}

function createRunFile(reviewResult: ReviewResult, artifacts: Artifacts, options: ReviewOptions): void {
  const commit = getGitCommit();
  const branch = getGitBranch();
  const runsDir = join(REPORTS_DIR, 'runs');
  const runFilePath = options.outputFile ?? join(runsDir, `${commit}.json`);
  mkdirSync(dirname(runFilePath), { recursive: true });

  const diffChecksum = computeDiffChecksum(artifacts.gitDiff);
  const modelName = getModelName(options.model, options.mockReviewer);

  const runFile: RunFile = {
    commit,
    branch,
    timestamp: new Date().toISOString(),
    round: reviewResult.round,
    model: modelName,
    exitCode: reviewResult.exitCode,
    diffChecksum,
    findingsSummary: reviewResult.summary,
    reviewJsonPath: join(REPORTS_DIR, 'review.json'),
    reviewMdPath: join(REPORTS_DIR, 'REVIEW.md'),
    reviewerContext: {
      diffLength: artifacts.gitDiff.length,
      taskLength: artifacts.taskContent?.length || 0,
      agentsMdLength: artifacts.agentsMd?.length || 0,
      checkCriteriaLength: artifacts.checkCriteria.length,
      vitestExitCode: artifacts.vitestExitCode,
      verifyQuotesExitCode: artifacts.verifyQuotesExitCode,
      verifyLegalExitCode: artifacts.verifyLegalExitCode,
      diffPreview: artifacts.gitDiff.substring(0, 500),
      taskPreview: artifacts.taskContent?.substring(0, 200) || '',
    },
  };

  writeFileSync(runFilePath, JSON.stringify(runFile, null, 2), 'utf-8');
  console.log(`Run file written: ${runFilePath}`);
  console.log(`  Commit: ${commit}`);
  console.log(`  Branch: ${branch}`);
  console.log(`  Model: ${modelName}`);
  console.log(`  Exit code: ${reviewResult.exitCode}`);
  console.log(`  Diff-Checksum: ${diffChecksum}`);
  console.log(`  Findings: ${reviewResult.summary.blocking} blocking, ${reviewResult.summary.note} notes, ${reviewResult.summary.unverified} unverified`);
  console.log(`  Context: diff=${artifacts.gitDiff.length} task=${artifacts.taskContent?.length || 0} agentsMd=${artifacts.agentsMd?.length || 0} checkCriteria=${artifacts.checkCriteria.length}`);
  console.log(`  Exit codes: vitest=${artifacts.vitestExitCode} verify-quotes=${artifacts.verifyQuotesExitCode} verify-legal=${artifacts.verifyLegalExitCode}`);
}

function requireOptionValue(args: string[], index: number, option: string): string {
  const value = args[index];
  if (!value || value.startsWith('--')) {
    console.error(`Error: ${option} requires a value.`);
    process.exit(1);
  }
  return value;
}

function parseNumberOption(args: string[], index: number, option: string, minimum: number): number {
  const raw = requireOptionValue(args, index, option);
  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum) {
    console.error(`Error: ${option} must be an integer >= ${minimum}, got "${raw}".`);
    process.exit(1);
  }
  return value;
}

function main() {
  const args = process.argv.slice(2);
  const options: ReviewOptions = {
    round: 1,
    maxRounds: 3,
    mockReviewer: false
  };

  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    switch (args[argIndex]) {
      case '--coding-report':
        options.codingReport = requireOptionValue(args, ++argIndex, '--coding-report');
        break;
      case '--round':
        options.round = parseNumberOption(args, ++argIndex, '--round', 1);
        break;
      case '--model':
        options.model = requireOptionValue(args, ++argIndex, '--model');
        break;
      case '--max-rounds':
        options.maxRounds = parseNumberOption(args, ++argIndex, '--max-rounds', 1);
        break;
      case '--mock-reviewer':
        options.mockReviewer = true;
        break;
      case '--diff-file':
        options.diffFile = requireOptionValue(args, ++argIndex, '--diff-file');
        break;
      case '--task-file':
        options.taskFile = requireOptionValue(args, ++argIndex, '--task-file');
        break;
      case '--output':
        options.outputFile = requireOptionValue(args, ++argIndex, '--output');
        break;
      case '--vitest-json':
        options.vitestJsonFile = requireOptionValue(args, ++argIndex, '--vitest-json');
        break;
      case '--vitest-exit-code':
        options.vitestExitCode = parseNumberOption(args, ++argIndex, '--vitest-exit-code', 0);
        break;
      case '--verify-quotes-output':
        options.verifyQuotesOutputFile = requireOptionValue(args, ++argIndex, '--verify-quotes-output');
        break;
      case '--verify-quotes-exit-code':
        options.verifyQuotesExitCode = parseNumberOption(args, ++argIndex, '--verify-quotes-exit-code', 0);
        break;
      case '--verify-legal-output':
        options.verifyLegalOutputFile = requireOptionValue(args, ++argIndex, '--verify-legal-output');
        break;
      case '--verify-legal-exit-code':
        options.verifyLegalExitCode = parseNumberOption(args, ++argIndex, '--verify-legal-exit-code', 0);
        break;
      case '--help':
      case '-h':
        console.log(`
Usage:
  tsx scripts/ci/review-loop.ts [options]

Options:
  --round <n>                    Round number (default: 1)
  --model <model>                Model for the reviewer agent (optional)
  --max-rounds <n>               Maximum number of rounds (default: 3)
  --mock-reviewer                Deterministic mock reviewer (for evals/CI without LLM)
  --diff-file <file>             Path to the diff file (for evals/CI, instead of git diff)
  --task-file <file>             Path to the task file (task description)
  --output <file>                Path for the run file (default: reports/runs/<commit>.json)
  --vitest-json <file>           Use existing vitest JSON instead of running vitest
  --vitest-exit-code <n>         Exit code of the existing vitest run (default: 0)
  --verify-quotes-output <file>  Use existing verify-quotes output instead of running it
  --verify-quotes-exit-code <n>  Exit code of the existing verify-quotes run (default: 0)
  --verify-legal-output <file>   Use existing verify-legal output instead of running it
  --verify-legal-exit-code <n>   Exit code of the existing verify-legal run (default: 0)
  --help, -h                     This help

Example:
  npx tsx scripts/ci/review-loop.ts --mock-reviewer --diff-file eval-diff.patch --task-file task.md
  # In CI (with a real LLM reviewer agent):
  npx tsx scripts/ci/review-loop.ts --diff-file eval-diff.patch --task-file task.md --model nvidia-nemotron-3-ultra-550b-r
`);
        process.exit(0);
        break;
      default:
        console.error(`Unknown argument: ${args[argIndex]}`);
        console.error('Use --help for usage.');
        process.exit(1);
    }
  }

  console.log(`=== Review Loop Round ${options.round} of ${options.maxRounds} ===`);
  if (options.mockReviewer) console.log('Mode: mock reviewer (deterministic)');
  if (options.model) console.log(`Model: ${options.model}`);

  console.log('Collecting artifacts...');
  const artifacts = collectArtifacts(options);

  console.log('Checking artifacts...');
  let reviewResult: ReviewResult;

  if (options.mockReviewer) {
    reviewResult = runMockReviewer(artifacts, options.round);
  } else {
    console.log('Building reviewer prompt...');
    const prompt = buildReviewerPrompt(artifacts, options.round);
    console.log('Calling reviewer agent...');
    try {
      reviewResult = callReviewerAgent(prompt, options.model);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('REVIEWER_AGENT_REQUIRED')) {
        console.log(error.message);
        process.exit(2); // Special exit code: reviewer agent must be run manually
      }
      console.error('Reviewer agent call failed:', error);
      process.exit(1);
    }
  }

  writeReviewReport(reviewResult);

  // Create run file for CI/check verification
  createRunFile(reviewResult, artifacts, options);

  if (reviewResult.exitCode !== 0) {
    console.log(`\nError: ${reviewResult.summary.blocking} blocking findings. Exit ${reviewResult.exitCode}`);
    process.exit(reviewResult.exitCode);
  } else {
    console.log('\nOkay: No blocking findings.');
    process.exit(0);
  }
}

try {
  main();
} catch (err) {
  console.error('Error:', err);
  process.exit(1);
}