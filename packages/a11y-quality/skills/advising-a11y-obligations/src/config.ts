/**
 * @bit-a11y/advising-a11y-obligations
 * Configuration and mappings for legal obligation checking
 * 
 * KORRIGIERT (K-02, K-03):
 * - BehiG Art. 14 Abs. 2 (SR 151.3) — Web-Zugänglichkeitspflicht (nicht Art. 8)
 * - BehiV Art. 10 (SR 151.31) — Verordnungsbestimmung
 * - EMBAG Art. 3 Abs. 4 (SR 172.019) — E-Government-Zugänglichkeit
 * - W013 v1.0 (2026-01-01) — **UNGEPRÜFT** (Bundeskanzlei-Folien: 11.12.2025)
 * - DigiV SR 172.019.1 Art. 40 — **UNGEPRÜFT**
 * - IVG, KVG, BESA, HMiV GESTRICHEN (kein Bezug zu Web-Barrierefreiheit)
 * - Kantonale Gesetze: KEINE Fedlex-Links, Verweis auf kantonale Sammlungen/LexFind
 */

import type {
  AdvisingConfig,
  LawArticleMapping,
  DeadlineMapping,
  CantonalLawMapping,
  OrganizationType,
  ProjectType,
  ProjectScope,
} from './types.js';

import { DEFAULT_ADVISING_CONFIG } from './types.js';

export { DEFAULT_ADVISING_CONFIG };
export type { AdvisingConfig };
export type { OrganizationType, ProjectType, ProjectScope } from './types.js';

// ============================================
// Law to Article Mappings
// ============================================

