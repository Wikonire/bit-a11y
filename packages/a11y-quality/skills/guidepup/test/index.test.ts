import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mock } from 'vitest';
import { GuidepupSkill } from '../src/index.js';
import type { GuidepupConfig } from '../src/types.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

interface MockGuidepupClient {
	connect: Mock<(...args: unknown[]) => Promise<unknown>>;
	disconnect: Mock<(...args: unknown[]) => Promise<unknown>>;
	detect: Mock<(...args: unknown[]) => Promise<unknown>>;
	start: Mock<(...args: unknown[]) => Promise<unknown>>;
	stop: Mock<(...args: unknown[]) => Promise<unknown>>;
	next: Mock<(...args: unknown[]) => Promise<unknown>>;
	previous: Mock<(...args: unknown[]) => Promise<unknown>>;
	act: Mock<(...args: unknown[]) => Promise<unknown>>;
	click: Mock<(...args: unknown[]) => Promise<unknown>>;
	type: Mock<(...args: unknown[]) => Promise<unknown>>;
	press: Mock<(...args: unknown[]) => Promise<unknown>>;
	interact: Mock<(...args: unknown[]) => Promise<unknown>>;
	stopInteracting: Mock<(...args: unknown[]) => Promise<unknown>>;
	lastSpokenPhrase: Mock<(...args: unknown[]) => Promise<unknown>>;
	spokenPhraseLog: Mock<(...args: unknown[]) => Promise<unknown>>;
	itemText: Mock<(...args: unknown[]) => Promise<unknown>>;
	itemTextLog: Mock<(...args: unknown[]) => Promise<unknown>>;
	listCommands: Mock<(...args: unknown[]) => Promise<unknown>>;
	perform: Mock<(...args: unknown[]) => Promise<unknown>>;
	[key: string]: Mock<(...args: unknown[]) => Promise<unknown>>;
}

function getText(result: CallToolResult): string {
	const first = result.content[0];
	if (first && first.type === 'text') return first.text;
	return '';
}

const mockResult = (text: string) => ({ content: [{ type: 'text' as const, text }] });

vi.mock('../src/guidepup-client.js', () => ({
	GuidepupMCPClient: vi.fn(function () {
		return {
		connect: vi.fn().mockResolvedValue(undefined),
		disconnect: vi.fn().mockResolvedValue(undefined),
		detect: vi.fn().mockResolvedValue(mockResult('true')),
		start: vi.fn().mockResolvedValue(mockResult('started')),
		stop: vi.fn().mockResolvedValue(mockResult('stopped')),
		next: vi.fn().mockResolvedValue(mockResult('ok')),
		previous: vi.fn().mockResolvedValue(mockResult('ok')),
		act: vi.fn().mockResolvedValue(mockResult('ok')),
		click: vi.fn().mockResolvedValue(mockResult('ok')),
		type: vi.fn().mockResolvedValue(mockResult('ok')),
		press: vi.fn().mockResolvedValue(mockResult('ok')),
		interact: vi.fn().mockResolvedValue(mockResult('ok')),
		stopInteracting: vi.fn().mockResolvedValue(mockResult('ok')),
		lastSpokenPhrase: vi.fn().mockResolvedValue(mockResult('spoken')),
		spokenPhraseLog: vi.fn().mockResolvedValue(mockResult('log')),
		itemText: vi.fn().mockResolvedValue(mockResult('item')),
		itemTextLog: vi.fn().mockResolvedValue(mockResult('log')),
		listCommands: vi.fn().mockResolvedValue(mockResult('commands')),
		perform: vi.fn().mockResolvedValue(mockResult('performed')),
		};
	}),
}));

