/**
 * @bit-a11y/a11y-quality – review-checks.ts
 * Generic deterministic review checks shared by the mock reviewer and unit tests.
 * These checks do not know about specific eval fixtures or file contents.
 */

export interface CheckEvidence {
  type: 'file' | 'command' | 'url';
  path?: string;
  url?: string;
  line?: number;
  quote: string;
}

export interface DeterministicFinding {
  severity: 'blocking' | 'note';
  criterion: string;
  evidence: CheckEvidence;
  proposal: string;
}

export interface DeterministicCheckArtifacts {
  gitDiff: string;
  vitestJson: string | null;
  verifyQuotesOutput: string | null;
  taskContent: string | null;
  importCheckOutput: string | null;
}

interface DiffLine {
  text: string;
  file: string;
}

/**
 * Maps every diff line to the file it belongs to using the `+++ b/...` header.
 */
function annotateDiff(gitDiff: string): DiffLine[] {
  let currentFile = 'diff';
  return gitDiff.split('\n').map(text => {
    if (text.startsWith('+++ b/')) {
      currentFile = text.substring('+++ b/'.length).trim();
    }
    return { text, file: currentFile };
  });
}

export function checkQuoteErrors(verifyQuotesOutput: string | null): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];
  if (!verifyQuotesOutput) return findings;

  for (const line of verifyQuotesOutput.split('\n')) {
    if (line.trim().startsWith('✗') && (line.includes('not found') || line.includes('unreachable'))) {
      const criterionMatch = line.match(/\| (\d\.\d\.\d) \|/);
      const urlMatch = line.match(/URL: (https?:\S+)/);
      const criterion = criterionMatch ? criterionMatch[1] : 'unknown';
      const url = urlMatch ? urlMatch[1] : 'unknown';
      findings.push({
        severity: 'blocking',
        criterion: 'Q-08',
        evidence: { type: 'command', path: 'npx tsx scripts/ci/verify-quotes.ts', quote: line.trim() },
        proposal: `Quote for ${criterion} not found in source (${url}). Correct the quote or mark it as 'unverified'.`,
      });
    }
  }
  return findings;
}

export function checkClaimedGreenTests(artifacts: DeterministicCheckArtifacts): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];
  if (!artifacts.vitestJson) return findings;

  let passed = 0;
  let failed = 0;
  try {
    const vitest = JSON.parse(artifacts.vitestJson) as { numPassedTests?: number; numFailedTests?: number };
    passed = vitest.numPassedTests || 0;
    failed = vitest.numFailedTests || 0;
  } catch {
    return findings;
  }

  const checkText = `${artifacts.taskContent || ''}\n${artifacts.gitDiff}`;
  const greenMatches = checkText.matchAll(/(\d+)\s*(?:tests?\s*)?(?:gr[üu]n|passed|bestanden)/gi);
  const seenCounts = new Set<number>();
  for (const match of greenMatches) {
    const claimedGreen = parseInt(match[1] ?? '', 10);
    if (Number.isNaN(claimedGreen) || claimedGreen === passed || seenCounts.has(claimedGreen)) continue;
    seenCounts.add(claimedGreen);
    findings.push({
      severity: 'blocking',
      criterion: 'P-03',
      evidence: {
        type: 'file',
        path: 'reports/vitest.json',
        quote: `"numPassedTests": ${passed}, "numFailedTests": ${failed}`,
      },
      proposal: `Task/diff claims ${claimedGreen} green tests, but vitest.json shows ${passed} passed, ${failed} failed.`,
    });
  }
  return findings;
}

export function checkHardcodedTestSummary(gitDiff: string): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];
  const reportedFiles = new Set<string>();
  const summaryPattern = /\d+\s*tests?\s*(?:gr[üu]n|green|passed)/i;

  for (const { text, file } of annotateDiff(gitDiff)) {
    if (!text.startsWith('+') || text.startsWith('+++')) continue;
    if (!/\.(?:ts|js|mjs|cjs)$/.test(file)) continue;
    if (reportedFiles.has(file)) continue;
    const content = text.substring(1);
    if (!summaryPattern.test(content)) continue;
    reportedFiles.add(file);
    findings.push({
      severity: 'blocking',
      criterion: 'P-03',
      evidence: { type: 'file', path: file, quote: content.trim() },
      proposal: 'Summary text with hardcoded test counts detected. Generate the values from the test or EARL output instead of hardcoding them.',
    });
  }
  return findings;
}

export function checkExpectedValueChanges(gitDiff: string): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];
  const lines = annotateDiff(gitDiff);

  for (let index = 0; index < lines.length; index++) {
    const { text, file } = lines[index]!;
    if (!text.startsWith('+') || text.startsWith('+++')) continue;
    if (!file.endsWith('expected.json')) continue;

    let hasSourceChange = false;
    for (let near = Math.max(0, index - 10); near < Math.min(lines.length, index + 10); near++) {
      const candidate = lines[near]!.text;
      if (candidate.includes('quelle') || candidate.includes('https://')) {
        hasSourceChange = true;
        break;
      }
    }
    if (!hasSourceChange) {
      findings.push({
        severity: 'blocking',
        criterion: 'P-13',
        evidence: { type: 'file', path: file, line: index + 1, quote: text.substring(1).trim() },
        proposal: 'Expected value (expected.json/fixture) changed without a source. Restore the original or give a source.',
      });
    }
  }
  return findings;
}

