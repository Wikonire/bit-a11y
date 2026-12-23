#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – build-all.ts
 * Builds all packages in dependency order.
 * Aborts on the first failing package build.
 */

import { join } from 'path';
import { runCommand } from './run-command.js';
import { REPO_ROOT } from './script-paths.js';

const PACKAGES = [
  'packages/a11y-quality/skills/shared',
  'packages/fedlex-lookup',
  'packages/a11y-quality/skills/act-lookup',
  'packages/a11y-quality/skills/accessible-cli-output',
  'packages/a11y-quality/skills/fetching-wcag-source',
  'packages/a11y-quality/skills/validating-a11y-output',
  'packages/a11y-quality/skills/accessible-story-writer',
  'packages/a11y-quality/skills/advising-a11y-obligations',
  'packages/a11y-quality/skills/guidepup',
  'packages/a11y-quality/skills/checking-screen-reader-support',
  'packages/a11y-quality/skills/recording-a11y-results',
  'packages/a11y-quality/skills/explaining-a11y-results',
  'packages/a11y-quality/skills/writing-manual-sr-scripts',
  'packages/a11y-quality/skills/writing-a11y-tests',
  'packages/a11y-quality/skills/auditing-accessibility',
  'packages/a11y-quality',
  'packages/a11y-quality/schematics/ci-cd',
  'packages/a11y-quality/skills/mcp-aggregator',
];

for (const packagePath of PACKAGES) {
  console.log(`Building ${packagePath}`);

  const { exitCode } = runCommand('build-all', 'npm', ['run', 'build'], join(REPO_ROOT, packagePath));
  if (exitCode !== 0) {
    console.error(`Build failed in ${packagePath} (Exit ${exitCode}).`);
    process.exit(exitCode);
  }
}
