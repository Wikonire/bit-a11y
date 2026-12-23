/**
 * Validation Helpers for Prompt Arguments
 * Separate module to avoid circular dependencies and server initialization
 */

export const VALID_WCAG_LEVELS = ['wcag22-aa', 'ech0059-v3'] as const;
export const VALID_PROFILES = ['wcag22-aa', 'ech0059-v3'] as const;
export const VALID_ORG_TYPES = ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'] as const;
export const VALID_PROJECT_TYPES = ['new', 'existing', 'redesign'] as const;
export const VALID_SCOPES = ['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed'] as const;

export type ValidWcagLevel = typeof VALID_WCAG_LEVELS[number];
export type ValidProfile = typeof VALID_PROFILES[number];
export type ValidOrgType = typeof VALID_ORG_TYPES[number];
export type ValidProjectType = typeof VALID_PROJECT_TYPES[number];
export type ValidScope = typeof VALID_SCOPES[number];

export function validateWcagLevel(value: string | undefined, defaultValue: ValidWcagLevel = 'wcag22-aa'): ValidWcagLevel {
  if (!value || value.trim() === '') return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (VALID_WCAG_LEVELS.includes(normalized as ValidWcagLevel)) {
    return normalized as ValidWcagLevel;
  }
  throw new Error(`Invalid wcagLevel: "${value}". Must be one of: ${VALID_WCAG_LEVELS.join(', ')}`);
}

export function validateProfile(value: string, defaultValue: ValidProfile = 'wcag22-aa'): ValidProfile {
  if (!value || value.trim() === '') return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (VALID_PROFILES.includes(normalized as ValidProfile)) {
    return normalized as ValidProfile;
  }
  throw new Error(`Invalid profile: "${value}". Must be one of: ${VALID_PROFILES.join(', ')}`);
}

export function validateOrgType(value: string): ValidOrgType {
  const normalized = value.trim().toLowerCase();
  if (VALID_ORG_TYPES.includes(normalized as ValidOrgType)) {
    return normalized as ValidOrgType;
  }
  throw new Error(`Invalid orgType: "${value}". Must be one of: ${VALID_ORG_TYPES.join(', ')}`);
}

export function validateProjectType(value: string): ValidProjectType {
  const normalized = value.trim().toLowerCase();
  if (VALID_PROJECT_TYPES.includes(normalized as ValidProjectType)) {
    return normalized as ValidProjectType;
  }
  throw new Error(`Invalid projectType: "${value}". Must be one of: ${VALID_PROJECT_TYPES.join(', ')}`);
}

export function validateScope(value: string): ValidScope {
  const normalized = value.trim().toLowerCase();
  if (VALID_SCOPES.includes(normalized as ValidScope)) {
    return normalized as ValidScope;
  }
  throw new Error(`Invalid scope: "${value}". Must be one of: ${VALID_SCOPES.join(', ')}`);
}

export function validateBooleanString(value: string, defaultValue: string = 'false'): string {
  if (!value || value.trim() === '') return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (['true', 'false', '1', '0', 'yes', 'no'].includes(normalized)) {
    return normalized === 'true' || normalized === '1' || normalized === 'yes' ? 'true' : 'false';
  }
  throw new Error(`Invalid boolean value: "${value}". Must be true/false, 1/0, or yes/no`);
}