import { guidepupClient } from '../mcp-client.js';

export const guidepup_config = {
  description: 'Get or update skill configuration',
  parameters: {
    type: 'object',
    properties: {
      mode: { type: 'string', enum: ['virtual', 'real'] },
      serverPath: { type: 'string' },
      serverArgs: { type: 'array', items: { type: 'string' } },
      defaultScreenReader: { type: 'string', enum: ['voiceover', 'nvda'] }
    }
  },
  handler: async (input) => {
    const result = await guidepupClient.config(input);
    return result.content[0].text;
  }
};