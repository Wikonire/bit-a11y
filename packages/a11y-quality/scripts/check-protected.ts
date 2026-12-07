#!/usr/bin/env node
/**
 * check-protected.ts — Paket A3
 * Prüft, ob Dateien aus protected-paths.txt seit dem letzten GÜLTIG SIGNIERTEN freigabe-* Tag geändert wurden.
 * Exit 1 wenn geschützte Dateien geändert wurden ODER kein gültig signierter freigabe-* Tag existiert.
 * Nutzung: npx tsx scripts/check-protected.ts
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Find repo root by looking for protected-paths.txt or .git
function findRepoRoot(startDir: string): string {
  let current = startDir;
  while (current !== '/') {
    if (existsSync(join(current, 'protected-paths.txt')) || existsSync(join(current, '.git'))) {
      return current;
    }
    current = resolve(current, '..');
  }
  // Fallback: assume standard monorepo structure
  return resolve(__dirname, '..', '..', '..');
}

const REPO_ROOT = findRepoRoot(__dirname);

function getValidSignedFreigabeTags(): string[] {
  try {
    const tagsOutput = execSync('git tag -l "freigabe-*" --sort=-v:refname', {
      cwd: REPO_ROOT,
      encoding: 'utf-8',
    }).trim();

    if (!tagsOutput) return [];

    const tags = tagsOutput.split('\n').filter(t => t.length > 0);
    const validTags: string[] = [];

    for (const tag of tags) {
      try {
        // git tag -v verifies the GPG signature
        execSync(`git tag -v ${tag}`, {
          cwd: REPO_ROOT,
          encoding: 'utf-8',
          stdio: 'ignore',
        });
        validTags.push(tag);
      } catch {
        // Tag is not validly signed, skip
        console.log(`WARN: Tag ${tag} ist nicht gültig signiert (git tag -v fehlgeschlagen).`);
      }
    }

    return validTags;
  } catch {
    return [];
  }
}

function getChangedFiles(sinceTag: string): string[] {
  const cmd = `git diff --name-only ${sinceTag}...HEAD`;
  try {
    const output = execSync(cmd, { cwd: REPO_ROOT, encoding: 'utf-8' }).trim();
    return output ? output.split('\n').filter(f => f.length > 0) : [];
  } catch {
    return [];
  }
}

function loadProtectedPatterns(): string[] {
  const protectedPathsFile = join(REPO_ROOT, 'protected-paths.txt');
  const content = readFileSync(protectedPathsFile, 'utf-8');
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));
}

function matchPath(file: string, patterns: string[]): boolean {
  for (const pattern of patterns) {
    // Directory pattern (ends with /)
    if (pattern.endsWith('/')) {
      if (file.startsWith(pattern)) return true;
    }
    // Exact file match
    if (file === pattern) return true;
    // Glob pattern with *
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      if (regex.test(file)) return true;
    }
  }
  return false;
}

function main() {
  console.log('Protected Paths Check\n');

  const validTags = getValidSignedFreigabeTags();

  if (validTags.length === 0) {
    console.log('FEHLER: Kein gültig signierter freigabe-* Tag gefunden (git tag -v).');
    console.log('        Erstellen Sie einen signierten Tag: git tag -s freigabe-<name> -m "Nachricht"');
    process.exitCode = 1;
    return;
  }

  const lastTag = validTags[0];
  console.log(`Letzter gültig signierter freigabe-* Tag: ${lastTag}`);

  const changedFiles = getChangedFiles(lastTag);
  console.log(`Geaenderte Dateien seit ${lastTag}: ${changedFiles.length}`);

  const patterns = loadProtectedPatterns();
  console.log(`Geladene Schutzmuster: ${patterns.length}\n`);

  const protectedChanged = changedFiles.filter(file => matchPath(file, patterns));

  if (protectedChanged.length > 0) {
    console.log('GESCHUETZTE DATEIEN GEANDERT:');
    for (const file of protectedChanged) {
      console.log(`  - ${file}`);
    }
    console.log(`\nExit 1: Geschuetzte Dateien wurden seit ${lastTag} geandert.`);
    process.exitCode = 1;
  } else {
    console.log('Keine geschuetzten Dateien geandert.');
    console.log('Exit 0');
    process.exitCode = 0;
  }
}

main();