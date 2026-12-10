import { guidepupClient } from '../mcp-client.js';

export const guidepup_detect = {
  description: 'Check if a screen reader is available',
  parameters: { type: 'object', properties: {} },
  handler: async () => {
    const result = await guidepupClient.detect();
    return result.content[0].text;
  }
};