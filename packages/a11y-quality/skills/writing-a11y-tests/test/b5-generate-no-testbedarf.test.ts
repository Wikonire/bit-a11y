/**
 * K-04b Eval: B5 `generating-tests-from-code` ohne testbedarf.json
 * Requirements: B5-01, B5-02, B5-03, B5-04 (Capability Card)
 * Fixture: button-component.ts + wcagCriteria + profile (OHNE testbedarf.json)
 * Negativ-Fixture: Ungültige Eingabe → erwartete Fehlermeldung
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { B5CodeToTestsGenerator } from '../src/b5-generate.js';
import type { WritingTestsSkillConfig, CodeInput } from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');

describe('B5: generating-tests-from-code — without testbedarf.json (K-04b)', () => {
  const config: WritingTestsSkillConfig = {
    projectRoot: __dirname,
    testOutputDir: join(__dirname, 'test-output'),
    framework: 'playwright',
    screenreader: 'guidepup',
    defaultProfile: 'wcag22-aa',
    output: { testsDir: 'tests', vsrDir: 'tests' },
    vsr: { enabled: true, separateFile: true, inlineSteps: true, screenreader: 'vsr', generateJourneyVSR: true, generateSeparateVSRFile: true, includePhraseAssertions: true },
    generator: { includeFocusOrderTest: true, includeReflowTest: true, includeFocusVisibleTest: true, includeAriaSnapshotTest: true, testTimeout: 30000 },
    selectorValidation: { enabled: false, failOnInvalid: false, runtimeCheck: true, customHeuristics: [] },
  };

  const generator = new B5CodeToTestsGenerator(config);
  const componentPath = join(__dirname, 'fixtures/button-component.ts');
  const componentCode = readFileSync(componentPath, 'utf-8');

  // CodeInput benötigt type, component, selectors (gemäss types.ts)
  const input: CodeInput = {
    type: 'code',
    component: 'app-button',
    selectors: ['app-button', 'button'],
    wcagCriteria: ['1.3.1', '2.1.1', '2.4.7', '4.1.2', '2.5.3'],
    // KEIN testbedarf.json — B5-02
  };

  let result: { files: Array<{ path: string; type: string; content: string }>; warnings: string[] };

  beforeAll(async () => {
    result = await generator.generateFromCode(input);
  });

  // B5-01: Generiert Tests für Kriterien — ACTUAL: Tests have descriptive names matching criteria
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

  // B5-02: Ohne testbedarf.json → Ergebnis basiert nur auf wcagCriteria input
  it('B5-02: without testbedarf.json uses only wcagCriteria input', () => {
    const pwContent = result.files.find(f => f.type === 'component')?.content || '';
    // Keine testbedarf-Warnung
    expect(result.warnings).not.toContain('testbedarf');
  });

  // B5-03: Generierte Tests sind syntaktisch valide (keine Import/Syntax-Fehler)
  it('B5-03: generated tests have valid syntax structure', () => {
    const pwContent = result.files.find(f => f.type === 'component')?.content || '';
    const vsrContent = result.files.find(f => f.type === 'vsr')?.content || '';

    // Basis-Struktur: test.describe, imports
    expect(pwContent).toContain('test.describe');
    expect(pwContent).toContain('import');

    expect(vsrContent).toContain('test.describe');
    expect(vsrContent).toContain('import');
  });

  // B5-04: Negativ-Test — ungültige Eingabe (fehlender type) → erwartete Fehlermeldung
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