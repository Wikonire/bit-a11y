import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');
const SKILL_ROOT = resolve(__dirname, '../../../packages/a11y-quality/skills/guidepup');

export class GuidepupMCPClient {
  constructor() {
    this.client = null;
    this.connected = false;
  }

  async connect() {
    if (this.connected && this.client) return;

    const transport = new StdioClientTransport({
      command: 'node',
      args: [resolve(SKILL_ROOT, 'dist/mcp-server.js')],
      env: { ...process.env, GUIDEPUP_MODE: 'virtual' }
    });

    this.client = new Client(
      { name: 'opencode-guidepup', version: '1.0.0' },
      { capabilities: {} }
    );

    await this.client.connect(transport);
    this.connected = true;
  }

  async call(name, args = {}) {
    await this.connect();
    return this.client.callTool({ name, arguments: args });
  }

  detect() { return this.call('guidepup_detect'); }
  start(input) { return this.call('guidepup_start', input); }
  stop() { return this.call('guidepup_stop'); }
  action(input) { return this.call('guidepup_action', input); }
  query(input) { return this.call('guidepup_query', input); }
  perform(input) { return this.call('guidepup_perform', input); }
  config(input) { return this.call('guidepup_config', input); }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.connected = false;
    }
  }
}

export const guidepupClient = new GuidepupMCPClient();