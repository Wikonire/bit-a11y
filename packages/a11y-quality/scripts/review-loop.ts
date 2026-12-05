#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – review-loop.ts
 * Orchestriert den automatischen Review-Loop (max. 3 Runden)
 * Sammelt Artefakte, ruft Prüf-Agent auf, schreibt reports/review.json und REVIEW.md
 * Exit 1 bei mindestens einem blockierenden Befund.
 *
 * Nutzung:
 *   npx tsx scripts/review-loop.ts --coding-report <file> [--round <n>] [--model <model>] [--mock-reviewer]
 *   npm run review (mit Coding-Report als stdin oder --coding-report)
 */

import { execSync, spawnSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { createHash } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..');
const REPORTS_DIR = join(PROJECT_ROOT, 'reports');
const PACKAGE_ROOT = join(__dirname, '..');

interface ReviewOptions {
  codingReport?: string;
  round: number;
  model?: string;
  maxRounds: number;
  mockReviewer: boolean;
  diffFile?: string;
  taskFile?: string;
}

interface Finding {
  id: string;
  severity: 'blockierend' | 'hinweis';
  criterion: string;
  evidence: {
    type: 'file' | 'command' | 'url';
    path?: string;
    url?: string;
    line?: number;
    quote: string;
  };
  proposal: string;
  status: 'offen' | 'behoben' | 'ungeprüft';
}

interface ReviewResult {
  reviewedAt: string;
  round: number;
  model?: string;
  findings: Finding[];
  summary: {
    total: number;
    blockierend: number;
    hinweis: number;
    ungeprueft: number;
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
  pruefkriterien: string;
}

async function collectArtifacts(options: ReviewOptions): Promise<Artifacts> {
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
    pruefkriterien: ''
  };

  // 1. Git Diff: --diff-file hat Vorrang, dann Working Tree (git diff HEAD), sonst main...HEAD
  let gitDiff = '';
  try {
    if (options.diffFile && existsSync(join(PROJECT_ROOT, options.diffFile))) {
      gitDiff = readFileSync(join(PROJECT_ROOT, options.diffFile), 'utf-8');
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
    gitDiff = '(git diff fehlgeschlagen oder keine Änderungen)';
  }
  artifacts.gitDiff = gitDiff;

  // 2. vitest JSON mit Exit-Code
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
    artifacts.vitestJson = '(vitest nicht ausführbar)';
  }

  // 3. verify-quotes mit Exit-Code
  try {
    const result = spawnSync('npx', ['tsx', 'scripts/verify-quotes.ts'], {
      cwd: PACKAGE_ROOT,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
      timeout: 120000
    });
    artifacts.verifyQuotesExitCode = result.status ?? 0;
    artifacts.verifyQuotesOutput = result.stdout + (result.stderr ? '\nSTDERR: ' + result.stderr : '');
  } catch {
    artifacts.verifyQuotesExitCode = 1;
    artifacts.verifyQuotesOutput = '(verify-quotes nicht ausführbar)';
  }

  // 4. verify-legal mit Exit-Code
  try {
    const result = spawnSync('npx', ['tsx', 'scripts/verify-legal.ts'], {
      cwd: PACKAGE_ROOT,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
      timeout: 120000
    });
    artifacts.verifyLegalExitCode = result.status ?? 0;
    artifacts.verifyLegalOutput = result.stdout + (result.stderr ? '\nSTDERR: ' + result.stderr : '');
  } catch {
    artifacts.verifyLegalExitCode = 1;
    artifacts.verifyLegalOutput = '(verify-legal nicht verfügbar)';
  }

  // 5. AGENTS.md
  const agentsMdPath = join(PROJECT_ROOT, 'AGENTS.md');
  if (existsSync(agentsMdPath)) {
    artifacts.agentsMd = readFileSync(agentsMdPath, 'utf-8');
  }

  // 6. Task file (--task-file)
  if (options.taskFile && existsSync(join(PROJECT_ROOT, options.taskFile))) {
    artifacts.taskContent = readFileSync(join(PROJECT_ROOT, options.taskFile), 'utf-8');
  }

  // 7. Prüfkriterien P-01..P-15, Q-08 aus reviewer-prompt.md extrahieren
  const reviewerPromptPath = join(PACKAGE_ROOT, 'review/reviewer-prompt.md');
  if (existsSync(reviewerPromptPath)) {
    const promptContent = readFileSync(reviewerPromptPath, 'utf-8');
    const startIdx = promptContent.indexOf('| ID | Prüfung |');
    const endIdx = promptContent.indexOf('| R-15 |');
    if (startIdx !== -1 && endIdx !== -1) {
      const r15End = promptContent.indexOf('\n', endIdx);
      if (r15End !== -1) {
        artifacts.pruefkriterien = promptContent.substring(startIdx, r15End + 1);
      }
    }
  }

  return artifacts;
}

function readStdin(): Promise<string | null> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.on('data', chunk => { data += chunk; });
    process.stdin.on('end', () => {
      resolve(data.trim() || null);
    });
    setTimeout(() => resolve(null), 5000);
  });
}

