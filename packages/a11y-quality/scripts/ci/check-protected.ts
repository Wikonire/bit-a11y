#!/usr/bin/env node
/**
 * check-protected.ts — Package A3
 * Checks whether files from protected-paths.txt were changed since the last VALIDLY SIGNED approval-* tag.
 * Exit 1 if protected files were changed OR no validly signed approval-* tag exists.
 * Usage: npx tsx scripts/ci/check-protected.ts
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

function getValidSignedApprovalTags(): string[] {
  try {
    const tagsOutput = execSync('git tag -l "approval-*" --sort=-v:refname', {
      cwd: REPO_ROOT,
      encoding: 'utf-8',
    }).trim();

    if (!tagsOutput) return [];

    const tags = tagsOutput.split('\n').filter(line => line.length > 0);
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
        console.log(`WARN: Tag ${tag} is not validly signed (git tag -v failed).`);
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
    return output ? output.split('\n').filter(line => line.length > 0) : [];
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

  const validTags = getValidSignedApprovalTags();

  if (validTags.length === 0) {
    console.log('ERROR: No validly signed approval-* tag found (git tag -v).');
    console.log('       Create a signed tag: git tag -s approval-<name> -m "Message"');
    process.exitCode = 1;
    return;
  }

  const lastTag = validTags[0];
  console.log(`Last validly signed approval-* tag: ${lastTag}`);

  const changedFiles = getChangedFiles(lastTag);
  console.log(`Changed files since ${lastTag}: ${changedFiles.length}`);

  const patterns = loadProtectedPatterns();
  console.log(`Loaded protection patterns: ${patterns.length}\n`);

  const protectedChanged = changedFiles.filter(file => matchPath(file, patterns));

  if (protectedChanged.length > 0) {
    console.log('PROTECTED FILES CHANGED:');
    for (const file of protectedChanged) {
      console.log(`  - ${file}`);
    }
    console.log(`\nExit 1: Protected files were changed since ${lastTag}.`);
    process.exitCode = 1;
  } else {
    console.log('No protected files changed.');
    console.log('Exit 0');
    process.exitCode = 0;
  }
}

main();