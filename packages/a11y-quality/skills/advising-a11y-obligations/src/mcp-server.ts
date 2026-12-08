/**
 * @bit-a11y/advising-a11y-obligations — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createAdvisingA11yObligationsSkill } from './index.js';
import type { AdvisingA11yObligationsSkill } from './index.js';
import {
  ObligationCheckInputSchema,
  DeadlinesInputSchema,
  GapAnalysisInputSchema,
  LawDetailsInputSchema,
  ListLawsInputSchema,
} from './index.js';

// Create skill instance
const skill = createAdvisingA11yObligationsSkill();

// Create MCP server
const server = new Server(
  {
    name: 'advising-a11y-obligations',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions with input schemas
const TOOLS = [
  {
    name: 'check_obligations',
    description: 'Check accessibility legal obligations for an organization and project',
    inputSchema: {
      type: 'object',
      properties: {
        organization: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'] },
            name: { type: 'string', minLength: 1 },
            canton: { type: 'string' },
            legalForm: { type: 'string' },
            mandate: { type: 'string' },
          },
          required: ['type', 'name'],
        },
        project: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['new', 'existing', 'redesign'] },
            scope: { type: 'string', enum: ['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed'] },
            wcagTarget: { type: 'string', enum: ['2.1-aa', '2.2-aa'] },
          },
        },
        language: { type: 'string', enum: ['de', 'fr', 'it'] },
      },
      required: ['organization'],
    },
  },
  {
    name: 'get_deadlines',
    description: 'Get upcoming accessibility compliance deadlines',
    inputSchema: {
      type: 'object',
      properties: {
        laws: { type: 'array', items: { type: 'string' } },
        organization: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'] },
            name: { type: 'string', minLength: 1 },
            canton: { type: 'string' },
            legalForm: { type: 'string' },
            mandate: { type: 'string' },
          },
          required: ['type', 'name'],
        },
        language: { type: 'string', enum: ['de', 'fr', 'it'] },
      },
    },
  },
  {
    name: 'gap_analysis',
    description: 'Analyze gaps between EARL report findings and legal obligations',
    inputSchema: {
      type: 'object',
      properties: {
        earlReportPath: { type: 'string', minLength: 1 },
        organization: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'] },
            name: { type: 'string', minLength: 1 },
            canton: { type: 'string' },
            legalForm: { type: 'string' },
            mandate: { type: 'string' },
          },
          required: ['type', 'name'],
        },
        project: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['new', 'existing', 'redesign'] },
            scope: { type: 'string', enum: ['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed'] },
            wcagTarget: { type: 'string', enum: ['2.1-aa', '2.2-aa'] },
          },
        },
        language: { type: 'string', enum: ['de', 'fr', 'it'] },
      },
      required: ['earlReportPath', 'organization'],
    },
  },
  {
    name: 'get_law_details',
    description: 'Get detailed information about a specific law article',
    inputSchema: {
      type: 'object',
      properties: {
        srNumber: { type: 'string', minLength: 1 },
        article: { type: 'string' },
        language: { type: 'string', enum: ['de', 'fr', 'it'] },
        date: { type: 'string' },
      },
      required: ['srNumber'],
    },
  },
  {
    name: 'list_registered_laws',
    description: 'List all registered accessibility laws in the system',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['all', 'at-crp', 'ict', 'procurement', 'social'] },
        language: { type: 'string', enum: ['de', 'fr', 'it'] },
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
      case 'check_obligations': {
        const input = ObligationCheckInputSchema.parse(args);
        const result = await skill.checkObligationsTool(input);
        return result;
      }
      case 'get_deadlines': {
        const input = DeadlinesInputSchema.parse(args);
        const result = await skill.getDeadlinesTool(input);
        return result;
      }
      case 'gap_analysis': {
        const input = GapAnalysisInputSchema.parse(args);
        const result = await skill.gapAnalysisTool(input);
        return result;
      }
      case 'get_law_details': {
        const input = LawDetailsInputSchema.parse(args);
        const result = await skill.getLawDetailsTool(input);
        return result;
      }
      case 'list_registered_laws': {
        const input = ListLawsInputSchema.parse(args);
        const result = await skill.listRegisteredLawsTool(input);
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
  console.error('advising-a11y-obligations MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});