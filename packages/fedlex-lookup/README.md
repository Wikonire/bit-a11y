# @bit-a11y/fedlex-lookup

**Fedlex (Swiss Federal Law) lookup MCP skill** for assistive technology (AT) and CRPD compliance tools.

## Features

- 🔍 **SRU Search** - Full-text search across Swiss federal legislation
- 📄 **Article Retrieval** - Fetch complete article texts via REST API (JSON-LD)
- 📚 **Law Metadata** - Titles, abbreviations, versions, status
- 🔗 **Reverse Citations** - Find provisions referencing a specific article (SPARQL)
- 🌍 **Multilingual** - German, French, Italian
- ⚡ **Caching** - In-memory cache with configurable TTL
- 🔌 **MCP Compatible** - Ready-to-use tools for Model Context Protocol
- 🎯 **AT/CRPD Focused** - Pre-configured for IVG, HMiV, BehiG, KVG, ELG

## Installation

```bash
npm install @bit-a11y/fedlex-lookup
# or
npm install --workspace=packages/fedlex-lookup
```

## Quick Start

```typescript
import { 
  FedlexClient, 
  searchLaw, 
  getArticle, 
  fetchATRelevantLaws,
  createFedlexMCPTools 
} from '@bit-a11y/fedlex-lookup';

// Direct usage
const client = new FedlexClient();

// Search federal law
const results = await searchLaw('SR 831.20 Art. 14'); // IVG Assistenzbeitrag

// Get specific article (latest version)
const ivgArt14 = await getArticle('831.20', '14');
console.log(ivgArt14.title); // "Art. 14 Assistenzbeitrag"
console.log(ivgArt14.text);  // Full text

// Get specific version (e.g., as of 2023-01-01)
const oldVersion = await getArticle('831.20', '14', { date: '2023-01-01' });

// Fetch all AT-relevant laws at once
const laws = await fetchATRelevantLaws('de');
console.log(laws.ivg.art14.text);     // IVG Art. 14 Assistenzbeitrag
console.log(laws.ivg.art15.text);     // IVG Art. 15 Hilfsmittel
console.log(laws.hmiV.miga);          // MiGeL search results
console.log(laws.behiG.art8.text);    // BehiG Art. 8 Angemessene Vorkehrungen
console.log(laws.kvg.art31.text);     // KVG Art. 31 Hilfsmittel

// MCP Tools for AI assistants
const mcpTools = createFedlexMCPTools();
const searchResult = await mcpTools.search_law({ query: 'Assistenzbeitrag', max_results: 5 });
const articleResult = await mcpTools.get_article({ sr_number: '831.20', article: '14' });
```

## Pre-configured Laws (SR Numbers)

| SR Number | Law | Abbreviation | AT/CRPD Relevance |
|-----------|-----|--------------|-------------------|
| `831.20` | Invalidenversicherungsgesetz | IVG | Assistenzbeitrag (Art. 14), Hilfsmittel (Art. 15) |
| `831.201` | IV-Verordnung | IVV | Ausführungsbestimmungen |
| `831.30` | Ergänzungsleistungsgesetz | ELG | Behindertenkosten, Hilfsmittel |
| `831.301` | EL-Verordnung | ELV | Pauschalen, Hilfsmittel |
| `832.10` | Krankenversicherungsgesetz | KVG | Hilfsmittel (Art. 31) |
| `832.102.2` | Hilfsmittelverordnung (MiGeL) | MiGeL | Mittel- und Gegenständeliste |
| `151.3` | Behindertengleichstellungsgesetz | BehiG | Angemessene Vorkehrungen (Art. 8) |
| `151.31` | BehiG-Verordnung | BehiV | Kommunikation, bauliche Massnahmen |
| `831.10` | Berufliche Rehabilitation | BESA | Hilfsmittel am Arbeitsplatz |
| `172.021` | Verwaltungsverfahrensgesetz | VwVG | Beschwerdewege |
| `173.32` | Verwaltungsgerichtsgesetz | VwGG | Gerichtsverfahren |

## API Reference

### FedlexClient