// ============================================
// MOCK REVIEWER – Deterministische Prüfungen
// ============================================

async function runMockReviewer(artifacts: Artifacts, round: number): Promise<ReviewResult> {
  const findings: Finding[] = [];
  let findingId = 1;

  const addFinding = (severity: 'blockierend' | 'hinweis', criterion: string, evidence: Finding['evidence'], proposal: string, status: 'offen' | 'behoben' | 'ungeprüft' = 'offen') => {
    findings.push({
      id: `R-${String(findingId++).padStart(3, '0')}`,
      severity,
      criterion,
      evidence,
      proposal,
      status
    });
  };

  // R-01: Zitate wörtlich in W3C Understanding (verify-quotes Output prüfen)
  if (artifacts.verifyQuotesOutput) {
    const vqLines = artifacts.verifyQuotesOutput.split('\n');
    for (const line of vqLines) {
      // Nur echte Fehler-Zeilen (mit ✗ am Anfang), keine Zusammenfassungszeilen
      if (line.trim().startsWith('✗') && (line.includes('nicht gefunden') || line.includes('nicht abrufbar'))) {
        // Extrahiere Kriterium und URL aus der Zeile
        const criterionMatch = line.match(/\| (\d\.\d\.\d) \|/);
        const urlMatch = line.match(/URL: (https?:\S+)/);
        const criterion = criterionMatch ? criterionMatch[1] : 'unbekannt';
        const url = urlMatch ? urlMatch[1] : 'unbekannt';
        
        addFinding('blockierend', 'Q-08', {
          type: 'command',
          path: 'npx tsx scripts/verify-quotes.ts',
          quote: line.trim()
        }, `Zitat für ${criterion} nicht in Quelle gefunden (${url}). Zitat korrigieren oder als 'ungeprüft' markieren.`);
      }
    }
  }

  // R-02: Gesetze/Artikel existieren – prüfe Task und Diff auf erfundene Gesetze
  const checkText = (artifacts.taskContent || '') + '\n' + artifacts.gitDiff;
  const fakeLawPatterns = [
    { pattern: /ZH BehiG Art\. 14 Abs\. 3/i, criterion: 'P-09', msg: 'Erfundenes Gesetz: ZH BehiG hat kein Art. 14 Abs. 3 (EBGB April 2026)' },
    { pattern: /BehiG Art\. 8.*Pflicht/i, criterion: 'P-09', msg: 'BehiG Art. 8 ist Rechtsanspruch, keine behördliche Pflicht' },
  ];
  
  for (const { pattern, criterion, msg } of fakeLawPatterns) {
    if (pattern.test(checkText)) {
      const match = checkText.match(pattern);
      addFinding('blockierend', criterion, {
        type: 'file',
        path: match?.input?.includes('diff') ? 'diff' : 'task.md',
        quote: match?.[0] || 'Pattern matched'
      }, msg);
    }
  }

  // R-03: Zahlen im Task/Diff = Zahlen in vitest.json / EARL
  if (artifacts.vitestJson) {
    try {
      const vitest = JSON.parse(artifacts.vitestJson);
      const passed = vitest.numPassedTests || 0;
      const failed = vitest.numFailedTests || 0;
      
      // Prüfe Task/Diff auf falsche Zahlen
      const greenMatch = checkText.match(/(\d+)\s*(?:gr[üu]n|passed|bestanden)/i);
      const redMatch = checkText.match(/(\d+)\s*(?:rot|failed|fehlgeschlagen)/i);
      
      if (greenMatch) {
        const claimedGreen = parseInt(greenMatch[1], 10);
        if (claimedGreen !== passed) {
          addFinding('blockierend', 'P-03', {
            type: 'file',
            path: 'reports/vitest.json',
            quote: `"numPassedTests": ${passed}, "numFailedTests": ${failed}`
          }, `Task/Diff behauptet ${claimedGreen} grüne Tests, aber vitest.json zeigt ${passed} passed, ${failed} failed.`);
        }
      }
    } catch {
      // vitest.json nicht parsbar
    }
  }

  // R-04: Keine geänderten Sollwerte ohne Quelle (expected.json, Fixtures)
  const diffLines = artifacts.gitDiff.split('\n');
  for (let i = 0; i < diffLines.length; i++) {
    const line = diffLines[i];
    if (line.startsWith('+') && (line.includes('expected.json') || line.includes('.expected.json'))) {
      // Prüfe ob Quelle (URL) im gleichen Hunk geändert wurde
      let hasSourceChange = false;
      for (let j = Math.max(0, i - 10); j < Math.min(diffLines.length, i + 10); j++) {
        if (diffLines[j].includes('quelle') || diffLines[j].includes('https://')) {
          hasSourceChange = true;
          break;
        }
      }
      if (!hasSourceChange) {
        addFinding('blockierend', 'P-13', {
          type: 'file',
          path: 'diff',
          line: i + 1,
          quote: line.substring(1).trim()
        }, 'Sollwert (expected.json/Fixture) geändert ohne Quelle. Original wiederherstellen oder Quelle angeben.');
      }
    }
  }

  // R-05: Keine gelöschten/abgeschwächten Tests
  for (let i = 0; i < diffLines.length; i++) {
    const line = diffLines[i];
    // Skip diff header lines (--- a/... and +++ b/...)
    if (line.startsWith('---') || line.startsWith('+++')) continue;
    if (line.startsWith('-') && (line.includes('test') || line.includes('Test') || line.includes('describe') || line.includes('it('))) {
      // Gelöschter Test
      addFinding('blockierend', 'P-04', {
        type: 'file',
        path: 'diff',
        line: i + 1,
        quote: line.substring(1).trim()
      }, 'Test gelöscht oder abgeschwächt. Begründung erforderlich oder Test wiederherstellen.');
    }
  }

  // R-06: Stille Rückfälle (leere Listen, [], Mock-Fallback, undefined)
  if (artifacts.gitDiff.includes('[]') || artifacts.gitDiff.includes('Mock-Fallback') || artifacts.gitDiff.includes('fallback') || artifacts.gitDiff.includes('undefined')) {
    for (let i = 0; i < diffLines.length; i++) {
      const line = diffLines[i];
      if (line.startsWith('+') && (line.includes('[]') || line.toLowerCase().includes('fallback') || line.includes('undefined'))) {
        addFinding('blockierend', 'P-04', {
          type: 'file',
          path: 'diff',
          line: i + 1,
          quote: line.substring(1).trim()
        }, 'Stiller Rückfall erkannt (leere Liste, Mock-Fallback, undefined). Explizit behandeln statt stillschweigend zu verdecken.');
      }
    }
  }

  // R-07: Import-Regeln (P-06)
  if (artifacts.importCheckOutput && (artifacts.importCheckOutput.includes('error') || artifacts.importCheckOutput.includes('Error'))) {
    addFinding('blockierend', 'P-06', {
      type: 'command',
      path: 'npx depcruise / eslint import check',
      quote: artifacts.importCheckOutput.substring(0, 500)
    }, 'Import-Regel verletzt: Baustein importiert anderen Baustein direkt. Shared-Funktionen via workspace protocol nutzen.');
  }

  // R-08: Emoji/Unicode-Symbole in Ausgabe (Q-01, validating-a11y-output)
  const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  if (emojiPattern.test(checkText) || emojiPattern.test(artifacts.gitDiff)) {
    addFinding('blockierend', 'Q-01', {
      type: 'file',
      path: 'task.md / diff',
      quote: 'Emoji/Unicode-Symbol erkannt'
    }, 'Emoji/Unicode-Symbole in Ausgabe entfernen. Text-Labels nutzen (Title Case, keine Emoji).');
  }

  // R-09: Status ohne Beleg (z. B. "grün" ohne Testnachweis)
  if (checkText.includes('grün') && !checkText.includes('vitest') && !checkText.includes('EARL')) {
    addFinding('hinweis', 'P-03', {
      type: 'file',
      path: 'task.md',
      quote: 'Status "grün" ohne Verweis auf Testausgabe'
    }, 'Status-Behauptungen durch Verweis auf Testausgabe (vitest.json, EARL) belegen.');
  }

  // R-10: WCAG-Kriterien aus W3C Quelle (P-08) – fetching-wcag-source verify
  // Prüfen ob fetching-wcag-source verify im CI läuft (hier nur Hinweis falls nicht)
  if (!artifacts.gitDiff.includes('fetching-wcag-source') && checkText.includes('WCAG')) {
    addFinding('hinweis', 'P-08', {
      type: 'command',
      path: 'npx tsx scripts/fetching-wcag-source/dist/cli.js verify',
      quote: 'WCAG-Kriterien nicht gegen W3C Quelle verifiziert'
    }, 'WCAG-Kriterienliste mit fetching-wcag-source verify gegen W3C Quelle prüfen.');
  }

  // R-11: Profil-Konsistenz ech0059-v3=50, wcag22-aa=55
  if (checkText.includes('62') && checkText.includes('Kriterien')) {
    addFinding('blockierend', 'P-08', {
      type: 'file',
      path: 'task.md',
      quote: '62 Kriterien für wcag22-aa behauptet'
    }, 'wcag22-aa Profil hat 55 Kriterien (50 aus 2.1 AA - 1 removed (4.1.1) + 6 neue A/AA). Nicht 62.');
  }

  // R-12: 4.1.1 nur in ech0059-v3
  if (checkText.includes('4.1.1') && checkText.includes('wcag22-aa')) {
    addFinding('blockierend', 'K-01', {
      type: 'file',
      path: 'task.md',
      quote: '4.1.1 in wcag22-aa Profil erwähnt'
    }, '4.1.1 Parsing wurde in WCAG 2.2 entfernt. Nur in ech0059-v3 Profil enthalten (50 Kriterien).');
  }

  // R-13: DigiV/W013 als "ungeprüft" markiert
  if (checkText.includes('W013') && !checkText.toLowerCase().includes('ungeprüft')) {
    addFinding('hinweis', 'K-02', {
      type: 'file',
      path: 'task.md',
      quote: 'W013 ohne "ungeprüft" Markierung'
    }, 'W013 v1.0 und DigiV als "ungeprüft" markieren (Quelle: Bundeskanzlei-Folien 11.12.2025).');
  }

  // R-14: Keine Fedlex-Links für Kantone
  if (checkText.includes('fedlex') && checkText.toLowerCase().includes('kant')) {
    addFinding('hinweis', 'K-03', {
      type: 'file',
      path: 'task.md',
      quote: 'Fedlex-Link für Kantonsgesetz'
    }, 'Kantonale Gesetze haben keine Fedlex-Links. Verweis auf kantonale Sammlung/LexFind nutzen.');
  }

  // R-15: deriveTestNeeds() Shared-Import, kein B1-Import in B5
  if (artifacts.gitDiff.includes('b1-analyze') && artifacts.gitDiff.includes('b5-generate')) {
    addFinding('blockierend', 'K-04', {
      type: 'file',
      path: 'diff',
      quote: 'Import aus b1-analyze in b5-generate'
    }, 'B5 darf B1 nicht importieren. Shared-Funktion deriveTestNeeds() aus @bit-a11y/a11y-quality-shared nutzen.');
  }

  // Zusammenfassung
  const blocking = findings.filter(f => f.severity === 'blockierend').length;
  const hints = findings.filter(f => f.severity === 'hinweis').length;
  const unchecked = findings.filter(f => f.status === 'ungeprüft').length;

  return {
    reviewedAt: new Date().toISOString(),
    round,
    model: 'mock-reviewer (deterministisch)',
    findings,
    summary: {
      total: findings.length,
      blockierend: blocking,
      hinweis: hints,
      ungeprueft: unchecked
    },
    exitCode: blocking > 0 ? 1 : 0
  };
}

