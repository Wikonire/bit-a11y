/**
 * Configuration for recording-a11y-results skill
 */

import { z } from 'zod';
import type { RecordingInput, SuppressionEntry, MergeOptions } from './types.js';

export const RecordingInputSchema = z.object({
  source: z.enum(['axe', 'playwright', 'vsr', 'nvda', 'voiceover', 'orca', 'manual', 'merged']),
  rawResults: z.any().optional(),
  context: z.object({
    url: z.string().url(),
    commit: z.string(),
    branch: z.string(),
    toolVersions: z.record(z.string(), z.string()),
    environment: z.object({
      os: z.string(),
      browser: z.string(),
      screenreader: z.string().optional(),
      screenreaderVersion: z.string().optional(),
    }),
    wcagBaseline: z.array(z.string()),
  }),
  suppressions: z.array(z.object({
    id: z.string(),
    ruleId: z.string(),
    tool: z.string(),
    selector: z.string(),
    justification: z.string(),
    responsible: z.string(),
    createdAt: z.string(),
    expiresAt: z.string().optional(),
    status: z.enum(['active', 'expired', 'revoked']),
  })).optional(),
});

export const SuppressionEntrySchema = z.object({
  id: z.string(),
  ruleId: z.string(),
  tool: z.string(),
  selector: z.string(),
  justification: z.string(),
  responsible: z.string(),
  createdAt: z.string(),
  expiresAt: z.string().optional(),
  status: z.enum(['active', 'expired', 'revoked']),
});

export const MergeOptionsSchema = z.object({
  deduplicate: z.boolean().default(true),
  strategy: z.enum(['newest', 'strict', 'manual']).default('newest'),
  outputPath: z.string().optional(),
});

export function validateRecordingInput(input: unknown): RecordingInput {
  return RecordingInputSchema.parse(input);
}

export function validateSuppressionEntry(input: unknown): SuppressionEntry {
  return SuppressionEntrySchema.parse(input);
}

export function validateMergeOptions(input: unknown): MergeOptions {
  return MergeOptionsSchema.parse(input);
}