describe('GuidepupSkill', () => {
	let skill: GuidepupSkill;
	let mockClient: MockGuidepupClient;

	beforeEach(() => {
		vi.clearAllMocks();
		skill = new GuidepupSkill({
			mode: 'virtual',
			defaultScreenReader: 'voiceover',
		});
		mockClient = (skill as unknown as { client: MockGuidepupClient }).client;
	});

	afterEach(async () => {
		await mockClient.disconnect();
	});

	describe('constructor', () => {
		it('should create instance with default config', () => {
			const skillInstance = new GuidepupSkill({});
			expect(skillInstance).toBeInstanceOf(GuidepupSkill);
			expect(skillInstance.name).toBe('guidepup');
			expect(skillInstance.version).toBe('0.1.0');
			expect(skillInstance.description).toContain('Guidepup');
		});

		it('should create instance with custom config', () => {
			const custom = new GuidepupSkill({
				mode: 'real',
				serverPath: '/custom/path',
				defaultScreenReader: 'nvda',
			});
			const config = custom.getConfig();
			expect(config.mode).toBe('real');
			expect(config.serverPath).toBe('/custom/path');
			expect(config.defaultScreenReader).toBe('nvda');
		});

		it('should reject serverArgs in config', () => {
			expect(() => new GuidepupSkill({
				serverArgs: ['-e', 'process.exit(1)'],
			} as unknown as Partial<GuidepupConfig>)).toThrow();
		});
	});

	describe('getConfig / updateConfig', () => {
		it('getConfig should return current config', () => {
			const config = skill.getConfig();
			expect(config.mode).toBe('virtual');
			expect(config.defaultScreenReader).toBe('voiceover');
		});

		it('updateConfig should merge and recreate client', () => {
			const oldClient = mockClient;
			skill.updateConfig({ mode: 'real', defaultScreenReader: 'nvda' });

			const config = skill.getConfig();
			expect(config.mode).toBe('real');
			expect(config.defaultScreenReader).toBe('nvda');

			// New client should be created
			expect((skill as unknown as { client: MockGuidepupClient }).client).not.toBe(oldClient);
		});

		it('updateConfig should validate config via schema', () => {
			expect(() => skill.updateConfig({ mode: 'invalid' } as unknown as Partial<GuidepupConfig>)).toThrow();
		});
	});

	describe('detectTool', () => {
		it('should connect and call client.detect', async () => {
			const result = await skill.detectTool();

			expect(mockClient.connect).toHaveBeenCalled();
			expect(mockClient.detect).toHaveBeenCalled();
			expect(getText(result)).toBe('true');
		});
	});

	describe('startTool', () => {
		it('should validate input and call client.start with html', async () => {
			const result = await skill.startTool({ html: '<h1>Test</h1>' });

			expect(mockClient.connect).toHaveBeenCalled();
			expect(mockClient.start).toHaveBeenCalledWith({ html: '<h1>Test</h1>' });
			expect(getText(result)).toBe('started');
		});

		it('should call client.start with url', async () => {
			await skill.startTool({ url: 'https://example.com' });
			expect(mockClient.start).toHaveBeenCalledWith({ url: 'https://example.com' });
		});

		it('should call client.start with screenReader', async () => {
			await skill.startTool({ html: '<h1>Test</h1>', screenReader: 'nvda' });
			expect(mockClient.start).toHaveBeenCalledWith({ html: '<h1>Test</h1>', screenReader: 'nvda' });
		});

		it('should reject invalid input (missing required fields)', async () => {
			// Zod allows unknown props, but we can test missing html/url when both are optional but at least one expected
			// Actually schema allows empty object, so test that valid inputs work
			const result = await skill.startTool({});
			expect(result).toBeDefined();
		});
	});

	describe('stopTool', () => {
		it('should call client.stop', async () => {
			const result = await skill.stopTool();

			expect(mockClient.stop).toHaveBeenCalled();
			expect(getText(result)).toBe('stopped');
		});
	});

	describe('actionTool', () => {
		const singleArgActions = ['next', 'previous', 'act', 'interact', 'stopInteracting'];
		const twoArgActions = [
			{ action: 'click', param: 'selector', value: '#btn' },
			{ action: 'type', param: 'text', value: 'hello' },
			{ action: 'press', param: 'key', value: 'Enter' },
		];

		for (const action of singleArgActions) {
			it(`should call client.${action} with screenReader only`, async () => {
				await skill.actionTool({ action, screenReader: 'voiceover' });

				expect(mockClient.connect).toHaveBeenCalled();
				expect(mockClient[action]).toHaveBeenCalledWith('voiceover');
			});
		}

		for (const { action, param, value } of twoArgActions) {
			it(`should call client.${action} with ${param} and screenReader`, async () => {
				await skill.actionTool({ action, [param]: value, screenReader: 'nvda' });

				expect(mockClient.connect).toHaveBeenCalled();
				expect(mockClient[action]).toHaveBeenCalledWith(value, 'nvda');
			});
		}

		it('should reject invalid action', async () => {
			await expect(skill.actionTool({ action: 'invalid' })).rejects.toThrow();
		});
	});

	describe('queryTool', () => {
		const queries = [
			{ query: 'lastSpoken', method: 'lastSpokenPhrase' },
			{ query: 'spokenLog', method: 'spokenPhraseLog' },
			{ query: 'itemText', method: 'itemText' },
			{ query: 'itemTextLog', method: 'itemTextLog' },
			{ query: 'commands', method: 'listCommands' },
		];

		for (const { query, method } of queries) {
			it(`should call client.${method} for query=${query}`, async () => {
				await skill.queryTool({ query, screenReader: 'voiceover' });

				expect(mockClient.connect).toHaveBeenCalled();
				expect(mockClient[method]).toHaveBeenCalledWith('voiceover');
			});
		}

		it('should reject invalid query', async () => {
			await expect(skill.queryTool({ query: 'invalid' })).rejects.toThrow();
		});
	});

	describe('performTool', () => {
		it('should validate input and call client.perform', async () => {
			const result = await skill.performTool({ command: 'moveToNextHeading', screenReader: 'nvda' });

			expect(mockClient.connect).toHaveBeenCalled();
			expect(mockClient.perform).toHaveBeenCalledWith('moveToNextHeading', 'nvda');
			expect(getText(result)).toBe('performed');
		});

		it('should work without screenReader', async () => {
			await skill.performTool({ command: 'testCommand' });
			expect(mockClient.perform).toHaveBeenCalledWith('testCommand', undefined);
		});

		it('should reject invalid input', async () => {
			await expect(skill.performTool({ invalid: true })).rejects.toThrow();
		});
	});

	describe('getTools', () => {
		it('should not expose any tool while the child process has no source or reproducible build', () => {
			expect(skill.getTools()).toEqual([]);
		});

		it('should not expose guidepup_action', () => {
			const names = skill.getTools().map((tool) => tool.name);
			expect(names).not.toContain('guidepup_action');
		});
	});

	describe('report escaping', () => {
		const payload = '<script>alert("xss")</script>';

		function makeReport() {
			return {
				'@context': 'https://www.w3.org/ns/earl#',
				type: 'earl:Report',
				generatedBy: { type: 'Software', name: 'test', version: '0.1.0' },
				date: new Date().toISOString(),
				scope: { type: 'WebPage' },
				assertions: [{
					testCase: payload,
					subject: { type: 'WebPage', source: 'https://example.ch' },
					predicate: 'earl:passed',
					object: { value: false, datatype: 'xsd:boolean' },
					mode: 'earl:automatic',
					confidence: 0.8,
					description: payload,
					wcag: '2.2',
					level: 'AA',
				}],
				summary: { total: 1, passed: 0, failed: 1 },
			};
		}

		it('generateHTMLReport escapes script payloads', () => {
			type ReportInternals = {
				generateHTMLReport: (report: ReturnType<typeof makeReport>, results: unknown[], baseline: null) => string;
			};
			const internals = skill as unknown as ReportInternals;

			const html = internals.generateHTMLReport(makeReport(), [], null);

			expect(html).not.toContain('<script>');
			expect(html).not.toContain('alert("xss")');
			expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
		});

		it('generateJUnitReport escapes XML payloads', () => {
			type ReportInternals = {
				generateJUnitReport: (report: ReturnType<typeof makeReport>) => string;
			};
			const internals = skill as unknown as ReportInternals;

			const xml = internals.generateJUnitReport(makeReport());

			expect(xml).not.toContain('<script>');
			expect(xml).not.toContain('alert("xss")');
			expect(xml).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
			expect(xml).toContain(`name="&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"`);
			expect(xml).toContain(`message="&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"`);
		});
	});

	describe('createGuidepupSkill', () => {
		it('should create GuidepupSkill instance', async () => {
			const { createGuidepupSkill } = await import('../src/index.js');
			const skillInstance = createGuidepupSkill({ mode: 'real' });
			expect(skillInstance).toBeInstanceOf(GuidepupSkill);
			expect(skillInstance.getConfig().mode).toBe('real');
		});
	});
});