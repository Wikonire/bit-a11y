/**
 * Fedlex MCP Tools
 * Model Context Protocol tools for Swiss Federal Law lookup
 * Compatible with MCP servers and AI assistants
 */

import { getDefaultClient } from './client.js';
import type { FedlexClient } from './client.js';
import { FedlexError } from './types.js';
import type {
  FedlexSearchResult,
  FedlexArticle,
  FedlexLawMetadata,
  FedlexReference,
  MCPToolResult,
  FedlexSearchToolResult,
  FedlexArticleToolResult,
  FedlexLawMetadataToolResult,
  FedlexReferencesToolResult,
  SearchOptions,
  ArticleFetchOptions
} from './types.js';

export interface FedlexMCPTools {
  search_law: (params: { query: string; max_results?: number; language?: 'de' | 'fr' | 'it' }) => Promise<FedlexSearchToolResult>;
  get_article: (params: { sr_number: string; article: string; language?: 'de' | 'fr' | 'it'; date?: string }) => Promise<FedlexArticleToolResult>;
  get_law_metadata: (params: { sr_number: string }) => Promise<FedlexLawMetadataToolResult>;
  get_references: (params: { target_sr_number: string; target_article: string }) => Promise<FedlexReferencesToolResult>;
  list_registered_laws: () => Promise<MCPToolResult<{ sr_number: string; title_de: string; abbreviation_de: string }[]>>;
}

function createMCPTools(client: FedlexClient): FedlexMCPTools {
  return {
    /**
     * Search Swiss federal law using SRU
     * @param query - SRU query string (e.g., "SR 831.20 Art. 14", "SR 832.102.2 MiGeL", "Assistenzbeitrag")
     * @param max_results - Maximum number of results (default: 10)
     * @param language - Result language (default: "de")
     */
    async search_law({ query, max_results = 10, language = 'de' }): Promise<FedlexSearchToolResult> {
      try {
        const results = await client.searchSRU(query, { maxRecords: max_results, language });
        return {
          success: true,
          data: results,
          metadata: { cached: false, fetchedAt: new Date().toISOString(), source: 'live' }
        };
      } catch (error) {
        return handleError(error, 'search_law');
      }
    },

    /**
     * Get a specific article by SR number and article number
     * @param sr_number - SR number (e.g., "831.20" for IVG)
     * @param article - Article number (e.g., "14")
     * @param language - Language (default: "de")
     * @param date - Specific version date (ISO format, e.g., "2024-01-01")
     */
    async get_article({ sr_number, article, language = 'de', date }): Promise<FedlexArticleToolResult> {
      try {
        const result = await client.getArticle(sr_number, article, { language, date });
        return {
          success: true,
          data: result,
          metadata: { cached: false, fetchedAt: new Date().toISOString(), source: 'live' }
        };
      } catch (error) {
        return handleError(error, 'get_article');
      }
    },

    /**
     * Get metadata for a law (title, abbreviation, status, versions)
     * @param sr_number - SR number (e.g., "831.20")
     */
    async get_law_metadata({ sr_number }): Promise<FedlexLawMetadataToolResult> {
      try {
        const result = await client.getLawMetadata(sr_number);
        return {
          success: true,
          data: result,
          metadata: { cached: false, fetchedAt: new Date().toISOString(), source: 'live' }
        };
      } catch (error) {
        return handleError(error, 'get_law_metadata');
      }
    },

    /**
     * Find provisions that reference a specific article (reverse citation)
     * @param target_sr_number - SR number of the referenced law (e.g., "831.20")
     * @param target_article - Article number being referenced (e.g., "14")
     */
    async get_references({ target_sr_number, target_article }): Promise<FedlexReferencesToolResult> {
      try {
        const results = await client.getReferencingProvisions(target_sr_number, target_article);
        return {
          success: true,
          data: results,
          metadata: { cached: false, fetchedAt: new Date().toISOString(), source: 'live' }
        };
      } catch (error) {
        return handleError(error, 'get_references');
      }
    },

    /**
     * List all pre-registered federal laws with their SR numbers
     */
    async list_registered_laws(): Promise<MCPToolResult<{ sr_number: string; title_de: string; abbreviation_de: string }[]>> {
      try {
        const laws = client.getRegisteredLaws().map(srNumber => ({
          sr_number: srNumber,
          title_de: client.getLawTitle(srNumber, 'de') || '',
          abbreviation_de: client.getLawAbbreviation(srNumber, 'de') || ''
        }));
        return {
          success: true,
          data: laws,
          metadata: { cached: true, fetchedAt: new Date().toISOString(), source: 'cache' }
        };
      } catch (error) {
        return handleError(error, 'list_registered_laws');
      }
    }
  };
}

