/**
 * @bit-a11y/fetching-wcag-source
 * MCP Skill for fetching and verifying WCAG source documents from W3C GitHub
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import { WCAGSourceFetcher, type FetcherOptions, type SnapshotMetadata } from './core/fetcher.js';
import type {
  FetchCriterionInput,
  FetchUnderstandingInputMCP,
  FetchTechniquesInputMCP,
  VerifyToolkitInputMCP,
  CheckUpdatesInputMCP,
  GetCacheStatusInputMCP,
  FetchResult,
  VerifyToolkitResult,
  CacheStatus,
} from './types.js';
import { isWcagSourceError } from './types.js';

// ============================================
// Zod Schemas for Input Validation
// ============================================

const FetchCriterionInputSchema = z.object({
  criterion: z.string().regex(/^\d+\.\d+\.\d+$/),
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
  includeUnderstanding: z.boolean().optional(),
});

const FetchAllCriteriaInputSchema = z.object({
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
  level: z.enum(['A', 'AA', 'AAA']).optional(),
  forceRefresh: z.boolean().optional(),
});

const FetchUnderstandingInputSchema = z.object({
  criterion: z.string().regex(/^\d+\.\d+\.\d+$/),
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
});

const FetchTechniquesInputSchema = z.object({
  criterion: z.string().regex(/^\d+\.\d+\.\d+$/),
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
  technologies: z.array(z.string()).optional(),
});

const VerifyToolkitInputSchema = z.object({
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
  level: z.enum(['A', 'AA', 'AAA']).optional(),
});

const CheckUpdatesInputSchema = z.object({
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
});

const GetCacheStatusInputSchema = z.object({
  version: z.enum(['2.0', '2.1', '2.2']).optional(),
});

// ============================================
// Skill Class
// ============================================

export class FetchingWCAGSourceSkill {
  public readonly name = 'fetching-wcag-source';
  public readonly version = '0.1.0';
  public readonly description = 'Fetches and verifies WCAG source documents from W3C GitHub repository';

  private fetcher: WCAGSourceFetcher;

  constructor(fetcher?: WCAGSourceFetcher, fetcherOptions?: FetcherOptions) {
    this.fetcher = fetcher || new WCAGSourceFetcher(fetcherOptions);
  }

  async initialize(): Promise<void> {
    await this.fetcher.initialize();
  }

  // Allow injecting a custom fetcher for testing
  setFetcher(fetcher: WCAGSourceFetcher): void {
    this.fetcher = fetcher;
  }

  private getSourceMetadata(): SnapshotMetadata | null {
    return this.fetcher.getSnapshotMetadata();
  }

  private addSourceMetadata<T extends object>(result: T): T & { source: NonNullable<FetchResult['source']> } {
    const meta = this.getSourceMetadata();
    const source = meta ? {
      origin: 'wcag-snapshot' as const,
      source: meta.source,
      sourceUrl: meta.sourceUrl,
      extractedAt: meta.extractedAt,
      wcagVersion: meta.wcagVersion,
      totalCriteriaInSnapshot: meta.totalCriteria,
      versionsScanned: meta.versionsScanned,
    } : {
      origin: 'wcag-snapshot' as const,
      source: 'W3C WCAG Repository (local clone)',
      sourceUrl: 'https://github.com/w3c/wcag',
      extractedAt: new Date().toISOString(),
      wcagVersion: '2.2',
      totalCriteriaInSnapshot: 0,
      versionsScanned: [],
    };
    return { ...result, source } as T & { source: NonNullable<FetchResult['source']> };
  }

  // ============================================
  // MCP Tool: fetch_criterion
  // ============================================

  async fetchCriterionTool(args: unknown): Promise<CallToolResult> {
    let input: FetchCriterionInput;
    try {
      input = FetchCriterionInputSchema.parse(args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Invalid input', details: error.flatten().fieldErrors }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }

    try {
      const result = await this.fetcher.fetchCriterion({
        version: input.version,
        criteria: [input.criterion],
        includeUnderstanding: input.includeUnderstanding ?? true,
      });

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // MCP Tool: fetch_all_criteria
  // ============================================

  async fetchAllCriteriaTool(args: unknown): Promise<CallToolResult> {
    const input = FetchAllCriteriaInputSchema.parse(args);

    try {
      const result = await this.fetcher.fetchAllCriteria({
        version: input.version,
        level: input.level,
        forceRefresh: input.forceRefresh,
      });

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // MCP Tool: fetch_understanding
  // ============================================

  async fetchUnderstandingTool(args: unknown): Promise<CallToolResult> {
    let input: FetchUnderstandingInputMCP;
    try {
      input = FetchUnderstandingInputSchema.parse(args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Invalid input', details: error.flatten().fieldErrors }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }

    try {
      const result = await this.fetcher.fetchUnderstanding({
        criterion: input.criterion,
        version: input.version,
      });

      if (!result) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Understanding document not found' }, null, 2),
          }],
          isError: true,
        };
      }

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(this.addSourceMetadata(result), null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // MCP Tool: fetch_techniques
  // ============================================

  async fetchTechniquesTool(args: unknown): Promise<CallToolResult> {
    let input: FetchTechniquesInputMCP;
    try {
      input = FetchTechniquesInputSchema.parse(args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Invalid input', details: error.flatten().fieldErrors }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }

    try {
      const result = await this.fetcher.fetchTechniques({
        criterion: input.criterion,
        version: input.version,
        technologies: input.technologies,
      });

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(this.addSourceMetadata({ techniques: result }), null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // MCP Tool: verify_toolkit_criteria
  // ============================================

  async verifyToolkitCriteriaTool(args: unknown): Promise<CallToolResult> {
    let input: VerifyToolkitInputMCP;
    try {
      input = VerifyToolkitInputSchema.parse(args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Invalid input', details: error.flatten().fieldErrors }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }

    try {
      const result = await this.fetcher.verifyToolkit({
        version: input.version,
        level: input.level,
      });

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(this.addSourceMetadata(result), null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // MCP Tool: check_updates
  // ============================================

  async checkUpdatesTool(args: unknown): Promise<CallToolResult> {
    let input: CheckUpdatesInputMCP;
    try {
      input = CheckUpdatesInputSchema.parse(args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Invalid input', details: error.flatten().fieldErrors }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }

    try {
      const result = await this.fetcher.checkUpdates(input.version);

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(this.addSourceMetadata(result), null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // MCP Tool: get_cache_status
  // ============================================

  async getCacheStatusTool(args: unknown): Promise<CallToolResult> {
    let input: GetCacheStatusInputMCP;
    try {
      input = GetCacheStatusInputSchema.parse(args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: 'Invalid input', details: error.flatten().fieldErrors }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }

    try {
      const result = await this.fetcher.getCacheStatus(input.version);

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(this.addSourceMetadata(result), null, 2),
        }],
      };
    } catch (error) {
      if (isWcagSourceError(error)) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message, code: error.code }, null, 2),
          }],
          isError: true,
        };
      }
      throw error;
    }
  }

  // ============================================
  // Console Output Formatting
  // ============================================

  formatFetchResult(result: FetchResult): string {
    const lines: string[] = [];

    lines.push('WCAG Source Fetch Result');
    lines.push('='.repeat(50));
    lines.push('');
    lines.push(`Version: ${result.version}`);
    lines.push(`Fetched: ${result.fetchedAt}`);
    lines.push(`Cache: ${result.cacheStatus}`);
    lines.push(`Criteria: ${result.criteria.length}`);
    lines.push('');

    if (result.errors.length > 0) {
      lines.push('Errors:');
      for (const error of result.errors) {
        lines.push(`  - ${error}`);
      }
      lines.push('');
    }

    for (const sc of result.criteria) {
      lines.push(`${sc.number} ${sc.title} [${sc.level}]`);
      lines.push(`  Handle: ${sc.handle}`);
      lines.push(`  Change: ${sc.change}`);
      lines.push(`  Text: ${sc.text.substring(0, 100)}${sc.text.length > 100 ? '...' : ''}`);
      if (sc.subPoints.length > 0) {
        lines.push(`  Sub-points: ${sc.subPoints.length}`);
      }
      if (sc.notes.length > 0) {
        lines.push(`  Notes: ${sc.notes.length}`);
      }
      lines.push('');
    }

    return lines.join('\n');
  }

  formatVerifyResult(result: VerifyToolkitResult): string {
    const lines: string[] = [];

    lines.push('WCAG Toolkit Verification');
    lines.push('='.repeat(50));
    lines.push('');
    lines.push(`Version: ${result.version} ${result.level}`);
    lines.push(`Verified: ${result.verifiedAt}`);
    lines.push(`Expected: ${result.totalExpected}`);
    lines.push(`Actual: ${result.totalActual}`);
    lines.push(`Matches: ${result.matches}`);
    lines.push(`Mismatches: ${result.mismatches.length}`);
    lines.push(`Missing: ${result.missing.length}`);
    lines.push(`Extra: ${result.extra.length}`);
    lines.push('');

    if (result.mismatches.length > 0) {
      lines.push('Mismatches:');
      for (const m of result.mismatches) {
        lines.push(`  ${m.criterion}.${m.field}: expected="${m.expected}" actual="${m.actual}" [${m.severity}]`);
      }
      lines.push('');
    }

    if (result.missing.length > 0) {
      lines.push('Missing from toolkit:');
      for (const c of result.missing) {
        lines.push(`  - ${c}`);
      }
      lines.push('');
    }

    if (result.extra.length > 0) {
      lines.push('Extra in toolkit (not in source):');
      for (const c of result.extra) {
        lines.push(`  - ${c}`);
      }
      lines.push('');
    }

    return lines.join('\n');
  }

  formatCacheStatus(status: CacheStatus): string {
    const lines: string[] = [];

    lines.push('WCAG Source Cache Status');
    lines.push('='.repeat(50));
    lines.push('');
    lines.push(`Version: ${status.version}`);
    lines.push(`Criteria cached: ${status.criteriaCount}`);
    lines.push(`Understanding cached: ${status.understandingCount}`);
    lines.push(`Techniques cached: ${status.techniquesCount}`);
    lines.push(`Cache size: ${(status.cacheSizeBytes / 1024).toFixed(1)} KB`);
    lines.push(`Last fetched: ${status.fetchedAt}`);
    if (status.lastVerifiedAt) lines.push(`Last verified: ${status.lastVerifiedAt}`);
    lines.push(`Cache dir: ${status.cacheDir}`);

    return lines.join('\n');
  }
}

// ============================================
// Factory Function
// ============================================

export function createFetchingWCAGSourceSkill(fetcherOptions?: FetcherOptions): FetchingWCAGSourceSkill {
  const skill = new FetchingWCAGSourceSkill(undefined, fetcherOptions);
  return skill;
}

// ============================================
// Export Types
// ============================================

export type {
  FetchInput,
  FetchResult,
  FetchAllCriteriaResult,
  VerifyToolkitResult,
  CheckUpdatesResult,
  CacheStatus,
  WCAGVersion,
  FetchCriterionInput,
  FetchAllCriteriaInputMCP,
  FetchUnderstandingInputMCP,
  FetchTechniquesInputMCP,
  VerifyToolkitInputMCP,
  CheckUpdatesInputMCP,
  GetCacheStatusInputMCP,
} from './types.js';

// Export Zod schemas for MCP server
export {
  FetchCriterionInputSchema,
  FetchAllCriteriaInputSchema,
  FetchUnderstandingInputSchema,
  FetchTechniquesInputSchema,
  VerifyToolkitInputSchema,
  CheckUpdatesInputSchema,
  GetCacheStatusInputSchema,
};