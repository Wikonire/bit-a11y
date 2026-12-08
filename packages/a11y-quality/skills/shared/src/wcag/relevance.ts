/**
 * @bit-a11y/a11y-quality-shared
 * Relevance model for WCAG criteria (replaces three profiles)
 * 
 * Three relevance values:
 * - profile: Criterion belongs to selected profile (ech0059-v3 | wcag22-aa)
 * - project: Mandatory for this project, requires rationale field
 * - voluntary: Additional testing without obligation
 */

export type Relevance = 'profil' | 'projekt' | 'freiwillig';

export interface RelevanceEntry {
  criterion: string;
  relevance: Relevance;
  grundlage?: string;           // Pflicht bei relevance === 'projekt'
  profil?: 'ech0059-v3' | 'wcag22-aa'; // Pflicht bei relevance === 'profil'
}

export interface ProjectRelevanceConfig {
  version: '1.0';
  profile: 'ech0059-v3' | 'wcag22-aa'; // Basisprofil
  entries: RelevanceEntry[];
}

/**
 * Validiert Relevanz-Konfiguration
 * Bricht ab, wenn projekt ohne grundlage
 */
export function validateRelevanceConfig(config: ProjectRelevanceConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const entry of config.entries) {
    if (entry.relevance === 'projekt' && (!entry.grundlage || entry.grundlage.trim() === '')) {
      errors.push(`Kriterium ${entry.criterion}: relevance='projekt' erfordert grundlage-Feld`);
    }
    if (entry.relevance === 'profil' && !entry.profil) {
      errors.push(`Kriterium ${entry.criterion}: relevance='profil' erfordert profil-Feld`);
    }
    if (entry.relevance === 'profil' && entry.profil !== config.profile) {
      errors.push(`Kriterium ${entry.criterion}: profil ${entry.profil} stimmt nicht mit Basisprofil ${config.profile} überein`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Erstellt Standard-Relevanz aus Profil (alle Kriterien = 'profil')
 */
export function createDefaultRelevance(profile: 'ech0059-v3' | 'wcag22-aa', criteria: string[]): ProjectRelevanceConfig {
  const profileCriteria = profile === 'ech0059-v3' 
    ? ECH0059_V3_CRITERIA 
    : WCAG22_AA_CRITERIA;

  return {
    version: '1.0',
    profile,
    entries: criteria.map(c => ({
      criterion: c,
      relevance: profileCriteria.includes(c) ? 'profil' : 'freiwillig',
      profil: profileCriteria.includes(c) ? profile : undefined,
    })),
  };
}

// Import der Kriterien-Listen (inline um Circular Dependency zu vermeiden)
const ECH0059_V3_CRITERIA = [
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

const WCAG22_AA_CRITERIA = [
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