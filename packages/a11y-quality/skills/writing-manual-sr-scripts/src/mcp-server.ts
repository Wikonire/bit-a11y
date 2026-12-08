/**
 * @bit-a11y/writing-manual-sr-scripts — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createWritingManualSRScriptsSkill } from './index.js';
import type { WritingManualSRScriptsSkill } from './index.js';
import { ManualSRScriptInputSchema } from './index.js';
import { z } from 'zod';

// Create skill instance
const skill = createWritingManualSRScriptsSkill();

// Create MCP server
const server = new Server(
  {
    name: 'writing-manual-sr-scripts',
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
    name: 'generate_script',
    description: 'Generates a human-executable manual screenreader test script (Markdown, JSON, YAML)',
    inputSchema: {
      type: 'object',
      properties: {
        source: { type: 'string', enum: ['journey', 'component', 'diff'] },
        sourceRef: { type: 'string', minLength: 1 },
        targetCombinations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              screenreader: { type: 'string', enum: ['nvda', 'voiceover', 'jaws', 'talkback', 'orca'] },
              browser: { type: 'string', enum: ['chrome', 'firefox', 'safari', 'edge'] },
              os: { type: 'string', enum: ['windows', 'macos', 'ios', 'android', 'linux'] },
              priority: { type: 'string', enum: ['P1', 'P2', 'P3'] },
              label: { type: 'string' },
              announcementNotes: { type: 'string' },
            },
            required: ['screenreader', 'browser', 'os', 'priority', 'label'],
          },
        },
        wcagCriteria: { type: 'array', items: { type: 'string' } },
        outputFormat: {
          type: 'object',
          properties: {
            verbosity: { type: 'string', enum: ['compact', 'standard', 'verbose', 'screenreader-friendly'] },
            iconMode: { type: 'string', enum: ['emoji', 'text', 'none', 'sr-only'] },
            useHeadings: { type: 'boolean' },
            includeTimestamps: { type: 'boolean' },
            includeStepNumbers: { type: 'boolean' },
            explicitLabels: { type: 'boolean' },
            lineLength: { type: 'number' },
          },
        },
      },
      required: ['source', 'sourceRef'],
    },
  },
  {
    name: 'list_combinations',
    description: 'Lists available SR/browser/OS combinations with priority ratings (WebAIM #11, GOV.UK)',
    inputSchema: {
      type: 'object',
      properties: {
        priority: { type: 'string', enum: ['P1', 'P2', 'P3'] },
      },
    },
  },
  {
    name: 'get_output_formats',
    description: 'Returns available output format configurations including screenreader-friendly mode',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'preview_script',
    description: 'Generates a preview of the script structure without writing files',
    inputSchema: {
      type: 'object',
      properties: {
        source: { type: 'string', enum: ['journey', 'component', 'diff'] },
        sourceRef: { type: 'string', minLength: 1 },
        targetCombinations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              screenreader: { type: 'string', enum: ['nvda', 'voiceover', 'jaws', 'talkback', 'orca'] },
              browser: { type: 'string', enum: ['chrome', 'firefox', 'safari', 'edge'] },
              os: { type: 'string', enum: ['windows', 'macos', 'ios', 'android', 'linux'] },
              priority: { type: 'string', enum: ['P1', 'P2', 'P3'] },
              label: { type: 'string' },
              announcementNotes: { type: 'string' },
            },
            required: ['screenreader', 'browser', 'os', 'priority', 'label'],
          },
        },
        wcagCriteria: { type: 'array', items: { type: 'string' } },
        outputFormat: {
          type: 'object',
          properties: {
            verbosity: { type: 'string', enum: ['compact', 'standard', 'verbose', 'screenreader-friendly'] },
            iconMode: { type: 'string', enum: ['emoji', 'text', 'none', 'sr-only'] },
            useHeadings: { type: 'boolean' },
            includeTimestamps: { type: 'boolean' },
            includeStepNumbers: { type: 'boolean' },
            explicitLabels: { type: 'boolean' },
            lineLength: { type: 'number' },
          },
        },
      },
      required: ['source', 'sourceRef'],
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
      case 'generate_script': {
        const input = ManualSRScriptInputSchema.parse(args);
        const result = await skill.generateScriptTool(input);
        return result;
      }
      case 'list_combinations': {
        const schema = z.object({
          priority: z.enum(['P1', 'P2', 'P3']).optional(),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.listCombinationsTool(validatedInput);
        return result;
      }
      case 'get_output_formats': {
        const result = await skill.getOutputFormatsTool();
        return result;
      }
      case 'preview_script': {
        const input = ManualSRScriptInputSchema.parse(args);
        const result = await skill.previewScriptTool(input);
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
  console.error('writing-manual-sr-scripts MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});