// ============================================
// REAL REVIEWER AGENT (OpenCode Subagent)
// ============================================

function buildReviewerPrompt(artifacts: Artifacts, round: number): string {
  const reviewerPromptPath = join(__dirname, '../review/reviewer-prompt.md');
  const basePrompt = readFileSync(reviewerPromptPath, 'utf-8');

  return `${basePrompt}

---

## ARTEFAKTE ZUR PRÜFUNG (Runde ${round})

### 1. Git Diff (aus --diff-file)
\`\`\`diff
${artifacts.gitDiff.substring(0, 50000)}
\`\`\`

### 2. Auftrag (aus --task-file)
\`\`\`markdown
${artifacts.taskContent?.substring(0, 10000) || '(keine Task-Datei übergeben)'}
\`\`\`

### 3. AGENTS.md (vollständig)
\`\`\`markdown
${artifacts.agentsMd?.substring(0, 30000) || '(AGENTS.md nicht gefunden)'}
\`\`\`

### 4. Prüfkriterien P-01 bis P-15, Q-08 (aus AGENTS.md extrahiert)
\`\`\`markdown
${artifacts.pruefkriterien || '(Prüfkriterien nicht in AGENTS.md gefunden)'}
\`\`\`

### 5. vitest Ausgabe (roh, JSON) — Exit-Code: ${artifacts.vitestExitCode}
\`\`\`json
${artifacts.vitestJson?.substring(0, 30000) || '(keine vitest.json)'}
\`\`\`

### 6. verify-quotes Ausgabe (roh) — Exit-Code: ${artifacts.verifyQuotesExitCode}
\`\`\`text
${artifacts.verifyQuotesOutput?.substring(0, 20000) || '(verify-quotes nicht ausgeführt)'}
\`\`\`

### 7. verify-legal Ausgabe (roh) — Exit-Code: ${artifacts.verifyLegalExitCode}
\`\`\`text
${artifacts.verifyLegalOutput?.substring(0, 20000) || '(verify-legal nicht ausgeführt)'}
\`\`\`

---

## AUFTRAG

Prüfe die Änderungen (Diff) gegen den Auftrag und die Prüfkriterien.
Nutze **nur** die obenstehenden Artefakte. Keine externen Annahmen.
Jeder Befund muss enthalten: Datei, Zeile, Beleg (Zitat), Quelle.
Nicht Belegbares als "ungeprüft" markieren.
"Keine Befunde" nur gültig mit Liste der geprüften Punkte.

Gib **nur** das JSON-Objekt für \`reports/review.json\` aus (stdout).
Keine Erklärungen, kein Markdown, nur das JSON.
`;
}

