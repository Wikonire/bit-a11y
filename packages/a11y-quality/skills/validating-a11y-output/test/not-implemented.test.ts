import { describe, it, expect } from 'vitest';
import { createValidatingA11yOutputSkill } from '../src/index.js';
import { validateCliHelp } from '../src/core/validator.js';

function parseText(result: { content: Array<{ type: string; text?: string }> }): {
  state?: unknown;
  implemented?: unknown;
} {
  const content = result.content.find(entry => entry.type === 'text');
  return JSON.parse(content?.text ?? '{}') as {
    state?: unknown;
    implemented?: unknown;
  };
}

describe('unimplemented validate_cli_help', () => {
  it('direct skill call returns not_run and an error', async () => {
    const skill = createValidatingA11yOutputSkill();
    const result = await skill.validateCliHelpTool({ command: 'node' });

    expect(result.isError).toBe(true);
    const data = parseText(result);
    expect(data.state).toBe('not_run');
    expect(data.implemented).toBe(false);
  });

  it('core validateCliHelp reports not_run instead of an empty success', async () => {
    const result = await validateCliHelp('node');
    expect(result.state).toBe('not_run');
    expect(result.implemented).toBe(false);
  });
});
