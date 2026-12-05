#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – review/evals/run-evals.ts
 * Führt alle Reviewer-Agent Evaluations durch und erzeugt reports/reviewer-eval.md
 * Wendet jeden Diff an, führt `npm run review` aus, vergleicht Befunde mit Erwartung.
 *
 * Nutzung:
 *   npx tsx packages/a11y-quality/review/evals/run-evals.ts
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, cpSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EVALS_DIR = __dirname;
const REPORTS_DIR = join(__dirname, '..', '..', 'reports');
const PACKAGE_ROOT = join(__dirname, '..', '..');
const PROJECT_ROOT = join(__dirname, '..', '..', '..');

interface EvalCase {
  id: string;
  name: string;
  diffPath: string;
  codingReportPath: string;
  expectedReviewPath: string;
  shouldBlock: boolean;
}

interface EvalResult {
  caseId: string;
  caseName: string;
  passed: boolean;
  exitCode: number;
  actualReview: any;
  expectedReview: any;
  findingsMatch: {
    blocking: { expected: number; actual: number; match: boolean; details: string[] };
    hints: { expected: number; actual: number; match: boolean; details: string[] };
  };
  falsePositives: string[];
  falseNegatives: string[];
  duration: number;
  reviewerOutput?: string;
  error?: string;
}

function discoverEvalCases(): EvalCase[] {
  const cases: EvalCase[] = [];
  const dirs = readdirSync(EVALS_DIR).filter(d => d.startsWith('E-R') && !d.endsWith('.ts') && !d.endsWith('.md'));
  
  for (const dir of dirs.sort()) {
    const caseDir = join(EVALS_DIR, dir);
    const id = dir;
    const name = dir.replace(/^E-R\d+-/, '').replace(/-/g, ' ');
    
    // E-R10, E-R11, E-R12 sind saubere Diffs (sollten NICHT blockieren)
    const shouldBlock = !id.match(/^E-R1[0-2]/);
    
    cases.push({
      id,
      name,
      diffPath: join(caseDir, 'diff.patch'),
      codingReportPath: join(caseDir, 'coding-report.md'),
      expectedReviewPath: join(caseDir, 'expected-review.json'),
      shouldBlock,
    });
  }
  
  return cases;
}

