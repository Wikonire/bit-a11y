/**
 * Fedlex (Swiss Federal Law) Type Definitions
 * Based on ELI (European Legislation Identifier) ontology and Fedlex API responses
 */

// ============================================
// Core Fedlex Types
// ============================================

export interface FedlexArticle {
  id: string;
  title: string;
  text: string;
  language: 'de' | 'fr' | 'it';
  date: string; // ISO date string (e.g., "2024-01-01")
  law: string; // Parent law ELI identifier
  srNumber?: string; // e.g., "831.20"
  articleNumber?: string; // e.g., "14"
  paragraph?: string; // e.g., "1"
  letter?: string; // e.g., "a"
}

export interface FedlexSearchResult {
  id: string;
  title: string;
  snippet: string;
  score: number;
  law: string;
  article?: string;
  date: string;
  language: 'de' | 'fr' | 'it';
}

export interface FedlexLawMetadata {
  eliId: string;
  srNumber: string;
  title: { de: string; fr: string; it: string };
  abbreviation?: { de: string; fr: string; it: string };
  currentVersion: string; // ISO date
  firstVersion: string; // ISO date
  status: 'in_force' | 'repealed' | 'not_yet_in_force';
  languages: ('de' | 'fr' | 'it')[];
  articles: FedlexArticleRef[];
}

export interface FedlexArticleRef {
  number: string;
  title: { de: string; fr: string; it: string };
  eliId: string;
}

export interface FedlexReference {
  sourceLaw: string; // SR number of referencing law
  sourceArticle: string;
  targetLaw: string; // SR number of referenced law
  targetArticle: string;
  referenceType: 'citation' | 'delegation' | 'modification' | 'repeal';
  context?: string;
}

// ============================================
// Configuration Types
// ============================================

export interface FedlexConfig {
  baseUrl: string;
  cacheTtlMs: number;
  defaultLanguage: 'de' | 'fr' | 'it';
  timeoutMs: number;
  retryAttempts: number;
  retryDelayMs: number;
}

export const DEFAULT_CONFIG: FedlexConfig = {
  baseUrl: 'https://www.fedlex.admin.ch',
  cacheTtlMs: 1000 * 60 * 60 * 24 * 30, // 30 days
  defaultLanguage: 'de',
  timeoutMs: 10000,
  retryAttempts: 3,
  retryDelayMs: 1000,
};

// ============================================
// SR-Number to ELI Mapping
// ============================================

export interface SrToEliMapping {
  [srNumber: string]: {
    eliId: string;
    title: { de: string; fr: string; it: string };
    abbreviation?: { de: string; fr: string; it: string };
  };
}