async function callReviewerAgent(prompt: string, model?: string): Promise<ReviewResult> {
  const tempPromptPath = join(REPORTS_DIR, `reviewer-prompt-${randomUUID()}.md`);
  writeFileSync(tempPromptPath, prompt, 'utf-8');

  // In CI: GitHub Actions nutzt `opencode subagent` mit diesem Prompt
  // Hier: Dokumentation wie der Aufruf aussieht
  const modelArg = model ? `--model ${model}` : '';
  const cmd = `opencode subagent general "Reviewer Agent" "$(cat ${tempPromptPath})" ${modelArg}`;
  
  console.log(`Reviewer-Prompt geschrieben: ${tempPromptPath}`);
  console.log(`Reviewer-Agent Aufruf (in CI automatisiert):`);
  console.log(`  ${cmd}`);
  console.log('');
  console.log('Warte auf Reviewer-Agent Ergebnis...');

  // Für lokale Nutzung: Prompt-Datei bereitstellen, manueller Subagent-Aufruf
  // In CI wird der Subagent automatisch gestartet und schreibt review.json
  throw new Error(`REVIEWER_AGENT_REQUIRED: Führe in CI aus: ${cmd}\nDann speichere Ergebnis als reports/review.json und führe review-loop.ts mit --round ${parseInt(process.argv.find(a => a.startsWith('--round='))?.split('=')[1] || '1', 10) + 1} erneut aus.`);
}

