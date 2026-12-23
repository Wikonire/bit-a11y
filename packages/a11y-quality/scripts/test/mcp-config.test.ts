/**
 * @bit-a11y/a11y-quality — MCP Config Test
 * Validates that all MCP server configs in .opencode/mcp.json point to working local binaries
 * and that they correctly implement the MCP protocol.
 */

import { existsSync } from 'fs';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFile } from 'fs/promises';
import { join, resolve } from 'path';
import { spawn, type ChildProcess } from 'child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'scripts', 'test')) ? join(__cwd, 'scripts', 'test') : join(__packageRoot, 'scripts', 'test');
const PROJECT_ROOT = process.env['PROJECT_ROOT'] || join(__dirname, '..', '..', '..', '..');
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
  return JSON.parse(content) as MCPConfig;
}

function buildServerEnv(config: MCPServerConfig): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const [key, value] of Object.entries({ ...process.env, ...config.env })) {
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}

function getAggregatorConfig(config: MCPConfig): MCPServerConfig {
  const server = config.mcpServers['a11y-quality'];
  if (!server) {
    throw new Error('Missing a11y-quality MCP server config');
  }
  return server;
}

async function startMCPServer(config: MCPServerConfig): Promise<MCPTestClient> {
  const env = buildServerEnv(config);
  const child = spawn(config.command, config.args, {
    cwd: PROJECT_ROOT,
    env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const transport = new StdioClientTransport({
    command: config.command,
    args: config.args,
    env,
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
  let aggregatorClient: MCPTestClient | null = null;

  beforeAll(async () => {
    config = await loadMCPConfig();
  });

  afterAll(async () => {
    if (aggregatorClient) {
      await stopMCPServer(aggregatorClient);
    }
  });

  it('should have mcpServers object with aggregator', () => {
    expect(config.mcpServers).toBeDefined();
    expect(typeof config.mcpServers).toBe('object');
    expect(config.mcpServers['a11y-quality']).toBeDefined();
  });

  it('aggregator should use local node path (not npx)', () => {
    const server = getAggregatorConfig(config);
    expect(server.command).toBe('node');
    expect(server.args[0] ?? '').toMatch(/^packages\/a11y-quality\/skills\/mcp-aggregator\/dist\/index\.js$/);
  });

  it('aggregator binary should exist', async () => {
    const server = getAggregatorConfig(config);
    const binaryArg = server.args[0];
    if (!binaryArg) {
      throw new Error('Missing aggregator binary argument');
    }
    const binaryPath = join(PROJECT_ROOT, binaryArg);
    const fs = await import('fs/promises');
    await expect(fs.access(binaryPath)).resolves.not.toThrow();
  });

  it('aggregator should implement MCP protocol (connect + list tools)', async () => {
    const server = getAggregatorConfig(config);
    aggregatorClient = await startMCPServer(server);

    // connect() runs initialization automatically
    const caps = aggregatorClient.client.getServerCapabilities();
    expect(caps).toBeDefined();

    // Test list tools
    const toolsResult = await aggregatorClient.client.listTools();
    expect(toolsResult.tools).toBeDefined();
    expect(Array.isArray(toolsResult.tools)).toBe(true);
    expect(toolsResult.tools.length).toBeGreaterThan(0);

    // Should have tools from 11 skills (30 tools total, guidepup and wcag stay unregistered)
    expect(toolsResult.tools.length).toBe(30);

    // Verify each tool has required fields
    for (const tool of toolsResult.tools) {
      expect(tool.name).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema).toBeDefined();
      // Tools should be namespaced: a11y:<skill>:<tool>
      expect(tool.name).toMatch(/^a11y:[a-z_-]+:[a-z_-]+$/);
    }

    // Verify all 11 active skill namespaces are present (guidepup and wcag stay unregistered)
    const namespaces = new Set(toolsResult.tools.map(tool => tool.name.split(':')[1]));
    const expectedNamespaces = [
      'validate', 'cli', 'story', 'obligations', 'audit',
      'sr-support', 'explain', 'record', 'testgen',
      'sr-scripts', 'act'
    ];
    for (const ns of expectedNamespaces) {
      expect(namespaces.has(ns)).toBe(true);
    }
  }, 60000);
});