/**
 * @bit-a11y/checking-screen-reader-support — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createCheckingScreenReaderSupportSkill } from './index.js';
import type { CheckingScreenReaderSupportSkill } from './index.js';
import { SRCheckInputSchema } from './index.js';
import { z } from 'zod';

// Create skill instance
const skill = createCheckingScreenReaderSupportSkill();

// Create MCP server
const server = new Server(
  {
    name: 'checking-screen-reader-support',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const TOOLS = [
  {
    name: 'run_sr_checks',
    description: 'Runs real screenreader regression tests (NVDA, VoiceOver via Guidepup fixtures, Orca experimental via own fixture, opt-in).',
    inputSchema: {
      type: 'object',
      properties: {
        urls: { type: 'array', items: { type: 'string', format: 'uri' }, minItems: 1 },
        selectors: { type: 'array', items: { type: 'string' }, minItems: 1 },
        matrix: {
          type: 'object',
          properties: {
            screenreaders: { type: 'array', items: { type: 'string', enum: ['nvda', 'voiceover', 'orca'] } },
            os: { type: 'array', items: { type: 'string', enum: ['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux'] } },
            browsers: { type: 'array', items: { type: 'string', enum: ['chrome', 'edge', 'safari', 'firefox'] } },
          },
        },
        baselineDir: { type: 'string' },
        resultsDir: { type: 'string' },
        earlDir: { type: 'string' },
      },
      required: ['urls', 'selectors'],
    },
  },
  {
    name: 'get_matrix_combinations',
    description: 'Returns all valid screenreader/OS/browser matrix combinations',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'load_baseline',
    description: 'Loads a baseline snapshot for an element',
    inputSchema: {
      type: 'object',
      properties: {
        selector: { type: 'string', minLength: 1 },
        screenreader: { type: 'string', enum: ['nvda', 'voiceover', 'orca'] },
        version: { type: 'string', minLength: 1 },
      },
      required: ['selector', 'screenreader', 'version'],
    },
  },
  {
    name: 'save_baseline',
    description: 'Saves a baseline snapshot (requires approval)',
    inputSchema: {
      type: 'object',
      properties: {
        selector: { type: 'string', minLength: 1 },
        screenreader: { type: 'string', enum: ['nvda', 'voiceover', 'orca'] },
        version: { type: 'string', minLength: 1 },
        os: { type: 'string', enum: ['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux'] },
        browser: { type: 'string', enum: ['chrome', 'edge', 'safari', 'firefox'] },
        url: { type: 'string', format: 'uri' },
        role: { type: 'string' },
        name: { type: 'string' },
        state: { type: 'string' },
        spokenPhraseLog: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              phrase: { type: 'string' },
              role: { type: 'string' },
              name: { type: 'string' },
              state: { type: 'string' },
            },
            required: ['phrase'],
          },
        },
        approved: { type: 'boolean', default: false },
      },
      required: ['selector', 'screenreader', 'version', 'os', 'browser', 'url', 'role', 'name', 'state', 'spokenPhraseLog'],
    },
  },
  {
    name: 'generate_ci_config',
    description: 'Generates GitHub Actions workflow for SR regression testing (NVDA, VoiceOver, Orca)',
    inputSchema: { type: 'object', properties: {} },
  },
] as const;

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'run_sr_checks': {
        const input = SRCheckInputSchema.parse(args);
        const result = await skill.runSrChecksTool(input);
        return result;
      }
      case 'get_matrix_combinations': {
        const result = await skill.getMatrixCombinationsTool();
        return result;
      }
      case 'load_baseline': {
        const schema = z.object({
          selector: z.string(),
          screenreader: z.enum(['nvda', 'voiceover', 'orca']),
          version: z.string(),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.loadBaselineTool(validatedInput);
        return result;
      }
      case 'save_baseline': {
        const schema = z.object({
          selector: z.string(),
          screenreader: z.enum(['nvda', 'voiceover', 'orca']),
          version: z.string(),
          os: z.enum(['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux']),
          browser: z.enum(['chrome', 'edge', 'safari', 'firefox']),
          url: z.string().url(),
          role: z.string(),
          name: z.string(),
          state: z.string(),
          spokenPhraseLog: z.array(z.object({
            phrase: z.string(),
            role: z.string().optional(),
            name: z.string().optional(),
            state: z.string().optional(),
          })),
          approved: z.boolean().default(false),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.saveBaselineTool(validatedInput);
        return result;
      }
      case 'generate_ci_config': {
        const result = await skill.generateCiConfigTool();
        return result;
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('checking-screen-reader-support MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});