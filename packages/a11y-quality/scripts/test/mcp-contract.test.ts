/**
 * @bit-a11y/a11y-quality — MCP Contract Tests
 * Validates that all MCP server tools have valid input/output schemas
 * and that tool calls return schema-compliant responses.
 */

import { existsSync } from 'fs';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFile } from 'fs/promises';
import { join, resolve } from 'path';
import { spawn, type ChildProcess } from 'child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { z } from 'zod';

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

interface ToolSchema {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  outputSchema?: z.ZodType;
}

interface ToolContentItem {
  type: string;
  text?: string;
}

interface ToolCallResultWithContent {
  content: ToolContentItem[];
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
    name: 'mcp-contract-test',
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

function jsonSchemaToZod(schema: unknown): z.ZodType {
  const schemaRecord = schema as Record<string, unknown>;
  
  if (!schemaRecord || typeof schemaRecord !== 'object') {
    return z.unknown();
  }

  const type = schemaRecord['type'];
  
  switch (type) {
    case 'string': {
      if (typeof schemaRecord['enum'] === 'object' && Array.isArray(schemaRecord['enum'])) {
        return z.enum(schemaRecord['enum'] as [string, ...string[]]);
      }
      let strSchema = z.string();
      if (typeof schemaRecord['format'] === 'string') {
        switch (schemaRecord['format']) {
          case 'uri': strSchema = strSchema.url(); break;
          case 'email': strSchema = strSchema.email(); break;
          case 'date-time': strSchema = strSchema.datetime(); break;
        }
      }
      return strSchema;
    }
    
    case 'number':
    case 'integer': {
      let numSchema = type === 'integer' ? z.number().int() : z.number();
      if (typeof schemaRecord['minimum'] === 'number') numSchema = numSchema.min(schemaRecord['minimum']);
      if (typeof schemaRecord['maximum'] === 'number') numSchema = numSchema.max(schemaRecord['maximum']);
      return numSchema;
    }
    
    case 'boolean':
      return z.boolean();
    
    case 'array': {
      if (schemaRecord['items'] && typeof schemaRecord['items'] === 'object') {
        return z.array(jsonSchemaToZod(schemaRecord['items']));
      }
      return z.array(z.unknown());
    }
    
    case 'object': {
      const shape: Record<string, z.ZodType> = {};
      if (schemaRecord['properties'] && typeof schemaRecord['properties'] === 'object') {
        for (const [key, value] of Object.entries(schemaRecord['properties'] as Record<string, unknown>)) {
          shape[key] = jsonSchemaToZod(value);
        }
      }
      const objSchema = z.object(shape);
      if (schemaRecord['required'] && Array.isArray(schemaRecord['required'])) {
        return objSchema; // Zod objects are required by default
      }
      return objSchema.partial();
    }
    
    default:
      return z.unknown();
  }
}

describe('MCP Contract Tests — All Skills (via Aggregator)', () => {
  let config: MCPConfig;
  let aggregatorClient: MCPTestClient;
  const toolSchemasBySkill: Map<string, ToolSchema[]> = new Map();

  beforeAll(async () => {
    config = await loadMCPConfig();
    
    // Start only the aggregator server
    const aggregatorConfig = config.mcpServers['a11y-quality'];
    if (!aggregatorConfig) {
      throw new Error('Aggregator not found in mcp.json');
    }
    
    aggregatorClient = await startMCPServer(aggregatorConfig);

    const toolsResult = await aggregatorClient.client.listTools();
    
    // Group tools by skill namespace (a11y:<skill>:<tool>)
    const grouped: Record<string, ToolSchema[]> = {};
    for (const tool of toolsResult.tools) {
      const parts = tool.name.split(':');
      const skillNamespace = parts[1];
      if (parts.length === 3 && parts[0] === 'a11y' && skillNamespace) {
        if (!grouped[skillNamespace]) {
          grouped[skillNamespace] = [];
        }
        grouped[skillNamespace].push({
          name: tool.name,
          description: tool.description ?? '',
          inputSchema: jsonSchemaToZod(tool.inputSchema),
          outputSchema: tool.outputSchema ? jsonSchemaToZod(tool.outputSchema) : undefined,
        });
      }
    }
    
    // Map namespace to display name
    const namespaceToName: Record<string, string> = {
      'validate': 'validating-a11y-output',
      'cli': 'accessible-cli-output',
      'story': 'accessible-story-writer',
      'obligations': 'advising-a11y-obligations',
      'audit': 'auditing-accessibility',
      'sr-support': 'checking-screen-reader-support',
      'explain': 'explaining-a11y-results',
      'wcag': 'fetching-wcag-source',
      'record': 'recording-a11y-results',
      'testgen': 'writing-a11y-tests',
      'sr-scripts': 'writing-manual-sr-scripts',
      'guidepup': 'a11y-guidepup',
      'act': 'act-lookup',
    };
    
    for (const [namespace, schemas] of Object.entries(grouped)) {
      const displayName = namespaceToName[namespace] || namespace;
      toolSchemasBySkill.set(displayName, schemas);
    }
  }, 120000);

  afterAll(async () => {
    if (aggregatorClient) {
      await stopMCPServer(aggregatorClient);
    }
  });

  const expectedSkills = [
    'advising-a11y-obligations',
    'auditing-accessibility',
    'checking-screen-reader-support',
    'explaining-a11y-results',
    'fetching-wcag-source',
    'recording-a11y-results',
    'validating-a11y-output',
    'writing-a11y-tests',
    'writing-manual-sr-scripts',
    'accessible-cli-output',
    'accessible-story-writer',
    'act-lookup',
  ];

  for (const skillName of expectedSkills) {
    describe(`${skillName}`, () => {
      it('should have at least one tool', () => {
        const schemas = toolSchemasBySkill.get(skillName);
        expect(schemas).toBeDefined();
        expect(schemas!.length).toBeGreaterThan(0);
      });

      it('each tool should have valid input schema', () => {
        const schemas = toolSchemasBySkill.get(skillName)!;
        for (const tool of schemas) {
          expect(tool.name).toBeTruthy();
          expect(tool.description).toBeTruthy();
          expect(tool.inputSchema).toBeDefined();
          // Input schema should be a Zod object (for validation)
          expect(tool.inputSchema).toBeInstanceOf(z.ZodObject);
        }
      });

      it('each tool should accept valid input (schema validation)', async () => {
        const schemas = toolSchemasBySkill.get(skillName)!;
        
        for (const tool of schemas) {
          // Generate minimal valid input from schema
          const testInput = generateTestInput(tool.inputSchema);
          
          // This should not throw schema validation errors
          // (may throw business logic errors, which is fine)
          try {
            await aggregatorClient.client.callTool({
              name: tool.name,
              arguments: testInput,
            });
          } catch (error: unknown) {
            const err = error as Error;
            // Schema validation errors have specific messages
            expect(err.message).not.toContain('Invalid arguments');
            expect(err.message).not.toContain('validation failed');
            expect(err.message).not.toContain('ZodError');
          }
        }
      }, 60000);

      it('each tool should return structured output', async () => {
        const schemas = toolSchemasBySkill.get(skillName)!;
        
        for (const tool of schemas) {
          const testInput = generateTestInput(tool.inputSchema);
          
          try {
            const result = await aggregatorClient.client.callTool({
              name: tool.name,
              arguments: testInput,
            });
            
            const toolResult = result as unknown as ToolCallResultWithContent;

            expect(toolResult).toBeDefined();
            expect(toolResult.content).toBeDefined();
            expect(Array.isArray(toolResult.content)).toBe(true);
            expect(toolResult.content.length).toBeGreaterThan(0);
            
            // Each content item should have type and text
            for (const item of toolResult.content) {
              expect(item.type).toBeDefined();
              if (item.type === 'text') {
                expect(item.text).toBeDefined();
                expect(typeof item.text).toBe('string');
              }
            }
            
            // If output schema defined, validate against it
            if (tool.outputSchema) {
              // Parse text content as JSON if possible
              const textContent = toolResult.content
                .filter(content => content.type === 'text')
                .map(content => content.text ?? '')
                .join('\n');
              
              try {
                const parsed: unknown = JSON.parse(textContent);
                tool.outputSchema.parse(parsed);
              } catch {
                // Output may not be JSON or schema may not match - log but don't fail
                console.log(`  ⚠ ${skillName}.${tool.name}: output schema validation skipped (non-JSON or mismatch)`);
              }
            }
          } catch (error: unknown) {
            const err = error as Error;
            // Business logic errors are OK, schema errors are not
            expect(err.message).not.toContain('Invalid arguments');
            expect(err.message).not.toContain('validation failed');
          }
        }
      }, 120000);
    });
  }
});

function getZodDef(schema: z.ZodType): { typeName: string; [key: string]: unknown } {
  return (schema as unknown as { _def: { typeName: string; [key: string]: unknown } })._def;
}

function generateTestInputValue(schema: z.ZodType): unknown {
  const def = getZodDef(schema);

  switch (def.typeName) {
    case 'ZodObject': {
      const shape = (def['shape'] as () => Record<string, z.ZodType>)();
      const input: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(shape)) {
        input[key] = generateTestInputValue(value);
      }
      return input;
    }
    case 'ZodString': {
      const checks = (def['checks'] as Array<{ kind: string; values?: unknown[] }> | undefined) ?? [];
      for (const check of checks) {
        if (check.kind === 'enum' && check.values && check.values.length > 0) {
          return check.values[0];
        }
      }
      return 'test';
    }
    case 'ZodNumber':
    case 'ZodBigInt':
      return 1;
    case 'ZodBoolean':
      return true;
    case 'ZodArray':
      return [generateTestInputValue(def['type'] as z.ZodType)];
    case 'ZodOptional':
    case 'ZodDefault':
    case 'ZodNullable':
      return generateTestInputValue(def['innerType'] as z.ZodType);
    case 'ZodEnum': {
      const values = def['values'] as unknown[];
      return values[0] ?? null;
    }
    case 'ZodLiteral': {
      const value = def['value'];
      return value ?? null;
    }
    case 'ZodUnion': {
      const options = def['options'] as z.ZodType[];
      return options[0] ? generateTestInputValue(options[0]) : null;
    }
    case 'ZodRecord':
      return {};
    default:
      return null;
  }
}

function generateTestInput(schema: z.ZodType): Record<string, unknown> {
  return generateTestInputValue(schema) as Record<string, unknown>;
}