#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – post-checkout.ts
 * Runs npm ci after branch switches to keep dependencies in sync.
 * Invoked by .husky/post-checkout with the git hook arguments.
 */

import { join } from 'path';
import { runCommand } from './run-command.js';
import { REPO_ROOT } from './script-paths.js';

const branchCheckoutFlag = process.argv[4] ?? '0';
if (branchCheckoutFlag !== '1') {
  process.exit(0);
}

const a11yQualityDir = join(REPO_ROOT, 'packages', 'a11y-quality');
console.log('Post-checkout: Running npm ci in packages/a11y-quality');

const { exitCode } = runCommand('post-checkout', 'npm', ['ci'], a11yQualityDir);
process.exit(exitCode);
