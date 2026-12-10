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
import {
  generateTestsTool,
  generateTestsFromJourneyFileTool,
  analyzeComponentTool,
  validateSelectorsTool,
  parseJourneyTool,
  generateSkillsConfigTool,
  getConfigSchemaTool,
  writingA11yTestsPhasedTool,
  GenerateTestsInputSchema,
  JourneyFileInputSchema,
  AnalyzeComponentInputSchema,
  JourneyInputSchema,
} from './tools/index.js';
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

// Phased schema
const WritingA11yTestsPhasedSchema = z.object({
  phase: z.enum(['discover', 'plan', 'write']).default('discover'),
  projectRoot: z.string().optional(),
  options: z.object({}).optional(),
  confirm: z.boolean().optional(),
  force: z.boolean().optional(),
});

// Tool definitions
const TOOLS = [
  {
    name: 'generate_tests',
    description: 'Unified test generation - Playwright, VSR, and Guidepup tests from component, journey, or journey file',
    inputSchema: GenerateTestsInputSchema,
  },
  {
    name: 'generate_tests_from_journey_file',
    description: 'Generates Playwright + Guidepup tests from journey.json',
    inputSchema: JourneyFileInputSchema,
  },
  {
    name: 'analyze_component',
    description: 'Analyzes component code and returns test-needs.json. Uses shared deriveTestNeeds() from @bit-a11y/a11y-quality-shared.',
    inputSchema: AnalyzeComponentInputSchema,
  },
  {
    name: 'validate_selectors',
    description: 'Validates CSS selectors against a live page for robustness',
    inputSchema: z.object({
      selectors: z.array(z.string()).min(1),
      url: z.string().url().optional(),
    }),
  },
  {
    name: 'parse_journey',
    description: 'Parses a natural language journey description into structured test steps',
    inputSchema: JourneyInputSchema,
  },
  {
    name: 'generate_config',
    description: 'Generates .a11yrc.json configuration file with defaults',
    inputSchema: z.object({
      projectRoot: z.string().optional(),
    }),
  },
  {
    name: 'get_config_schema',
    description: 'Returns the JSON schema for skill configuration',
    inputSchema: z.object({}),
  },
  {
    name: 'writing_a11y_tests',
    description: 'Multi-phase accessibility test generation (discover → plan → write)',
    inputSchema: WritingA11yTestsPhasedSchema,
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
        const input = GenerateTestsInputSchema.parse(args);
        return generateTestsTool.call(skill, input);
      }
      case 'generate_tests_from_journey_file': {
        const input = JourneyFileInputSchema.parse(args);
        return generateTestsFromJourneyFileTool.call(skill, input);
      }
      case 'analyze_component': {
        const input = AnalyzeComponentInputSchema.parse(args);
        return analyzeComponentTool.call(skill, input);
      }
      case 'validate_selectors': {
        const schema = z.object({
          selectors: z.array(z.string()).min(1),
          url: z.string().url().optional(),
        });
        const validatedInput = schema.parse(args);
        return validateSelectorsTool.call(skill, validatedInput);
      }
      case 'parse_journey': {
        const input = JourneyInputSchema.parse(args);
        return parseJourneyTool.call(skill, input);
      }
      case 'generate_config': {
        const schema = z.object({
          projectRoot: z.string().optional(),
        });
        const validatedInput = schema.parse(args);
        return generateSkillsConfigTool.call(skill, validatedInput);
      }
      case 'get_config_schema': {
        return getConfigSchemaTool.call(skill);
      }
      case 'writing_a11y_tests': {
        const input = WritingA11yTestsPhasedSchema.parse(args);
        return writingA11yTestsPhasedTool.call(skill, input);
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