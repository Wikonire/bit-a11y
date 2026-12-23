#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – typecheck-skills.ts
 * Runs the typecheck script of every skill package that declares one,
 * in alphabetical order. Aborts on the first failing typecheck.
 */

import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { runCommand } from './run-command.js';
import { listSkillDirs } from './script-paths.js';

for (const { name, dir: skillDir } of listSkillDirs()) {
  const packageJsonPath = join(skillDir, 'package.json');
  if (!existsSync(packageJsonPath)) continue;

  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8')) as {
    scripts?: Record<string, string>;
  };
  if (packageJson.scripts?.['typecheck'] === undefined) continue;

  console.log(`Typechecking skills/${name}`);

  const { exitCode } = runCommand('typecheck-skills', 'npm', ['run', 'typecheck'], skillDir);
  if (exitCode !== 0) {
    console.error(`Typecheck failed in skills/${name} (Exit ${exitCode}).`);
    process.exit(exitCode);
  }
}
