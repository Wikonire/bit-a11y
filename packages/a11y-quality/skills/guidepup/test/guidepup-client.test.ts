import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GuidepupMCPClient } from '../src/guidepup-client.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { GuidepupConfig } from '../src/types.js';

const mockCallTool = vi.fn();
const mockConnect = vi.fn();
const mockClose = vi.fn();

vi.mock('@modelcontextprotocol/sdk/client/index.js', () => ({
	Client: vi.fn(function () {
		return {
			connect: mockConnect,
			close: mockClose,
			callTool: mockCallTool,
		};
	}),
}));

vi.mock('@modelcontextprotocol/sdk/client/stdio.js', () => ({
	StdioClientTransport: vi.fn(function () {
		return {};
	}),
}));

describe('GuidepupMCPClient', () => {
	let client: GuidepupMCPClient;

	beforeEach(() => {
		vi.clearAllMocks();
		client = new GuidepupMCPClient({
			serverPath: 'npx',
			mode: 'virtual',
		});
	});

	afterEach(async () => {
		await client.disconnect();
	});

	describe('constructor', () => {
		it('should create instance with default config', () => {
			const defaultClient = new GuidepupMCPClient({});
			expect(defaultClient).toBeInstanceOf(GuidepupMCPClient);
			expect(defaultClient.isConnected()).toBe(false);
		});

		it('should create instance with custom config', () => {
			const customClient = new GuidepupMCPClient({
				serverPath: '/custom/path',
				mode: 'real',
				defaultScreenReader: 'nvda',
			});
			expect(customClient.isConnected()).toBe(false);
		});

		it('should reject serverArgs in config', () => {
			expect(() => new GuidepupMCPClient({
				serverArgs: ['-e', 'process.exit(1)'],
			} as unknown as Partial<GuidepupConfig>)).toThrow();
		});
	});

	describe('connect', () => {
		it('should connect to MCP server', async () => {
			mockConnect.mockResolvedValue(undefined);

			await client.connect();

			expect(mockConnect).toHaveBeenCalledTimes(1);
			expect(client.isConnected()).toBe(true);
		});

		it('should not reconnect if already connected', async () => {
			mockConnect.mockResolvedValue(undefined);

			await client.connect();
			await client.connect();

			expect(mockConnect).toHaveBeenCalledTimes(1);
		});
	});

	describe('disconnect', () => {
		it('should disconnect from MCP server', async () => {
			mockConnect.mockResolvedValue(undefined);
			mockClose.mockResolvedValue(undefined);

			await client.connect();
			await client.disconnect();

			expect(mockClose).toHaveBeenCalledTimes(1);
			expect(client.isConnected()).toBe(false);
		});

		it('should handle disconnect when not connected', async () => {
			await client.disconnect();
			expect(client.isConnected()).toBe(false);
		});
	});

	describe('call', () => {
		it('should throw if not connected', async () => {
			await expect(client['call']('test_tool', {})).rejects.toThrow('Guidepup MCP client not connected');
		});

		it('should call tool on connected client', async () => {
			mockConnect.mockResolvedValue(undefined);
			const mockResult: CallToolResult = {
				content: [{ type: 'text', text: 'success' }],
			};
			mockCallTool.mockResolvedValue(mockResult);

			await client.connect();
			const result = await client['call']('test_tool', { arg: 'value' });

			expect(mockCallTool).toHaveBeenCalledWith({ name: 'test_tool', arguments: { arg: 'value' } });
			expect(result).toEqual(mockResult);
		});
	});

	describe('Session methods', () => {
		const mockResult: CallToolResult = { content: [{ type: 'text', text: 'ok' }] };

		beforeEach(async () => {
			mockConnect.mockResolvedValue(undefined);
			mockCallTool.mockResolvedValue(mockResult);
			await client.connect();
		});

		it('detect should call guidepup_detect', async () => {
			await client.detect();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_detect', arguments: {} });
		});

		it('start should call guidepup_start with html', async () => {
			await client.start({ html: '<h1>Test</h1>' });
			expect(mockCallTool).toHaveBeenCalledWith({
				name: 'guidepup_start',
				arguments: { html: '<h1>Test</h1>' },
			});
		});

		it('start should call guidepup_start with url', async () => {
			await client.start({ url: 'https://example.com' });
			expect(mockCallTool).toHaveBeenCalledWith({
				name: 'guidepup_start',
				arguments: { url: 'https://example.com' },
			});
		});

		it('start should use defaultScreenReader from config', async () => {
			const defaultClient = new GuidepupMCPClient({
				mode: 'virtual',
				defaultScreenReader: 'voiceover',
			});
			mockConnect.mockClear();
			mockCallTool.mockClear();
			await defaultClient.connect();
			await defaultClient.start({ html: '<h1>Test</h1>' });
			expect(mockCallTool).toHaveBeenCalledWith({
				name: 'guidepup_start',
				arguments: { html: '<h1>Test</h1>', screenReader: 'voiceover' },
			});
		});

		it('stop should call guidepup_stop', async () => {
			await client.stop();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_stop', arguments: {} });
		});
	});

	describe('Navigation methods', () => {
		const mockResult: CallToolResult = { content: [{ type: 'text', text: 'ok' }] };

		beforeEach(async () => {
			mockConnect.mockResolvedValue(undefined);
			mockCallTool.mockResolvedValue(mockResult);
			await client.connect();
		});

		it('next should call guidepup_next', async () => {
			await client.next();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_next', arguments: {} });
		});

		it('next should pass screenReader when provided', async () => {
			await client.next('nvda');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_next', arguments: { screenReader: 'nvda' } });
		});

		it('previous should call guidepup_previous', async () => {
			await client.previous();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_previous', arguments: {} });
		});
	});

	describe('Interaction methods', () => {
		const mockResult: CallToolResult = { content: [{ type: 'text', text: 'ok' }] };

		beforeEach(async () => {
			mockConnect.mockResolvedValue(undefined);
			mockCallTool.mockResolvedValue(mockResult);
			await client.connect();
		});

		it('act should call guidepup_act', async () => {
			await client.act();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_act', arguments: {} });
		});

		it('click should call guidepup_click with selector', async () => {
			await client.click('#submit');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_click', arguments: { selector: '#submit' } });
		});

		it('type should call guidepup_type with text', async () => {
			await client.type('hello');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_type', arguments: { text: 'hello' } });
		});

		it('press should call guidepup_press with key', async () => {
			await client.press('Enter');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_press', arguments: { key: 'Enter' } });
		});

		it('interact should call guidepup_interact', async () => {
			await client.interact();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_interact', arguments: {} });
		});

		it('stopInteracting should call guidepup_stop_interacting', async () => {
			await client.stopInteracting();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_stop_interacting', arguments: {} });
		});
	});

	describe('Query methods', () => {
		const mockResult: CallToolResult = { content: [{ type: 'text', text: 'spoken phrase' }] };

		beforeEach(async () => {
			mockConnect.mockResolvedValue(undefined);
			mockCallTool.mockResolvedValue(mockResult);
			await client.connect();
		});

		it('lastSpokenPhrase should call guidepup_last_spoken_phrase', async () => {
			await client.lastSpokenPhrase();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_last_spoken_phrase', arguments: {} });
		});

		it('spokenPhraseLog should call guidepup_spoken_phrase_log', async () => {
			await client.spokenPhraseLog();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_spoken_phrase_log', arguments: {} });
		});

		it('itemText should call guidepup_item_text', async () => {
			await client.itemText();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_item_text', arguments: {} });
		});

		it('itemTextLog should call guidepup_item_text_log', async () => {
			await client.itemTextLog();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_item_text_log', arguments: {} });
		});

		it('listCommands should call guidepup_list_commands', async () => {
			await client.listCommands();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_list_commands', arguments: {} });
		});

		it('perform should call guidepup_perform with command', async () => {
			await client.perform('moveToNextHeading');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_perform', arguments: { command: 'moveToNextHeading' } });
		});

		it('clearSpokenLog should call guidepup_clear_spoken_phrase_log', async () => {
			await client.clearSpokenLog();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_clear_spoken_phrase_log', arguments: {} });
		});

		it('clearItemTextLog should call guidepup_clear_item_text_log', async () => {
			await client.clearItemTextLog();
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_clear_item_text_log', arguments: {} });
		});
	});

	describe('screenReader parameter propagation', () => {
		const mockResult: CallToolResult = { content: [{ type: 'text', text: 'ok' }] };

		beforeEach(async () => {
			mockConnect.mockResolvedValue(undefined);
			mockCallTool.mockResolvedValue(mockResult);
			await client.connect();
		});

		it('should pass screenReader to navigation methods', async () => {
			await client.next('voiceover');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_next', arguments: { screenReader: 'voiceover' } });
		});

		it('should pass screenReader to interaction methods', async () => {
			await client.act('nvda');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_act', arguments: { screenReader: 'nvda' } });
		});

		it('should pass screenReader to query methods', async () => {
			await client.lastSpokenPhrase('voiceover');
			expect(mockCallTool).toHaveBeenCalledWith({ name: 'guidepup_last_spoken_phrase', arguments: { screenReader: 'voiceover' } });
		});
	});
});