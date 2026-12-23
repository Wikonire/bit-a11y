#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – lint-skills.ts
 * Runs the lint script of every skill package in alphabetical order.
 * Aborts on the first failing skill lint.
 */

import { existsSync } from 'fs';
import { join } from 'path';
import { runCommand } from './run-command.js';
import { listSkillDirs } from './script-paths.js';

for (const { name, dir: skillDir } of listSkillDirs()) {
  if (!existsSync(join(skillDir, 'package.json'))) continue;

  console.log(`Linting skills/${name}`);

  const { exitCode } = runCommand('lint-skills', 'npm', ['run', 'lint'], skillDir);
  if (exitCode !== 0) {
    console.error(`Lint failed in skills/${name} (Exit ${exitCode}).`);
    process.exit(exitCode);
  }
}
