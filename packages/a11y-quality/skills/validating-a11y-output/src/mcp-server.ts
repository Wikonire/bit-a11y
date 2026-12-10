/**
 * @bit-a11y/validating-a11y-output — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createValidatingA11yOutputSkill } from './index.js';
import type { ValidatingA11yOutputSkill } from './index.js';
import { ValidateInputSchema } from './config.js';

// Create skill instance
const skill = createValidatingA11yOutputSkill();

// Create MCP server
const server = new Server(
  {
    name: 'validating-a11y-output',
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
    name: 'validate_content',
    description: 'Validate files against accessibility rules',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, minItems: 1 },
        rules: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'string', enum: ['error', 'warning', 'off'] } } } },
        fix: { type: 'boolean', default: false },
        format: { type: 'string', enum: ['console', 'json', 'sarif'], default: 'console' },
        ignorePatterns: { type: 'array', items: { type: 'string' } },
      },
      required: ['paths'],
    },
  },
  {
    name: 'validate_output',
    description: 'Validate files against accessibility rules (legacy name)',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, minItems: 1 },
        rules: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'string', enum: ['error', 'warning', 'off'] } } } },
        fix: { type: 'boolean', default: false },
        format: { type: 'string', enum: ['console', 'json', 'sarif'], default: 'console' },
        ignorePatterns: { type: 'array', items: { type: 'string' } },
      },
      required: ['paths'],
    },
  },
  {
    name: 'get_rules',
    description: 'Get all available validation rules',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'fix_violations',
    description: 'Validate and attempt to fix accessibility violations',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, minItems: 1 },
        rules: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'string', enum: ['error', 'warning', 'off'] } } } },
        format: { type: 'string', enum: ['console', 'json', 'sarif'], default: 'console' },
        ignorePatterns: { type: 'array', items: { type: 'string' } },
      },
      required: ['paths'],
    },
  },
  {
    name: 'validate_cli_help',
    description: 'Validate CLI help output for accessibility',
    inputSchema: {
      type: 'object',
      properties: {
        command: { type: 'string', minLength: 1 },
        args: { type: 'array', items: { type: 'string' } },
      },
      required: ['command'],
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
      case 'validate_content':
      case 'validate_output': {
        const input = ValidateInputSchema.parse(args);
        const result = await skill.validateOutputTool(input);
        return result;
      }
      case 'get_rules': {
        const result = await skill.getRulesTool();
        return result;
      }
      case 'fix_violations': {
        const input = ValidateInputSchema.parse({ ...args, fix: true });
        const result = await skill.fixViolationsTool(input);
        return result;
      }
      case 'validate_cli_help': {
        const result = await skill.validateCliHelpTool(args);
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
  console.error('validating-a11y-output MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});