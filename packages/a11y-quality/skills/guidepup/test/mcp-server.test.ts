import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const mockSetRequestHandler = vi.fn();
const mockConnect = vi.fn().mockResolvedValue(undefined);
const mockClose = vi.fn().mockResolvedValue(undefined);

vi.mock('@modelcontextprotocol/sdk/server/index.js', () => ({
	Server: vi.fn(function () {
		return {
			setRequestHandler: mockSetRequestHandler,
			connect: mockConnect,
			close: mockClose,
		};
	}),
}));

vi.mock('@modelcontextprotocol/sdk/client/stdio.js', () => ({
	StdioServerTransport: vi.fn(function () {
		return {};
	}),
}));

const mockGetTools = vi.fn();
const mockDetectHandler = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'true' }] });
const mockStartHandler = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'started' }] });

vi.mock('../src/index.js', () => ({
	createGuidepupSkill: vi.fn(() => ({
		name: 'guidepup',
		version: '0.1.0',
		getTools: mockGetTools,
	})),
}));

describe('MCP Server', () => {
	let listToolsHandler: () => Promise<{ tools: Array<{ name: string; description: string; inputSchema: object; handler: (args: Record<string, unknown>) => Promise<unknown> }> }>;
	let callToolHandler: (request: { params: { name: string; arguments: Record<string, unknown> } }) => Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }>;

	beforeEach(async () => {
		vi.clearAllMocks();

		mockSetRequestHandler.mockImplementation((schema: unknown, handler: unknown) => {
			if (schema === ListToolsRequestSchema) {
				listToolsHandler = handler as typeof listToolsHandler;
			} else if (schema === CallToolRequestSchema) {
				callToolHandler = handler as typeof callToolHandler;
			}
		});

		mockGetTools.mockReturnValue([
			{
				name: 'guidepup_detect',
				description: 'Check if a screen reader is available',
				inputSchema: { type: 'object', properties: {} },
				handler: mockDetectHandler,
			},
			{
				name: 'guidepup_start',
				description: 'Start a screen reader session',
				inputSchema: { type: 'object', properties: { html: { type: 'string' } } },
				handler: mockStartHandler,
			},
		]);

		// Import the module to trigger server setup
		await import('../src/mcp-server.js');
	});

	afterEach(() => {
		vi.resetModules();
	});

	describe('Server initialization', () => {
		it('should create Server with correct name and version', async () => {
			const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
			expect(Server).toHaveBeenCalledWith(
				{ name: 'guidepup', version: '0.1.0' },
				{ capabilities: { tools: {} } }
			);
		});

		it('should register ListToolsRequestSchema handler', () => {
			expect(mockSetRequestHandler).toHaveBeenCalledWith(
				ListToolsRequestSchema,
				expect.any(Function)
			);
		});

		it('should register CallToolRequestSchema handler', () => {
			expect(mockSetRequestHandler).toHaveBeenCalledWith(
				CallToolRequestSchema,
				expect.any(Function)
			);
		});
	});

	describe('ListTools handler', () => {
		it('should return tools from skill', async () => {
			const result = await listToolsHandler();

			expect(result).toHaveProperty('tools');
			expect(Array.isArray(result.tools)).toBe(true);
			expect(result.tools.length).toBe(2);
			expect(result.tools.at(0)?.name).toBe('guidepup_detect');
			expect(result.tools.at(1)?.name).toBe('guidepup_start');
		});

		it('each tool should have name, description, inputSchema, handler', async () => {
			const result = await listToolsHandler();

			for (const tool of result.tools) {
				expect(tool).toHaveProperty('name');
				expect(tool).toHaveProperty('description');
				expect(tool).toHaveProperty('inputSchema');
				expect(tool).toHaveProperty('handler');
				expect(typeof tool.handler).toBe('function');
			}
		});
	});

	describe('CallTool handler', () => {
		it('should call handler for known tool', async () => {
			const result = await callToolHandler({ params: { name: 'guidepup_detect', arguments: {} } });

		expect(result).toEqual({ content: [{ type: 'text', text: 'true' }] });
		expect(mockDetectHandler).toHaveBeenCalledWith({});
		});

		it('should pass arguments to tool handler', async () => {
			await callToolHandler({ params: { name: 'guidepup_start', arguments: { html: '<h1>Test</h1>' } } });

			expect(mockStartHandler).toHaveBeenCalledWith({ html: '<h1>Test</h1>' });
		});

		it('should return error for unknown tool', async () => {
			const result = await callToolHandler({ params: { name: 'unknown_tool', arguments: {} } });

			expect(result.isError).toBe(true);
			expect(result.content.at(0)?.text).toContain('Unknown tool: unknown_tool');
		});

		it('should catch and return handler errors', async () => {
			mockDetectHandler.mockRejectedValueOnce(new Error('Connection failed'));

			const result = await callToolHandler({ params: { name: 'guidepup_detect', arguments: {} } });

			expect(result.isError).toBe(true);
			expect(result.content.at(0)?.text).toBe('Error: Connection failed');
		});

		it('should handle non-Error thrown values', async () => {
			mockDetectHandler.mockRejectedValueOnce('string error');

			const result = await callToolHandler({ params: { name: 'guidepup_detect', arguments: {} } });

			expect(result.isError).toBe(true);
			expect(result.content.at(0)?.text).toBe('Error: Unknown error');
		});
	});

	describe('main function', () => {
		it('should connect server to stdio transport on module load', () => {
			// main() runs on import in beforeEach, so mocks should have been called
			expect(mockConnect).toHaveBeenCalled();
		});
	});
});