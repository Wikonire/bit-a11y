#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – install-all.ts
 * Installs dependencies (npm ci) for all packages in the repository.
 * The repository root must already be installed because it provides tsx and husky.
 * Aborts on the first failing install.
 */

import { existsSync, readdirSync } from 'fs';
import { join } from 'path';
import { runCommand } from './run-command.js';
import { REPO_ROOT } from './script-paths.js';

const PACKAGES = [
  'packages/a11y-quality',
  'packages/fedlex-lookup',
  'packages/a11y-quality/schematics/ci-cd',
];

const skillsDir = join(REPO_ROOT, 'packages', 'a11y-quality', 'skills');
const skillEntries = readdirSync(skillsDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .sort((first, second) => first.name.localeCompare(second.name));

for (const entry of skillEntries) {
  const packagePath = `packages/a11y-quality/skills/${entry.name}`;
  if (existsSync(join(REPO_ROOT, packagePath, 'package.json'))) {
    PACKAGES.push(packagePath);
  }
}

for (const packagePath of PACKAGES) {
  const packageDir = join(REPO_ROOT, packagePath);
  console.log(`Installing ${packageDir}`);

  const { exitCode } = runCommand('install-all', 'npm', ['ci', '--no-audit', '--no-fund'], packageDir);
  if (exitCode !== 0) {
    console.error(`Install failed in ${packagePath} (Exit ${exitCode}).`);
    process.exit(exitCode);
  }
}
