import { guidepupClient } from '../mcp-client.js';

export const guidepup_perform = {
  description: 'Run a named Guidepup command',
  parameters: {
    type: 'object',
    properties: {
      command: { type: 'string' },
      screenReader: { type: 'string', enum: ['voiceover', 'nvda'] }
    },
    required: ['command']
  },
  handler: async (input) => {
    const result = await guidepupClient.perform(input);
    return result.content[0].text;
  }
};