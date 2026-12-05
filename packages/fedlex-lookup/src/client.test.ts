/**
 * Tests for Fedlex Client
 * Run with: npm test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FedlexClient } from './client.js';
import { FEDLEX_SR_MAPPING, FedlexError } from './types.js';

// Mock fetch globally
const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

describe('FedlexClient', () => {
  let client: FedlexClient;

  beforeEach(() => {
    client = new FedlexClient({ cacheTtlMs: 1000, retryAttempts: 3, retryDelayMs: 1 }); // Short TTL for tests
    mockFetch.mockReset();
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: new Headers({ 'content-type': 'application/json' }),
      json: vi.fn().mockResolvedValue({}),
      text: vi.fn().mockResolvedValue(''),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('SR Mapping', () => {
    it('should have core AT-relevant laws registered', () => {
      const laws = client.getRegisteredLaws();
      expect(laws).toContain('831.20');   // IVG
      expect(laws).toContain('832.102.2'); // HMiV/MiGeL
      expect(laws).toContain('151.3');    // BehiG
      expect(laws).toContain('832.10');   // KVG
    });

    it('should return correct ELI IDs', () => {
      expect(client.getEliId('831.20')).toBe('1959/717_717_717');
      expect(client.getEliId('832.102.2')).toBe('1995/5678_5678_5678');
    });

    it('should return law titles in all languages', () => {
      expect(client.getLawTitle('831.20', 'de')).toContain('Invalidenversicherung');
      expect(client.getLawTitle('831.20', 'fr')).toContain('assurance-invalidité');
      expect(client.getLawTitle('831.20', 'it')).toContain('assicurazione per l\'invalidità');
    });

    it('should allow custom mapping registration', () => {
      client.registerCustomMapping('999.99', {
        eliId: '2024/9999_9999_9999',
        title: { de: 'Testgesetz', fr: 'Loi test', it: 'Legge test' }
      });
      expect(client.getRegisteredLaws()).toContain('999.99');
      expect(client.getEliId('999.99')).toBe('2024/9999_9999_9999');
    });
  });

  describe('SRU Search', () => {
    it('should build correct SRU URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ records: [] })
      });

      await client.searchSRU('SR 831.20 Art. 14');
      
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('operation=searchRetrieve'),
        expect.any(Object)
      );
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('query=SR+831.20+Art.+14'),
        expect.any(Object)
      );
    });

    it('should parse SRU response correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          records: [{
            recordIdentifier: 'test-1',
            recordData: {
              title: 'Art. 14 Assistenzbeitrag',
              description: 'Versicherte, die...',
              law: '831.20',
              article: '14',
              date: '2024-01-01',
              language: 'de'
            }
          }]
        })
      });

      const results = await client.searchSRU('SR 831.20 Art. 14');
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('Art. 14 Assistenzbeitrag');
      expect(results[0].snippet).toBe('Versicherte, die...');
    });
  });

  describe('Article Retrieval', () => {
    it('should throw for unknown SR number', async () => {
      await expect(client.getArticle('999.99', '1')).rejects.toThrow(FedlexError);
      try {
        await client.getArticle('999.99', '1');
      } catch (error) {
        expect(error).toBeInstanceOf(FedlexError);
        expect((error as FedlexError).code).toBe('INVALID_SR_NUMBER');
      }
    });

    it('should build correct REST API URL for latest version', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/ld+json' }),
        json: async () => ({
          '@id': 'https://www.fedlex.admin.ch/eli/cc/1959/717_717_717/de/article_14',
          'eli:title': { de: 'Art. 14 Assistenzbeitrag' },
          'eli:description': { de: 'Versicherte, die...' },
          'eli:date_document': '2024-01-01'
        })
      });

      const article = await client.getArticle('831.20', '14');
      
      expect(mockFetch).toHaveBeenCalledWith(
        'https://www.fedlex.admin.ch/eli/cc/1959/717_717_717/de/article_14',
        expect.any(Object)
      );
      expect(article.srNumber).toBe('831.20');
      expect(article.articleNumber).toBe('14');
      expect(article.title).toBe('Art. 14 Assistenzbeitrag');
      expect(article.text).toBe('Versicherte, die...');
    });

    it('should build correct REST API URL for specific date', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/ld+json' }),
        json: async () => ({
          '@id': 'https://www.fedlex.admin.ch/eli/cc/1959/717_717_717/2023-01-01/de/article_14',
          'eli:title': { de: 'Art. 14 Assistenzbeitrag' },
          'eli:description': { de: 'Alte Fassung...' },
          'eli:date_document': '2023-01-01'
        })
      });

      const article = await client.getArticle('831.20', '14', { date: '2023-01-01' });
      expect(mockFetch).toHaveBeenCalledWith(
        'https://www.fedlex.admin.ch/eli/cc/1959/717_717_717/2023-01-01/de/article_14',
        expect.any(Object)
      );
      expect(article.date).toBe('2023-01-01');
    });

    it('should handle multilingual content', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'content-type': 'application/ld+json' }),
          json: async () => ({
            '@id': '...',
            'eli:title': { de: 'Art. 14', fr: 'Art. 14', it: 'Art. 14' },
            'eli:description': { de: 'Deutsch', fr: 'Français', it: 'Italiano' },
            'eli:date_document': '2024-01-01'
          })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'content-type': 'application/ld+json' }),
          json: async () => ({
            '@id': '...',
            'eli:title': { de: 'Art. 14', fr: 'Art. 14', it: 'Art. 14' },
            'eli:description': { de: 'Deutsch', fr: 'Français', it: 'Italiano' },
            'eli:date_document': '2024-01-01'
          })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'content-type': 'application/ld+json' }),
          json: async () => ({
            '@id': '...',
            'eli:title': { de: 'Art. 14', fr: 'Art. 14', it: 'Art. 14' },
            'eli:description': { de: 'Deutsch', fr: 'Français', it: 'Italiano' },
            'eli:date_document': '2024-01-01'
          })
        });

      const articleDe = await client.getArticle('831.20', '14', { language: 'de' });
      const articleFr = await client.getArticle('831.20', '14', { language: 'fr' });
      const articleIt = await client.getArticle('831.20', '14', { language: 'it' });

      expect(articleDe.text).toBe('Deutsch');
      expect(articleFr.text).toBe('Français');
      expect(articleIt.text).toBe('Italiano');
    });

    it('should clean HTML from response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/ld+json' }),
        json: async () => ({
          '@id': '...',
          'eli:title': { de: 'Art. 14' },
          'eli:description': { de: '<p>Versicherte, <strong>die</strong> ...</p>' },
          'eli:date_document': '2024-01-01'
        })
      });

      const article = await client.getArticle('831.20', '14');
      expect(article.text).toBe('Versicherte, die ...');
    });
  });

  describe('Caching', () => {
    it('should cache SRU results', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ records: [{ recordIdentifier: '1', recordData: { title: 'Test' } }] })
      });

      await client.searchSRU('test query');
      await client.searchSRU('test query'); // Second call should use cache

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should cache article results', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/ld+json' }),
        json: async () => ({
          '@id': '...', 'eli:title': { de: 'Test' }, 'eli:description': { de: 'Content' }, 'eli:date_document': '2024-01-01'
        })
      });

      await client.getArticle('831.20', '14');
      await client.getArticle('831.20', '14');

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should provide cache stats', () => {
      const stats = client.getCacheStats();
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('keys');
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        headers: new Headers(),
      });

      try {
        await client.getArticle('831.20', '999');
      } catch (error) {
        expect(error).toBeInstanceOf(FedlexError);
        expect((error as FedlexError).code).toBe('NOT_FOUND');
      }
    });

    it('should handle network errors with retry', async () => {
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'content-type': 'application/ld+json' }),
          json: async () => ({
            '@id': '...', 'eli:title': { de: 'Test' }, 'eli:description': { de: 'Content' }, 'eli:date_document': '2024-01-01'
          }),
        });

      const article = await client.getArticle('831.20', '14');
      expect(article.title).toBe('Test');
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });
  });
});

describe('FEDLEX_SR_MAPPING', () => {
  it('should contain all required AT-relevant laws', () => {
    const requiredLaws = [
      '831.20',    // IVG
      '831.201',   // IVV
      '831.30',    // ELG
      '831.301',   // ELV
      '832.10',    // KVG
      '832.102.2', // HMiV/MiGeL
      '151.3',     // BehiG
      '151.31',    // BehiV
      '831.10',    // BESA
      '172.021',   // VwVG
      '173.32'     // VwGG
    ];

    requiredLaws.forEach(law => {
      expect(FEDLEX_SR_MAPPING).toHaveProperty(law);
      expect(FEDLEX_SR_MAPPING[law]).toHaveProperty('eliId');
      expect(FEDLEX_SR_MAPPING[law]).toHaveProperty('title');
      expect(FEDLEX_SR_MAPPING[law].title).toHaveProperty('de');
    });
  });
});