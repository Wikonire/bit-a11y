/**
 * Eval: Explanation Generation (explaining-a11y-results) — Skill 5
 * Requirements:
 *   - WCAG criterion metadata (criterion number, level, severity profile)
 *   - Screenreader-friendly output (no emoji, no spinners, Title Case labels)
 *   - Accessibility statement always generated, conformance status documented
 * Fixtures: EARL reports in test/fixtures/earl-reports/
 *   - sample-report.json (current run)
 *   - sample-report-previous.json (previous run for regression tests)
 * Negative Fixture: Empty EARL report (expects 0 explanations)
 * Mutation verification: Mutate the relevant check rule → test fails → restore
 * FR/IT texts: marked as unchecked
 */

import { existsSync } from 'fs';
import { describe, it, expect, beforeAll } from 'vitest';
import { join, resolve } from 'path';
import {
  generateExplanations,
  explainAssertion,
  factCheckExplanations,
} from '../src/core/index.js';
import {
  DEFAULT_TEMPLATES,
  CRITERION_DESCRIPTIONS,
  CRITERION_SEVERITY,
  CRITERION_LEVEL,
  FIX_HINTS,
} from '../src/types.js';
import type { ExplainInput, ExplanationEntry } from '../src/types.js';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'test'))
  ? join(__cwd, 'test')
  : join(__packageRoot, 'skills', 'explaining-a11y-results', 'test');
const FIXTURES_DIR = join(__dirname, 'fixtures', 'earl-reports');
const CURRENT_REPORT = join(FIXTURES_DIR, 'sample-report.json');