export const LAW_ARTICLE_MAPPINGS: LawArticleMapping[] = [
  // BehiG (Behindertengleichstellungsgesetz) - SR 151.3
  // KORREKTUR: Art. 8 ist Rechtsanspruch, nicht Pflicht. Web-Pflicht = Art. 14 Abs. 2
  {
    srNumber: '151.3',
    articleNumber: '14 Abs. 2',
    requirement: 'mandatory',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    appliesTo: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document', 'kiosk'],
    note: 'Web-Zugänglichkeitspflicht für öffentliche Stellen (Art. 14 Abs. 2 BehiG). Art. 8 BehiG ist Rechtsanspruch, keine behördliche Pflicht.',
  },

  // BehiV (Behindertengleichstellungsverordnung) - SR 151.31
  {
    srNumber: '151.31',
    articleNumber: '10',
    requirement: 'mandatory',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    appliesTo: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document'],
    note: 'Konkrete Anforderungen an Web-Zugänglichkeit in der Verordnung (BehiV Art. 10).',
  },

  // EMBAG (E-Government-Gesetz) - SR 172.019
  // KORREKTUR: SR 172.019 (nicht 172.010.1), Art. 3 Abs. 4 für Web-Zugänglichkeit
  {
    srNumber: '172.019',
    articleNumber: '3 Abs. 4',
    requirement: 'mandatory',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    appliesTo: ['bund'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document', 'kiosk'],
    note: 'Barrierefreie E-Government-Dienste (EMBAG Art. 3 Abs. 4).',
  },

  // W013 v1.0 (Weisung nachhaltige digitale Transformation) - UNGEPRÜFT
  // Bundeskanzlei-Folien: 11.12.2025, Inkraft: 2026-01-01
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.1',
    requirement: 'mandatory',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.2', '4.1.3'
    ],
    appliesTo: ['bund'],
    projectTypes: ['new', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document', 'kiosk'],
    note: 'UNGEPRÜFT: W013 v1.0 (2026-01-01), Bundeskanzlei-Folien 11.12.2025. WCAG 2.1 AA Referenz. 4.1.1 nur für ech0059-v3 Profil.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.2',
    requirement: 'mandatory',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.2', '4.1.3'
    ],
    appliesTo: ['bund'],
    projectTypes: ['new', 'redesign'],
    scopes: ['document'],
    note: 'UNGEPRÜFT: W013 2.3.1.2 - Dokumente (PDF/UA-1 + WCAG 2.1 AA).',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.3',
    requirement: 'recommended',
    wcagCriteria: ['3.1.5'],
    appliesTo: ['bund'],
    projectTypes: ['new', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document'],
    note: 'UNGEPRÜFT: W013 2.3.1.3 - Leichte Sprache & Gebärdensprache (SOLL).',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.4',
    requirement: 'mandatory',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.2', '4.1.3'
    ],
    appliesTo: ['bund'],
    projectTypes: ['new', 'redesign'],
    scopes: ['mobile'],
    note: 'UNGEPRÜFT: W013 2.3.1.4 - Native Apps WCAG 2.1 AA.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.5',
    requirement: 'mandatory',
    wcagCriteria: ['2.4.1', '2.4.2', '2.4.4', '2.4.6', '3.1.1', '3.2.1', '3.2.2', '3.3.2'],
    appliesTo: ['bund'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile'],
    note: 'UNGEPRÜFT: W013 2.3.1.5 - Barrierefreiheitserklärung.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.6',
    requirement: 'mandatory',
    wcagCriteria: ['2.4.1', '2.4.4', '3.3.2'],
    appliesTo: ['bund'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile'],
    note: 'UNGEPRÜFT: W013 2.3.1.6 - Feedback-Mechanismus.',
    unverified: true,
  },

  // DigiV (Digitalisierungsverordnung) - SR 172.019.1 - UNGEPRÜFT
  {
    srNumber: '172.019.1',
    articleNumber: '40',
    requirement: 'mandatory',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.2', '4.1.3'
    ],
    appliesTo: ['bund'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document', 'kiosk'],
    note: 'UNGEPRÜFT: DigiV SR 172.019.1 Art. 40 - Rechtsgrundlage für W013.',
    unverified: true,
  },

  // eCH-0059 V3 - Standard für öffentliche Stellen (mandatory)
  {
    srNumber: 'eCH-0059',
    articleNumber: 'V3',
    requirement: 'mandatory',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.1', '4.1.2', '4.1.3'
    ],
    appliesTo: ['bund', 'kanton', 'gemeinde'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document'],
    note: 'eCH-0059 V3 (rechtlich massgebend für Bund per BehiG/BehiV). Profil ech0059-v3 = 50 Kriterien (inkl. 4.1.1).',
  },

  // eCH-0059 V3 - Für Private freiwillig (Best Practice)
  {
    srNumber: 'eCH-0059',
    articleNumber: 'V3',
    requirement: 'recommended',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.1', '4.1.2', '4.1.3'
    ],
    appliesTo: ['privat', 'oeffentliches-unternehmen'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document'],
    note: 'eCH-0059 V3 als Best Practice für Private und öffentliche Unternehmen (freiwillig).',
  },

  // BehiG Art. 6 - Dienstleistungen Privater (für Private, die öffentlich anbieten)
  // Quelle: BehiG PDF (SR 151.3) - "Private, die Dienstleistungen öffentlich anbieten, dürfen Behinderte nicht auf Grund ihrer Behinderung diskriminieren."
  {
    srNumber: '151.3',
    articleNumber: '6',
    requirement: 'mandatory',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    appliesTo: ['privat'],
    projectTypes: ['new', 'existing', 'redesign'],
    scopes: ['website', 'webapp', 'mobile', 'document', 'kiosk'],
    note: 'BehiG Art. 6: Private, die Dienstleistungen öffentlich anbieten, dürfen Behinderte nicht diskriminieren. Web-Zugänglichkeit als Diskriminierungsverbot.',
  },

  // GESTRICHEN: IVG (831.20), KVG (832.10), BESA (831.10), HMiV (832.102.2)
  // Begründung: Kein direkter Bezug zu Web-Barrierefreiheit. Diese Gesetze regeln Sozialversicherungen/medizinische Leistungen.
];

// ============================================
// Deadline Mappings
// ============================================

export const DEADLINE_MAPPINGS: DeadlineMapping[] = [
  // BehiG Art. 14 Abs. 2 (Web-Zugänglichkeit)
  {
    srNumber: '151.3',
    articleNumber: '14 Abs. 2',
    requirement: 'Web-Zugänglichkeitspflicht für öffentliche Stellen (BehiG Art. 14 Abs. 2)',
    deadline: 'ongoing',
    status: 'relative-to-project-start',
    appliesTo: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen'],
  },

  // BehiV Art. 10
  {
    srNumber: '151.31',
    articleNumber: '10',
    requirement: 'Konkrete Web-Zugänglichkeitsanforderungen (BehiV Art. 10)',
    deadline: 'ongoing',
    status: 'relative-to-project-start',
    appliesTo: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen'],
  },

  // EMBAG Art. 3 Abs. 4
  {
    srNumber: '172.019',
    articleNumber: '3 Abs. 4',
    requirement: 'Barrierefreie E-Government-Dienste (EMBAG Art. 3 Abs. 4)',
    deadline: '2024-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
  },

  // W013 - UNGEPRÜFT
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.1',
    requirement: 'WCAG 2.1 AA für Websites und mobile Anwendungen (W013 2.3.1.1) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT: W013 v1.0 per 2026-01-01.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.2',
    requirement: 'WCAG 2.1 AA / PDF-UA für Dokumente (W013 2.3.1.2) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.3',
    requirement: 'Leichte Sprache und Gebärdensprache (W013 2.3.1.3, SOLL) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.4',
    requirement: 'WCAG 2.1 AA für Native Apps (W013 2.3.1.4) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.5',
    requirement: 'Erklärung zur Barrierefreiheit (W013 2.3.1.5) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: '2.3.1.6',
    requirement: 'Feedback-Mechanismus (W013 2.3.1.6) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT.',
    unverified: true,
  },
  {
    srNumber: 'W013',
    articleNumber: 'Review',
    requirement: 'Weisung W013 Überprüfung durch DTI (alle 4 Jahre) — UNGEPRÜFT',
    deadline: '2030-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT.',
    unverified: true,
  },

  // DigiV - UNGEPRÜFT
  {
    srNumber: '172.019.1',
    articleNumber: '40',
    requirement: 'Nachhaltige digitale Transformation: Accessibility (W013 Erlass) — UNGEPRÜFT',
    deadline: '2026-01-01',
    status: 'fixed',
    appliesTo: ['bund'],
    note: 'UNGEPRÜFT: DigiV SR 172.019.1 Art. 40.',
    unverified: true,
  },

  // eCH-0059 V3
  {
    srNumber: 'eCH-0059',
    articleNumber: 'V3',
    requirement: 'eCH-0059 V3 WCAG 2.1 AA Konformität',
    deadline: '2024-01-01',
    status: 'fixed',
    appliesTo: ['bund', 'kanton', 'gemeinde'],
  },
];

