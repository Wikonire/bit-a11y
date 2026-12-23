/**
 * Tests for MCP Aggregator Resource Handlers
 * Connects a real MCP Client to the server over InMemoryTransport,
 * covering ReadResource, Subscribe and Unsubscribe handlers.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

describe('MCP Aggregator - Resource Handlers over MCP client', () => {
  let client: Client;
  let subscriptions: Map<string, Set<string>>;

  beforeAll(async () => {
    const serverModule = await import('../src/index.js');
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await serverModule.server.connect(serverTransport);
    client = new Client({ name: 'test-client', version: '0.0.0' });
    await client.connect(clientTransport);
    subscriptions = serverModule.resourceSubscriptions;
  });

  afterAll(async () => {
    await client?.close();
  });

  it('should read an exact resource URI', async () => {
    const result = await client.readResource({ uri: 'a11y:wcag://criteria' });

    expect(result.contents).toHaveLength(1);
    expect(result.contents[0]!.uri).toBe('a11y:wcag://criteria');
    expect(result.contents[0]!.mimeType).toBe('application/json');
  });

  it('should reach the loader for a template URI with concrete report ID', async () => {
    const result = await client.readResource({
      uri: 'a11y:earl://report/nonexistent-test-report',
    });
    const first = result.contents[0]!;
    const text = 'text' in first ? first.text : '';

    expect(text).toContain('Report not found: nonexistent-test-report');
  });

  it('should reject an unknown resource URI on read', async () => {
    await expect(
      client.readResource({ uri: 'a11y:unknown://nope' })
    ).rejects.toThrow('Resource not found');
  });

  it('should subscribe and unsubscribe a template URI', async () => {
    const uri = 'a11y:earl://report/test-subscribe';

    await client.subscribeResource({ uri });
    expect(subscriptions.get(uri)?.size).toBeGreaterThan(0);

    await client.unsubscribeResource({ uri });
    expect(subscriptions.has(uri)).toBe(false);
  });

  it('should reject subscribing to an unknown resource URI', async () => {
    await expect(
      client.subscribeResource({ uri: 'a11y:unknown://nope' })
    ).rejects.toThrow('Resource not found');
  });
});
