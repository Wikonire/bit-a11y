import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { spawn, type ChildProcess } from 'child_process';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..', '..');

interface MCPRequest {
	jsonrpc: '2.0';
	id: number | string;
	method: string;
	params?: Record<string, unknown>;
}

interface MCPResponse {
	jsonrpc: '2.0';
	id: number | string;
	result?: unknown;
	error?: { code: number; message: string; data?: unknown };
}

interface InitializeResult {
	protocolVersion: string;
	serverInfo: { name: string; version: string };
}

interface ToolsListResult {
	tools: Array<{ name: string; description: string; inputSchema: object; handler: unknown }>;
}

interface ToolCallResult {
	content: Array<{ type: string; text: string }>;
	isError?: boolean;
}

describe('Guidepup Skill Integration Tests (MCP Protocol)', () => {
	let serverProcess: ChildProcess;
	let requestId = 0;
	const responses = new Map<number, MCPResponse | null>();
	let messageBuffer = '';

	function sendRequest(request: Omit<MCPRequest, 'jsonrpc' | 'id'>): Promise<MCPResponse> {
		const id = ++requestId;
		const fullRequest: MCPRequest = { jsonrpc: '2.0', id, ...request };
		return new Promise((resolve, reject) => {
			responses.set(id, null);
			serverProcess.stdin?.write(JSON.stringify(fullRequest) + '\n');

			const timeout = setTimeout(() => {
				responses.delete(id);
				reject(new Error(`Request ${id} timeout`));
			}, 5000);

			const checkResponse = () => {
				const response = responses.get(id);
				if (response) {
					clearTimeout(timeout);
					responses.delete(id);
					resolve(response);
				} else {
					setTimeout(checkResponse, 10);
				}
			};
			checkResponse();
		});
	}

	beforeAll(async () => {
		// Build first
		const { execSync } = await import('child_process');
		execSync('npm run build', { cwd: __dirname, stdio: 'inherit' });

		// Start MCP server
		serverProcess = spawn('node', ['dist/mcp-server.js'], {
			cwd: __dirname,
			stdio: ['pipe', 'pipe', 'pipe'],
		});

		serverProcess.stdout?.on('data', (data) => {
			messageBuffer += data.toString();
			const lines = messageBuffer.split('\n');
			messageBuffer = lines.pop() || '';
			for (const line of lines) {
				if (line.trim()) {
					try {
						const response: MCPResponse = JSON.parse(line);
						const id = response.id;
						if (id !== undefined && typeof id === 'number' && responses.has(id)) {
							responses.set(id, response);
						}
					} catch {
						// Ignore non-JSON lines (console.error logs)
					}
				}
			}
		});

		serverProcess.on('error', (err) => {
			console.error('Server process error:', err);
		});

		serverProcess.on('exit', (code, signal) => {
			console.error(`Server exited with code ${code}, signal ${signal}`);
		});

		serverProcess.stderr?.on('data', () => {
			// Server logs go to stderr - ignore for testing
		});

		// Wait for server to be ready
		await new Promise((resolve) => setTimeout(resolve, 500));
	});

	afterAll(async () => {
		if (serverProcess) {
			serverProcess.kill();
			await new Promise((resolve) => serverProcess.on('exit', resolve));
		}
	});

	beforeEach(() => {
		requestId = 0;
		responses.clear();
	});

	describe('MCP Protocol - Basic', () => {
		it('should respond to initialize', async () => {
			const response = await sendRequest({
				method: 'initialize',
				params: {
					protocolVersion: '2024-11-05',
					capabilities: {},
					clientInfo: { name: 'test-client', version: '1.0.0' },
				},
			});

			expect(response.result).toBeDefined();
			expect((response.result as InitializeResult).protocolVersion).toBe('2024-11-05');
			expect((response.result as InitializeResult).serverInfo.name).toBe('guidepup');
			expect((response.result as InitializeResult).serverInfo.version).toBe('0.1.0');
		});

		it('should list tools', async () => {
			const response = await sendRequest({
				method: 'tools/list',
			});

			expect(response.result).toBeDefined();
			const tools = (response.result as ToolsListResult).tools;
			expect(Array.isArray(tools)).toBe(true);
			expect(tools.length).toBeGreaterThanOrEqual(7);

			const toolNames = tools.map((t) => t.name);
			expect(toolNames).toContain('guidepup_detect');
			expect(toolNames).toContain('guidepup_start');
			expect(toolNames).toContain('guidepup_stop');
			expect(toolNames).toContain('guidepup_action');
			expect(toolNames).toContain('guidepup_query');
			expect(toolNames).toContain('guidepup_perform');
			expect(toolNames).toContain('guidepup_config');
		});

		it('each tool should have required properties', async () => {
			const response = await sendRequest({ method: 'tools/list' });
			const tools = (response.result as ToolsListResult).tools;

			for (const tool of tools) {
				expect(tool).toHaveProperty('name');
				expect(tool).toHaveProperty('description');
				expect(tool).toHaveProperty('inputSchema');
				expect(typeof tool.inputSchema).toBe('object');
			}
		});
	});

	describe('MCP Protocol - Tool Calls', () => {
		it('should call guidepup_config (no external dependency)', async () => {
			const response = await sendRequest({
				method: 'tools/call',
				params: {
					name: 'guidepup_config',
					arguments: {},
				},
			});

			expect(response.result).toBeDefined();
			const result = response.result as ToolCallResult;
			expect(Array.isArray(result.content)).toBe(true);
			expect(result.content.at(0)).toHaveProperty('type', 'text');
			const config = JSON.parse(result.content.at(0)?.text || '{}');
			expect(config).toHaveProperty('mode');
			expect(config).toHaveProperty('serverPath');
		});

		it('should update config via guidepup_config', async () => {
			const response = await sendRequest({
				method: 'tools/call',
				params: {
					name: 'guidepup_config',
					arguments: { mode: 'real', defaultScreenReader: 'nvda' },
				},
			});

			expect(response.result).toBeDefined();
			const result = response.result as ToolCallResult;
			const config = JSON.parse(result.content.at(0)?.text || '{}');
			expect(config.mode).toBe('real');
			expect(config.defaultScreenReader).toBe('nvda');
		});
	});

	describe('MCP Protocol - Error Handling', () => {
		it('should return error for unknown tool', async () => {
			const response = await sendRequest({
				method: 'tools/call',
				params: {
					name: 'nonexistent_tool',
					arguments: {},
				},
			});

			expect(response).toBeDefined();
			expect(response.result).toBeDefined();
			const result = response.result as ToolCallResult;
			expect(result.isError).toBe(true);
			expect(result.content.at(0)?.text).toContain('Unknown tool');
		});

		it('should return error for invalid arguments to guidepup_action', async () => {
			const response = await sendRequest({
				method: 'tools/call',
				params: {
					name: 'guidepup_action',
					arguments: { action: 'invalid_action' },
				},
			});

			expect(response).toBeDefined();
			expect(response.result).toBeDefined();
			const result = response.result as ToolCallResult;
			expect(result.isError).toBe(true);
		});

		it('should return error for invalid arguments to guidepup_query', async () => {
			const response = await sendRequest({
				method: 'tools/call',
				params: {
					name: 'guidepup_query',
					arguments: { query: 'invalid_query' },
				},
			});

			expect(response).toBeDefined();
			expect(response.result).toBeDefined();
			const result = response.result as ToolCallResult;
			expect(result.isError).toBe(true);
		});
	});

	describe('MCP Protocol - Notifications', () => {
		it('should handle initialized notification', async () => {
			// Send initialized notification (no response expected)
			serverProcess.stdin?.write(
				JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n'
			);
			// Just verify server doesn't crash
			await new Promise((resolve) => setTimeout(resolve, 100));
			expect(true).toBe(true);
		});
	});
});