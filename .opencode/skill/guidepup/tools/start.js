import { guidepupClient } from '../mcp-client.js';

export const guidepup_start = {
  description: 'Start a screen reader session (virtual: provide HTML; real: provide URL)',
  parameters: {
    type: 'object',
    properties: {
      html: { type: 'string', description: 'HTML content (virtual mode)' },
      url: { type: 'string', format: 'uri', description: 'Page URL (real mode)' },
      screenReader: { type: 'string', enum: ['voiceover', 'nvda'] }
    }
  },
  handler: async ({ html, url, screenReader }) => {
    const result = await guidepupClient.start({ html, url, screenReader });
    return result.content[0].text;
  }
};