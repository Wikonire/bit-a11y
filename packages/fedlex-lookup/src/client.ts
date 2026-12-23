/**
 * Fedlex Client - HTTP client for Swiss Federal Law (Fedlex) API
 * Supports SRU search, REST API (JSON-LD), and SPARQL queries
 */

import { EventEmitter } from 'events';
import {
  DEFAULT_CONFIG,
  FedlexError,
  FEDLEX_SR_MAPPING
} from './types.js';
import type {
  FedlexConfig,
  FedlexArticle,
  FedlexSearchResult,
  FedlexLawMetadata,
  FedlexReference,
  SearchOptions,
  ArticleFetchOptions,
  SrToEliMapping
} from './types.js';

type JsonLdDocument = Record<string, unknown>;

function pickLocalizedText(value: unknown, lang: 'de' | 'fr' | 'it'): string {
  if (typeof value === 'string') {
    return value;
  }
  if (value && typeof value === 'object') {
    const localized = value as Record<string, unknown>;
    const candidate = localized[lang] ?? localized['de'] ?? localized['fr'] ?? localized['it'];
    return typeof candidate === 'string' ? candidate : '';
  }
  return '';
}

export class FedlexClient extends EventEmitter {
  private config: FedlexConfig;
  private cache: Map<string, { data: unknown; expiry: number }> = new Map();
  private srMapping: SrToEliMapping;

  constructor(config: Partial<FedlexConfig> = {}, customMapping?: SrToEliMapping) {
    super();
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.srMapping = { ...FEDLEX_SR_MAPPING, ...customMapping };
  }

  // ============================================
  // Cache Management
  // ============================================

  private getCacheKey(prefix: string, ...parts: string[]): string {
    return `${prefix}:${parts.join(':')}`;
  }

  private isCacheValid(expiry: number): boolean {
    return expiry > Date.now();
  }