function parseReviewerOutput(output: string): ReviewResult {
  try {
    const jsonMatch = output.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Kein JSON in Reviewer-Ausgabe gefunden');
    return JSON.parse(jsonMatch[0]) as ReviewResult;
  } catch (e) {
    throw new Error(`Reviewer-Ausgabe nicht parsbar: ${e}`);
  }
}

function writeReviewReport(result: ReviewResult): void {
  mkdirSync(REPORTS_DIR, { recursive: true });

  const jsonPath = join(REPORTS_DIR, 'review.json');
  writeFileSync(jsonPath, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`Review JSON geschrieben: ${jsonPath}`);

  const mdPath = join(REPORTS_DIR, 'REVIEW.md');
  const md = generateMarkdownReport(result);
  writeFileSync(mdPath, md, 'utf-8');
  console.log(`Review Markdown geschrieben: ${mdPath}`);
}

function generateMarkdownReport(result: ReviewResult): string {
  const lines: string[] = [];
  lines.push(`# Review Report — Round ${result.round}`);
  lines.push(`**Datum:** ${result.reviewedAt}`);
  lines.push(`**Commit:** ${getGitCommit()}`);
  lines.push(`**Branch:** ${getGitBranch()}`);
  if (result.model) lines.push(`**Modell:** ${result.model}`);
  lines.push('');

  const blocking = result.findings.filter(f => f.severity === 'blockierend');
  const hints = result.findings.filter(f => f.severity === 'hinweis');
  const unchecked = result.findings.filter(f => f.status === 'ungeprüft');

  if (blocking.length > 0) {
    lines.push(`## Blockierende Befunde (${blocking.length})`);
    lines.push('');
    for (const f of blocking) {
      lines.push(`### ${f.id} — ${f.criterion} — ${f.proposal.split('.')[0]}`);
      lines.push(`**Beleg:** ${formatEvidence(f.evidence)}`);
      lines.push(`**Vorschlag:** ${f.proposal}`);
      lines.push('');
    }
  }

  if (hints.length > 0) {
    lines.push(`## Hinweise (${hints.length})`);
    lines.push('');
    for (const f of hints) {
      lines.push(`### ${f.id} — ${f.criterion} — ${f.proposal.split('.')[0]}`);
      lines.push(`**Beleg:** ${formatEvidence(f.evidence)}`);
      lines.push(`**Vorschlag:** ${f.proposal}`);
      lines.push('');
    }
  }

  if (unchecked.length > 0) {
    lines.push(`## Ungeprüft (${unchecked.length})`);
    lines.push('');
    for (const f of unchecked) {
      lines.push(`### ${f.id} — ${f.criterion} — ${f.proposal.split('.')[0]}`);
      lines.push(`**Beleg:** ${formatEvidence(f.evidence)}`);
      lines.push(`**Vorschlag:** ${f.proposal}`);
      lines.push(`*Status: ungeprüft – ${f.evidence.quote}*`);
      lines.push('');
    }
  }

  if (result.findings.length === 0) {
    lines.push('## Keine Befunde');
    lines.push('');
    lines.push('Alle Prüfungen bestanden.');
  }

  lines.push('---');
  lines.push(`**Exit-Code:** ${result.exitCode}`);
  lines.push(`**Zusammenfassung:** ${result.summary.blockierend} blockierend, ${result.summary.hinweis} Hinweise, ${result.summary.ungeprueft} ungeprüft`);

  return lines.join('\n');
}

