import { guidepupClient } from '../mcp-client.js';

export const guidepup_action = {
  description: 'Perform a navigation or interaction action',
  parameters: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['next', 'previous', 'act', 'click', 'type', 'press', 'interact', 'stopInteracting'] },
      selector: { type: 'string', description: 'CSS selector for click' },
      text: { type: 'string', description: 'Text for type action' },
      key: { type: 'string', description: 'Key for press action' },
      screenReader: { type: 'string', enum: ['voiceover', 'nvda'] }
    },
    required: ['action']
  },
  handler: async (input) => {
    const result = await guidepupClient.action(input);
    return result.content[0].text;
  }
};