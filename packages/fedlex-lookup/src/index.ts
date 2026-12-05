/**
 * @bit-a11y/fedlex-lookup
 * Fedlex (Swiss Federal Law) lookup for AT/CRPD compliance tools
 * 
 * Provides:
 * - SRU search for federal laws
 * - REST API access to article full texts (JSON-LD)
 * - Law metadata and version history
 * - Reverse citation lookup (SPARQL)
 * - MCP-compatible tools for AI assistants
 * - AT/CRPD-specific helper functions
 */

// Types
export * from './types.js';

// Client
export { FedlexClient, getDefaultClient, resetDefaultClient } from './client.js';

// MCP Tools
export {
  createFedlexMCPTools,
  searchLaw,
  getArticle,
  getLawMetadata,
  getReferences,
  fetchATRelevantLaws,
  checkLawVersionsForAT,
  type FedlexMCPTools
} from './mcp-tools.js';

// ============================================
// Quick Start Example
// ============================================

/*
import { 
  FedlexClient, 
  searchLaw, 
  getArticle, 
  fetchATRelevantLaws,
  createFedlexMCPTools 
} from '@bit-a11y/fedlex-lookup';

// Direct usage
const client = new FedlexClient();

// Search
const results = await searchLaw('SR 831.20 Art. 14');

// Get specific article
const ivgArt14 = await getArticle('831.20', '14');
console.log(ivgArt14.title); // "Art. 14 Assistenzbeitrag"
console.log(ivgArt14.text);  // Full article text

// Fetch all AT-relevant laws at once
const laws = await fetchATRelevantLaws('de');
console.log(laws.ivg.art14.text);
console.log(laws.behiG.art8.text);

// MCP Tools for AI assistants
const mcpTools = createFedlexMCPTools();
const searchResult = await mcpTools.search_law({ query: 'Assistenzbeitrag', max_results: 5 });
const articleResult = await mcpTools.get_article({ sr_number: '831.20', article: '14' });
*/

// ============================================
// Version
// ============================================

export const VERSION = '0.1.0';
export const PACKAGE_NAME = '@bit-a11y/fedlex-lookup';