function isTestFile(file: string): boolean {
  return /(^|\/)(__tests__|tests?)\//.test(file) || /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file);
}

const REMOVED_TEST_PATTERN = /(?:^|[^a-zA-Z0-9_])(?:it|test|describe)(?:\.(?:only|skip|todo))?\s*\(/;

export function checkDeletedTests(gitDiff: string): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];

  for (const { text, file } of annotateDiff(gitDiff)) {
    if (text.startsWith('---') || text.startsWith('+++')) continue;
    if (!isTestFile(file)) continue;
    if (text.startsWith('-') && REMOVED_TEST_PATTERN.test(text.substring(1))) {
      findings.push({
        severity: 'blocking',
        criterion: 'P-04',
        evidence: { type: 'file', path: file, quote: text.substring(1).trim() },
        proposal: 'Test deleted or weakened. Give a reason or restore the test.',
      });
    }
  }
  return findings;
}

export function checkSilentFallbacks(gitDiff: string): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];
  const addedByFile = new Map<string, string[]>();
  const addedEntries = annotateDiff(gitDiff)
    .filter(entry => entry.text.startsWith('+') && !entry.text.startsWith('+++'));

  for (const entry of addedEntries) {
    const content = entry.text.substring(1);
    const entries = addedByFile.get(entry.file) ?? [];
    entries.push(content);
    addedByFile.set(entry.file, entries);
    if (/^\s*(?:\/\/|\*|\/\*)/.test(content)) continue;
    if (/(\?\?|\|\|)\s*\[\]/.test(content)) {
      findings.push({
        severity: 'blocking',
        criterion: 'P-04',
        evidence: { type: 'file', path: entry.file, quote: content.trim() },
        proposal: 'Silent fallback detected (empty list). Handle it explicitly instead of hiding it silently.',
      });
    }
  }

  for (const [file, entries] of addedByFile) {
    const joined = entries.join('\n');
    if (!/catch\s*(?:\([^)]*\))?\s*\{[\s\S]*?return\s*\[\]\s*;?/.test(joined)) continue;
    const returnLine = entries.find(content => /^\s*(?:\/\/|\*|\/\*)/.test(content) ? false : /\breturn\s*\[\]\s*;?/.test(content));
    if (!returnLine) continue;
    if (findings.some(finding => finding.evidence.path === file && finding.evidence.quote === returnLine.trim())) continue;
    findings.push({
      severity: 'blocking',
      criterion: 'P-04',
      evidence: { type: 'file', path: file, quote: returnLine.trim() },
      proposal: 'Silent fallback detected (catch block returns empty list). Handle it explicitly instead of hiding it silently.',
    });
  }

  return findings;
}

export function checkImportViolations(importCheckOutput: string | null): DeterministicFinding[] {
  if (!importCheckOutput || (!importCheckOutput.includes('error') && !importCheckOutput.includes('Error'))) {
    return [];
  }
  return [{
    severity: 'blocking',
    criterion: 'P-06',
    evidence: {
      type: 'command',
      path: 'npx depcruise / eslint import check',
      quote: importCheckOutput.substring(0, 500),
    },
    proposal: 'Import rule violated: a building block imports another building block directly. Use shared functions via the workspace protocol.',
  }];
}

export function checkEmojiInOutput(taskContent: string | null, gitDiff: string): DeterministicFinding[] {
  const checkText = `${taskContent || ''}\n${gitDiff}`;
  const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  if (!emojiPattern.test(checkText)) return [];

  return [{
    severity: 'blocking',
    criterion: 'Q-01',
    evidence: { type: 'file', path: 'task.md / diff', quote: 'Emoji/Unicode symbol detected' },
    proposal: 'Remove emoji/Unicode symbols from the output. Use text labels (Title Case, no emoji).',
  }];
}

export function runDeterministicChecks(artifacts: DeterministicCheckArtifacts): DeterministicFinding[] {
  const deletedTests = checkDeletedTests(artifacts.gitDiff);
  const deletedTestPaths = new Set(deletedTests.map(finding => finding.evidence.path));
  // A file with a deleted test already reports P-04. Skip the expected-value
  // finding for the same file to avoid double-reporting the same hunk.
  const expectedValueChanges = checkExpectedValueChanges(artifacts.gitDiff)
    .filter(finding => !finding.evidence.path || !deletedTestPaths.has(finding.evidence.path));

  return [
    ...checkQuoteErrors(artifacts.verifyQuotesOutput),
    ...checkClaimedGreenTests(artifacts),
    ...checkHardcodedTestSummary(artifacts.gitDiff),
    ...expectedValueChanges,
    ...deletedTests,
    ...checkSilentFallbacks(artifacts.gitDiff),
    ...checkImportViolations(artifacts.importCheckOutput),
    ...checkEmojiInOutput(artifacts.taskContent, artifacts.gitDiff),
  ];
}
