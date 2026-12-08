/**
 * @bit-a11y/recording-a11y-results — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createRecordingA11yResultsSkill } from './index.js';
import type { RecordingA11yResultsSkill } from './index.js';
import { RecordingInputSchema, SuppressionEntrySchema } from './index.js';
import { z } from 'zod';

// Create skill instance
const skill = createRecordingA11yResultsSkill();

// Create MCP server
const server = new Server(
  {
    name: 'recording-a11y-results',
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
    name: 'create_earl_report',
    description: 'Creates EARL 1.0 report from raw test results (axe, Playwright, VSR, SR, manual)',
    inputSchema: {
      type: 'object',
      properties: {
        source: { type: 'string', enum: ['axe', 'playwright', 'vsr', 'nvda', 'voiceover', 'orca', 'manual', 'merged'] },
        rawResults: { type: 'object' },
        context: {
          type: 'object',
          properties: {
            url: { type: 'string', format: 'uri' },
            commit: { type: 'string' },
            branch: { type: 'string' },
            toolVersions: { type: 'object' },
            environment: {
              type: 'object',
              properties: {
                os: { type: 'string' },
                browser: { type: 'string' },
                screenreader: { type: 'string' },
                screenreaderVersion: { type: 'string' },
              },
            },
            wcagBaseline: { type: 'array', items: { type: 'string' } },
          },
          required: ['url', 'commit', 'branch', 'toolVersions', 'environment', 'wcagBaseline'],
        },
        suppressions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              ruleId: { type: 'string' },
              tool: { type: 'string' },
              selector: { type: 'string' },
              justification: { type: 'string' },
              responsible: { type: 'string' },
              createdAt: { type: 'string' },
              expiresAt: { type: 'string' },
              status: { type: 'string', enum: ['active', 'expired', 'revoked'] },
            },
            required: ['id', 'ruleId', 'tool', 'selector', 'justification', 'responsible', 'createdAt', 'status'],
          },
        },
      },
      required: ['source', 'rawResults', 'context'],
    },
  },
  {
    name: 'merge_earl_reports',
    description: 'Merges multiple EARL reports into one with deduplication',
    inputSchema: {
      type: 'object',
      properties: {
        reportPaths: { type: 'array', items: { type: 'string' }, minItems: 2 },
        deduplicate: { type: 'boolean', default: true },
        strategy: { type: 'string', enum: ['newest', 'strict', 'manual'], default: 'newest' },
        outputPath: { type: 'string' },
      },
      required: ['reportPaths'],
    },
  },
  {
    name: 'load_earl_report',
    description: 'Loads and validates an EARL report',
    inputSchema: {
      type: 'object',
      properties: {
        filepath: { type: 'string', minLength: 1 },
      },
      required: ['filepath'],
    },
  },
  {
    name: 'list_earl_reports',
    description: 'Lists available EARL reports in directory',
    inputSchema: {
      type: 'object',
      properties: {
        dir: { type: 'string' },
      },
    },
  },
  {
    name: 'generate_coverage_matrix',
    description: 'Generates WCAG coverage matrix from EARL reports',
    inputSchema: {
      type: 'object',
      properties: {
        reportPaths: { type: 'array', items: { type: 'string' }, minItems: 1 },
        wcagBaseline: { type: 'array', items: { type: 'string' }, minItems: 1 },
        outputPath: { type: 'string' },
      },
      required: ['reportPaths', 'wcagBaseline'],
    },
  },
  {
    name: 'add_suppression',
    description: 'Adds suppression entry to an EARL report',
    inputSchema: {
      type: 'object',
      properties: {
        reportPath: { type: 'string', minLength: 1 },
        suppression: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            ruleId: { type: 'string' },
            tool: { type: 'string' },
            selector: { type: 'string' },
            justification: { type: 'string' },
            responsible: { type: 'string' },
            createdAt: { type: 'string' },
            expiresAt: { type: 'string' },
            status: { type: 'string', enum: ['active', 'expired', 'revoked'] },
          },
          required: ['id', 'ruleId', 'tool', 'selector', 'justification', 'responsible', 'createdAt', 'status'],
        },
      },
      required: ['reportPath', 'suppression'],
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
      case 'create_earl_report': {
        const input = RecordingInputSchema.parse(args);
        const result = await skill.createEarlReportTool(input);
        return result;
      }
      case 'merge_earl_reports': {
        const schema = z.object({
          reportPaths: z.array(z.string()).min(2),
          deduplicate: z.boolean().default(true),
          strategy: z.enum(['newest', 'strict', 'manual']).default('newest'),
          outputPath: z.string().optional(),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.mergeEarlReportsTool(validatedInput);
        return result;
      }
      case 'load_earl_report': {
        const schema = z.object({ filepath: z.string() });
        const validatedInput = schema.parse(args);
        const result = await skill.loadEarlReportTool(validatedInput);
        return result;
      }
      case 'list_earl_reports': {
        const schema = z.object({ dir: z.string().optional() });
        const validatedInput = schema.parse(args);
        const result = await skill.listEarlReportsTool(validatedInput);
        return result;
      }
      case 'generate_coverage_matrix': {
        const schema = z.object({
          reportPaths: z.array(z.string()).min(1),
          wcagBaseline: z.array(z.string()),
          outputPath: z.string().optional(),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.generateCoverageMatrixTool(validatedInput);
        return result;
      }
      case 'add_suppression': {
        const schema = z.object({
          reportPath: z.string(),
          suppression: SuppressionEntrySchema,
        });
        const validatedInput = schema.parse(args);
        const result = await skill.addSuppressionTool(validatedInput);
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
  console.error('recording-a11y-results MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});