// ============================================
// Cantonal Law Mappings
// ============================================
// WICHTIG: Kantonale Gesetze sind NICHT auf Fedlex. Verweis auf kantonale Sammlungen/LexFind.
// Quelle: EBGB April 2026 – nur BL, BS, FR, NE, VS haben eigenes Behindertengleichstellungsgesetz.
// Systematiknummern und URLs aus den jeweiligen kantonalen Gesetzessammlungen (Stand 2026-12-05).

export const CANTONAL_LAW_MAPPINGS: CantonalLawMapping[] = [
  {
    canton: 'BL',
    srNumber: 'SGS 109',
    title: {
      de: 'Gesetz über die Rechte von Menschen mit Behinderungen (Behindertenrechtegesetz BL, BRG BL)',
      fr: 'Loi sur les droits des personnes handicapées (Loi sur les droits des personnes handicapées BL, LDPh BL)',
      it: 'Legge sui diritti delle persone con disabilità (Legge sui diritti delle persone con disabilità BL, LDPd BL)'
    },
    abbreviation: { de: 'BRG BL', fr: 'LDPh BL', it: 'LDPd BL' },
    keyArticles: ['4', '5', '8'],
    url: 'https://www.baselland.ch/themen/gesetze',
    note: 'Systematische Gesetzessammlung Basel-Landschaft SGS 109. Inkrafttreten: 01.01.2024. Quelle: Kantonale Gesetzessammlung BL, LexFind. EBGB April 2026.',
    verified: true,
  },
  {
    canton: 'BS',
    srNumber: 'SGS 140.500',
    title: {
      de: 'Gesetz über die Rechte von Menschen mit Behinderungen (Behindertenrechtegesetz, BRG)',
      fr: 'Loi sur les droits des personnes handicapées (Loi sur les droits des personnes handicapées, LDPh)',
      it: 'Legge sui diritti delle persone con disabilità (Legge sui diritti delle persone con disabilità, LDPd)'
    },
    abbreviation: { de: 'BRG', fr: 'LDPh', it: 'LDPd' },
    keyArticles: ['4', '5', '8'],
    url: 'https://www.gesetzessammlung.bs.ch/api/de/versions/5814/pdf_file',
    note: 'Systematische Gesetzessammlung Basel-Stadt SGS 140.500. Erlass: 18.09.2019, in Kraft seit 01.07.2020. Quelle: Gesetzessammlung BS, BGEx. EBGB April 2026.',
    verified: true,
  },
  {
    canton: 'FR',
    srNumber: 'SGF 10.4',
    title: {
      de: 'Gesetz über Menschen mit Behinderungen (BehG)',
      fr: 'Loi sur les personnes handicapées (LPh)',
      it: 'Legge sulle persone con disabilità (LPD)'
    },
    abbreviation: { de: 'BehG', fr: 'LPh', it: 'LPD' },
    keyArticles: ['4', '5', '6'],
    url: 'https://bdlf.fr.ch/app/de/texts_of_law/10.4',
    note: 'Systematische Gesetzessammlung Freiburg SGF 10.4. Erlass: 12.10.2017, in Kraft seit 01.01.2018. Quelle: Erlass-Sammlung FR, LexFind. EBGB April 2026.',
    verified: true,
  },
  {
    canton: 'NE',
    srNumber: 'RSN 820.22',
    title: {
      de: 'Gesetz über die Inklusion und Begleitung von Menschen mit Behinderung (LIncA)',
      fr: 'Loi sur l\'inclusion et l\'accompagnement des personnes vivant avec un handicap (LIncA)',
      it: 'Legge sull\'inclusione e l\'accompagnamento delle persone che vivono con una disabilità (LIncA)'
    },
    abbreviation: { de: 'LIncA', fr: 'LIncA', it: 'LIncA' },
    keyArticles: ['3', '4', '5'],
    url: 'https://rsn.ne.ch/DATA/program/books/rsne/pdf/82022.pdf',
    note: 'Recueil systématique neuchâtelois RSN 820.22. Erlass: 02.11.2021, in Kraft seit 01.01.2022. Quelle: RSN, LexFind. EBGB April 2026.',
    verified: true,
  },
  {
    canton: 'VS',
    srNumber: 'SGS 850.6',
    title: {
      de: 'Gesetz über die Rechte und die Inklusion von Menschen mit Behinderungen (GRIMB)',
      fr: 'Loi sur les droits et l\'inclusion des personnes en situation de handicap (LDIPH)',
      it: 'Legge sui diritti e l\'inclusione delle persone con disabilità (LDIPH)'
    },
    abbreviation: { de: 'GRIMB', fr: 'LDIPH', it: 'LDIPH' },
    keyArticles: ['35a', '35b', '35c'],
    url: 'https://lex.vs.ch/app/de/texts_of_law/850.6',
    note: 'Systematische Gesetzessammlung Wallis SGS 850.6. Erlass: 31.01.1991, neueste Fassung in Kraft seit 01.01.2022. Quelle: Erlass-Sammlung VS, LexFind. EBGB April 2026.',
    verified: true,
  },
];