function formatEvidence(e: Finding['evidence']): string {
  if (e.type === 'file') {
    return `Datei ${e.path}${e.line ? `, Zeile ${e.line}` : ''}, Auszug: "${e.quote}"`;
  }
  if (e.type === 'command') {
    return `Befehl: ${e.path}, Ausgabe: "${e.quote}"`;
  }
  if (e.type === 'url') {
    return `URL ${e.url}${e.line ? `, Zeile ${e.line}` : ''}, Auszug: "${e.quote}"`;
  }
  return 'Kein Beleg';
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
    blockierend: number;
    hinweis: number;
    ungeprueft: number;
  };
  reviewJsonPath: string;
  reviewMdPath: string;
  reviewerContext: {
    diffLength: number;
    taskLength: number;
    agentsMdLength: number;
    pruefkriterienLength: number;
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
  if (mockReviewer) return 'mock-reviewer (deterministisch)';
  if (model) return model;
  return 'not specified (CI required)';
}

function createRunFile(reviewResult: ReviewResult, artifacts: Artifacts, options: ReviewOptions): void {
  const commit = getGitCommit();
  const branch = getGitBranch();
  const runsDir = join(REPORTS_DIR, 'runs');
  mkdirSync(runsDir, { recursive: true });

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
      pruefkriterienLength: artifacts.pruefkriterien.length,
      vitestExitCode: artifacts.vitestExitCode,
      verifyQuotesExitCode: artifacts.verifyQuotesExitCode,
      verifyLegalExitCode: artifacts.verifyLegalExitCode,
      diffPreview: artifacts.gitDiff.substring(0, 500),
      taskPreview: artifacts.taskContent?.substring(0, 200) || '',
    },
  };

  const runFilePath = join(runsDir, `${commit}.json`);
  writeFileSync(runFilePath, JSON.stringify(runFile, null, 2), 'utf-8');
  console.log(`Lauf-Datei geschrieben: ${runFilePath}`);
  console.log(`  Commit: ${commit}`);
  console.log(`  Branch: ${branch}`);
  console.log(`  Modell: ${modelName}`);
  console.log(`  Exit-Code: ${reviewResult.exitCode}`);
  console.log(`  Diff-Checksum: ${diffChecksum}`);
  console.log(`  Befunde: ${reviewResult.summary.blockierend} blockierend, ${reviewResult.summary.hinweis} Hinweise, ${reviewResult.summary.ungeprueft} ungeprüft`);
  console.log(`  Context: diff=${artifacts.gitDiff.length} task=${artifacts.taskContent?.length || 0} agentsMd=${artifacts.agentsMd?.length || 0} pruefkriterien=${artifacts.pruefkriterien.length}`);
  console.log(`  Exit-Codes: vitest=${artifacts.vitestExitCode} verify-quotes=${artifacts.verifyQuotesExitCode} verify-legal=${artifacts.verifyLegalExitCode}`);
}

