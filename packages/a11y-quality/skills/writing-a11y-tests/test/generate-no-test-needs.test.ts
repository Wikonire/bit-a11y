/**
 * Eval: Generating tests from code without test-needs.json
 * Requirements: generating tests for criteria, without test-needs uses wcagCriteria, valid syntax, invalid input throws
 * Fixture: button-component.ts + wcagCriteria + profile (WITHOUT test-needs.json)
 * Negative Fixture: Invalid input → expected error message
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { CodeToTestsGenerator } from '../src/generators/index.js';
import type { WritingTestsSkillConfig, CodeInput } from '../src/types.js';

describe('Generating tests from code — without test-needs.json', () => {
  const config: WritingTestsSkillConfig = {
    output: { baseDir: 'tests/a11y', testsDir: 'tests', vsrDir: 'tests', snapshotsDir: 'snapshots', journeysDir: 'journeys', guidepupDir: 'guidepup', earlDir: 'earl-reports' },
    snapshot: { enabled: true, requireApproval: true, directory: 'snapshots/aria' },
    vsr: { enabled: true, separateFile: true, inlineSteps: true, screenreader: 'vsr', generateJourneyVSR: true, generateSeparateVSRFile: true, includePhraseAssertions: true },
    generator: { includeFocusOrderTest: true, includeReflowTest: true, includeFocusVisibleTest: true, includeAriaSnapshotTest: true, includeAxeSelectorTests: true, testTimeout: 30000 },
    selectorValidation: { enabled: false, failOnInvalid: false, runtimeCheck: true, customHeuristics: [] },
    viewports: [{ name: 'desktop', width: 1280, height: 720 }],
    wcag: { version: '2.2', level: 'AA' },
    ci: { failOnViolations: false, failOnNewViolations: true },
    axe: { tags: ['wcag2aa', 'wcag21aa', 'wcag22aa'] },
    project: {},
  };

  const generator = new CodeToTestsGenerator(config);

  // CodeInput needs type, component, selectors (per types.ts)
  const input: CodeInput = {
    type: 'code',
    component: 'app-button',
    selectors: ['app-button', 'button'],
    wcagCriteria: ['1.3.1', '2.1.1', '2.4.7', '4.1.2', '2.5.3'],
    // NO test-needs.json
  };

  let result: { files: Array<{ path: string; type: string; content: string }>; warnings: string[] };

  beforeAll(async () => {
    result = await generator.generateFromCode(input);
  });

  // Generates tests for criteria — tests have descriptive names matching criteria
  it('generates tests corresponding to input criteria', () => {
    expect(result.files.length).toBeGreaterThanOrEqual(2); // component + vsr

    const pwFiles = result.files.filter(file => file.type === 'component');
    const vsrFiles = result.files.filter(file => file.type === 'vsr');

    expect(pwFiles.length).toBeGreaterThan(0);
    expect(vsrFiles.length).toBeGreaterThan(0);

    const pwContent = pwFiles[0] ? pwFiles[0].content : '';
    const vsrContent = vsrFiles[0] ? vsrFiles[0].content : '';

    // Tests have descriptive names that correspond to criteria
    expect(pwContent).toContain("has accessible name");
    expect(pwContent).toContain("focus indicator visible");
    expect(pwContent).toContain("focus order is logical");
    expect(pwContent).toContain("reflow at 320px");
    expect(pwContent).toContain("WCAG 2.2 AA");

    // VSR: announces component elements + focus steps
    expect(vsrContent).toContain("announces component elements correctly");
    expect(vsrContent).toContain("Focus element");
  });

  // Without test-needs.json → result based only on wcagCriteria input
  it('without test-needs.json uses only wcagCriteria input', () => {
    // No test-needs warning
    expect(result.warnings).not.toContain('test-needs');
  });

  // Generated tests are syntactically valid (no import/syntax errors)
  it('generated tests have valid syntax structure', () => {
    const pwContent = result.files.find(file => file.type === 'component')?.content || '';
    const vsrContent = result.files.find(file => file.type === 'vsr')?.content || '';

    // Basic structure: test.describe, imports
    expect(pwContent).toContain('test.describe');
    expect(pwContent).toContain('import');

    expect(vsrContent).toContain('test.describe');
    expect(vsrContent).toContain('import');
  });

  // Negative test — invalid input (missing type) → expected error message
  it('invalid input (missing type) throws expected error', async () => {
    const invalidInput = {
      component: 'app-button',
      selectors: ['app-button'],
      wcagCriteria: ['1.3.1'],
    } as unknown as CodeInput;

    await expect(generator.generateFromCode(invalidInput))
      .rejects.toThrow('CodeToTestsGenerator expects CodeInput');
  });
});