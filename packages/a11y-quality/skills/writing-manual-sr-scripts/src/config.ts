/**
 * Configuration and formatting utilities for manual SR scripts
 */

import { z } from 'zod';
import type {
  OutputFormatConfig,
  OutputVerbosity,
  IconMode,
  SRCombination,
  ManualSRScriptInput,
} from './types.js';
import { DEFAULT_OUTPUT_FORMAT, ICON_FRIENDLY_FORMAT, STANDARD_COMBINATIONS } from './types.js';

/** Zod schema for OutputFormatConfig */
export const OutputFormatConfigSchema = z.object({
  verbosity: z.enum(['compact', 'standard', 'verbose', 'screenreader-friendly']).default('screenreader-friendly'),
  iconMode: z.enum(['emoji', 'text', 'none', 'sr-only']).default('none'),
  useHeadings: z.boolean().default(true),
  includeTimestamps: z.boolean().default(true),
  includeStepNumbers: z.boolean().default(true),
  explicitLabels: z.boolean().default(true),
  lineLength: z.number().int().positive().optional(),
});

export type OutputFormatConfigSchemaType = z.infer<typeof OutputFormatConfigSchema>;

export const ManualSRScriptInputSchema = z.object({
  source: z.enum(['journey', 'component', 'diff']),
  sourceRef: z.string().min(1),
  targetCombinations: z.array(z.object({
    screenreader: z.enum(['nvda', 'voiceover', 'jaws', 'talkback', 'orca']),
    browser: z.enum(['chrome', 'firefox', 'safari', 'edge']),
    os: z.enum(['windows', 'macos', 'ios', 'android', 'linux']),
    priority: z.enum(['P1', 'P2', 'P3']),
    label: z.string(),
    announcementNotes: z.string().optional(),
  })).optional(),
  wcagCriteria: z.array(z.string()).optional(),
  outputFormat: OutputFormatConfigSchema.optional(),
});

export function mergeOutputFormat(
  userFormat?: Partial<OutputFormatConfig>,
  base: OutputFormatConfig = DEFAULT_OUTPUT_FORMAT
): OutputFormatConfig {
  return {
    ...base,
    ...userFormat,
  };
}

export function validateOutputFormat(config: unknown): OutputFormatConfig {
  return OutputFormatConfigSchema.parse(config);
}

export function getDefaultFormat(): OutputFormatConfig {
  return { ...DEFAULT_OUTPUT_FORMAT };
}

export function getIconFriendlyFormat(): OutputFormatConfig {
  return { ...ICON_FRIENDLY_FORMAT };
}

export function getStandardCombinations(priorities?: Priority[]): SRCombination[] {
  if (!priorities || priorities.length === 0) {
    return STANDARD_COMBINATIONS;
  }
  return STANDARD_COMBINATIONS.filter(c => priorities.includes(c.priority));
}

export function getCombinationsByPriority(priority: Priority): SRCombination[] {
  return STANDARD_COMBINATIONS.filter(c => c.priority === priority);
}

export function formatIcon(icon: string, text: string, mode: IconMode): string {
  switch (mode) {
    case 'emoji':
      return `${icon} `;
    case 'text':
      return `[${text}] `;
    case 'none':
      return '';
    case 'sr-only':
      return `<span class="sr-only">${text}</span> `;
    default:
      return '';
  }
}

export function formatHeading(level: number, text: string, config: OutputFormatConfig): string {
  if (!config.useHeadings) {
    return config.explicitLabels ? `${text.toUpperCase()}:` : text;
  }
  const prefix = '#'.repeat(Math.min(level, 6));
  return `${prefix} ${text}`;
}

export function formatStep(
  stepNumber: number,
  title: string,
  config: OutputFormatConfig
): string {
  if (!config.includeStepNumbers) {
    return formatHeading(3, title, config);
  }
  if (config.explicitLabels) {
    return formatHeading(3, `Step ${stepNumber}: ${title}`, config);
  }
  return formatHeading(3, `${stepNumber}. ${title}`, config);
}

export function formatBullet(
  label: string,
  value: string,
  config: OutputFormatConfig,
  icon?: string,
  iconText?: string
): string {
  const iconStr = icon && iconText ? formatIcon(icon, iconText, config.iconMode) : '';
  const prefix = config.explicitLabels ? '• ' : '- ';
  return `${prefix}${iconStr}${label}: ${value}`;
}

export function formatKeyValue(
  key: string,
  value: string,
  config: OutputFormatConfig
): string {
  if (config.explicitLabels) {
    return `  ${key}: ${value}`;
  }
  return `  ${key}: ${value}`;
}

export function wrapText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if ((currentLine + ' ' + word).length > maxLength) {
      lines.push(currentLine.trim());
      currentLine = word;
    } else {
      currentLine += (currentLine ? ' ' : '') + word;
    }
  }
  if (currentLine) lines.push(currentLine.trim());

  return lines.join('\n');
}

export function generateScriptId(sourceRef: string): string {
  const date = new Date().toISOString().split('T')[0];
  const sanitized = sourceRef.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `sr-script-${sanitized}-${date}`;
}

import { SR_ANNOUNCEMENT_PROFILES } from './types.js';
import type { Priority } from './types.js';

export function getAnnouncementProfile(screenreader: SRCombination['screenreader']) {
  return SR_ANNOUNCEMENT_PROFILES[screenreader];
}