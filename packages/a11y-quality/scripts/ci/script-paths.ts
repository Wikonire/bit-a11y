/**
 * @bit-a11y/a11y-quality – script-paths.ts
 * Shared paths and skill discovery for CI helper scripts.
 */

import { readdirSync } from 'fs';
import { dirname, join, resolve } from 'path';

const __dirname = dirname(resolve(process.argv[1] ?? process.cwd()));

export const PACKAGE_ROOT = join(__dirname, '..', '..');
export const REPO_ROOT = join(PACKAGE_ROOT, '..', '..');
export const SKILLS_DIR = join(PACKAGE_ROOT, 'skills');

export function listSkillDirs(): Array<{ name: string; dir: string }> {
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .sort((first, second) => first.name.localeCompare(second.name))
    .map(entry => ({ name: entry.name, dir: join(SKILLS_DIR, entry.name) }));
}