  private getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (entry && this.isCacheValid(entry.expiry)) {
      return entry.data as T;
    }
    if (entry) {
      this.cache.delete(key);
    }
    return null;
  }

  private setCache<T>(key: string, data: T): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + this.config.cacheTtlMs
    });
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }

  // ============================================
  // SR Number to ELI Mapping
  // ============================================

  public getEliId(srNumber: string): string | null {
    const mapping = this.srMapping[srNumber];
    return mapping?.eliId || null;
  }

  public getLawTitle(srNumber: string, lang: 'de' | 'fr' | 'it' = 'de'): string | null {
    const mapping = this.srMapping[srNumber];
    return mapping?.title[lang] || null;
  }

  public getLawAbbreviation(srNumber: string, lang: 'de' | 'fr' | 'it' = 'de'): string | null {
    const mapping = this.srMapping[srNumber];
    return mapping?.abbreviation?.[lang] || null;
  }

  public registerCustomMapping(srNumber: string, mapping: SrToEliMapping[string]): void {
    this.srMapping[srNumber] = mapping;
  }

  public getRegisteredLaws(): string[] {
    return Object.keys(this.srMapping);
  }

  // ============================================
  // HTTP Request Helper
  // ============================================

  private async fetchWithRetry<T>(
    url: string,
    options: RequestInit = {},
    attempt = 1
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Accept': 'application/ld+json, application/json;q=0.9, */*;q=0.8',
          'User-Agent': 'bit-a11y/fedlex-lookup/0.1.0',
          ...options.headers
        }
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 404) {
          throw new FedlexError(
            `Resource not found: ${url}`,
            'NOT_FOUND',
            response.status
          );
        }
        if (response.status === 429) {
          throw new FedlexError(
            'Rate limited by Fedlex',
            'RATE_LIMITED',
            response.status
          );
        }
        throw new FedlexError(
          `HTTP ${response.status}: ${response.statusText}`,
          'NETWORK_ERROR',
          response.status
        );
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/ld+json') || contentType.includes('application/json')) {
        return (await response.json()) as T;
      }
      return (await response.text()) as T;

    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof FedlexError) throw error;

      if (error instanceof Error && error.name === 'AbortError') {
        throw new FedlexError('Request timeout', 'NETWORK_ERROR', 408);
      }

      if (attempt < this.config.retryAttempts) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelayMs * attempt));
        return this.fetchWithRetry<T>(url, options, attempt + 1);
      }

      throw new FedlexError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'NETWORK_ERROR',
        undefined,
        error instanceof Error ? error : undefined
      );
    }
  }

  // ============================================
  // SRU Search
  // ============================================

  /**
   * Search Fedlex using SRU (Search/Retrieve via URL)
   * @param query SRU query string (e.g., 'SR 831.20 Art. 14', 'SR 832.102.2 MiGeL')
   * @param options Search options
   */
  public async searchSRU(
    query: string,
    options: SearchOptions = {}
  ): Promise<FedlexSearchResult[]> {
    const cacheKey = this.getCacheKey('sru', query, String(options.maxRecords || 10), options.language || this.config.defaultLanguage);
    const cached = this.getFromCache<FedlexSearchResult[]>(cacheKey);
    if (cached) {
      this.emit('cacheHit', { query, source: 'sru' });
      return cached;
    }

    const params = new URLSearchParams({
      operation: 'searchRetrieve',
      query,
      maximumRecords: String(options.maxRecords || 10),
      recordSchema: options.recordSchema || 'json',
      startRecord: String(options.startRecord || 1)
    });

    const url = `${this.config.baseUrl}/de/sru?${params.toString()}`;

    try {
      const response = await this.fetchWithRetry<{
        records: Array<{
          recordIdentifier: string;
          recordData: {
            title: string;
            description?: string;
            identifier?: string;
            date?: string;
            language?: string;
            law?: string;
            article?: string;
          };
        }>;
      }>(url);

      const results: FedlexSearchResult[] = (response.records || []).map(record => ({
        id: record.recordIdentifier,
        title: record.recordData.title || '',
        snippet: record.recordData.description || '',
        score: 1.0, // SRU doesn't return scores by default
        law: record.recordData.law || '',
        article: record.recordData.article,
        date: record.recordData.date || '',
        language: (record.recordData.language as 'de' | 'fr' | 'it') || this.config.defaultLanguage
      }));

      this.setCache(cacheKey, results);
      this.emit('cacheMiss', { query, source: 'sru' });
      return results;

    } catch (error) {
      if (error instanceof FedlexError) throw error;
      throw new FedlexError(
        `SRU search failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'NETWORK_ERROR',
        undefined,
        error instanceof Error ? error : undefined
      );
    }
  }

  // ============================================
  // Article Retrieval (REST API)
  // ============================================

  /**
   * Get a specific article by SR number and article number
   * @param srNumber SR number (e.g., '831.20')
   * @param article Article number (e.g., '14')
   * @param options Fetch options (language, date for specific version)
   */
  public async getArticle(
    srNumber: string,
    article: string,
    options: ArticleFetchOptions = {}
  ): Promise<FedlexArticle> {
    const lang = options.language || this.config.defaultLanguage;
    const cacheKey = this.getCacheKey('article', srNumber, article, lang, options.date || 'latest');
    const cached = this.getFromCache<FedlexArticle>(cacheKey);
    if (cached) {
      this.emit('cacheHit', { srNumber, article, source: 'rest' });
      return cached;
    }

    const eliId = this.getEliId(srNumber);
    if (!eliId) {
      throw new FedlexError(
        `Unknown SR number: ${srNumber}. Register mapping first.`,
        'INVALID_SR_NUMBER'
      );
    }

    let url: string;
    if (options.date) {
      // Specific version: /eli/cc/{eliId}/{date}/{lang}/article_{article}
      url = `${this.config.baseUrl}/eli/cc/${eliId}/${options.date}/${lang}/article_${article}`;
    } else {
      // Latest version: /eli/cc/{eliId}/{lang}/article_{article}
      url = `${this.config.baseUrl}/eli/cc/${eliId}/${lang}/article_${article}`;
    }

    try {
      const jsonld = await this.fetchWithRetry<JsonLdDocument>(url);
      const articleData = this.parseArticleJsonLd(jsonld, srNumber, article, lang);
      this.setCache(cacheKey, articleData);
      this.emit('cacheMiss', { srNumber, article, source: 'rest' });
      return articleData;

    } catch (error) {
      if (error instanceof FedlexError) throw error;
      throw new FedlexError(
        `Failed to fetch article ${srNumber} Art. ${article}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'NETWORK_ERROR',
        undefined,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Parse JSON-LD response from Fedlex REST API
   */
  private parseArticleJsonLd(jsonld: JsonLdDocument, srNumber: string, articleNumber: string, lang: 'de' | 'fr' | 'it'): FedlexArticle {
    // JSON-LD structure from Fedlex
    const description = jsonld['eli:description'] ?? jsonld['description'];
    const title = jsonld['eli:title'] ?? jsonld['title'];
    const rawDate = jsonld['eli:date_document'] ?? jsonld['date_document'] ?? jsonld['eli:date'];
    const date = typeof rawDate === 'string' ? rawDate : '';

    // Extract text content (may be in different properties)
    const text = pickLocalizedText(description, lang);
    const titleStr = pickLocalizedText(title, lang);

    // Extract paragraph/letter if present in ID
    let paragraph: string | undefined;
    let letter: string | undefined;
    const rawId = jsonld['@id'];
    const idMatch = typeof rawId === 'string'
      ? rawId.match(/article_\d+[_-](\d+)([_-]([a-z]))?/i)
      : null;
    if (idMatch) {
      paragraph = idMatch[1];
      letter = idMatch[3]?.toLowerCase();
    }

    return {
      id: typeof rawId === 'string'
        ? rawId
        : `${this.config.baseUrl}/eli/cc/${this.getEliId(srNumber)}/${lang}/article_${articleNumber}`,
      title: titleStr || `Art. ${articleNumber}`,
      text: this.cleanHtml(text),
      language: lang,
      date: date || new Date().toISOString().split('T')[0] || '',
      law: `${this.config.baseUrl}/eli/cc/${this.getEliId(srNumber)}`,
      srNumber,
      articleNumber,
      paragraph,
      letter
    };
  }

  /**
   * Strip HTML tags from Fedlex content
   */
  private cleanHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ============================================
  // Law Metadata
  // ============================================

  /**
   * Get metadata for a law (title, articles, versions, status)
   */
  public async getLawMetadata(srNumber: string): Promise<FedlexLawMetadata> {
    const cacheKey = this.getCacheKey('lawmeta', srNumber);
    const cached = this.getFromCache<FedlexLawMetadata>(cacheKey);
    if (cached) return cached;

    const eliId = this.getEliId(srNumber);
    if (!eliId) {
      throw new FedlexError(`Unknown SR number: ${srNumber}`, 'INVALID_SR_NUMBER');
    }

    // Fetch the law's main resource
    const url = `${this.config.baseUrl}/eli/cc/${eliId}/${this.config.defaultLanguage}`;
    const jsonld = await this.fetchWithRetry<JsonLdDocument>(url);
    const rawCurrentVersion = jsonld['eli:date_document'];
    const rawFirstVersion = jsonld['eli:first_date_entry_in_force'];

    const metadata: FedlexLawMetadata = {
      eliId,
      srNumber,
      title: {
        de: this.getLawTitle(srNumber, 'de') || '',
        fr: this.getLawTitle(srNumber, 'fr') || '',
        it: this.getLawTitle(srNumber, 'it') || ''
      },
      abbreviation: {
        de: this.getLawAbbreviation(srNumber, 'de') || '',
        fr: this.getLawAbbreviation(srNumber, 'fr') || '',
        it: this.getLawAbbreviation(srNumber, 'it') || ''
      },
      currentVersion: typeof rawCurrentVersion === 'string'
        ? rawCurrentVersion
        : new Date().toISOString().split('T')[0] ?? '',
      firstVersion: typeof rawFirstVersion === 'string' ? rawFirstVersion : '',
      status: 'in_force', // Would need to check for repeal status
      languages: ['de', 'fr', 'it'],
      articles: [] // Would need separate API call or parsing
    };

    this.setCache(cacheKey, metadata);
    return metadata;
  }

  // ============================================
  // References / Citations (SPARQL)
  // ============================================

  /**
   * Find provisions that reference a specific article
   * Uses SPARQL endpoint for reverse citations
   */
  public async getReferencingProvisions(
    targetSrNumber: string,
    targetArticle: string
  ): Promise<FedlexReference[]> {
    const cacheKey = this.getCacheKey('refs', targetSrNumber, targetArticle);
    const cached = this.getFromCache<FedlexReference[]>(cacheKey);
    if (cached) return cached;

    const targetEliId = this.getEliId(targetSrNumber);
    if (!targetEliId) {
      throw new FedlexError(`Unknown SR number: ${targetSrNumber}`, 'INVALID_SR_NUMBER');
    }

    const sparqlQuery = `
      PREFIX eli: <http://data.europa.eu/eli/ontology#>
      PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
      
      SELECT ?sourceLaw ?sourceArticle ?referenceType ?context WHERE {
        ?sourceLaw eli:is_part_of ?sourceLawRoot .
        ?sourceArticle eli:is_part_of ?sourceLaw .
        ?sourceArticle eli:cites ?targetLaw .
        ?targetLaw eli:is_part_of <https://www.fedlex.admin.ch/eli/cc/${targetEliId}> .
        ?targetArticle eli:is_part_of ?targetLaw .
        FILTER (CONTAINS(STR(?targetArticle), "article_${targetArticle}"))
        OPTIONAL { ?sourceArticle eli:reference_type ?referenceType }
        OPTIONAL { ?sourceArticle eli:reference_context ?context }
      }
      LIMIT 100
    `;

    try {
      const url = `${this.config.baseUrl}/sparql?query=${encodeURIComponent(sparqlQuery)}&format=json`;
      const response = await this.fetchWithRetry<{
        results: { bindings: Array<{
          sourceLaw: { value: string };
          sourceArticle: { value: string };
          referenceType?: { value: string };
          context?: { value: string };
        }> };
      }>(url);

      const references: FedlexReference[] = (response.results?.bindings || []).map(binding => ({
        sourceLaw: this.extractSrNumberFromUri(binding.sourceLaw.value),
        sourceArticle: this.extractArticleNumberFromUri(binding.sourceArticle.value),
        targetLaw: targetSrNumber,
        targetArticle,
        referenceType: (binding.referenceType?.value as FedlexReference['referenceType']) || 'citation',
        context: binding.context?.value
      }));

      this.setCache(cacheKey, references);
      return references;

    } catch (error) {
      // SPARQL might not be available or query might fail
      // Return empty array instead of throwing
      this.emit('warn', `SPARQL query failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return [];
    }
  }

  private extractSrNumberFromUri(uri: string): string {
    // Try to extract SR number from URI
    const match = uri.match(/(?:SR|sr)[\s/]*(\d+\.\d+)/);
    return match && match[1] ? match[1] : uri;
  }

  private extractArticleNumberFromUri(uri: string): string {
    const match = uri.match(/article[_-](\d+)/i);
    return match && match[1] ? match[1] : uri;
  }

  // ============================================
  // Version Diff / History
  // ============================================

  /**
   * Get available versions/dates for a law
   */
  public async getLawVersions(srNumber: string): Promise<string[]> {
    const eliId = this.getEliId(srNumber);
    if (!eliId) return [];

    const sparqlQuery = `
      PREFIX eli: <http://data.europa.eu/eli/ontology#>
      SELECT DISTINCT ?date WHERE {
        <https://www.fedlex.admin.ch/eli/cc/${eliId}> eli:has_version ?version .
        ?version eli:date_document ?date .
      }
      ORDER BY DESC(?date)
    `;

    try {
      const url = `${this.config.baseUrl}/sparql?query=${encodeURIComponent(sparqlQuery)}&format=json`;
      const response = await this.fetchWithRetry<{
        results: { bindings: Array<{ date: { value: string } }> };
      }>(url);
      return (response.results?.bindings || []).map(binding => binding.date.value);
    } catch {
      return [];
    }
  }

  /**
   * Compare two versions of an article
   */
  public async compareArticleVersions(
    srNumber: string,
    article: string,
    date1: string,
    date2: string,
    lang: 'de' | 'fr' | 'it' = 'de'
  ): Promise<{ added: string[]; removed: string[]; unchanged: string[] }> {
    const [version1, version2] = await Promise.all([
      this.getArticle(srNumber, article, { language: lang, date: date1 }),
      this.getArticle(srNumber, article, { language: lang, date: date2 })
    ]);

    return this.diffText(version1.text, version2.text);
  }

  private diffText(text1: string, text2: string): { added: string[]; removed: string[]; unchanged: string[] } {
    const words1 = text1.split(/\s+/);
    const words2 = text2.split(/\s+/);
    // Simple word-level diff (could be enhanced with proper diff algorithm)
    const set1 = new Set(words1);
    const set2 = new Set(words2);
    const added = words2.filter(word => !set1.has(word));
    const removed = words1.filter(word => !set2.has(word));
    const unchanged = words1.filter(word => set2.has(word));
    return { added, removed, unchanged };
  }
}

// ============================================
// Singleton Instance (for convenience)
// ============================================

let defaultClient: FedlexClient | null = null;

export function getDefaultClient(config?: Partial<FedlexConfig>): FedlexClient {
  if (!defaultClient) {
    defaultClient = new FedlexClient(config);
  }
  return defaultClient;
}

export function resetDefaultClient(): void {
  defaultClient = null;
}