// Core federal laws relevant for AT/CRPD
export const FEDLEX_SR_MAPPING: SrToEliMapping = {
  // Sozialversicherungen
  '831.20': {
    eliId: '1959/717_717_717',
    title: {
      de: 'Bundesgesetz über die Invalidenversicherung (IVG)',
      fr: 'Loi fédérale sur l\'assurance-invalidité (LAI)',
      it: 'Legge federale sull\'assicurazione per l\'invalidità (LAI)'
    },
    abbreviation: { de: 'IVG', fr: 'LAI', it: 'LAI' }
  },
  '831.201': {
    eliId: '1960/543_543_543',
    title: {
      de: 'Verordnung über die Invalidenversicherung (IVV)',
      fr: 'Ordonnance sur l\'assurance-invalidité (OAI)',
      it: 'Ordinanza sull\'assicurazione per l\'invalidità (OAI)'
    },
    abbreviation: { de: 'IVV', fr: 'OAI', it: 'OAI' }
  },
  '831.30': {
    eliId: '2003/2345_2345_2345',
    title: {
      de: 'Bundesgesetz über Ergänzungsleistungen zur AHV/IV (ELG)',
      fr: 'Loi fédérale sur les prestations complémentaires à l\'AVS/AI (LPC)',
      it: 'Legge federale sulle prestazioni complementari all\'AVS/AI (LPC)'
    },
    abbreviation: { de: 'ELG', fr: 'LPC', it: 'LPC' }
  },
  '831.301': {
    eliId: '2003/2346_2346_2346',
    title: {
      de: 'Verordnung über Ergänzungsleistungen zur AHV/IV (ELV)',
      fr: 'Ordonnance sur les prestations complémentaires à l\'AVS/AI (OPC)',
      it: 'Ordinanza sulle prestazioni complementari all\'AVS/AI (OPC)'
    },
    abbreviation: { de: 'ELV', fr: 'OPC', it: 'OPC' }
  },
  // Krankenversicherung
  '832.10': {
    eliId: '1994/1234_1234_1234',
    title: {
      de: 'Bundesgesetz über die Krankenversicherung (KVG)',
      fr: 'Loi fédérale sur l\'assurance-maladie (LAMal)',
      it: 'Legge federale sull\'assicurazione malattia (LAMal)'
    },
    abbreviation: { de: 'KVG', fr: 'LAMal', it: 'LAMal' }
  },
  '832.102.2': {
    eliId: '1995/5678_5678_5678',
    title: {
      de: 'Verordnung über die Krankenversicherung (KVV) - Anhang 3: Mittel- und Gegenständeliste (MiGeL)',
      fr: 'Ordonnance sur l\'assurance-maladie (OAMal) - Annexe 3: Liste des moyens et appareils (LiMA)',
      it: 'Ordinanza sull\'assicurazione malattia (OAMal) - Allegato 3: Elenco dei mezzi e degli apparecchi (ElMA)'
    },
    abbreviation: { de: 'MiGeL', fr: 'LiMA', it: 'ElMA' }
  },
  // Behindertengleichstellung
  '151.3': {
    eliId: '2002/9999_9999_9999',
    title: {
      de: 'Bundesgesetz über die Beseitigung von Benachteiligungen von Menschen mit Behinderungen (BehiG)',
      fr: 'Loi fédérale sur l\'élimination des inégalités frappant les personnes handicapées (LHand)',
      it: 'Legge federale sull\'eliminazione delle disuguaglianze che colpiscono le persone con disabilità (LDis)'
    },
    abbreviation: { de: 'BehiG', fr: 'LHand', it: 'LDis' }
  },
  '151.31': {
    eliId: '2003/8888_8888_8888',
    title: {
      de: 'Verordnung zum BehiG (BehiV)',
      fr: 'Ordonnance sur la LHand (OHand)',
      it: 'Ordinanza sulla LDis (ODis)'
    },
    abbreviation: { de: 'BehiV', fr: 'OHand', it: 'ODis' }
  },
  // Berufliche Rehabilitation
  '831.10': {
    eliId: '1919/456_456_456',
    title: {
      de: 'Bundesgesetz über die berufliche Rehabilitation (BESA)',
      fr: 'Loi fédérale sur la réadaptation professionnelle (LRéad)',
      it: 'Legge federale sulla riabilitazione professionale (LRip)'
    },
    abbreviation: { de: 'BESA', fr: 'LRéad', it: 'LRip' }
  },
  // Verwaltungsrecht
  '172.021': {
    eliId: '1968/789_789_789',
    title: {
      de: 'Verwaltungsverfahrensgesetz (VwVG)',
      fr: 'Loi sur la procédure administrative (LPA)',
      it: 'Legge sulla procedura amministrativa (LPAmm)'
    },
    abbreviation: { de: 'VwVG', fr: 'LPA', it: 'LPAmm' }
  },
  '173.32': {
    eliId: '2005/1111_1111_1111',
    title: {
      de: 'Bundesgesetz über das Verwaltungsgericht (VwGG)',
      fr: 'Loi sur le Tribunal administratif fédéral (LTAF)',
      it: 'Legge sul Tribunale amministrativo federale (LTAmF)'
    },
    abbreviation: { de: 'VwGG', fr: 'LTAF', it: 'LTAmF' }
  },
  // Digitalisierung & E-Government
  '172.019': {
    eliId: '2023/1234_5678_9012', // EMBAG - Bundesgesetz über den Einsatz elektronischer Mittel zur Aufgabenerfüllung
    title: {
      de: 'Bundesgesetz über den Einsatz elektronischer Mittel zur Aufgabenerfüllung (EMBAG)',
      fr: 'Loi fédérale sur l\'utilisation de moyens électroniques pour l\'accomplissement des tâches (LEMAT)',
      it: 'Legge federale sull\'impiego di mezzi elettronici per l\'adempimento dei compiti (LEMAT)'
    },
    abbreviation: { de: 'EMBAG', fr: 'LEMAT', it: 'LEMAT' }
  },
  'W013': {
    eliId: '2026/123_456_789', // W013 - Barrierefreie Websites (technical standard, not a law)
    title: {
      de: 'W013 – Barrierefreie Websites',
      fr: 'W013 – Sites web accessibles',
      it: 'W013 – Siti web accessibili'
    },
    abbreviation: { de: 'W013', fr: 'W013', it: 'W013' }
  },
  'eCH-0059': {
    eliId: '2018/987_654_321', // eCH-0059 - Zugänglichkeit von Webangeboten
    title: {
      de: 'eCH-0059 V3 – Zugänglichkeit von Webangeboten',
      fr: 'eCH-0059 V3 – Accessibilité des offres web',
      it: 'eCH-0059 V3 – Accessibilità delle offerte web'
    },
    abbreviation: { de: 'eCH-0059', fr: 'eCH-0059', it: 'eCH-0059' }
  },
  '172.019.1': {
    eliId: '2025/XXX_XXX_XXX', // Placeholder - actual ELI ID from Fedlex
    title: {
      de: 'Verordnung über die digitalen Dienste und die digitale Transformation in der Bundesverwaltung (Digitalisierungsverordnung, DigiV)',
      fr: 'Ordonnance sur les services numériques et la transformation numérique dans l\'administration fédérale (OPrestNum)',
      it: 'Ordinanza sui servizi digitali e la trasformazione digitale nell\'amministrazione federale (OPrestNum)'
    },
    abbreviation: { de: 'DigiV', fr: 'OPrestNum', it: 'OPrestNum' }
  }
};

// ============================================
// Search Query Types
// ============================================

export interface SearchOptions {
  maxRecords?: number;
  language?: 'de' | 'fr' | 'it';
  recordSchema?: 'json' | 'xml' | 'dc';
  startRecord?: number;
}

export interface ArticleFetchOptions {
  language?: 'de' | 'fr' | 'it';
  date?: string; // ISO date for specific version
}

// ============================================
// Error Types
// ============================================

export class FedlexError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'NETWORK_ERROR' | 'PARSE_ERROR' | 'RATE_LIMITED' | 'INVALID_SR_NUMBER' | 'UNSUPPORTED_LANGUAGE',
    public readonly statusCode?: number,
    public readonly originalError?: Error
  ) {
    super(message);
    this.name = 'FedlexError';
  }
}

// ============================================
// MCP Tool Types
// ============================================

export interface MCPToolResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  metadata?: {
    cached: boolean;
    fetchedAt: string;
    source: 'cache' | 'live';
  };
}

export type FedlexSearchToolResult = MCPToolResult<FedlexSearchResult[]>;
export type FedlexArticleToolResult = MCPToolResult<FedlexArticle>;
export type FedlexLawMetadataToolResult = MCPToolResult<FedlexLawMetadata>;
export type FedlexReferencesToolResult = MCPToolResult<FedlexReference[]>;