function handleError(error: unknown, toolName: string): MCPToolResult<never> {
  if (error instanceof FedlexError) {
    return {
      success: false,
      error: { code: error.code, message: error.message }
    };
  }
  return {
    success: false,
    error: {
      code: 'UNKNOWN_ERROR',
      message: `${toolName} failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  };
}

// ============================================
// Convenience Functions for Direct Usage
// ============================================

export async function searchLaw(
  query: string,
  options: SearchOptions = {}
): Promise<FedlexSearchResult[]> {
  const client = getDefaultClient();
  return client.searchSRU(query, options);
}

export async function getArticle(
  srNumber: string,
  article: string,
  options: ArticleFetchOptions = {}
): Promise<FedlexArticle> {
  const client = getDefaultClient();
  return client.getArticle(srNumber, article, options);
}

export async function getLawMetadata(srNumber: string): Promise<FedlexLawMetadata> {
  const client = getDefaultClient();
  return client.getLawMetadata(srNumber);
}

export async function getReferences(
  targetSrNumber: string,
  targetArticle: string
): Promise<FedlexReference[]> {
  const client = getDefaultClient();
  return client.getReferencingProvisions(targetSrNumber, targetArticle);
}

// ============================================
// AT/CRPD Specific Helper Functions
// ============================================

export interface ATLawBundle {
  ivg: { art14: FedlexArticle | null; art15: FedlexArticle | null };
  hmiV: { miga: FedlexSearchResult[] };
  behiG: { art8: FedlexArticle | null };
  kvg: { art31: FedlexArticle | null };
}

export async function fetchATRelevantLaws(language: 'de' | 'fr' | 'it' = 'de'): Promise<ATLawBundle> {
  const client = getDefaultClient();

  const [ivgArt14, ivgArt15, hmiVResults, behiGArt8, kvgArt31] = await Promise.allSettled([
    client.getArticle('831.20', '14', { language }),      // IVG Art. 14 Assistenzbeitrag
    client.getArticle('831.20', '15', { language }),      // IVG Art. 15 Hilfsmittel
    client.searchSRU('SR 832.102.2 MiGeL', { maxRecords: 5, language }), // HMiV MiGeL
    client.getArticle('151.3', '8', { language }),        // BehiG Art. 8 Angemessene Vorkehrungen
    client.getArticle('832.10', '31', { language })       // KVG Art. 31 Hilfsmittel
  ]);

  return {
    ivg: {
      art14: ivgArt14.status === 'fulfilled' ? ivgArt14.value : null,
      art15: ivgArt15.status === 'fulfilled' ? ivgArt15.value : null
    },
    hmiV: {
      miga: hmiVResults.status === 'fulfilled' ? hmiVResults.value : []
    },
    behiG: {
      art8: behiGArt8.status === 'fulfilled' ? behiGArt8.value : null
    },
    kvg: {
      art31: kvgArt31.status === 'fulfilled' ? kvgArt31.value : null
    }
  };
}

export async function checkLawVersionsForAT(srNumbers: string[] = ['831.20', '832.102.2', '151.3']): Promise<Record<string, string[]>> {
  const client = getDefaultClient();
  const results: Record<string, string[]> = {};

  for (const sr of srNumbers) {
    try {
      results[sr] = await client.getLawVersions(sr);
    } catch {
      results[sr] = [];
    }
  }
  return results;
}

// ============================================
// Export configured MCP tools
// ============================================

export function createFedlexMCPTools(client?: FedlexClient): FedlexMCPTools {
  const fedlexClient = client || getDefaultClient();
  return createMCPTools(fedlexClient);
}