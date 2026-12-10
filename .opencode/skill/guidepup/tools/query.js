import { guidepupClient } from '../mcp-client.js';

export const guidepup_query = {
  description: 'Query spoken output or item text',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', enum: ['lastSpoken', 'spokenLog', 'itemText', 'itemTextLog', 'commands'] },
      screenReader: { type: 'string', enum: ['voiceover', 'nvda'] }
    },
    required: ['query']
  },
  handler: async (input) => {
    const result = await guidepupClient.query(input);
    return result.content[0].text;
  }
};