// ============================================
// Get Applicable Mappings
// ============================================

export function getApplicableMappings(
  orgType: OrganizationType,
  projectType?: ProjectType,
  projectScope?: ProjectScope
): LawArticleMapping[] {
  return LAW_ARTICLE_MAPPINGS.filter(mapping => {
    if (!mapping.appliesTo.includes(orgType)) return false;
    if (projectType && !mapping.projectTypes.includes(projectType)) return false;
    if (projectScope && !mapping.scopes.includes(projectScope)) return false;
    return true;
  });
}

export function getDeadlinesForOrg(
  orgType: OrganizationType,
  includeUpcoming: boolean = true
): DeadlineMapping[] {
  return DEADLINE_MAPPINGS.filter(mapping => {
    if (!mapping.appliesTo.includes(orgType)) return false;
    // status is 'fixed' | 'relative-to-project-start', no 'upcoming' in type
    // The includeUpcoming parameter is kept for API compatibility but has no effect with current type
    if (!includeUpcoming && mapping.status === 'relative-to-project-start') return false;
    return true;
  });
}

export function getLawCategory(srNumber: string): 'at-crp' | 'ict' | 'procurement' | 'social' | 'general' {
  if (srNumber === '172.019' || srNumber === 'W013') return 'ict';
  if (srNumber === '151.3' || srNumber === '151.31') return 'social';
  if (srNumber === '172.019.1') return 'procurement';
  if (srNumber === 'eCH-0059') return 'general';
  return 'general';
}

