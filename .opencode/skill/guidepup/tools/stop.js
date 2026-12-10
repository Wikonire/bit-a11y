import { guidepupClient } from '../mcp-client.js';

export const guidepup_stop = {
  description: 'Stop the screen reader session',
  parameters: { type: 'object', properties: {} },
  handler: async () => {
    const result = await guidepupClient.stop();
    return result.content[0].text;
  }
};