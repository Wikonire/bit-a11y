import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { createGuidepupSkill } from './index.js';
import { createMcpServer, createToolErrorResult, runMcpServer } from '@bit-a11y/a11y-quality-shared';

const skill = createGuidepupSkill();

const server = createMcpServer(Server, 'guidepup');

server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: skill.getTools(),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const tools = skill.getTools();
    const tool = tools.find((toolEntry) => toolEntry.name === name);

    if (!tool) {
        return {
            content: [{ type: 'text', text: `Unknown tool: ${name}` }],
            isError: true,
        };
    }

    try {
        return await tool.handler(args);
    } catch (error) {
      return createToolErrorResult(error);
    }
});

runMcpServer(server, () => new StdioServerTransport(), 'guidepup MCP server running on stdio');