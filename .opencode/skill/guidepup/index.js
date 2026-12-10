import { guidepup_detect } from './tools/detect.js';
import { guidepup_start } from './tools/start.js';
import { guidepup_stop } from './tools/stop.js';
import { guidepup_action } from './tools/action.js';
import { guidepup_query } from './tools/query.js';
import { guidepup_perform } from './tools/perform.js';
import { guidepup_config } from './tools/config.js';
import { guidepupClient } from './mcp-client.js';

export const tools = {
  guidepup_detect,
  guidepup_start,
  guidepup_stop,
  guidepup_action,
  guidepup_query,
  guidepup_perform,
  guidepup_config
};

export { guidepupClient };