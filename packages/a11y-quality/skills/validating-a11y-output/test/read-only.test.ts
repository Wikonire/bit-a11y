import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { createValidatingA11yOutputSkill } from '../src/index.js';

const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

describe('validating read-only enforcement', () => {
  it('does not modify files through validate_output even if fix:true is passed', async () => {
    const dir = mkdtempSync(join(__dirname, '.tmp-readonly-'));
    dirs.push(dir);
    const file = join(dir, 'sample.md');
    writeFileSync(file, 'DONE');
    const skill = createValidatingA11yOutputSkill();
    await skill.validateOutputTool({ paths: [file], fix: true });
    expect(readFileSync(file, 'utf-8')).toBe('DONE');
  });

  it('does not modify files through the public validate method', async () => {
    const dir = mkdtempSync(join(__dirname, '.tmp-readonly-'));
    dirs.push(dir);
    const file = join(dir, 'sample2.md');
    writeFileSync(file, 'DONE');
    const skill = createValidatingA11yOutputSkill();
    await skill.validate({ paths: [file], fix: true });
    expect(readFileSync(file, 'utf-8')).toBe('DONE');
  });
});
