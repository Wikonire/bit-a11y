/**
 * B10 Eval: Explanation Generation (explaining-a11y-results)
 * Requirements: B10-AK1 to B10-AK5 (Capability Card Skill 5)
 * Fixtures: 2 EARL reports in test/fixtures/earl-reports/
 *   - sample-report.json (current run: 9 assertions, 5 failed, 2 passed, 1 cantTell[suppressed], 1 inapplicable)
 *   - sample-report-previous.json (previous run: 4 assertions, 2 failed, 2 passed)
 * Quelle pro Fall: EARL-Assertions mit assertionId, WCAG-Kriterium, Regel, Outcome
 * Negative Fixture: Leere Erklärung (keine Assertions)
 * Mutationsnachweis: Kommentiere CRITERION_DESCRIPTIONS für '1.1.1' aus → Test rot → zurücksetzen
 */

import { describe, it, expect, beforeAll, vi } from 'vitest';
import { join } from 'path';
import { fileURLToPath } from 'url';
import {
  generateExplanations,
  explainAssertion,
  factCheckExplanations,
} from '../src/core/index.js';
import {
  DEFAULT_TEMPLATES,
  CRITERION_DESCRIPTIONS,
  CRITERION_SEVERITY,
  FIX_HINTS,
} from '../src/types.js';
import type { ExplainInput, ExplanationEntry, FactCheckResult } from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');
const FIXTURES_DIR = join(__dirname, 'fixtures', 'earl-reports');
const CURRENT_REPORT = join(FIXTURES_DIR, 'sample-report.json');
const PREVIOUS_REPORT = join(FIXTURES_DIR, 'sample-report-previous.json');

