/**
 * @bit-a11y/a11y-quality — MCP Config Test
 * Validates that all MCP server configs in .opencode/mcp.json point to working local binaries
 * and that they correctly implement the MCP protocol.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { spawn, type ChildProcess } from 'child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const PROJECT_ROOT = '/home/nicolewidmer/IdeaProjects/bit-a11y';
const MCP_CONFIG_PATH = join(PROJECT_ROOT, '.opencode', 'mcp.json');

interface MCPServerConfig {
  command: string;
  args: string[];
  env?: Record<string, string>;
  description: string;
}

interface MCPConfig {
  mcpServers: Record<string, MCPServerConfig>;
}

interface MCPTestClient {
  client: Client;
  transport: StdioClientTransport;
  process: ChildProcess;
}

async function loadMCPConfig(): Promise<MCPConfig> {
  const content = await readFile(MCP_CONFIG_PATH, 'utf-8');
  return JSON.parse(content);
}

async function startMCPServer(config: MCPServerConfig): Promise<MCPTestClient> {
  const child = spawn(config.command, config.args, {
    cwd: PROJECT_ROOT,
    env: { ...process.env, ...config.env },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const transport = new StdioClientTransport({
    command: config.command,
    args: config.args,
    env: { ...process.env, ...config.env },
    cwd: PROJECT_ROOT,
  });

  const client = new Client({
    name: 'mcp-config-test',
    version: '1.0.0',
  });

  await client.connect(transport);

  return { client, transport, process: child };
}

async function stopMCPServer(testClient: MCPTestClient): Promise<void> {
  await testClient.client.close();
  if (!testClient.process.killed) {
    testClient.process.kill();
  }
}

describe('MCP Config Validation', () => {
  let config: MCPConfig;
  const testClients: Map<string, MCPTestClient> = new Map();

  beforeAll(async () => {
    config = await loadMCPConfig();
  });

  afterAll(async () => {
    for (const testClient of testClients.values()) {
      await stopMCPServer(testClient);
    }
  });

  it('should have mcpServers object', () => {
    expect(config.mcpServers).toBeDefined();
    expect(typeof config.mcpServers).toBe('object');
  });

  it('should have all 13 expected skills', () => {
    const expectedSkills = [
      'advising-a11y-obligations',
      'auditing-accessibility',
      'checking-screen-reader-support',
      'explaining-a11y-results',
      'fetching-wcag-source',
      'recording-a11y-results',
      'validating-a11y-output',
      'writing-a11y-tests',
      'a11y-guidepup',
      'writing-manual-sr-scripts',
      'accessible-cli-output',
      'accessible-story-writer',
      'act-lookup',
    ];

    for (const skill of expectedSkills) {
      expect(config.mcpServers[skill]).toBeDefined();
    }
  });

  it('each server should use local node path (not npx)', () => {
    for (const server of Object.values(config.mcpServers)) {
      expect(server.command).toBe('node');
      expect(server.args[0]).toMatch(/^packages\/a11y-quality\/skills\/.*\/dist\/mcp-server\.js$/);
    }
  });

  it('each server binary should exist', async () => {
    for (const server of Object.values(config.mcpServers)) {
      const binaryPath = join(PROJECT_ROOT, server.args[0]);
      const fs = await import('fs/promises');
      await expect(fs.access(binaryPath)).resolves.not.toThrow();
    }
  });

  it('each server should implement MCP protocol (connect + list tools)', async () => {
    for (const [name, server] of Object.entries(config.mcpServers)) {
      const testClient = await startMCPServer(server);
      testClients.set(name, testClient);

      // connect() runs initialization automatically
      const caps = testClient.client.getServerCapabilities();
      expect(caps).toBeDefined();

      // Test list tools
      const toolsResult = await testClient.client.listTools();
      expect(toolsResult.tools).toBeDefined();
      expect(Array.isArray(toolsResult.tools)).toBe(true);
      expect(toolsResult.tools.length).toBeGreaterThan(0);

      // Verify each tool has required fields
      for (const tool of toolsResult.tools) {
        expect(tool.name).toBeTruthy();
        expect(tool.description).toBeTruthy();
        expect(tool.inputSchema).toBeDefined();
      }
    }
  }, 120000); // 2min timeout for all servers
});