```typescript
const client = new FedlexClient({
  baseUrl: 'https://www.fedlex.admin.ch',  // default
  cacheTtlMs: 30 * 24 * 60 * 60 * 1000,    // 30 days default
  defaultLanguage: 'de',                    // 'de' | 'fr' | 'it'
  timeoutMs: 10000,
  retryAttempts: 3,
  retryDelayMs: 1000
});
```

#### searchSRU(query, options?)

Search using SRU (Search/Retrieve via URL).

```typescript
const results = await client.searchSRU('SR 831.20 Art. 14', {
  maxRecords: 10,
  language: 'de'
});
```

#### getArticle(srNumber, article, options?)

Get full article text via REST API (JSON-LD).

```typescript
const article = await client.getArticle('831.20', '14', {
  language: 'de',
  date: '2024-01-01' // optional: specific version
});
```

Returns `FedlexArticle`:
```typescript
interface FedlexArticle {
  id: string;
  title: string;
  text: string;           // Cleaned HTML
  language: 'de' | 'fr' | 'it';
  date: string;           // ISO date
  law: string;            // Parent law ELI URI
  srNumber: string;       // e.g., "831.20"
  articleNumber: string;  // e.g., "14"
  paragraph?: string;     // e.g., "1"
  letter?: string;        // e.g., "a"
}
```

#### getLawMetadata(srNumber)

Get law metadata (title, abbreviation, status, versions).

#### getReferencingProvisions(targetSrNumber, targetArticle)

Find provisions that cite a specific article (uses SPARQL).

#### Custom Law Registration

```typescript
client.registerCustomMapping('999.99', {
  eliId: '2024/9999_9999_9999',
  title: { de: 'Kantonales Gesetz', fr: 'Loi cantonale', it: 'Legge cantonale' }
});
```

## MCP Tools

```typescript
import { createFedlexMCPTools } from '@bit-a11y/fedlex-lookup';

const tools = createFedlexMCPTools();
// Or with custom client:
const tools = createFedlexMCPTools(customClient);

await tools.search_law({ query: 'Assistenzbeitrag', max_results: 5 });
await tools.get_article({ sr_number: '831.20', article: '14' });
await tools.get_law_metadata({ sr_number: '831.20' });
await tools.get_references({ target_sr_number: '831.20', target_article: '14' });
await tools.list_registered_laws();
```

Each tool returns `MCPToolResult<T>`:
```typescript
interface MCPToolResult<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  metadata?: { cached: boolean; fetchedAt: string; source: 'cache' | 'live' };
}
```

## AT/CRPD Helpers

```typescript
import { fetchATRelevantLaws, checkLawVersionsForAT } from '@bit-a11y/fedlex-lookup';

// Fetch all key AT laws at once
const laws = await fetchATRelevantLaws('de');

// Check for law updates (version history)
const versions = await checkLawVersionsForAT(['831.20', '832.102.2', '151.3']);
```

## Caching

- In-memory Map with TTL (default 30 days)
- Separate caches for SRU search, articles, law metadata, references
- `client.getCacheStats()` - View cache size/keys
- `client.clearCache()` - Clear all caches

## Error Handling

```typescript
import { FedlexError } from '@bit-a11y/fedlex-lookup';

try {
  await getArticle('831.20', '999');
} catch (error) {
  if (error instanceof FedlexError) {
    console.log(error.code); // 'NOT_FOUND', 'INVALID_SR_NUMBER', 'NETWORK_ERROR', 'RATE_LIMITED'
    console.log(error.message);
    console.log(error.statusCode); // HTTP status if applicable
  }
}
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Watch mode
npm run dev

# Lint
npm run lint
```

## Integration with bit-a11y Projects

This package is designed for use in:
- `at-assessment` - IVG Art. 14/15, HMiV MiGeL, BehiG Art. 8
- `at-funding-navigator` - Dynamic eligibility checking
- `at-product-catalog` - MiGeL synchronization
- `at-opd-governance` - Law change monitoring

## Data Sources

- **Fedlex** - Official Swiss federal legislation (https://www.fedlex.admin.ch)
- **SRU Endpoint** - `/de/sru`
- **REST API** - `/eli/cc/{eliId}/{lang}/article_{article}`
- **SPARQL Endpoint** - `/sparql`
- **Bulk Download** - `/bulk` (for offline mirroring)

## License

MIT - Part of bit-a11y project