/**
 * @bit-a11y/a11y-quality-shared
 * Relevance model for WCAG criteria (replaces three profiles)
 * 
 * Three relevance values:
 * - profile: Criterion belongs to selected profile (ech0059-v3 | wcag22-aa)
 * - project: Mandatory for this project, requires rationale field
 * - voluntary: Additional testing without obligation
 */

import {
  getCriterionIdsByProfile
} from './criteria-registry.js';

export type Relevance = 'profile' | 'project' | 'voluntary';

export interface RelevanceEntry {
  criterion: string;
  relevance: Relevance;
  rationale?: string;           // Required when relevance === 'project'
  profile?: 'ech0059-v3' | 'wcag22-aa'; // Required when relevance === 'profile'
}

export interface ProjectRelevanceConfig {
  version: '1.0';
  profile: 'ech0059-v3' | 'wcag22-aa'; // Base profile
  entries: RelevanceEntry[];
}

/**
 * Validates relevance configuration
 * Fails if project without rationale
 */
export function validateRelevanceConfig(config: ProjectRelevanceConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const entry of config.entries) {
    if (entry.relevance === 'project' && (!entry.rationale || entry.rationale.trim() === '')) {
      errors.push(`Criterion ${entry.criterion}: relevance='project' requires rationale field`);
    }
    if (entry.relevance === 'profile' && !entry.profile) {
      errors.push(`Criterion ${entry.criterion}: relevance='profile' requires profile field`);
    }
    if (entry.relevance === 'profile' && entry.profile !== config.profile) {
      errors.push(`Criterion ${entry.criterion}: profile ${entry.profile} does not match base profile ${config.profile}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Creates default relevance from profile (all criteria = 'profile')
 */
export function createDefaultRelevance(profile: 'ech0059-v3' | 'wcag22-aa', criteria: string[]): ProjectRelevanceConfig {
  const profileCriteria = profile === 'ech0059-v3'
    ? getCriterionIdsByProfile('ech0059-v3')
    : getCriterionIdsByProfile('wcag22-aa');

  return {
    version: '1.0',
    profile,
    entries: criteria.map(criterion => ({
      criterion: criterion,
      relevance: profileCriteria.includes(criterion) ? 'profile' : 'voluntary',
      profile: profileCriteria.includes(criterion) ? profile : undefined,
    })),
  };
}