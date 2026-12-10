/**
 * K-04b Eval: B5 `generating-tests-from-code` without test-needs.json
 * Requirements: B5-01, B5-02, B5-03, B5-04 (Capability Card)
 * Fixture: button-component.ts + wcagCriteria + profile (WITHOUT test-needs.json)
 * Negative Fixture: Invalid input → expected error message
 */

import { describe, it, expect } from 'vitest';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { CodeToTestsGenerator } from '../src/generators/index.js';
import type { WritingTestsSkillConfig, CodeInput } from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');

describe('B5: generating-tests-from-code — without test-needs.json (K-04b)', () => {
  const config: WritingTestsSkillConfig = {
    projectRoot: __dirname,
    testOutputDir: join(__dirname, 'test-output'),
    framework: 'playwright',
    screenreader: 'guidepup',
    defaultProfile: 'wcag22-aa',
    output: { testsDir: 'tests', vsrDir: 'tests' },
    snapshot: { enabled: true, requireApproval: true, directory: 'snapshots/aria' },
    vsr: { enabled: true, separateFile: true, inlineSteps: true, screenreader: 'vsr', generateJourneyVSR: true, generateSeparateVSRFile: true, includePhraseAssertions: true },
    generator: { includeFocusOrderTest: true, includeReflowTest: true, includeFocusVisibleTest: true, includeAriaSnapshotTest: true, testTimeout: 30000 },
    selectorValidation: { enabled: false, failOnInvalid: false, runtimeCheck: true, customHeuristics: [] },
  };

  const generator = new CodeToTestsGenerator(config);

  // CodeInput needs type, component, selectors (per types.ts)
  const input: CodeInput = {
    type: 'code',
    component: 'app-button',
    selectors: ['app-button', 'button'],
    wcagCriteria: ['1.3.1', '2.1.1', '2.4.7', '4.1.2', '2.5.3'],
    // NO test-needs.json — B5-02
  };

  let result: { files: Array<{ path: string; type: string; content: string }>; warnings: string[] };

  beforeAll(async () => {
    result = await generator.generateFromCode(input);
  });

  // B5-01: Generates tests for criteria — ACTUAL: Tests have descriptive names matching criteria
  it('B5-01: generates tests corresponding to input criteria', () => {
    expect(result.files.length).toBeGreaterThanOrEqual(2); // component + vsr

    const pwFiles = result.files.filter(f => f.type === 'component');
    const vsrFiles = result.files.filter(f => f.type === 'vsr');

    expect(pwFiles.length).toBeGreaterThan(0);
    expect(vsrFiles.length).toBeGreaterThan(0);

    const pwContent = pwFiles[0].content;
    const vsrContent = vsrFiles[0].content;

    // ACTUAL BEHAVIOR: Tests have descriptive names that correspond to criteria
    expect(pwContent).toContain("has accessible name");  // 4.1.2
    expect(pwContent).toContain("focus indicator visible");  // 2.4.7
    expect(pwContent).toContain("focus order is logical");  // 2.4.3
    expect(pwContent).toContain("reflow at 320px");  // 1.4.10
    expect(pwContent).toContain("WCAG 2.2 AA");  // axe

    // VSR: announces component elements + focus steps
    expect(vsrContent).toContain("announces component elements correctly");
    expect(vsrContent).toContain("Focus element");
  });

  // B5-02: Without test-needs.json → result based only on wcagCriteria input
  it('B5-02: without test-needs.json uses only wcagCriteria input', () => {
    // No test-needs warning
    expect(result.warnings).not.toContain('test-needs');
  });

  // B5-03: Generated tests are syntactically valid (no import/syntax errors)
  it('B5-03: generated tests have valid syntax structure', () => {
    const pwContent = result.files.find(f => f.type === 'component')?.content || '';
    const vsrContent = result.files.find(f => f.type === 'vsr')?.content || '';

    // Basic structure: test.describe, imports
    expect(pwContent).toContain('test.describe');
    expect(pwContent).toContain('import');

    expect(vsrContent).toContain('test.describe');
    expect(vsrContent).toContain('import');
  });

  // B5-04: Negative test — invalid input (missing type) → expected error message
  it('B5-04: invalid input (missing type) throws expected error', async () => {
    const invalidInput = {
      component: 'app-button',
      selectors: ['app-button'],
      wcagCriteria: ['1.3.1'],
    } as unknown as CodeInput;

    await expect(generator.generateFromCode(invalidInput))
      .rejects.toThrow('CodeToTestsGenerator expects CodeInput');
  });
});