/**
 * @bit-a11y/accessible-story-writer — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { AccessibleStoryWriter, skillDefinition } from './index.js';
import { StoryInputSchema, ValidateStoryInputSchema, type StoryInput } from './types.js';

// Create skill instance
const skill = new AccessibleStoryWriter();

// Create MCP server
const server = new Server(
  {
    name: 'accessible-story-writer',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions from skillDefinition
const TOOLS = skillDefinition.tools;

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'extend_story': {
        const input = StoryInputSchema.parse(args);
        const result = await skill.extend(input);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      case 'review_story': {
        const input = StoryInputSchema.parse(args);
        const result = await skill.review(input);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      case 'fix_story': {
        const input = StoryInputSchema.parse(args);
        const result = await skill.fix(input);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      case 'validate_story': {
        const validatedArgs = ValidateStoryInputSchema.parse(args);
        const storyInput: StoryInput = { story: validatedArgs.story, existingACs: validatedArgs.existingACs };
        const result = await skill.validate(
          storyInput,
          validatedArgs.evidence,
          validatedArgs.dod
        );
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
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
  console.error('accessible-story-writer MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});