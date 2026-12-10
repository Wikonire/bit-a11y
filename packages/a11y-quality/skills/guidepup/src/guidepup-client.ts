// src/guidepup-client.ts
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { GuidepupConfig } from './types.js';
import { GuidepupConfigSchema } from './types.js';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');
const SKILL_ROOT = resolve(__dirname, '..');

export class GuidepupMCPClient {
    private client: Client | null = null;
    private readonly config: GuidepupConfig;

    constructor(config: Partial<GuidepupConfig> = {}) {
        this.config = GuidepupConfigSchema.parse(config);
    }

    async connect(): Promise<void> {
        if (this.client) return;

        // Resolve serverArgs to absolute paths relative to skill root
        const resolvedArgs = this.config.serverArgs.map(arg => {
            if (arg.startsWith('node_modules/') || arg.startsWith('./') || arg.startsWith('../') || arg.startsWith('dist/guidepup-mcp/')) {
                return resolve(SKILL_ROOT, arg);
            }
            return arg;
        });

        const transport = new StdioClientTransport({
            command: this.config.serverPath,
            args: resolvedArgs,
            env: {
                ...process.env,
                GUIDEPUP_MODE: this.config.mode,
            },
        });

        this.client = new Client(
            { name: '@bit-a11y/guidepup', version: '0.1.0' },
            { capabilities: {} }
        );

        await this.client.connect(transport);
    }

    async disconnect(): Promise<void> {
        if (this.client) {
            await this.client.close();
            this.client = null;
        }
    }

    private async call(name: string, args: Record<string, unknown> = {}): Promise<CallToolResult> {
        if (!this.client) throw new Error('Guidepup MCP client not connected. Call connect() first.');
        const result = await this.client.callTool({ name, arguments: args });
        return result as unknown as CallToolResult;
    }

    // --- Screen Reader Session ---

    async detect(): Promise<CallToolResult> {
        return this.call('guidepup_detect');
    }

    async start(input: { html?: string; url?: string; screenReader?: 'voiceover' | 'nvda' }): Promise<CallToolResult> {
        const args: Record<string, unknown> = {};
        if (input.html) args['html'] = input.html;
        if (input.url) args['url'] = input.url;
        if (input.screenReader) args['screenReader'] = input.screenReader;
        else if (this.config.defaultScreenReader) args['screenReader'] = this.config.defaultScreenReader;
        return this.call('guidepup_start', args);
    }

    async stop(): Promise<CallToolResult> {
        return this.call('guidepup_stop');
    }

    // --- Navigation ---

    async next(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_next', screenReader ? { screenReader } : {});
    }

    async previous(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_previous', screenReader ? { screenReader } : {});
    }

    // --- Interaction ---

    async act(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_act', screenReader ? { screenReader } : {});
    }

    async click(selector: string, screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_click', { selector, ...(screenReader ? { screenReader } : {}) });
    }

    async type(text: string, screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_type', { text, ...(screenReader ? { screenReader } : {}) });
    }

    async press(key: string, screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_press', { key, ...(screenReader ? { screenReader } : {}) });
    }

    async interact(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_interact', screenReader ? { screenReader } : {});
    }

    async stopInteracting(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_stop_interacting', screenReader ? { screenReader } : {});
    }

    // --- Queries ---

    async lastSpokenPhrase(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_last_spoken_phrase', screenReader ? { screenReader } : {});
    }

    async spokenPhraseLog(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_spoken_phrase_log', screenReader ? { screenReader } : {});
    }

    async itemText(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_item_text', screenReader ? { screenReader } : {});
    }

    async itemTextLog(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_item_text_log', screenReader ? { screenReader } : {});
    }

    async listCommands(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_list_commands', screenReader ? { screenReader } : {});
    }

    async perform(command: string, screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_perform', { command, ...(screenReader ? { screenReader } : {}) });
    }

    async clearSpokenLog(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_clear_spoken_phrase_log', screenReader ? { screenReader } : {});
    }

    async clearItemTextLog(screenReader?: 'voiceover' | 'nvda'): Promise<CallToolResult> {
        return this.call('guidepup_clear_item_text_log', screenReader ? { screenReader } : {});
    }

    // --- Helpers ---

    isConnected(): boolean {
        return this.client !== null;
    }
}