#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – check-imports.ts
 * Runs the no-restricted-imports check for every skill package that has a src directory.
 * Uses the skill's .eslintrc.imports.json, or the package-level config as fallback.
 * Reports all failing skills and exits 1 if at least one skill violates an import rule.
 */

import { existsSync } from 'fs';
import { join } from 'path';
import { runCommand } from './run-command.js';
import { listSkillDirs } from './script-paths.js';

let failed = false;

for (const { name, dir: skillDir } of listSkillDirs()) {
  if (!existsSync(join(skillDir, 'package.json')) || !existsSync(join(skillDir, 'src'))) {
    continue;
  }

  const hasOwnConfig = existsSync(join(skillDir, '.eslintrc.imports.json'));
  const configPath = hasOwnConfig ? '.eslintrc.imports.json' : '../../.eslintrc.imports.json';

  console.log(`Checking imports in skills/${name}`);

  const { exitCode, stdout, stderr } = runCommand(
    'Import check error',
    'npx',
    ['--no-install', 'eslint', 'src', '--ext', '.ts', '--no-eslintrc', '-c', configPath],
    skillDir,
    { capture: true, maxBuffer: 10 * 1024 * 1024, timeout: 120000 }
  );
  const output = `${stdout}${stderr}`;
  if (output.length > 0) {
    process.stdout.write(output);
  }

  if (exitCode !== 0) {
    console.error(`Import check error: skills/${name} (Exit ${exitCode}).`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}
