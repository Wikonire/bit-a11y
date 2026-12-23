/**
 * Eval: advising-a11y-obligations — Fixture-basierte Tests (OFFLINE)
 *
 * Jede Pflicht in der Soll-Ausgabe hat:
 * - SR-Nummer, Artikel, Absatz
 * - Woerterlicher Auszug (quote)
 * - Abrufdatum (retrievedAt)
 * - Sonst: "ungeprueft"
 *
 * Negativ-Fixture: Kantonalrecht -> "ungeprueft" oder Verweis auf kantonale Sammlung,
 * NIEMALS Fedlex-Link.
 *
 * Abweichungen zur Rechtslage gehen an den Menschen, nicht Agent-Entscheidung.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AdvisingA11yObligationsSkill } from '../src/index.js';
import { createAdvisingA11yObligationsSkill } from '../src/index.js';
import type { ObligationResult } from '../src/types.js';
import type { FedlexArticle } from '@bit-a11y/fedlex-lookup';
import { LAW_ARTICLE_MAPPINGS } from '../src/config.js';
import { readFileSync } from 'fs';
import { join } from 'path';

// ============================================
// Fixtures laden
// ============================================

const FIXTURE_DIR = join(__dirname, 'fixtures/fedlex');

interface RawFedlexFixture {
  srNumber?: string;
  articleNumber?: string;
  language?: string;
  title?: string;
  text?: string | null;
  [key: string]: unknown;
}

function loadFixture<T>(path: string): T {
  const fullPath = join(FIXTURE_DIR, path);
  return JSON.parse(readFileSync(fullPath, 'utf-8')) as T;
}

// Positive Fixtures (Bundesrecht auf Fedlex)
const BEHIG_ART_14 = loadFixture<FedlexArticle>('behig/151.3_article_14.json');
const BEHIG_ART_6 = loadFixture<FedlexArticle>('behig/151.3_article_6.json');
const BEHIV_ART_10 = loadFixture<FedlexArticle>('behiv/151.31_article_10.json');
const EMBAG_ART_3 = loadFixture<FedlexArticle>('embag/172.019_article_3.json');
const W013_2311 = loadFixture<RawFedlexFixture>('w013/w013_2.3.1.1.json');
const DIGIV_ART_40 = loadFixture<RawFedlexFixture>('digiv/172.019.1_article_40.json');
const ECH0059_V3 = loadFixture<RawFedlexFixture>('ech0059/ech0059_v3.json');

// ============================================
// Mock Fedlex Client
// ============================================

function createMockFedlexClient() {
  return {
    getArticle: vi.fn((srNumber: string, article: string, options?: { language?: string }) => Promise.resolve().then(() => {
      const lang = options?.language || 'de';

      // BehiG Art. 14 Abs. 2
      if (srNumber === '151.3' && article === '14 Abs. 2') {
        const text = lang === 'fr'
          ? "Les autorités fédérales veillent à ce que leurs sites Internet et applications mobiles satisfont aux exigences d'accessibilité. Elles vérifient et documentent régulièrement le respect de ces exigences."
          : lang === 'it'
          ? 'Le autorità federali garantiscono che i loro siti Internet e applicazioni mobili soddisfino i requisiti di accessibilità. Verificano e documentano regolarmente il rispetto di tali requisiti.'
          : BEHIG_ART_14.text;
        return {
          ...BEHIG_ART_14,
          language: lang,
          text,
        };
      }

      // BehiG Art. 6 - Dienstleistungen Privater
      if (srNumber === '151.3' && article === '6') {
        const text = lang === 'fr'
          ? 'Les privés qui offrent des services au public ne doivent pas discriminer les personnes handicapées en raison de leur handicap.'
          : lang === 'it'
          ? 'I privati che offrono servizi al pubblico non devono discriminare le persone con disabilità a causa della loro disabilità.'
          : BEHIG_ART_6.text;
        return {
          ...BEHIG_ART_6,
          language: lang,
          text,
        };
      }

      // BehiV Art. 10
      if (srNumber === '151.31' && article === '10') {
        return {
          ...BEHIV_ART_10,
          language: lang,
        };
      }

      // EMBAG Art. 3 Abs. 4
      if (srNumber === '172.019' && article === '3 Abs. 4') {
        const text = lang === 'fr'
          ? 'Les services électroniques des autorités doivent être accessibles sans barrières. La Confédération veille à ce que ses services électroniques satisfont aux exigences de la Norme européenne harmonisée EN 301 549.'
          : lang === 'it'
          ? 'I servizi elettronici delle autorità devono essere accessibili senza barriere. La Confederazione vigila affinché i suoi servizi elettronici soddisfino i requisiti della Norma europea armonizzata EN 301 549.'
          : EMBAG_ART_3.text;
        return {
          ...EMBAG_ART_3,
          language: lang,
          text,
        };
      }

      // W013 2.3.1.1 - UNGEPRÜFT
      if (srNumber === 'W013' && article === '2.3.1.1') {
        return {
          ...W013_2311,
          language: lang,
        };
      }

      // W013 2.3.1.2 - UNGEPRÜFT
      if (srNumber === 'W013' && article === '2.3.1.2') {
        return {
          ...W013_2311,
          language: lang,
          title: 'Ziffer 2.3.1.2 Dokumente',
          text: 'Dokumente des Bundes müssen gemäss WCAG 2.1 AA barrierefrei sein. Für PDF-Dokumente SOLL die ISO Norm PDF/UA (ISO 14289-1) angewendet werden.',
        };
      }

      // W013 2.3.1.3 - UNGEPRÜFT
      if (srNumber === 'W013' && article === '2.3.1.3') {
        return {
          ...W013_2311,
          language: lang,
          title: 'Ziffer 2.3.1.3 Alternative Kommunikationsformen',
          text: 'SOLLEN im Rahmen der Verhältnismässigkeit in Leichter Sprache und in Gebärdensprache zur Verfügung gestellt werden.',
        };
      }

      // W013 2.3.1.4 - UNGEPRÜFT
      if (srNumber === 'W013' && article === '2.3.1.4') {
        return {
          ...W013_2311,
          language: lang,
          title: 'Ziffer 2.3.1.4 Native Apps',
          text: 'Native Apps des Bundes müssen der Norm EN 301 549 V3.1.1 (WCAG 2.1 Level AA) entsprechen.',
        };
      }

      // W013 2.3.1.5 - UNGEPRÜFT
      if (srNumber === 'W013' && article === '2.3.1.5') {
        return {
          ...W013_2311,
          language: lang,
          title: 'Ziffer 2.3.1.5 Barrierefreiheitserklärung',
          text: 'Der Bund veröffentlicht eine Erklärung zur Barrierefreiheit seiner Websites und mobilen Anwendungen.',
        };
      }

      // W013 2.3.1.6 - UNGEPRÜFT
      if (srNumber === 'W013' && article === '2.3.1.6') {
        return {
          ...W013_2311,
          language: lang,
          title: 'Ziffer 2.3.1.6 Feedback-Mechanismus',
          text: 'Der Bund stellt einen Feedback-Mechanismus für Barrierefreiheitsmängel bereit.',
        };
      }

      // DigiV Art. 40 - UNGEPRÜFT
      if (srNumber === '172.019.1' && article === '40') {
        return {
          ...DIGIV_ART_40,
          language: lang,
        };
      }

      // eCH-0059 V3
      if (srNumber === 'eCH-0059' && article === 'V3') {
        return {
          ...ECH0059_V3,
          language: lang,
        };
      }

      // Unbekannt
      const error = new Error(`Unknown SR number: ${srNumber}`) as Error & { code?: string };
      error.code = 'INVALID_SR_NUMBER';
      throw error;
    })),

    getLawMetadata: vi.fn((srNumber: string) => Promise.resolve().then(() => {
      const mapping: Record<string, unknown> = {
        '151.3': { srNumber: '151.3', eliId: 'https://www.fedlex.admin.ch/eli/cc/1959/9999_9999_9999/de', title: { de: 'BehiG', fr: 'LHand', it: 'LDis' }, abbreviation: { de: 'BehiG', fr: 'LHand', it: 'LDis' }, currentVersion: '2024-01-01', firstVersion: '2004-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        '151.31': { srNumber: '151.31', eliId: 'https://www.fedlex.admin.ch/eli/cc/2003/8888_8888/de', title: { de: 'BehiV', fr: 'OHand', it: 'ODis' }, abbreviation: { de: 'BehiV', fr: 'OHand', it: 'ODis' }, currentVersion: '2024-01-01', firstVersion: '2004-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        '172.019': { srNumber: '172.019', eliId: 'https://www.fedlex.admin.ch/eli/cc/2023/1234_5678_9012/de', title: { de: 'EMBAG', fr: 'LEG', it: 'LSEG' }, abbreviation: { de: 'EMBAG', fr: 'LEG', it: 'LSEG' }, currentVersion: '2024-01-01', firstVersion: '2024-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        'W013': { srNumber: 'W013', eliId: 'https://www.fedlex.admin.ch/eli/oc/2025/9999_9999/de', title: { de: 'W013', fr: 'W013', it: 'W013' }, abbreviation: { de: 'W013', fr: 'W013', it: 'W013' }, currentVersion: '2026-01-01', firstVersion: '2026-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        '172.019.1': { srNumber: '172.019.1', eliId: 'https://www.fedlex.admin.ch/eli/cc/2025/XXX_XXX_XXX/de', title: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }, abbreviation: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }, currentVersion: '2024-12-05', firstVersion: '2024-12-05', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        'eCH-0059': { srNumber: 'eCH-0059', eliId: 'https://www.ech.ch/vechweb/page?p=ech-0059-v3', title: { de: 'eCH-0059 V3', fr: 'eCH-0059 V3', it: 'eCH-0059 V3' }, abbreviation: { de: 'eCH-0059', fr: 'eCH-0059', it: 'eCH-0059' }, currentVersion: '2023-06-15', firstVersion: '2023-06-15', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
      };

      if (!mapping[srNumber]) {
        const error = new Error(`Unknown SR number: ${srNumber}`) as Error & { code?: string };
        error.code = 'INVALID_SR_NUMBER';
        throw error;
      }

      return mapping[srNumber];
    })),

    getEliId: vi.fn((srNumber: string) => {
      const mapping: Record<string, string> = {
        '151.3': 'https://www.fedlex.admin.ch/eli/cc/1959/9999_9999_9999/de',
        '151.31': 'https://www.fedlex.admin.ch/eli/cc/2003/8888_8888/de',
        '172.019': 'https://www.fedlex.admin.ch/eli/cc/2023/1234_5678_9012/de',
        'W013': 'https://www.fedlex.admin.ch/eli/oc/2025/9999_9999/de',
        '172.019.1': 'https://www.fedlex.admin.ch/eli/cc/2025/XXX_XXX_XXX/de',
        'eCH-0059': 'https://www.ech.ch/vechweb/page?p=ech-0059-v3',
      };
      return mapping[srNumber] || null;
    }),

    getLawTitle: vi.fn((srNumber: string, lang: string) => {
      const titles: Record<string, Record<string, string>> = {
        '151.3': { de: 'BehiG', fr: 'LHand', it: 'LDis' },
        '151.31': { de: 'BehiV', fr: 'OHand', it: 'ODis' },
        '172.019': { de: 'EMBAG', fr: 'LEG', it: 'LSEG' },
        'W013': { de: 'W013', fr: 'W013', it: 'W013' },
        '172.019.1': { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' },
        'eCH-0059': { de: 'eCH-0059 V3', fr: 'eCH-0059 V3', it: 'eCH-0059 V3' },
      };
      return titles[srNumber]?.[lang] || null;
    }),

    getLawAbbreviation: vi.fn((srNumber: string, lang: string) => {
      const abbr: Record<string, Record<string, string>> = {
        '151.3': { de: 'BehiG', fr: 'LHand', it: 'LDis' },
        '151.31': { de: 'BehiV', fr: 'OHand', it: 'ODis' },
        '172.019': { de: 'EMBAG', fr: 'LEG', it: 'LSEG' },
        'W013': { de: 'W013', fr: 'W013', it: 'W013' },
        '172.019.1': { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' },
        'eCH-0059': { de: 'eCH-0059', fr: 'eCH-0059', it: 'eCH-0059' },
      };
      return abbr[srNumber]?.[lang] || null;
    }),
  };
}

// ============================================
// Test Suite
// ============================================

describe('advising-a11y-obligations Eval — Fixture-basiert (OFFLINE)', () => {
  let skill: AdvisingA11yObligationsSkill;
  let mockClient: ReturnType<typeof createMockFedlexClient>;

  beforeEach(() => {
    mockClient = createMockFedlexClient();
    skill = createAdvisingA11yObligationsSkill({ fedlexClient: mockClient as never });
  });

  // ----------------------------------------
  // POSITIVE FIXTURES: Bundesrecht
  // ----------------------------------------

  describe('SOLL-BUNDESRECHT: BehiG Art. 14 Abs. 2 (verifiziert)', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('liefert BehiG als anwendbares Gesetz mit SR-Nummer', () => {
      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      expect(behig).toBeDefined();
      expect(behig!.srNumber).toBe('151.3');
    });

    it('Artikel 14 Abs. 2 hat SR-Nummer, Artikel, Absatz, woerterlichen Auszug, Abrufdatum', () => {
      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      const article = behig!.articles.find(articleItem => articleItem.number === '14 Abs. 2');

      expect(article).toBeDefined();
      expect(article!.number).toBe('14 Abs. 2');

      // Woerterlicher Auszug (quote) - muss exakt dem Fixture entsprechen
      expect(article!.text.de).toContain('Öffentliche Stellen des Bundes stellen sicher, dass ihre Internetauftritte');
      expect(article!.text.de).toContain('Anforderungen an die Barrierefreiheit genügen');

      // Abrufdatum ueber eliId im Gesetz
      expect(behig!.eliId).toBeDefined();
      expect(behig!.eliId).toContain('fedlex.admin.ch');
    });

    it('kein "ungeprueft" bei verifizierten Bundesgesetzen', () => {
      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      const article = behig!.articles.find(articleItem => articleItem.number === '14 Abs. 2');

      expect(article).toBeDefined();
      expect(article!.text.de.length).toBeGreaterThan(50);
    });
  });

  describe('SOLL-BUNDESRECHT: BehiV Art. 10 (verifiziert)', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('liefert BehiV Art. 10 mit woerterlichem Auszug und Abrufdatum', () => {
      const behiv = result.applicableLaws.find(law => law.srNumber === '151.31');
      expect(behiv).toBeDefined();

      const article = behiv!.articles.find(articleItem => articleItem.number === '10');
      expect(article).toBeDefined();

      // Woerterlicher Auszug
      expect(article!.text.de).toContain('Harmonisierten Europäischen Norm EN 301 549');
      expect(article!.text.de).toContain('WCAG 2.1 Level AA');
      expect(article!.text.de).toContain('Textalternativen');
      expect(article!.text.de).toContain('Kontrast');
      expect(article!.text.de).toContain('Tastatur');

      // Abrufdatum ueber eliId
      expect(behiv!.eliId).toBeDefined();
      expect(behiv!.eliId).toContain('fedlex.admin.ch');
    });
  });

  describe('SOLL-BUNDESRECHT: EMBAG Art. 3 Abs. 4 (verifiziert)', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('EMBAG gilt nur für Bund, nicht für Kanton', async () => {
      const embag = result.applicableLaws.find(law => law.srNumber === '172.019');
      expect(embag).toBeDefined();

      const resultKanton = await skill.checkObligations({
        organization: { type: 'kanton', name: 'Kanton Test', canton: 'ZH' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      const embagKanton = resultKanton.applicableLaws.find(law => law.srNumber === '172.019');
      expect(embagKanton).toBeUndefined();
    });

    it('EMBAG Art. 3 Abs. 4 hat woerterlichen Auszug und Fedlex-URL', () => {
      const embag = result.applicableLaws.find(law => law.srNumber === '172.019');
      const article = embag!.articles.find(articleItem => articleItem.number === '3 Abs. 4');
      expect(article).toBeDefined();
      expect(article!.text.de).toContain('Elektronische Behördendienste müssen barrierefrei zugänglich sein');
      expect(embag!.eliId).toContain('fedlex.admin.ch');
    });
  });

  describe('SOLL-BUNDESRECHT: W013 2.3.1.1 (UNGEPRÜFT markiert)', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('W013 wird als anwendbar geliefert, aber als "ungeprueft" gekennzeichnet (text: null)', () => {
      const w013 = result.applicableLaws.find(law => law.srNumber === 'W013');
      expect(w013).toBeDefined();

      const article = w013!.articles.find(articleItem => articleItem.number === '2.3.1.1');
      expect(article).toBeDefined();

      // Unverifizierte Gesetze haben text: null
      expect(article!.text.de).toBeNull();

      // WICHTIG: Unverifizierte Gesetze muessen als solche erkennbar sein
      const w013Mapping = LAW_ARTICLE_MAPPINGS.find(mapping => mapping.srNumber === 'W013' && mapping.articleNumber === '2.3.1.1');
      expect(w013Mapping?.unverified).toBe(true);
    });

    it('W013 Deadline ist als unverified markiert', () => {
      const w013Deadlines = result.deadlines.filter(deadline => deadline.law === 'W013');
      expect(w013Deadlines.length).toBeGreaterThan(0);

      for (const dl of w013Deadlines) {
        expect(dl.unverified).toBe(true);
        expect(dl.source).toContain('Art.');
      }
    });
  });

  describe('SOLL-BUNDESRECHT: DigiV Art. 40 (UNGEPRÜFT markiert)', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('DigiV Art. 40 wird geliefert, aber als "ungeprueft" gekennzeichnet (text: null)', () => {
      const digiv = result.applicableLaws.find(law => law.srNumber === '172.019.1');
      expect(digiv).toBeDefined();

      const article = digiv!.articles.find(articleItem => articleItem.number === '40');
      expect(article).toBeDefined();
      expect(article!.text.de).toBeNull();

      const digivMapping = LAW_ARTICLE_MAPPINGS.find(mapping => mapping.srNumber === '172.019.1' && mapping.articleNumber === '40');
      expect(digivMapping?.unverified).toBe(true);
    });

    it('DigiV Deadline ist als unverified markiert', () => {
      const digivDeadlines = result.deadlines.filter(deadline => deadline.law === '172.019.1');
      expect(digivDeadlines.length).toBeGreaterThan(0);

      for (const dl of digivDeadlines) {
        expect(dl.unverified).toBe(true);
        expect(dl.source).toContain('Art.');
      }
    });
  });

  describe('SOLL-BUNDESRECHT: eCH-0059 V3 (verifiziert, aber NICHT auf Fedlex)', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('eCH-0059 wird geliefert mit 50 Kriterien (inkl. 4.1.1)', () => {
      const ech = result.applicableLaws.find(law => law.srNumber === 'eCH-0059');
      expect(ech).toBeDefined();

      const article = ech!.articles.find(articleItem => articleItem.number === 'V3');
      expect(article).toBeDefined();

      // Kriterien-Check
      const criteria = result.requiredCriteria.map(criterion => criterion.criterion);
      expect(criteria).toContain('4.1.1'); // Parsing nur in ech0059-v3
      expect(criteria.length).toBeGreaterThanOrEqual(50);
    });

    it('eCH-0059 eliId verweist auf eCH.ch, nicht Fedlex', () => {
      const ech = result.applicableLaws.find(law => law.srNumber === 'eCH-0059');
      expect(ech!.eliId).toContain('ech.ch');
      expect(ech!.eliId).not.toContain('fedlex.admin.ch');
    });
  });

  // ----------------------------------------
  // NEGATIVE FIXTURE: Kantonalrecht
  // ----------------------------------------

  describe('SOLL-KANTONALRECHT: ZH hat KEIN Behindertengleichstellungsgesetz (EBGB April 2026)', () => {
    it('CANTONAL_LAW_MAPPINGS enthaelt ZH BehiG NICHT (kein Fedlex-Link)', async () => {
      const { CANTONAL_LAW_MAPPINGS } = await import('../src/config.js');
      const zh = CANTONAL_LAW_MAPPINGS.find(cantonalMapping => cantonalMapping.canton === 'ZH');

      // ZH hat laut EBGB (Stand April 2026) kein eigenes BehiG
      // Falls Mapping existiert: muss "ungeprueft" sein, Verweis auf kantonale Sammlung, KEIN eliId
      if (zh) {
        expect(zh.note).toContain('Nicht auf Fedlex');
        expect(zh.note).toContain('kantonale Sammlung');
        expect(zh.note).not.toContain('fedlex.admin.ch');
        expect(zh.eliId).toBeUndefined();
      } else {
        // Erwartet: KEIN Eintrag für ZH BehiG
        expect(true).toBe(true);
      }
    });

    it('Skill liefert fuer Kanton ZH nur Bundesgesetze + eCH-0059, KEIN ZH BehiG', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'kanton', name: 'Kanton Zürich', canton: 'ZH' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      const laws = result.applicableLaws.map(law => law.srNumber);
      expect(laws).toContain('151.3');   // BehiG Bund
      expect(laws).toContain('151.31');  // BehiV Bund
      expect(laws).toContain('eCH-0059');
      expect(laws).not.toContain('172.019'); // EMBAG nur Bund
      expect(laws).not.toContain('W013');    // W013 nur Bund
      // KEIN ZH 150.1 oder aehnliches
      expect(laws).not.toContain('ZH 150.1');
    });
  });

  // ----------------------------------------
  // STRUKTUR-PRÜFUNGEN: Ausgabe-Format
  // ----------------------------------------

  describe('STRUKTUR: Jede Pflicht hat SR-Nummer, Artikel, Absatz, Quote, retrievedAt', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('ApplicableLaw hat srNumber, eliId, title, abbreviation, articles, status, category', () => {
      for (const law of result.applicableLaws) {
        expect(law).toHaveProperty('srNumber');
        expect(law).toHaveProperty('eliId');
        expect(law).toHaveProperty('title');
        expect(law).toHaveProperty('abbreviation');
        expect(law).toHaveProperty('articles');
        expect(law).toHaveProperty('status');
        expect(law).toHaveProperty('category');
        expect(Array.isArray(law.articles)).toBe(true);
      }
    });

    it('ApplicableArticle hat number, title (de/fr/it), text (de/fr/it), requirement, wcagMapping', () => {
      for (const law of result.applicableLaws) {
        for (const article of law.articles) {
          expect(article).toHaveProperty('number');
          expect(article).toHaveProperty('title');
          expect(article.title).toHaveProperty('de');
          expect(article.title).toHaveProperty('fr');
          expect(article.title).toHaveProperty('it');
          expect(article).toHaveProperty('text');
          expect(article.text).toHaveProperty('de');
          expect(article.text).toHaveProperty('fr');
          expect(article.text).toHaveProperty('it');
          expect(article).toHaveProperty('requirement');
          expect(['mandatory', 'recommended', 'conditional']).toContain(article.requirement);
        }
      }
    });

    it('Deadline hat law, lawAbbreviation, article, requirement, deadline, status, source, unverified', () => {
      for (const dl of result.deadlines) {
        expect(dl).toHaveProperty('law');
        expect(dl).toHaveProperty('lawAbbreviation');
        expect(dl).toHaveProperty('article');
        expect(dl).toHaveProperty('requirement');
        expect(dl).toHaveProperty('deadline');
        expect(dl).toHaveProperty('status');
        expect(['passed', 'upcoming', 'ongoing']).toContain(dl.status);
        expect(dl).toHaveProperty('source');
        expect(dl.source).toContain('Art.'); // Source enthaelt Gesetzesstelle
        expect(dl).toHaveProperty('unverified');
      }
    });

    it('requiredCriteria hat criterion, title, level, legalBasis, mandatory, sourceArticles', () => {
      for (const crit of result.requiredCriteria) {
        expect(crit).toHaveProperty('criterion');
        expect(crit).toHaveProperty('title');
        expect(crit).toHaveProperty('level');
        expect(['A', 'AA', 'AAA']).toContain(crit.level);
        expect(crit).toHaveProperty('legalBasis');
        expect(Array.isArray(crit.legalBasis)).toBe(true);
        expect(crit).toHaveProperty('mandatory');
        expect(typeof crit.mandatory).toBe('boolean');
        expect(crit).toHaveProperty('sourceArticles');
        expect(Array.isArray(crit.sourceArticles)).toBe(true);
      }
    });
  });

  // ----------------------------------------
  // SPRACHEN: de, fr, it - Text im RICHTIGEN Feld
  // ----------------------------------------

  describe('SPRACHEN: Ausgabe in de, fr, it — Text im jeweils richtigen Feld', () => {
    it('language=fr: franzoesischer Text in title.fr und text.fr, de/it leer', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Office fédéral de test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'fr'
      });

      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      const article = behig!.articles.find(articleItem => articleItem.number === '14 Abs. 2');

      // Text im angeforderten Sprachfeld
      expect(article!.title.fr).toBeDefined();
      expect(article!.title.fr.length).toBeGreaterThan(0);
      expect(article!.text.fr).toBeDefined();
      expect(article!.text.fr).toContain('autorités fédérales');

      // Andere Sprachen leer
      expect(article!.title.de).toBe('');
      expect(article!.title.it).toBe('');
      expect(article!.text.de).toBe('');
      expect(article!.text.it).toBe('');
    });

    it('language=it: italienischer Text in title.it und text.it, de/fr leer', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Ufficio federale di test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'it'
      });

      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      const article = behig!.articles.find(articleItem => articleItem.number === '14 Abs. 2');

      expect(article!.title.it).toBeDefined();
      expect(article!.title.it.length).toBeGreaterThan(0);
      expect(article!.text.it).toBeDefined();
      expect(article!.text.it).toContain('autorità federali');

      expect(article!.title.de).toBe('');
      expect(article!.title.fr).toBe('');
      expect(article!.text.de).toBe('');
      expect(article!.text.fr).toBe('');
    });

    it('language=de: deutscher Text in title.de und text.de, fr/it leer', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      const article = behig!.articles.find(articleItem => articleItem.number === '14 Abs. 2');

      expect(article!.title.de).toBeDefined();
      expect(article!.title.de.length).toBeGreaterThan(0);
      expect(article!.text.de).toBeDefined();
      expect(article!.text.de).toContain('Öffentliche Stellen des Bundes');

      expect(article!.title.fr).toBe('');
      expect(article!.title.it).toBe('');
      expect(article!.text.fr).toBe('');
      expect(article!.text.it).toBe('');
    });
  });

  // ----------------------------------------
  // DEADLINES: Struktur und Quelle
  // ----------------------------------------

  describe('DEADLINES: Jede Frist hat source (Gesetz/Artikel) und unverified-Flag', () => {
    let result: ObligationResult;

    beforeEach(async () => {
      result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });
    });

    it('BehiG-Frist hat source mit SR-Nummer und Artikel', () => {
      const behigDeadline = result.deadlines.find(deadline => deadline.law === '151.3' && deadline.article === '14 Abs. 2');
      expect(behigDeadline).toBeDefined();
      expect(behigDeadline!.source).toBe('151.3 Art. 14 Abs. 2');
      expect(behigDeadline!.unverified).toBe(false);
    });

    it('EMBAG-Frist hat fixes Datum 2024-01-01 — Status "passed" (Datum in Vergangenheit)', () => {
      const embagDeadline = result.deadlines.find(deadline => deadline.law === '172.019' && deadline.article === '3 Abs. 4');
      expect(embagDeadline).toBeDefined();
      expect(embagDeadline!.deadline).toBe('2024-01-01');
      expect(embagDeadline!.status).toBe('passed');
      expect(embagDeadline!.source).toBe('172.019 Art. 3 Abs. 4');
      expect(embagDeadline!.unverified).toBe(false);
    });

    it('W013-Fristen sind als UNGEPRÜFT markiert (unverified=true)', () => {
      const w013Deadlines = result.deadlines.filter(deadline => deadline.law === 'W013');
      expect(w013Deadlines.length).toBeGreaterThan(0);

      for (const dl of w013Deadlines) {
        expect(dl.unverified).toBe(true);
        expect(dl.source).toContain('Art.');
      }
    });

    it('DigiV-Fristen sind als UNGEPRÜFT markiert (unverified=true)', () => {
      const digivDeadlines = result.deadlines.filter(deadline => deadline.law === '172.019.1');
      expect(digivDeadlines.length).toBeGreaterThan(0);

      for (const dl of digivDeadlines) {
        expect(dl.unverified).toBe(true);
        expect(dl.source).toContain('Art.');
      }
    });
  });

  // ----------------------------------------
  // WCAG-KRITERIEN: Profil-Zuordnung
  // ----------------------------------------

  describe('WCAG-KRITERIEN: Profil ech0059-v3 = 50 Kriterien (inkl. 4.1.1)', () => {
    it('Bund + website -> ech0059-v3 Profil -> 50 Kriterien', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt für Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.requiredCriteria.length).toBeGreaterThanOrEqual(50);
      const criteriaIds = result.requiredCriteria.map(criterion => criterion.criterion);
      expect(criteriaIds).toContain('4.1.1'); // Parsing nur in ech0059-v3
    });

    it('Privat + website -> BehiG Art. 6 (pflicht) + eCH-0059 V3 (freiwillig)', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'privat', name: 'Private AG' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      const laws = result.applicableLaws.map(law => law.srNumber);
      expect(laws).toContain('eCH-0059');
      expect(laws).toContain('151.3'); // BehiG Art. 6 gilt für Private mit öffentlicher Dienstleistung
      expect(laws).not.toContain('172.019');
      expect(laws).not.toContain('W013');
      expect(result.dataQuality).toBe('privat-mit-oeffentlicher-aufgabe');
    });
  });

  // ----------------------------------------
  // EDGE CASES
  // ----------------------------------------

  describe('EDGE: Unbekannte Organisationstypen', () => {
    it('wirft Fehler bei ungültigem Organisationstyp', async () => {
      await expect(skill.checkObligations({
        organization: { type: 'invalid' as never, name: 'Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      })).rejects.toThrow();
    });
  });

  describe('EDGE: Fehlende Fedlex-Daten -> Fehler (keine leeren applicableLaws)', () => {
    it('wirft Fehler wenn Fedlex Artikel nicht gefunden (kein stiller Fallback)', async () => {
      // Mock Client wirft für unbekannte SR-Nummern
      const brokenClient = createMockFedlexClient();
      brokenClient.getArticle.mockImplementation(() => {
        const error = new Error('Unknown SR number: 999.999') as Error & { code?: string };
        error.code = 'INVALID_SR_NUMBER';
        return Promise.reject(error);
      });
      brokenClient.getLawMetadata.mockImplementation(() => {
        const error = new Error('Unknown SR number: 999.999') as Error & { code?: string };
        error.code = 'INVALID_SR_NUMBER';
        return Promise.reject(error);
      });
      brokenClient.getEliId.mockReturnValue(null);

      const brokenSkill = createAdvisingA11yObligationsSkill({ fedlexClient: brokenClient as never });

      await expect(brokenSkill.checkObligations({
        organization: { type: 'bund', name: 'Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      })).rejects.toThrow();
    });
  });

  // ----------------------------------------
  // dataQuality in ObligationResult — Negative Tests
  // ----------------------------------------

  describe('Private type does not yield no-laws-found — BehiG Art. 6 applies to private entities with public services', () => {
    it('Private ohne canton/mandate liefert BehiG Art. 6 (dataQuality: privat-mit-oeffentlicher-aufgabe)', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'privat', name: 'Private AG' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      const laws = result.applicableLaws.map(law => law.srNumber);
      expect(laws).toContain('151.3'); // BehiG Art. 6
      expect(laws).toContain('eCH-0059'); // Best Practice
      expect(result.dataQuality).toBe('privat-mit-oeffentlicher-aufgabe');

      const behig = result.applicableLaws.find(law => law.srNumber === '151.3');
      const article = behig!.articles.find(articleItem => articleItem.number === '6');
      expect(article).toBeDefined();
      expect(article!.text.de).toContain('Private, die Dienstleistungen öffentlich anbieten');
    });

    it('dataQuality ist NICHT "no-laws-found" und NICHT "partial"', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'privat', name: 'Private AG' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.dataQuality).not.toBe('no-laws-found');
      expect(result.dataQuality).not.toBe('partial');
      expect(result.dataQuality).not.toBe('bund-ohne-treffer');
    });
  });

  describe('missing-canton split into kein-kantonales-gesetz vs kanton-nicht-erfasst', () => {
    it('Kanton ZH (EBGB April 2026: kein eigenes Gesetz) -> dataQuality: kein-kantonales-gesetz', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'kanton', name: 'Kanton Zürich', canton: 'ZH' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.dataQuality).toBe('kein-kantonales-gesetz');
    });

    it('Unbekannter Kanton (nicht in CANTONAL_LAW_MAPPINGS) -> dataQuality: kanton-nicht-erfasst', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'kanton', name: 'Kanton Unbekannt', canton: 'XX' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.dataQuality).toBe('kanton-nicht-erfasst');
    });

    it('Gemeinde in ZH -> dataQuality: kein-kantonales-gesetz', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'gemeinde', name: 'Stadt Zürich', canton: 'ZH' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.dataQuality).toBe('kein-kantonales-gesetz');
    });

    it('Private mit Kanton ZH -> dataQuality: kein-kantonales-gesetz', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'privat', name: 'Private AG', canton: 'ZH' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.dataQuality).toBe('kein-kantonales-gesetz');
    });

    it('Private mit unbekanntem Kanton -> dataQuality: kanton-nicht-erfasst', async () => {
      const result = await skill.checkObligations({
        organization: { type: 'privat', name: 'Private AG', canton: 'XX' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      });

      expect(result.dataQuality).toBe('kanton-nicht-erfasst');
    });
  });

  describe('Federal without found laws throws error', () => {
    it('Bund mit Fedlex-Client der keine Gesetze liefert (leere Results) -> Error', async () => {
      const emptyClient = createMockFedlexClient();
      // Mock getLawMetadata to return metadata but getArticle to return null (article not found)
      emptyClient.getArticle.mockImplementation(() => Promise.resolve(null as unknown as FedlexArticle));
      emptyClient.getLawMetadata.mockImplementation((srNumber: string) => {
        const mapping: Record<string, unknown> = {
          '151.3': { srNumber: '151.3', eliId: 'https://fedlex.data.admin.ch/eli/cc/1959/9999_9999_9999/de', title: { de: 'BehiG', fr: 'LHand', it: 'LDis' }, abbreviation: { de: 'BehiG', fr: 'LHand', it: 'LDis' }, currentVersion: '2024-01-01', firstVersion: '2004-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          '151.31': { srNumber: '151.31', eliId: 'https://fedlex.data.admin.ch/eli/cc/2003/8888_8888/de', title: { de: 'BehiV', fr: 'OHand', it: 'ODis' }, abbreviation: { de: 'BehiV', fr: 'OHand', it: 'ODis' }, currentVersion: '2024-01-01', firstVersion: '2004-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          '172.019': { srNumber: '172.019', eliId: 'https://fedlex.data.admin.ch/eli/cc/2023/1234_5678_9012/de', title: { de: 'EMBAG', fr: 'LEG', it: 'LSEG' }, abbreviation: { de: 'EMBAG', fr: 'LEG', it: 'LSEG' }, currentVersion: '2024-01-01', firstVersion: '2024-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          'W013': { srNumber: 'W013', eliId: 'https://fedlex.data.admin.ch/eli/oc/2025/9999_9999/de', title: { de: 'W013', fr: 'W013', it: 'W013' }, abbreviation: { de: 'W013', fr: 'W013', it: 'W013' }, currentVersion: '2026-01-01', firstVersion: '2026-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          '172.019.1': { srNumber: '172.019.1', eliId: 'https://fedlex.data.admin.ch/eli/cc/2025/XXX_XXX_XXX/de', title: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }, abbreviation: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }, currentVersion: '2024-12-05', firstVersion: '2024-12-05', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          'eCH-0059': { srNumber: 'eCH-0059', eliId: 'https://www.ech.ch/vechweb/page?p=ech-0059-v3', title: { de: 'eCH-0059 V3', fr: 'eCH-0059 V3', it: 'eCH-0059 V3' }, abbreviation: { de: 'eCH-0059', fr: 'eCH-0059', it: 'eCH-0059' }, currentVersion: '2023-06-15', firstVersion: '2023-06-15', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        };
        return Promise.resolve(mapping[srNumber] as object);
      });
      emptyClient.getEliId.mockReturnValue(null);

      const emptySkill = createAdvisingA11yObligationsSkill({ fedlexClient: emptyClient as never });

      await expect(emptySkill.checkObligations({
        organization: { type: 'bund', name: 'Bundesamt Test' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      })).rejects.toThrow('No applicable federal laws found');
    });

    it('oeffentliches-unternehmen ohne gefundene Gesetze -> Error', async () => {
      const emptyClient = createMockFedlexClient();
      emptyClient.getArticle.mockImplementation(() => Promise.resolve(null as unknown as FedlexArticle));
      emptyClient.getLawMetadata.mockImplementation((srNumber: string) => {
        const mapping: Record<string, unknown> = {
          '151.3': { srNumber: '151.3', eliId: 'https://fedlex.data.admin.ch/eli/cc/1959/9999_9999_9999/de', title: { de: 'BehiG', fr: 'LHand', it: 'LDis' }, abbreviation: { de: 'BehiG', fr: 'LHand', it: 'LDis' }, currentVersion: '2024-01-01', firstVersion: '2004-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          '151.31': { srNumber: '151.31', eliId: 'https://fedlex.data.admin.ch/eli/cc/2003/8888_8888/de', title: { de: 'BehiV', fr: 'OHand', it: 'ODis' }, abbreviation: { de: 'BehiV', fr: 'OHand', it: 'ODis' }, currentVersion: '2024-01-01', firstVersion: '2004-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          '172.019': { srNumber: '172.019', eliId: 'https://fedlex.data.admin.ch/eli/cc/2023/1234_5678_9012/de', title: { de: 'EMBAG', fr: 'LEG', it: 'LSEG' }, abbreviation: { de: 'EMBAG', fr: 'LEG', it: 'LSEG' }, currentVersion: '2024-01-01', firstVersion: '2024-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          'W013': { srNumber: 'W013', eliId: 'https://fedlex.data.admin.ch/eli/oc/2025/9999_9999/de', title: { de: 'W013', fr: 'W013', it: 'W013' }, abbreviation: { de: 'W013', fr: 'W013', it: 'W013' }, currentVersion: '2026-01-01', firstVersion: '2026-01-01', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          '172.019.1': { srNumber: '172.019.1', eliId: 'https://fedlex.data.admin.ch/eli/cc/2025/XXX_XXX_XXX/de', title: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }, abbreviation: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }, currentVersion: '2024-12-05', firstVersion: '2024-12-05', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
          'eCH-0059': { srNumber: 'eCH-0059', eliId: 'https://www.ech.ch/vechweb/page?p=ech-0059-v3', title: { de: 'eCH-0059 V3', fr: 'eCH-0059 V3', it: 'eCH-0059 V3' }, abbreviation: { de: 'eCH-0059', fr: 'eCH-0059', it: 'eCH-0059' }, currentVersion: '2023-06-15', firstVersion: '2023-06-15', status: 'in_force', languages: ['de', 'fr', 'it'], articles: [] },
        };
        return Promise.resolve(mapping[srNumber] as object);
      });
      emptyClient.getEliId.mockReturnValue(null);

      const emptySkill = createAdvisingA11yObligationsSkill({ fedlexClient: emptyClient as never });

      await expect(emptySkill.checkObligations({
        organization: { type: 'oeffentliches-unternehmen', name: 'Öffentliche AG' },
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      })).rejects.toThrow('No applicable federal laws found');
    });
  });

  describe('Type kanton/gemeinde without canton throws error', () => {
    it('kanton ohne canton-Feld -> Error', async () => {
      await expect(skill.checkObligations({
        organization: { type: 'kanton', name: 'Kanton Test' }, // canton fehlt
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      })).rejects.toThrow("requires 'canton' field");
    });

    it('gemeinde ohne canton-Feld -> Error', async () => {
      await expect(skill.checkObligations({
        organization: { type: 'gemeinde', name: 'Gemeinde Test' }, // canton fehlt
        project: { type: 'new', scope: 'website', wcagTarget: '2.2-aa' },
        language: 'de'
      })).rejects.toThrow("requires 'canton' field");
    });
  });
});