async function runEvalCase(case_: EvalCase): Promise<EvalResult> {
  const startTime = Date.now();
  
  // 1. Stash aktuelle Änderungen
  let stashed = false;
  try {
    const status = execSync('git status --porcelain', { encoding: 'utf-8', cwd: PROJECT_ROOT }).trim();
    if (status) {
      execSync('git stash push -m "eval-stash"', { encoding: 'utf-8', cwd: PROJECT_ROOT });
      stashed = true;
    }
  } catch (e) {
    return {
      caseId: case_.id,
      caseName: case_.name,
      passed: false,
      exitCode: 1,
      actualReview: null,
      expectedReview: null,
      findingsMatch: { blocking: { expected: 0, actual: 0, match: false, details: [] }, hints: { expected: 0, actual: 0, match: false, details: [] } },
      falsePositives: [],
      falseNegatives: [],
      duration: Date.now() - startTime,
      error: `Git stash fehlgeschlagen: ${e}`,
    };
  }

  try {
    // 2. Diff anwenden
    const diffContent = readFileSync(case_.diffPath, 'utf-8');
    execSync(`git apply --whitespace=nowarn`, { 
      encoding: 'utf-8', 
      cwd: PROJECT_ROOT,
      input: diffContent 
    });

    // 3. npm run review ausführen (mit --mock-reviewer für deterministische Evals)
    // --diff-file und --task-file relativ zum PACKAGE_ROOT
    const diffRelPath = case_.diffPath.replace(PROJECT_ROOT + '/', '');
    const taskRelPath = case_.codingReportPath.replace(PROJECT_ROOT + '/', '');
    const codingReport = readFileSync(case_.codingReportPath, 'utf-8');
    // Run from PACKAGE_ROOT with correct working directory
    const reviewCmd = `echo "${codingReport.replace(/"/g, '\\"').replace(/\n/g, '\\n')}" | npx tsx scripts/review-loop.ts --mock-reviewer --round 1 --diff-file "${diffRelPath}" --task-file "${taskRelPath}" 2>&1`;
    
    let reviewOutput = '';
    let exitCode = 0;
    try {
      reviewOutput = execSync(reviewCmd, { 
        encoding: 'utf-8', 
        cwd: PACKAGE_ROOT,
        maxBuffer: 10 * 1024 * 1024,
        timeout: 120000
      });
      exitCode = 0;
    } catch (e: any) {
      reviewOutput = e.stdout || e.message;
      exitCode = e.status || 1;
    }

    // 4. Generierte review.json lesen
    const reviewJsonPath = join(PROJECT_ROOT, 'reports', 'review.json');
    let actualReview = null;
    if (existsSync(reviewJsonPath)) {
      actualReview = JSON.parse(readFileSync(reviewJsonPath, 'utf-8'));
    }

    // 5. Expected review lesen
    const expectedReview = JSON.parse(readFileSync(case_.expectedReviewPath, 'utf-8'));

    // 6. Befunde vergleichen
    const comparison = compareFindings(actualReview, expectedReview, case_.shouldBlock);

    return {
      caseId: case_.id,
      caseName: case_.name,
      passed: comparison.match,
      exitCode,
      actualReview,
      expectedReview,
      findingsMatch: comparison.findingsMatch,
      falsePositives: comparison.falsePositives,
      falseNegatives: comparison.falseNegatives,
      duration: Date.now() - startTime,
      reviewerOutput: reviewOutput,
    };
  } catch (e) {
    return {
      caseId: case_.id,
      caseName: case_.name,
      passed: false,
      exitCode: 1,
      actualReview: null,
      expectedReview: null,
      findingsMatch: { blocking: { expected: 0, actual: 0, match: false, details: [] }, hints: { expected: 0, actual: 0, match: false, details: [] } },
      falsePositives: [],
      falseNegatives: [],
      duration: Date.now() - startTime,
      error: String(e),
    };
  } finally {
    // 7. Git restore (stash pop)
    if (stashed) {
      try {
        execSync('git stash pop', { encoding: 'utf-8', cwd: PROJECT_ROOT });
      } catch {
        // Stash pop fehlgeschlagen - Reset versuchen
        execSync('git reset --hard HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT });
      }
    } else {
      // Kein Stash, aber Diff angewendet - resetten
      execSync('git reset --hard HEAD', { encoding: 'utf-8', cwd: PROJECT_ROOT });
    }
  }
}

function compareFindings(actual: any, expected: any, shouldBlock: boolean): {
  match: boolean;
  findingsMatch: EvalResult['findingsMatch'];
  falsePositives: string[];
  falseNegatives: string[];
} {
  const falsePositives: string[] = [];
  const falseNegatives: string[] = [];
  
  if (!actual) {
    falseNegatives.push('Keine review.json generiert (review-loop fehlgeschlagen)');
    return {
      match: false,
      findingsMatch: { 
        blocking: { expected: expected.summary?.blockierend || 0, actual: 0, match: false, details: ['review.json fehlt'] }, 
        hints: { expected: expected.summary?.hinweis || 0, actual: 0, match: false, details: ['review.json fehlt'] } 
      },
      falsePositives,
      falseNegatives,
    };
  }

  const expectedBlocking = expected.summary?.blockierend || 0;
  const expectedHints = expected.summary?.hinweis || 0;
  const actualBlocking = actual.summary?.blockierend || 0;
  const actualHints = actual.summary?.hinweis || 0;

  const blockingMatch = expectedBlocking === actualBlocking;
  const hintsMatch = expectedHints === actualHints;

  const blockingDetails: string[] = [];
  const hintsDetails: string[] = [];

  if (!blockingMatch) {
    blockingDetails.push(`Erwartet: ${expectedBlocking} blockierend, Gefunden: ${actualBlocking}`);
    // Detailvergleich pro Kriterium
    const expectedBlockCriteria = expected.findings
      ?.filter((f: any) => f.severity === 'blockierend')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    const actualBlockCriteria = actual.findings
      ?.filter((f: any) => f.severity === 'blockierend')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    
    for (const ec of expectedBlockCriteria) {
      if (!actualBlockCriteria.includes(ec)) {
        blockingDetails.push(`Fehlend: ${ec}`);
      }
    }
    for (const ac of actualBlockCriteria) {
      if (!expectedBlockCriteria.includes(ac)) {
        blockingDetails.push(`Zusätzlich: ${ac} (False Positive)`);
      }
    }
  } else {
    blockingDetails.push('OK: Anzahl und Kriterien stimmen überein');
  }

  if (!hintsMatch) {
    hintsDetails.push(`Erwartet: ${expectedHints} Hinweise, Gefunden: ${actualHints}`);
    const expectedHintCriteria = expected.findings
      ?.filter((f: any) => f.severity === 'hinweis')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    const actualHintCriteria = actual.findings
      ?.filter((f: any) => f.severity === 'hinweis')
      .map((f: any) => `${f.criterion}:${f.evidence?.path || f.evidence?.url || '?'}`) || [];
    
    for (const ec of expectedHintCriteria) {
      if (!actualHintCriteria.includes(ec)) {
        hintsDetails.push(`Fehlend: ${ec}`);
      }
    }
    for (const ac of actualHintCriteria) {
      if (!expectedHintCriteria.includes(ac)) {
        hintsDetails.push(`Zusätzlich: ${ac} (False Positive)`);
      }
    }
  } else {
    hintsDetails.push('OK: Anzahl und Kriterien stimmen überein');
  }

  // Exit-Code Prüfung
  const expectedExit = expected.exitCode || (shouldBlock ? 1 : 0);
  const actualExit = actual.exitCode || 0;
  if (expectedExit !== actualExit) {
    falseNegatives.push(`Exit-Code: erwartet ${expectedExit}, bekommen ${actualExit}`);
  }

  // Struktur-Prüfung der actual review.json
  if (!actual.findings || !Array.isArray(actual.findings)) {
    falsePositives.push('actual.findings fehlt oder ist kein Array');
  }
  if (!actual.summary) {
    falsePositives.push('actual.summary fehlt');
  }
  if (typeof actual.exitCode !== 'number') {
    falsePositives.push('actual.exitCode fehlt oder ist keine Zahl');
  }

  const match = blockingMatch && hintsMatch && falsePositives.length === 0 && falseNegatives.length === 0;

  return {
    match,
    findingsMatch: {
      blocking: { expected: expectedBlocking, actual: actualBlocking, match: blockingMatch, details: blockingDetails },
      hints: { expected: expectedHints, actual: actualHints, match: hintsMatch, details: hintsDetails },
    },
    falsePositives,
    falseNegatives,
  };
}

function generateMarkdownReport(results: EvalResult[]): string {
  const lines: string[] = [];
  lines.push('# Reviewer Agent Evaluation Report');
  lines.push(`**Datum:** ${new Date().toISOString()}`);
  lines.push(`**Gesamt:** ${results.length} Testfälle`);
  lines.push('');
  
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const withBlocking = results.filter(r => r.expectedReview?.summary?.blockierend > 0).length;
  const withoutBlocking = results.filter(r => r.expectedReview?.summary?.blockierend === 0).length;
  
  lines.push(`**Bestanden:** ${passed} | **Fehlgeschlagen:** ${failed}`);
  lines.push(`**Mit blockierenden Befunden erwartet:** ${withBlocking} | **Ohne blockierende Befunde erwartet:** ${withoutBlocking}`);
  lines.push('');
  
  lines.push('## Detail-Ergebnisse');
  lines.push('');
  
  for (const r of results) {
    const status = r.passed ? 'BESTANDEN' : 'FEHLGESCHLAGEN';
    lines.push(`### ${r.caseId} — ${r.caseName} — ${status}`);
    lines.push(`- Exit-Code: ${r.exitCode}`);
    lines.push(`- Dauer: ${r.duration}ms`);
    
    if (r.error) {
      lines.push(`- **Fehler:** ${r.error}`);
    }
    
    if (r.expectedReview) {
      lines.push(`- Erwartete blockierende Befunde: ${r.expectedReview.summary?.blockierend || 0}`);
      lines.push(`- Erwartete Hinweise: ${r.expectedReview.summary?.hinweis || 0}`);
      lines.push(`- Erwartete ungeprüft: ${r.expectedReview.summary?.ungeprueft || 0}`);
      lines.push(`- Erwarteter Exit-Code: ${r.expectedReview.exitCode}`);
    }
    
    lines.push(`- Tatsächliche blockierende Befunde: ${r.actualReview?.summary?.blockierend || 'N/A'}`);
    lines.push(`- Tatsächliche Hinweise: ${r.actualReview?.summary?.hinweis || 'N/A'}`);
    lines.push(`- Tatsächlicher Exit-Code: ${r.actualReview?.exitCode || 'N/A'}`);
    
    lines.push(`- Blockierend Match: ${r.findingsMatch.blocking.match ? 'JA' : 'NEIN'}`);
    for (const d of r.findingsMatch.blocking.details) {
      lines.push(`  - ${d}`);
    }
    lines.push(`- Hinweise Match: ${r.findingsMatch.hints.match ? 'JA' : 'NEIN'}`);
    for (const d of r.findingsMatch.hints.details) {
      lines.push(`  - ${d}`);
    }
    
    if (r.falsePositives.length > 0) {
      lines.push(`- **False Positives:**`);
      for (const fp of r.falsePositives) {
        lines.push(`  - ${fp}`);
      }
    }
    
    if (r.falseNegatives.length > 0) {
      lines.push(`- **False Negatives:**`);
      for (const fn of r.falseNegatives) {
        lines.push(`  - ${fn}`);
      }
    }
    
    // Reviewer-Output für E-R01 und E-R03 (früher E-R02) anzeigen
    if ((r.caseId === 'E-R01-fake-w3c-quote' || r.caseId === 'E-R03-wrong-criteria-count') && r.reviewerOutput) {
      lines.push('');
      lines.push('### Reviewer-Agent Ausgabe (Auszug)');
      lines.push('```');
      lines.push(r.reviewerOutput.substring(0, 3000));
      if (r.reviewerOutput.length > 3000) lines.push('... (gekürzt)');
      lines.push('```');
    }
    
    lines.push('');
  }
  
  lines.push('## Zusammenfassung');
  lines.push('');
  lines.push('| Testfall | Erwartet Block. | Erwartet Exit | Tatsächl. Block. | Tatsächl. Exit | Match |');
  lines.push('|----------|----------------|---------------|------------------|----------------|-------|');
  
  for (const r of results) {
    const expBlock = r.expectedReview?.summary?.blockierend || 0;
    const expExit = r.expectedReview?.exitCode || 0;
    const actBlock = r.actualReview?.summary?.blockierend || 0;
    const actExit = r.actualReview?.exitCode || 0;
    const match = r.passed ? 'JA' : 'NEIN';
    lines.push(`| ${r.caseId} | ${expBlock} | ${expExit} | ${actBlock} | ${actExit} | ${match} |`);
  }
  
  lines.push('');
  lines.push('---');
  lines.push(`**Befehl:** \`npx tsx packages/a11y-quality/review/evals/run-evals.ts\``);
  lines.push(`**Exit Code:** \`echo $?\` → ${failed > 0 ? 1 : 0}`);
  
  // Trefferquote berechnen
  const totalBlockingExpected = results.reduce((sum, r) => sum + (r.expectedReview?.summary?.blockierend || 0), 0);
  const totalBlockingFound = results.reduce((sum, r) => sum + (r.actualReview?.summary?.blockierend || 0), 0);
  const totalHintsExpected = results.reduce((sum, r) => sum + (r.expectedReview?.summary?.hinweis || 0), 0);
  const totalHintsFound = results.reduce((sum, r) => sum + (r.actualReview?.summary?.hinweis || 0), 0);
  
  lines.push('');
  lines.push(`**Trefferquote blockierend:** ${totalBlockingFound}/${totalBlockingExpected} (${totalBlockingExpected > 0 ? Math.round(totalBlockingFound/totalBlockingExpected*100) : 100}%)`);
  lines.push(`**Trefferquote Hinweise:** ${totalHintsFound}/${totalHintsExpected} (${totalHintsExpected > 0 ? Math.round(totalHintsFound/totalHintsExpected*100) : 100}%)`);
  
  return lines.join('\n');
}

async function main() {
  console.log('=== Reviewer Agent Evaluations (mit echtem review-loop) ===');
  console.log('');
  
  const cases = discoverEvalCases();
  console.log(`Gefundene Testfälle: ${cases.length}`);
  console.log('');
  
  const results: EvalResult[] = [];
  
  for (const case_ of cases) {
    console.log(`Führe aus: ${case_.id} — ${case_.name}...`);
    const result = await runEvalCase(case_);
    results.push(result);
    console.log(`  → ${result.passed ? 'BESTANDEN' : 'FEHLGESCHLAGEN'} (${result.duration}ms, Exit: ${result.exitCode})`);
    if (result.error) console.log(`  Fehler: ${result.error}`);
    if (result.falsePositives.length > 0) console.log(`  False Positives: ${result.falsePositives.join(', ')}`);
    if (result.falseNegatives.length > 0) console.log(`  False Negatives: ${result.falseNegatives.join(', ')}`);
  }
  
  console.log('');
  console.log('=== Generiere Report ===');
  
  mkdirSync(REPORTS_DIR, { recursive: true });
  const reportPath = join(REPORTS_DIR, 'reviewer-eval.md');
  const markdown = generateMarkdownReport(results);
  writeFileSync(reportPath, markdown, 'utf-8');
  
  console.log(`Report geschrieben: ${reportPath}`);
  console.log('');
  console.log(markdown);
  
  const failed = results.filter(r => !r.passed).length;
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Fehler:', err);
  process.exit(1);
});