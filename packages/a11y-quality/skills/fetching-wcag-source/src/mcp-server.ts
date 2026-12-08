/**
 * @bit-a11y/fetching-wcag-source — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createFetchingWCAGSourceSkill } from './index.js';
import type { FetchingWCAGSourceSkill } from './index.js';
import {
  FetchCriterionInputSchema,
  FetchAllCriteriaInputSchema,
  FetchUnderstandingInputSchema,
  FetchTechniquesInputSchema,
  VerifyToolkitInputSchema,
  CheckUpdatesInputSchema,
  GetCacheStatusInputSchema,
} from './index.js';

// Create skill instance
const skill = createFetchingWCAGSourceSkill();

// Create MCP server
const server = new Server(
  {
    name: 'fetching-wcag-source',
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
    name: 'fetch_criterion',
    description: 'Fetch a single WCAG criterion with understanding document',
    inputSchema: {
      type: 'object',
      properties: {
        criterion: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
        includeUnderstanding: { type: 'boolean' },
      },
      required: ['criterion'],
    },
  },
  {
    name: 'fetch_all_criteria',
    description: 'Fetch all WCAG criteria for a version/level',
    inputSchema: {
      type: 'object',
      properties: {
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
        level: { type: 'string', enum: ['A', 'AA', 'AAA'] },
        forceRefresh: { type: 'boolean' },
      },
    },
  },
  {
    name: 'fetch_understanding',
    description: 'Fetch understanding document for a criterion',
    inputSchema: {
      type: 'object',
      properties: {
        criterion: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
      },
      required: ['criterion'],
    },
  },
  {
    name: 'fetch_techniques',
    description: 'Fetch techniques for a criterion',
    inputSchema: {
      type: 'object',
      properties: {
        criterion: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
        technologies: { type: 'array', items: { type: 'string' } },
      },
      required: ['criterion'],
    },
  },
  {
    name: 'verify_toolkit_criteria',
    description: 'Verify toolkit criteria against WCAG source',
    inputSchema: {
      type: 'object',
      properties: {
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
        level: { type: 'string', enum: ['A', 'AA', 'AAA'] },
      },
    },
  },
  {
    name: 'check_updates',
    description: 'Check for WCAG source updates',
    inputSchema: {
      type: 'object',
      properties: {
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
      },
    },
  },
  {
    name: 'get_cache_status',
    description: 'Get cache status for WCAG source data',
    inputSchema: {
      type: 'object',
      properties: {
        version: { type: 'string', enum: ['2.0', '2.1', '2.2'] },
      },
    },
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
      case 'fetch_criterion': {
        const input = FetchCriterionInputSchema.parse(args);
        const result = await skill.fetchCriterionTool(input);
        return result;
      }
      case 'fetch_all_criteria': {
        const input = FetchAllCriteriaInputSchema.parse(args);
        const result = await skill.fetchAllCriteriaTool(input);
        return result;
      }
      case 'fetch_understanding': {
        const input = FetchUnderstandingInputSchema.parse(args);
        const result = await skill.fetchUnderstandingTool(input);
        return result;
      }
      case 'fetch_techniques': {
        const input = FetchTechniquesInputSchema.parse(args);
        const result = await skill.fetchTechniquesTool(input);
        return result;
      }
      case 'verify_toolkit_criteria': {
        const input = VerifyToolkitInputSchema.parse(args);
        const result = await skill.verifyToolkitCriteriaTool(input);
        return result;
      }
      case 'check_updates': {
        const input = CheckUpdatesInputSchema.parse(args);
        const result = await skill.checkUpdatesTool(input);
        return result;
      }
      case 'get_cache_status': {
        const input = GetCacheStatusInputSchema.parse(args);
        const result = await skill.getCacheStatusTool(input);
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
  console.error('fetching-wcag-source MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});