export function getCantonalLaws(canton: string): CantonalLawMapping[] {
  return CANTONAL_LAW_MAPPINGS.filter(mapping => mapping.canton === canton);
}

// ============================================
// Organization Type to Law Mapping
// ============================================

export const ORG_TYPE_LAW_MAP: Record<OrganizationType, string[]> = {
  bund: ['151.3', '151.31', '172.019', 'W013', '172.019.1', 'eCH-0059'],
  kanton: ['151.3', '151.31', 'eCH-0059'],
  gemeinde: ['151.3', '151.31', 'eCH-0059'],
  'oeffentliches-unternehmen': ['151.3', '151.31', 'eCH-0059'],
  privat: ['151.3', 'eCH-0059'], // BehiG Art. 6 (pflicht) + eCH-0059 V3 (freiwillig Best Practice)
};

// ============================================
// Project Type/Scope to WCAG Profile Mapping
// ============================================

export const PROJECT_PROFILE_MAP: Record<ProjectScope, 'ech0059-v3' | 'wcag22-aa'> = {
  website: 'ech0059-v3',
  webapp: 'ech0059-v3',
  mobile: 'ech0059-v3',
  document: 'ech0059-v3',
  kiosk: 'ech0059-v3',
  mixed: 'ech0059-v3',
};

// ============================================
// WCAG 2.2 vs WCAG 2.1 Criteria by Profile
// ============================================

// ech0059-v3 = WCAG 2.1 AA (50 criteria, includes 4.1.1)
export const ECH0059_V3_CRITERIA = [
  '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
  '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5', '1.3.6',
  '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
  '2.1.1', '2.1.2', '2.1.4',
  '2.2.1', '2.2.2',
  '2.3.1', '2.3.2', '2.3.3',
  '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
  '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6',
  '3.1.1', '3.1.2',
  '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5',
  '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6',
  '4.1.1', '4.1.2', '4.1.3'
];

// wcag22-aa = WCAG 2.2 AA (55 criteria, no 4.1.1, adds 6 new A/AA)
export const WCAG22_AA_CRITERIA = [
  '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
  '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
  '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
  '2.1.1', '2.1.2', '2.1.4',
  '2.2.1', '2.2.2',
  '2.3.1', '2.3.2', '2.3.3',
  '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7', '2.4.11',
  '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
  '3.1.1', '3.1.2',
  '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
  '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
  '4.1.2', '4.1.3'
];

// WCAG 2.2 new A/AA criteria (6 total)
export const WCAG_22_NEW_AA_CRITERIA = ['2.4.11', '2.5.7', '2.5.8', '3.2.6', '3.3.7', '3.3.8'];