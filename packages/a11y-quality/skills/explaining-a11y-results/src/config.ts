/**
 * Configuration for explaining-a11y-results skill
 */

import { z } from 'zod';
import type { ExplainInput, Audience, Language, ExplanationType } from './types.js';

export const ExplainInputSchema = z.object({
  earlReportPaths: z.array(z.string()).min(1),
  audience: z.enum(['developer', 'product-owner', 'executive', 'screenreader-user']),
  language: z.enum(['de', 'fr', 'it', 'en']),
  scope: z.object({
    criteria: z.array(z.string()).optional(),
    modes: z.array(z.enum(['automatic', 'manual', 'screenreader'])).optional(),
    outcomes: z.array(z.enum(['passed', 'failed', 'cantTell', 'inapplicable'])).optional(),
  }).optional(),
  includePasses: z.boolean().default(false),
  includeSuppressed: z.boolean().default(true),
  maxLength: z.number().int().positive().optional(),
});

export const ExplainAssertionInputSchema = z.object({
  assertionId: z.string(),
  earlReportPath: z.string(),
  audience: z.enum(['developer', 'product-owner', 'executive', 'screenreader-user']),
  language: z.enum(['de', 'fr', 'it', 'en']),
});

export function validateExplainInput(input: unknown) {
  return ExplainInputSchema.parse(input);
}

export function validateExplainAssertionInput(input: unknown) {
  return ExplainAssertionInputSchema.parse(input);
}

export function getAudienceDisplayName(audience: Audience, language: Language): string {
  const names: Record<Audience, Record<Language, string>> = {
    developer: { de: 'Entwickler', en: 'Developer', fr: 'Développeur', it: 'Sviluppatore' },
    'product-owner': { de: 'Product Owner', en: 'Product Owner', fr: 'Product Owner', it: 'Product Owner' },
    executive: { de: 'Führungskraft', en: 'Executive', fr: 'Dirigeant', it: 'Dirigente' },
    'screenreader-user': { de: 'Screenreader-Nutzer*in', en: 'Screen Reader User', fr: 'Utilisateur de lecteur d\'écran', it: 'Utente screen reader' },
  };
  return names[audience]?.[language] ?? audience;
}

export function getLanguageDisplayName(language: Language): string {
  const names: Record<Language, string> = {
    de: 'Deutsch',
    en: 'English',
    fr: 'Français',
    it: 'Italiano',
  };
  return names[language] ?? language;
}