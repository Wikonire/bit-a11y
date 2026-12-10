import { test, expect } from '@playwright/test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

/**
 * Guidepup test for Home Page journey
 * Strategy: Guidepup MCP (Guidepup Skill tools)
 * Generated from journey.json (B2 contract)
 * Date: 2026-12-09T16:13:09.359Z
 * 
 * Run with: npx playwright test
 * Requires: Guidepup Skill MCP server running
 */

test.describe('Home Page Journey - MCP', () => {
  let mcpClient: Client;

  test.beforeAll(async () => {
    mcpClient = new Client({ name: 'guidepup-test', version: '1.0.0' });
    const transport = new StdioClientTransport({
      command: 'node',
      args: ["packages/a11y-quality/skills/guidepup/dist/mcp-server.js"]
    });
    await mcpClient.connect(transport);
  });

  test.afterAll(async () => {
    await mcpClient.close();
  });

  test('Home Page journey via MCP', async () => {
    const result = await mcpClient.callTool('guidepup_execute', {
      mode: 'virtual',
      url: 'http://localhost:4200/home',
      steps: [
  {
    "step": "1",
    "action": "next",
    "expectedPhrase": "Accessibility in a nutshell"
  },
  {
    "step": "2",
    "action": "next",
    "expectedPhrase": "What accessibility means"
  }
]
    });

    const data = JSON.parse(result.content[0].text);
    expect(data.summary.failed).toBe(0);
  });


  test('Home Page - EARL validation via MCP', async () => {
    const result = await mcpClient.callTool('guidepup_validate', {
      resultsDir: 'test-results/a11y',
      outputFormat: 'earl',
      failOnViolation: true
    });
    expect(result.isError).toBeFalsy();
  });

});
