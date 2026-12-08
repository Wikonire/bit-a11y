/**
 * @bit-a11y/explaining-a11y-results — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createExplainingA11yResultsSkill } from './index.js';
import type { ExplainingA11yResultsSkill } from './index.js';
import { ExplainInputSchema, ExplainAssertionInputSchema } from './config.js';

// Create skill instance
const skill = createExplainingA11yResultsSkill();

// Create MCP server
const server = new Server(
  {
    name: 'explaining-a11y-results',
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
    name: 'explain_report',
    description: 'Generate fact-checked explanations from EARL accessibility test results',
    inputSchema: {
      type: 'object',
      properties: {
        earlReportPaths: { type: 'array', items: { type: 'string' }, minItems: 1 },
        audience: { type: 'string', enum: ['developer', 'product-owner', 'executive', 'screenreader-user'] },
        language: { type: 'string', enum: ['de', 'fr', 'it', 'en'] },
        scope: {
          type: 'object',
          properties: {
            criteria: { type: 'array', items: { type: 'string' } },
            modes: { type: 'array', items: { type: 'string', enum: ['automatic', 'manual', 'screenreader'] } },
            outcomes: { type: 'array', items: { type: 'string', enum: ['passed', 'failed', 'cantTell', 'inapplicable'] } },
          },
        },
        includePasses: { type: 'boolean', default: false },
        includeSuppressed: { type: 'boolean', default: true },
        maxLength: { type: 'number' },
      },
      required: ['earlReportPaths', 'audience', 'language'],
    },
  },
  {
    name: 'explain_assertion',
    description: 'Explain a single assertion from an EARL report',
    inputSchema: {
      type: 'object',
      properties: {
        assertionId: { type: 'string', minLength: 1 },
        earlReportPath: { type: 'string', minLength: 1 },
        audience: { type: 'string', enum: ['developer', 'product-owner', 'executive', 'screenreader-user'] },
        language: { type: 'string', enum: ['de', 'fr', 'it', 'en'] },
      },
      required: ['assertionId', 'earlReportPath', 'audience', 'language'],
    },
  },
  {
    name: 'get_templates',
    description: 'Get available explanation templates',
    inputSchema: {
      type: 'object',
      properties: {
        audience: { type: 'string', enum: ['developer', 'product-owner', 'executive', 'screenreader-user'] },
        language: { type: 'string', enum: ['de', 'fr', 'it', 'en'] },
        type: { type: 'string' },
      },
    },
  },
  {
    name: 'fact_check',
    description: 'Fact-check an explanation against EARL reports',
    inputSchema: {
      type: 'object',
      properties: {
        explanation: { type: 'string', minLength: 1 },
        earlReportPaths: { type: 'array', items: { type: 'string' }, minItems: 1 },
      },
      required: ['explanation', 'earlReportPaths'],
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
      case 'explain_report': {
        const input = ExplainInputSchema.parse(args);
        const result = await skill.explainReportTool(input);
        return result;
      }
      case 'explain_assertion': {
        const input = ExplainAssertionInputSchema.parse(args);
        const result = await skill.explainAssertionTool(input);
        return result;
      }
      case 'get_templates': {
        const result = await skill.getTemplatesTool(args);
        return result;
      }
      case 'fact_check': {
        const result = await skill.factCheckTool(args);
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
  console.error('explaining-a11y-results MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});