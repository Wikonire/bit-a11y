/**
 * @bit-a11y/writing-a11y-tests — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createWritingA11yTestsSkill } from './index.js';
import type { WritingA11yTestsSkill } from './index.js';
import {
  GenerationInputSchema,
  JourneyFileInputSchema,
  AnalyzeComponentInputSchema,
  JourneyInputSchema,
} from './index.js';
import { z } from 'zod';

// Create skill instance
const skill = createWritingA11yTestsSkill();

// Create MCP server
const server = new Server(
  {
    name: 'writing-a11y-tests',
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
    name: 'generate_tests',
    description: 'Generates accessibility tests from component code or user journey description (B5)',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['code', 'journey', 'journey-file'] },
        component: { type: 'string' },
        sourceCode: { type: 'string' },
        testbedarf: { type: 'object' },
        url: { type: 'string', format: 'uri' },
        journeyDescription: { type: 'string' },
        personas: { type: 'array', items: { type: 'string' } },
        wcagCriteria: { type: 'array', items: { type: 'string' } },
        journeyFile: { type: 'string' },
      },
    },
  },
  {
    name: 'generate_tests_from_journey_file',
    description: 'Generates Playwright + Guidepup tests from journey.json (B2 contract) (B6)',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['journey-file'] },
        journeyFile: { type: 'string', minLength: 1 },
        url: { type: 'string', format: 'uri' },
        wcagCriteria: { type: 'array', items: { type: 'string' } },
      },
      required: ['type', 'journeyFile'],
    },
  },
  {
    name: 'analyze_component',
    description: 'Analyzes component code and returns testbedarf.json (B1). Uses shared deriveTestNeeds() from @bit-a11y/a11y-quality-shared.',
    inputSchema: {
      type: 'object',
      properties: {
        componentPath: { type: 'string' },
        sourceCode: { type: 'string' },
        profile: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
        designSystemDoc: { type: 'string' },
      },
    },
  },
  {
    name: 'validate_selectors',
    description: 'Validates CSS selectors against a live page for robustness',
    inputSchema: {
      type: 'object',
      properties: {
        selectors: { type: 'array', items: { type: 'string' }, minItems: 1 },
        url: { type: 'string', format: 'uri' },
      },
      required: ['selectors'],
    },
  },
  {
    name: 'parse_journey',
    description: 'Parses a natural language journey description into structured test steps',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['journey'] },
        journeyDescription: { type: 'string', minLength: 1 },
        personas: { type: 'array', items: { type: 'string' } },
        wcagCriteria: { type: 'array', items: { type: 'string' } },
        url: { type: 'string', format: 'uri' },
      },
      required: ['type', 'journeyDescription'],
    },
  },
  {
    name: 'generate_config',
    description: 'Generates .a11yrc.json configuration file with defaults',
    inputSchema: {
      type: 'object',
      properties: {
        projectRoot: { type: 'string' },
      },
    },
  },
  {
    name: 'get_config_schema',
    description: 'Returns the JSON schema for skill configuration',
    inputSchema: {
      type: 'object',
      properties: {},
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
      case 'generate_tests': {
        const input = GenerationInputSchema.parse(args);
        const result = await skill.generateTestsTool(input);
        return result;
      }
      case 'generate_tests_from_journey_file': {
        const input = JourneyFileInputSchema.parse(args);
        const result = await skill.generateTestsFromJourneyFileTool(input);
        return result;
      }
      case 'analyze_component': {
        const input = AnalyzeComponentInputSchema.parse(args);
        const result = await skill.analyzeComponentTool(input);
        return result;
      }
      case 'validate_selectors': {
        const schema = z.object({
          selectors: z.array(z.string()).min(1),
          url: z.string().url().optional(),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.validateSelectorsTool(validatedInput);
        return result;
      }
      case 'parse_journey': {
        const input = JourneyInputSchema.parse(args);
        const result = await skill.parseJourneyTool(input);
        return result;
      }
      case 'generate_config': {
        const schema = z.object({
          projectRoot: z.string().optional(),
        });
        const validatedInput = schema.parse(args);
        const result = await skill.generateConfigTool(validatedInput);
        return result;
      }
      case 'get_config_schema': {
        const result = await skill.getConfigSchemaTool();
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
  console.error('writing-a11y-tests MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});