describe('B10: Explanation Generation — Fact-checked Explanations from EARL', () => {
  let currentExplanations: ExplanationEntry[];
  let currentFactCheck: FactCheckResult;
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
    currentExplanations = currentOutput.explanations;
    currentFactCheck = currentOutput.factCheck;
  });

  // B10-AK1: Violation explanations for all audiences (DE)
  describe('B10-AK1: Violation-Erklärungen für alle Zielgruppen (DE)', () => {
    it('developer: generiert technische Erklärung mit Selektor, Regel, Fix-Hinweis', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(5); // 5 failed assertions
      expect(output.audience).toBe('developer');
      expect(output.language).toBe('de');

      const imgAltExp = output.explanations.find(e => e.criterion === '1.1.1');
      expect(imgAltExp).toBeDefined();
      expect(imgAltExp!.explanation).toContain('FEHLGESCHLAGEN');
      expect(imgAltExp!.explanation).toContain('Selektor');
      expect(imgAltExp!.explanation).toContain('image-alt');
      expect(imgAltExp!.explanation).toContain('Was passiert ist');
      expect(imgAltExp!.explanation).toContain('Warum es wichtig ist');
      expect(imgAltExp!.explanation).toContain('Wie zu beheben');
      expect(imgAltExp!.explanation).toContain(imgAltExp!.assertionId);
      expect(imgAltExp!.fixHint).toContain('alt-Attribut');
      expect(imgAltExp!.severity).toBe('critical');
    });

    it('product-owner: generiert Business-Erklärung mit Impact, Compliance', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'product-owner',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(5);
      expect(output.audience).toBe('product-owner');

      const contrastExp = output.explanations.find(e => e.criterion === '1.4.3');
      expect(contrastExp).toBeDefined();
      expect(contrastExp!.explanation).toContain('Komponente');
      expect(contrastExp!.explanation).toContain('Test-Typ');
      expect(contrastExp!.explanation).toContain('Problem');
      expect(contrastExp!.explanation).toContain('Auswirkung auf Nutzer');
      expect(contrastExp!.explanation).toContain('Compliance');
      expect(contrastExp!.explanation).toContain('WCAG 1.4.3');
      expect(contrastExp!.businessImpact).toContain('massiv');
      expect(contrastExp!.severity).toBe('high');
    });

    it('executive: generiert Zusammenfassung (nutzt developer-Template als Fallback)', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'executive',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(5);
      expect(output.audience).toBe('executive');
    });

    it('screenreader-user: generiert screenreader-freundliche Erklärung (keine Icons, explizite Labels)', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'screenreader-user',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(5);
      expect(output.audience).toBe('screenreader-user');

      // Prüfen dass keine Emoji oder Symbole in der Erklärung sind
      for (const exp of output.explanations) {
        expect(exp.explanation).not.toMatch(/[🎉✅❌⚠️🔴🟢🟡🔵]/);
        expect(exp.explanation).not.toContain('→');
        expect(exp.explanation).not.toContain('←');
      }
    });
  });

  // B10-AK2: Violation explanations in all languages
  describe('B10-AK2: Violation-Erklärungen in allen Sprachen (DE, FR, IT, EN)', () => {
    const languages: Array<'de' | 'fr' | 'it' | 'en'> = ['de', 'fr', 'it', 'en'];

    for (const lang of languages) {
      it(`${lang}: generiert Erklärung in korrekter Sprache`, async () => {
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

        // Jede Erklärung muss die assertionId als Zitat enthalten
        for (const exp of output.explanations) {
          expect(exp.citations).toContain(exp.assertionId);
        }
      });
    }
  });

  // B10-AK3: Pass-Erklärungen bei includePasses=true
  describe('B10-AK3: Pass-Erklärungen (includePasses)', () => {
    it('includePasses=true: fügt Passed-Erklärungen hinzu', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: true,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      // 5 failed + 2 passed = 7
      expect(output.explanations.length).toBe(7);
      expect(output.summary.passed).toBe(2);
      expect(output.summary.failed).toBe(5);

      const passExp = output.explanations.find(e => e.outcome === 'passed');
      expect(passExp).toBeDefined();
      expect(passExp!.explanation).toContain('BESTANDEN');
      expect(passExp!.citations).toContain(passExp!.assertionId);
    });

    it('includePasses=false: nur Failed-Erklärungen', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(5);
      expect(output.summary.passed).toBe(2); // Summary zählt alle, nicht nur gefilterte
      for (const exp of output.explanations) {
        expect(exp.outcome).toBe('failed');
      }
    });
  });

  // B10-AK4: Suppression-Erklärungen bei includeSuppressed=true
  describe('B10-AK4: Suppression-Erklärungen (includeSuppressed)', () => {
    it('includeSuppressed=true: fügt Suppression-Erklärung hinzu', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: true,
      };
      const output = await generateExplanations(input);

      // 5 failed + 1 suppressed = 6
      expect(output.explanations.length).toBe(6);
      expect(output.summary.suppressed).toBe(1);

      const supExp = output.explanations.find(e => e.type === 'suppression');
      expect(supExp).toBeDefined();
      expect(supExp!.explanation).toContain('SUPPRESSION');
      expect(supExp!.explanation).toContain('Begründung');
      expect(supExp!.explanation).toContain('SUP-2026-001');
      expect(supExp!.outcome).toBe('cantTell');
    });

    it('includeSuppressed=false: keine Suppression-Erklärungen', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(5);
      for (const exp of output.explanations) {
        expect(exp.type).not.toBe('suppression');
      }
    });
  });

  // B10-AK5: Fact-Check validiert alle Erklärungen gegen EARL
  describe('B10-AK5: Fact-Check validiert gegen EARL-Assertions', () => {
    it('factCheck: alle Erklärungen verifiziert (checked = verified)', async () => {
      expect(currentFactCheck.checked).toBe(currentExplanations.length);
      expect(currentFactCheck.verified).toBe(currentExplanations.length);
      expect(currentFactCheck.flagged).toBe(0);
      expect(currentFactCheck.hallucinated).toHaveLength(0);
    });

    it('factCheckExplanations: erkennt fehlende Assertion', async () => {
      const fakeExplanations: ExplanationEntry[] = [{
        assertionId: 'urn:uuid:00000000-0000-0000-0000-000000000000',
        criterion: '1.1.1',
        rule: 'axe-core:image-alt',
        outcome: 'failed',
        selector: 'img',
        mode: 'automatic',
        explanation: 'Test',
        citations: ['urn:uuid:00000000-0000-0000-0000-000000000000'],
        type: 'violation',
      }];

      // Lade alle Assertions aus dem aktuellen Report
      const { loadEARLReport } = await import('@bit-a11y/recording-a11y-results');
      const report = await loadEARLReport(CURRENT_REPORT);
      const result = factCheckExplanations(fakeExplanations, report.assertions);

      expect(result.checked).toBe(1);
      expect(result.verified).toBe(0);
      expect(result.flagged).toBe(1);
      expect(result.hallucinated.length).toBe(1);
      expect(result.hallucinated[0]).toContain('not found in EARL');
    });

    it('factCheckExplanations: erkennt Kriterium-Mismatch', async () => {
      const { loadEARLReport } = await import('@bit-a11y/recording-a11y-results');
      const report = await loadEARLReport(CURRENT_REPORT);
      const realAssertion = report.assertions[0]; // 1.1.1

      const fakeExplanations: ExplanationEntry[] = [{
        assertionId: realAssertion.assertionId,
        criterion: '9.9.9', // Falsches Kriterium
        rule: 'axe-core:image-alt',
        outcome: 'failed',
        selector: 'img',
        mode: 'automatic',
        explanation: 'Test',
        citations: [realAssertion.assertionId],
        type: 'violation',
      }];

      const result = factCheckExplanations(fakeExplanations, report.assertions);

      expect(result.checked).toBe(1);
      expect(result.verified).toBe(0);
      expect(result.flagged).toBe(1);
      expect(result.hallucinated[0]).toContain('Criterion mismatch');
    });

    it('factCheckExplanations: erkennt Outcome-Mismatch', async () => {
      const { loadEARLReport } = await import('@bit-a11y/recording-a11y-results');
      const report = await loadEARLReport(CURRENT_REPORT);
      const realAssertion = report.assertions[0]; // failed

      const fakeExplanations: ExplanationEntry[] = [{
        assertionId: realAssertion.assertionId,
        criterion: '1.1.1',
        rule: 'axe-core:image-alt',
        outcome: 'passed', // Falsches Outcome
        selector: 'img',
        mode: 'automatic',
        explanation: 'Test',
        citations: [realAssertion.assertionId],
        type: 'violation',
      }];

      const result = factCheckExplanations(fakeExplanations, report.assertions);

      expect(result.checked).toBe(1);
      expect(result.verified).toBe(0);
      expect(result.flagged).toBe(1);
      expect(result.hallucinated[0]).toContain('Outcome mismatch');
    });
  });

  // B10-AK6: Template-System
  describe('B10-AK6: Template-System (DEFAULT_TEMPLATES)', () => {
    it('DEFAULT_TEMPLATES enthält 4 Erklärungstypen für DE und EN (pass nutzt direkte Generierung)', () => {
      const typesWithTemplates: Array<'violation' | 'regression' | 'suppression' | 'coverage-gap'> =
        ['violation', 'regression', 'suppression', 'coverage-gap'];

      for (const type of typesWithTemplates) {
        const deTemplates = DEFAULT_TEMPLATES.filter(t => t.type === type && t.language === 'de');
        const enTemplates = DEFAULT_TEMPLATES.filter(t => t.type === type && t.language === 'en');
        expect(deTemplates.length).toBeGreaterThanOrEqual(1);
        expect(enTemplates.length).toBeGreaterThanOrEqual(1);
      }
    });

    it('Templates enthalten alle definierten Variablen', () => {
      for (const template of DEFAULT_TEMPLATES) {
        for (const variable of template.variables) {
          expect(template.template).toContain(`{${variable}}`);
        }
      }
    });

    it('Violation-Template DE enthält alle Pflicht-Variablen', () => {
      const template = DEFAULT_TEMPLATES.find(t => t.id === 'violation-developer-de');
      expect(template).toBeDefined();
      expect(template!.variables).toContain('criterion');
      expect(template!.variables).toContain('rule');
      expect(template!.variables).toContain('selector');
      expect(template!.variables).toContain('mode');
      expect(template!.variables).toContain('assertionId');
      expect(template!.variables).toContain('tool');
      expect(template!.variables).toContain('resultDescription');
      expect(template!.variables).toContain('criterionDescription');
      expect(template!.variables).toContain('wcagDescription');
      expect(template!.variables).toContain('fixHint');
    });
  });

  // B10-AK7: explainAssertion für einzelne Assertion
  describe('B10-AK7: explainAssertion — Einzelne Assertion erklären', () => {
    it('erklärt failed Assertion (Violation)', async () => {
      const result = await explainAssertion(
        'urn:uuid:11111111-1111-1111-1111-111111111111',
        CURRENT_REPORT,
        'developer',
        'de'
      );

      expect(result).not.toBeNull();
      expect(result!.criterion).toBe('1.1.1');
      expect(result!.outcome).toBe('failed');
      expect(result!.explanation).toContain('FEHLGESCHLAGEN');
    });

    it('erklärt passed Assertion', async () => {
      const result = await explainAssertion(
        'urn:uuid:55555555-5555-5555-5555-555555555555',
        CURRENT_REPORT,
        'developer',
        'de'
      );

      expect(result).not.toBeNull();
      expect(result!.criterion).toBe('1.3.1');
      expect(result!.outcome).toBe('passed');
      expect(result!.explanation).toContain('BESTANDEN');
    });

    it('erklärt suppressed Assertion', async () => {
      const result = await explainAssertion(
        'urn:uuid:77777777-7777-7777-7777-777777777777',
        CURRENT_REPORT,
        'developer',
        'de'
      );

      expect(result).not.toBeNull();
      expect(result!.type).toBe('suppression');
      expect(result!.explanation).toContain('SUPPRESSION');
    });

    it('erklärt inapplicable Assertion', async () => {
      const result = await explainAssertion(
        'urn:uuid:88888888-8888-8888-8888-888888888888',
        CURRENT_REPORT,
        'developer',
        'de'
      );

      expect(result).not.toBeNull();
      expect(result!.outcome).toBe('inapplicable');
      expect(result!.explanation).toContain('NICHT ANWENDBAR');
    });

    it('gibt null für nicht existierende AssertionId', async () => {
      const result = await explainAssertion(
        'urn:uuid:00000000-0000-0000-0000-000000000000',
        CURRENT_REPORT,
        'developer',
        'de'
      );

      expect(result).toBeNull();
    });
  });

  // B10-AK8: Scope-Filterung (criteria, modes, outcomes)
  describe('B10-AK8: Scope-Filterung', () => {
    it('scope.criteria: filtert auf spezifisches WCAG-Kriterium', async () => {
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
      expect(output.explanations[0].criterion).toBe('1.1.1');
    });

    it('scope.modes: filtert auf Test-Modus', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        scope: { modes: ['automatic'] },
        includePasses: false,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      // Alle 9 Assertions sind automatic
      expect(output.explanations.length).toBe(5); // nur failed
    });

    it('scope.outcomes: filtert auf Outcome', async () => {
      const input: ExplainInput = {
        earlReportPaths: [CURRENT_REPORT],
        audience: 'developer',
        language: 'de',
        scope: { outcomes: ['passed'] },
        includePasses: true,
        includeSuppressed: false,
      };
      const output = await generateExplanations(input);

      expect(output.explanations.length).toBe(2);
      for (const exp of output.explanations) {
        expect(exp.outcome).toBe('passed');
      }
    });
  });

  // B10-AK9: Zusammenfassung (Summary) korrekt
  describe('B10-AK9: Summary-Zusammenfassung', () => {
    it('Summary zählt alle Assertions korrekt', () => {
      expect(currentOutput.summary.totalAssertions).toBe(9);
      expect(currentOutput.summary.failed).toBe(5);
      expect(currentOutput.summary.passed).toBe(2);
      expect(currentOutput.summary.cantTell).toBe(1); // suppressed wird als cantTell gezählt
      expect(currentOutput.summary.inapplicable).toBe(1);
      expect(currentOutput.summary.suppressed).toBe(1);
    });
  });

  // B10-AK10: CRITERION_DESCRIPTIONS, CRITERION_SEVERITY, FIX_HINTS Verfügbarkeit
  describe('B10-AK10: Hilfsdaten (Descriptions, Severity, Fix-Hints)', () => {
    it('CRITERION_DESCRIPTIONS für alle Fixture-Kriterien vorhanden', () => {
      const fixtureCriteria = ['1.1.1', '1.3.1', '1.4.3', '2.1.1', '2.4.7', '3.3.2', '4.1.2', '1.2.2'];
      for (const criterion of fixtureCriteria) {
        expect(CRITERION_DESCRIPTIONS[criterion]).toBeDefined();
        expect(CRITERION_DESCRIPTIONS[criterion].de).toBeDefined();
        expect(CRITERION_DESCRIPTIONS[criterion].en).toBeDefined();
      }
    });

    it('CRITERION_SEVERITY für kritische Kriterien korrekt', () => {
      expect(CRITERION_SEVERITY['1.1.1']).toBe('critical');
      expect(CRITERION_SEVERITY['2.1.1']).toBe('critical');
      expect(CRITERION_SEVERITY['4.1.2']).toBe('critical');
      expect(CRITERION_SEVERITY['1.4.3']).toBe('high');
      expect(CRITERION_SEVERITY['2.4.7']).toBe('high');
      expect(CRITERION_SEVERITY['1.3.1']).toBe('high');
      expect(CRITERION_SEVERITY['3.3.2']).toBe('medium');
    });

    it('FIX_HINTS für alle Fixture-Regeln vorhanden', () => {
      const fixtureRules = ['image-alt', 'color-contrast', 'focus-visible', 'label', 'heading-order', 'region', 'keyboard', 'video-caption', 'select-name'];
      for (const rule of fixtureRules) {
        expect(FIX_HINTS[rule]).toBeDefined();
        expect(FIX_HINTS[rule].de).toBeDefined();
        expect(FIX_HINTS[rule].en).toBeDefined();
      }
    });
  });

  // B10-NEG: Negative Fixture - leere EARL-Report
  describe('B10-NEG: Negative Fixtures', () => {
    it('leere EARL-Report: generiert leere Erklärungen, Summary 0', async () => {
      // Erstelle temporäre leere Report-Datei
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
      const emptyPath = join(FIXTURES_DIR, 'empty-report.json');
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
        expect(output.summary.failed).toBe(0);
        expect(output.summary.passed).toBe(0);
        expect(output.factCheck.checked).toBe(0);
        expect(output.factCheck.verified).toBe(0);
      } finally {
        await fs.unlink(emptyPath);
      }
    });
  });

  // B10-REGRESSION: Regression-Erkennung (aktuell nur Template vorhanden, Logik in Skill 8)
  describe('B10-REGRESSION: Regression-Template verfügbar', () => {
    it('Regression-Template für DE und EN existiert', () => {
      const deReg = DEFAULT_TEMPLATES.find(t => t.id === 'regression-developer-de');
      const enReg = DEFAULT_TEMPLATES.find(t => t.id === 'regression-developer-en');
      expect(deReg).toBeDefined();
      expect(enReg).toBeDefined();
      expect(deReg!.variables).toContain('previousDate');
      expect(deReg!.variables).toContain('currentDate');
      expect(deReg!.variables).toContain('previousOutcome');
      expect(deReg!.variables).toContain('currentOutcome');
      expect(deReg!.variables).toContain('diffAnalysis');
    });
  });

  // B10-COVERAGE: Coverage-Gap Template
  describe('B10-COVERAGE: Coverage-Gap-Template', () => {
    it('Coverage-Gap-Template für DE und EN existiert', () => {
      const deGap = DEFAULT_TEMPLATES.find(t => t.id === 'coverage-gap-developer-de');
      const enGap = DEFAULT_TEMPLATES.find(t => t.id === 'coverage-gap-developer-en');
      expect(deGap).toBeDefined();
      expect(enGap).toBeDefined();
      expect(deGap!.variables).toContain('criterion');
      expect(deGap!.variables).toContain('reason');
      expect(deGap!.variables).toContain('risk');
      expect(deGap!.variables).toContain('recommendedMethod');
    });
  });
});

/*
MUTATIONSNACHWEIS (manuell auszuführen nach Test-Erstellung):

1. In skills/explaining-a11y-results/src/types.ts die Zeile für '1.1.1' in CRITERION_DESCRIPTIONS auskommentieren:
   // '1.1.1': { de: 'Nicht-Text-Inhalte haben Textalternativen', en: 'Non-text content has text alternatives', ... },

2. Test ausführen:
   npm run test -- skills/explaining-a11y-results/test/b10-explanation-generation.eval.test.ts

3. Erwartung: Test "B10-AK1: developer: generiert technische Erklärung..." schlägt FEHL
   weil getCriterionDescription('1.1.1', 'de') nun 'Keine Beschreibung verfügbar' zurückgibt
   und die Erklärung nicht mehr den erwarteten Text enthält.

4. Auskommentierung rückgängig machen.

5. Test erneut ausführen → GRÜN.

Dokumentation im AGENT_STATE.md und Commit.
*/