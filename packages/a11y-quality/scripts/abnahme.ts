// packages/a11y-quality/scripts/abnahme.ts
// Aufruf (im Ordner packages/a11y-quality): npm run abnahme -- <skill>
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Diese Datei liegt in packages/a11y-quality/scripts, ROOT ist packages/a11y-quality
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = join(ROOT, 'vitest-skill.json');
const results: { name: string; code: number }[] = [];

function run(name: string, args: string[]): void {
  const r = spawnSync('npx', args, { cwd: ROOT, encoding: 'utf-8', maxBuffer: 20 * 1024 * 1024 });
  const code = r.status ?? 1;
  console.log(`=== ${name} (exit ${code}) ===`);
  if (r.stdout) console.log(r.stdout);
  if (r.stderr) console.log(r.stderr);
  if (r.error) console.log(`Startfehler: ${r.error.message}`);
  results.push({ name, code });
}

const skill = process.argv[2];
if (!skill) {
  console.log('Aufruf: npm run abnahme -- <skill>');
  process.exit(1);
}
const skillDir = join(ROOT, 'skills', skill);
if (!existsSync(skillDir)) {
  console.log(`Skill nicht gefunden: ${skillDir}`);
  process.exit(1);
}

// 1. Tests, alte Ergebnisse vorher löschen
rmSync(REPORT, { force: true });
run('vitest', ['vitest', 'run', '--reporter=json', `--outputFile=${REPORT}`, `skills/${skill}/test`]);

console.log('=== vitest Ergebnisse ===');
if (!existsSync(REPORT)) {
  console.log('keine Ergebnisse');
  results.push({ name: 'vitest-ergebnisse', code: 1 });
} else {
  const data = JSON.parse(readFileSync(REPORT, 'utf-8'));
  console.log(`Tests gesamt: ${data.numTotalTests}`);
  console.log(`bestanden: ${data.numPassedTests}`);
  console.log(`fehlgeschlagen: ${data.numFailedTests}`);
  for (const file of data.testResults ?? []) {
    for (const a of file.assertionResults ?? []) {
      console.log(`${a.status}: ${a.fullName}`);
      for (const msg of a.failureMessages ?? []) console.log(`  ${msg.split('\n')[0]}`);
    }
  }
  if (!data.numTotalTests) results.push({ name: 'vitest-anzahl-null', code: 1 });
}

// 2. Schutz und Recht
run('check-protected', ['tsx', 'scripts/check-protected.ts']);
run('verify-legal', ['tsx', 'scripts/verify-legal.ts']);

// 3. Lint
run('lint-src', ['eslint', `skills/${skill}/src`, '--ext', '.ts']);
run('lint-test', ['eslint', `skills/${skill}/test`, '--ext', '.ts']);

console.log('=== EXIT CODES ===');
for (const r of results) console.log(`${r.name}: ${r.code}`);
process.exit(results.some((r) => r.code !== 0) ? 1 : 0);