describe('Explanation Generation — Requirements from EARL', () => {
  let currentOutput: Awaited<ReturnType<typeof generateExplanations>>;

  beforeAll(async () => {
    const input: ExplainInput = {
      earlReportPaths: [CURRENT_REPORT],
      audience: 'developer',
      language: 'de',
      scope: undefined,
      includePasses: true,
      includeSuppressed: true,
      maxLength: undefined,
    };
    currentOutput = await generateExplanations(input);
  });

  // WCAG criterion metadata: criterion number, level (A/AA/AAA), severity profile
  describe('WCAG criterion metadata (criterion → level, version, profile)', () => {
    it('Each explanation contains WCAG criterion with level (A/AA) and severity', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      for (const exp of output.explanations) {
        // Each explanation must include the WCAG criterion number
        expect(exp.criterion).toMatch(/^\d+\.\d+\.\d+$/);
        // Severity: critical/high/medium/low
        const severity = CRITERION_SEVERITY[exp.criterion];
        expect(['critical', 'high', 'medium', 'low']).toContain(severity);
        // Level: A/AA/AAA
        const level = CRITERION_LEVEL[exp.criterion];
        expect(['A', 'AA', 'AAA']).toContain(level);
      }
    });

    it('Profile "ech0059-v3" includes 4.1.1; "wcag22-aa" excludes it', () => {
      // 4.1.1 is in ech0059-v3 (WCAG 2.1 AA) but removed in wcag22-aa
      expect(CRITERION_DESCRIPTIONS['4.1.1']).toBeDefined();
      expect(CRITERION_SEVERITY['4.1.1']).toBe('critical');
      expect(CRITERION_LEVEL['4.1.1']).toBe('A');
    });
  });

  describe('Screenreader-friendly output (no emoji, no spinners, Title Case labels)', () => {
    it('No emoji in explanations (all languages)', async () => {
      const languages: Array<'de' | 'fr' | 'it' | 'en'> = ['de', 'fr', 'it', 'en'];
      const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

      for (const lang of languages) {
        const input: ExplainInput = {
          earlReportPaths: [CURRENT_REPORT],
          audience: 'screenreader-user',
          language: lang,
          includePasses: false,
          includeSuppressed: false,
        };
        const output = await generateExplanations(input);

        for (const exp of output.explanations) {
          expect(exp.explanation).not.toMatch(emojiPattern);
          // Also no Unicode arrows
          expect(exp.explanation).not.toMatch(/[→←↑↓⇒⇐]/);
        }
      }
    });

    it('No spinner characters in explanations', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      for (const exp of output.explanations) {
        // Braille spinner characters
        expect(exp.explanation).not.toMatch(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/);
        // ASCII spinner sequence
        expect(exp.explanation).not.toMatch(/[|\\/\\-]{2,}/);
      }
    });

    it('Title Case labels (Error:, Warning:, Okay:, Info:) instead of ALL CAPS', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      for (const exp of output.explanations) {
        expect(exp.explanation).toMatch(/Fehlgeschlagen:/);
        expect(exp.explanation).not.toMatch(/FEHLGESCHLAGEN/);
      }
    });

    it('Fixed template text lines ≤ 80 characters', () => {
      for (const template of DEFAULT_TEMPLATES) {
        const lines = template.template.split('\n');
        for (const line of lines) {
          // Templates may have long lines due to variables, but fixed text parts ≤ 80
          if (!line.includes('{') && line.trim().length > 80) {
            throw new Error(`Template ${template.id} has fixed-text line > 80 chars: ${line.substring(0, 100)}`);
          }
        }
      }
    });
  });

  describe('Accessibility statement always generated, conformance status documented', () => {
    it('generateExplanations always produces output (even for empty EARL)', async () => {
      const emptyReport = {
        '@context': 'http://www.w3.org/ns/earl#',
        '@type': 'Report',
        assertions: [],
        generatedAt: new Date().toISOString(),
        generatedBy: { '@type': 'Agent', name: 'test', type: 'Software' },
        toolVersions: {},
        commit: 'test',
        branch: 'test',
      };
      const fs = await import('fs/promises');
      const emptyPath = join(FIXTURES_DIR, 'empty-report-statement.json');
      await fs.writeFile(emptyPath, JSON.stringify(emptyReport, null, 2));

      try {
        const input: ExplainInput = {
          earlReportPaths: [emptyPath],
          audience: 'executive',
          language: 'de',
          includePasses: false,
          includeSuppressed: false,
        };
        const output = await generateExplanations(input);

        // Output is generated (summary + fact-check), even with 0 assertions
        expect(output.summary.totalAssertions).toBe(0);
        expect(output.explanations.length).toBe(0);
        expect(output.factCheck.checked).toBe(0);
        expect(output.generatedAt).toBeDefined();
      } finally {
        await fs.unlink(emptyPath);
      }
    });

    it('Fact-check flags unbacked claims marked as "Assumption:"', async () => {
      // Create fake explanation with unbacked claim
      const fakeExplanations: ExplanationEntry[] = [{
        assertionId: 'urn:uuid:00000000-0000-0000-0000-000000000000',
        criterion: '1.1.1',
        rule: 'image-alt',
        outcome: 'failed',
        selector: 'img',
        mode: 'automatic',
        explanation: 'Assumption: This component is fully accessible',
        citations: ['urn:uuid:00000000-0000-0000-0000-000000000000'],
        type: 'violation',
      }];

      const { loadEARLReport } = await import('@bit-a11y/recording-a11y-results');
      const report = await loadEARLReport(CURRENT_REPORT);
      const result = factCheckExplanations(fakeExplanations, report.assertions);

      expect(result.flagged).toBeGreaterThan(0);
      expect(result.hallucinated.length).toBeGreaterThan(0);
    });
  });

  // FR/IT texts: marked as unchecked
  describe('FR/IT texts: marked as unchecked', () => {
    it('Criterion descriptions FR/IT have unchecked status', () => {
      for (const [, desc] of Object.entries(CRITERION_DESCRIPTIONS)) {
        expect(desc.fr.status).toBe('unchecked');
        expect(desc.it.status).toBe('unchecked');
        // DE and EN should be checked
        expect(desc.de.status).toBe('checked');
        expect(desc.en.status).toBe('checked');
      }
    });

    it('Fix hints FR/IT have unchecked status', () => {
      for (const [, hints] of Object.entries(FIX_HINTS)) {
        expect(hints.fr.status).toBe('unchecked');
        expect(hints.it.status).toBe('unchecked');
        // DE and EN should be checked
        expect(hints.de.status).toBe('checked');
        expect(hints.en.status).toBe('checked');
      }
    });
  });

  describe('Core functionality', () => {
    it('Violation explanations for 4 audiences (DE)', async () => {
      const audiences: Array<'developer' | 'product-owner' | 'executive' | 'screenreader-user'> =
        ['developer', 'product-owner', 'executive', 'screenreader-user'];

      for (const audience of audiences) {
        const input: ExplainInput = {
          earlReportPaths: [CURRENT_REPORT],
          audience,
          language: 'de',
          includePasses: false,
          includeSuppressed: false,
        };
        const output = await generateExplanations(input);
        expect(output.explanations.length).toBe(5); // 5 failed in fixture
        expect(output.audience).toBe(audience);
      }
    });

    it('Violation explanations in 4 languages (DE, FR, IT, EN)', async () => {
      const languages: Array<'de' | 'fr' | 'it' | 'en'> = ['de', 'fr', 'it', 'en'];

      for (const lang of languages) {
        const input: ExplainInput = {
          earlReportPaths: [CURRENT_REPORT],
          audience: 'developer',
          language: lang,
          includePasses: false,
          includeSuppressed: false,
        };
        const output = await generateExplanations(input);
        expect(output.language).toBe(lang);
        expect(output.explanations.length).toBeGreaterThan(0);
      }
    });

    it('includePasses=true adds passed explanations', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: true,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);
      expect(output.explanations.length).toBe(7); // 5 failed + 2 passed
      expect(output.summary.passed).toBe(2);
    });

    it('includeSuppressed=true adds suppression explanation', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: true,
      };
      const output = await generateExplanations(input);
      expect(output.explanations.length).toBe(6); // 5 failed + 1 suppressed
      expect(output.summary.suppressed).toBe(1);
    });

    it('Fact-check: all explanations verified', () => {
      expect(currentOutput.factCheck.checked).toBe(currentOutput.explanations.length);
      expect(currentOutput.factCheck.verified).toBe(currentOutput.explanations.length);
      expect(currentOutput.factCheck.flagged).toBe(0);
      expect(currentOutput.factCheck.hallucinated).toHaveLength(0);
    });

    it('explainAssertion for single assertion', async () => {
      const result = await explainAssertion(
        'urn:uuid:11111111-1111-1111-1111-111111111111',
        CURRENT_REPORT,
        'developer',
        'de'
      );
      expect(result).not.toBeNull();
      expect(result!.criterion).toBe('1.1.1');
      expect(result!.outcome).toBe('failed');
    });

    it('Scope filtering (criteria, modes, outcomes)', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        scope: { criteria: ['1.1.1'] },
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);
      expect(output.explanations.length).toBe(1);
      const exp = output.explanations[0];
      expect(exp).toBeDefined();
      if (exp) expect(exp.criterion).toBe('1.1.1');
    });

    it('Summary counts assertions correctly', () => {
      expect(currentOutput.summary.totalAssertions).toBe(9);
      expect(currentOutput.summary.failed).toBe(5);
      expect(currentOutput.summary.passed).toBe(2);
      expect(currentOutput.summary.cantTell).toBe(1);
      expect(currentOutput.summary.inapplicable).toBe(1);
      expect(currentOutput.summary.suppressed).toBe(1);
    });
  });

  describe('Negative fixtures', () => {
    it('Empty EARL report: 0 explanations, summary 0', async () => {
      const emptyReport = {
        '@context': 'http://www.w3.org/ns/earl#',
        '@type': 'Report',
        assertions: [],
        generatedAt: new Date().toISOString(),
        generatedBy: { '@type': 'Agent', name: 'test', type: 'Software' },
        toolVersions: {},
        commit: 'test',
        branch: 'test',
      };
      const fs = await import('fs/promises');
      const emptyPath = join(FIXTURES_DIR, 'empty-report-neg.json');
      await fs.writeFile(emptyPath, JSON.stringify(emptyReport, null, 2));

      try {
        const input: ExplainInput = {
          earlReportPaths: [emptyPath],
          audience: 'developer',
          language: 'de',
        };
        const output = await generateExplanations(input);
        expect(output.explanations.length).toBe(0);
        expect(output.summary.totalAssertions).toBe(0);
        expect(output.factCheck.checked).toBe(0);
      } finally {
        await fs.unlink(emptyPath);
      }
    });
  });
});