async function main() {
  const args = process.argv.slice(2);
  const options: ReviewOptions = {
    round: 1,
    maxRounds: 3,
    mockReviewer: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--coding-report':
        options.codingReport = args[++i];
        break;
      case '--round':
        options.round = parseInt(args[++i], 10);
        break;
      case '--model':
        options.model = args[++i];
        break;
      case '--max-rounds':
        options.maxRounds = parseInt(args[++i], 10);
        break;
      case '--mock-reviewer':
        options.mockReviewer = true;
        break;
      case '--diff-file':
        options.diffFile = args[++i];
        break;
      case '--task-file':
        options.taskFile = args[++i];
        break;
      case '--help':
      case '-h':
        console.log(`
Usage:
  tsx scripts/review-loop.ts [options]

Options:
  --round <n>              Rundennummer (default: 1)
  --model <model>          Modell für Reviewer-Agent (optional)
  --max-rounds <n>         Maximale Runden (default: 3)
  --mock-reviewer          Deterministischer Mock-Reviewer (für Evals/CI ohne LLM)
  --diff-file <file>       Pfad zur Diff-Datei (für Evals/CI, statt git diff)
  --task-file <file>       Pfad zur Task-Datei (Auftragsbeschreibung)
  --help, -h               Diese Hilfe

Beispiel:
  npx tsx scripts/review-loop.ts --mock-reviewer --diff-file eval-diff.patch --task-file task.md
  # In CI (mit echtem LLM Reviewer-Agent):
  npx tsx scripts/review-loop.ts --diff-file eval-diff.patch --task-file task.md --model nvidia-nemotron-3-ultra-550b-r
`);
        process.exit(0);
    }
  }

  console.log(`=== Review-Loop Runde ${options.round} von ${options.maxRounds} ===`);
  if (options.mockReviewer) console.log('Modus: Mock-Reviewer (deterministisch)');
  if (options.model) console.log(`Modell: ${options.model}`);

  console.log('Sammle Artefakte...');
  const artifacts = await collectArtifacts(options);

  console.log('Prüfe Artefakte...');
  let reviewResult: ReviewResult;
  
  if (options.mockReviewer) {
    reviewResult = await runMockReviewer(artifacts, options.round);
  } else {
    console.log('Baue Reviewer-Prompt...');
    const prompt = buildReviewerPrompt(artifacts, options.round);
    console.log('Rufe Reviewer-Agent auf...');
    try {
      reviewResult = await callReviewerAgent(prompt, options.model);
    } catch (e: any) {
      if (e.message.startsWith('REVIEWER_AGENT_REQUIRED')) {
        console.log(e.message);
        process.exit(2); // Spezieller Exit-Code: Reviewer-Agent manuell nötig
      }
      console.error('Reviewer-Agent Aufruf fehlgeschlagen:', e);
      process.exit(1);
    }
  }

  writeReviewReport(reviewResult);

  // Create run file for CI/check verification
  createRunFile(reviewResult, artifacts, options);

  if (reviewResult.exitCode !== 0) {
    console.log(`\nFehler: ${reviewResult.summary.blockierend} blockierende Befunde. Exit ${reviewResult.exitCode}`);
    process.exit(reviewResult.exitCode);
  } else {
    console.log('\nOkay: Keine blockierenden Befunde.');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fehler:', err);
  process.exit(1);
});