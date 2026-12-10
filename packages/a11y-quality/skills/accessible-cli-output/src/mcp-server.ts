/**
 * @bit-a11y/accessible-cli-output — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createAccessibleCLIOutputSkill } from './index.js';
import {
  ValidateOutputInputSchema,
  FormatFindingInputSchema,
  FormatProgressInputSchema,
  FormatSummaryInputSchema,
  GenerateJSONReportInputSchema,
  GenerateHTMLReportInputSchema,
} from './index.js';
import { z } from 'zod';

// Create skill instance
const skill = createAccessibleCLIOutputSkill();

// Create MCP server
const server = new Server(
  {
    name: 'accessible-cli-output',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const TOOLS = [
  {
    name: 'validate_cli_output',
    description: 'Validate CLI output for accessibility compliance (linear, flat text stream)',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', minLength: 1 },
        config: {
          type: 'object',
          properties: {
            screenReaderMode: { type: 'boolean' },
            forceTextOnly: { type: 'boolean' },
            iconMode: { type: 'string', enum: ['none', 'text'] },
            labels: {
              type: 'object',
              properties: {
                error: { type: 'string' },
                warning: { type: 'string' },
                ok: { type: 'string' },
                info: { type: 'string' },
              },
            },
            progressTemplate: { type: 'string' },
            summaryTemplate: { type: 'string' },
            useColor: { type: 'boolean' },
          },
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'validate_output',
    description: 'Validate CLI output for accessibility compliance (legacy name)',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', minLength: 1 },
        config: {
          type: 'object',
          properties: {
            screenReaderMode: { type: 'boolean' },
            forceTextOnly: { type: 'boolean' },
            iconMode: { type: 'string', enum: ['none', 'text'] },
            labels: {
              type: 'object',
              properties: {
                error: { type: 'string' },
                warning: { type: 'string' },
                ok: { type: 'string' },
                info: { type: 'string' },
              },
            },
            progressTemplate: { type: 'string' },
            summaryTemplate: { type: 'string' },
            useColor: { type: 'boolean' },
          },
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'format_finding',
    description: 'Format a single accessibility finding for CLI output',
    inputSchema: {
      type: 'object',
      properties: {
        finding: {
          type: 'object',
          properties: {
            rule: { type: 'string', minLength: 1 },
            wcag: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
            level: { type: 'string', enum: ['A', 'AA', 'AAA'] },
            element: { type: 'string', minLength: 1 },
            url: { type: 'string', format: 'uri' },
            severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low', 'info'] },
            message: { type: 'string' },
            nextStep: { type: 'string' },
          },
          required: ['rule', 'wcag', 'level', 'element', 'url', 'severity'],
        },
        config: { type: 'object' },
      },
      required: ['finding'],
    },
  },
  {
    name: 'format_progress',
    description: 'Format a progress indicator for CLI output',
    inputSchema: {
      type: 'object',
      properties: {
        progress: {
          type: 'object',
          properties: {
            current: { type: 'number', minimum: 1 },
            total: { type: 'number', minimum: 1 },
            url: { type: 'string', format: 'uri' },
            label: { type: 'string' },
          },
          required: ['current', 'total', 'url'],
        },
        config: { type: 'object' },
      },
      required: ['progress'],
    },
  },
  {
    name: 'format_summary',
    description: 'Format a summary line for CLI output',
    inputSchema: {
      type: 'object',
      properties: {
        summary: {
          type: 'object',
          properties: {
            total: { type: 'number', minimum: 0 },
            critical: { type: 'number', minimum: 0 },
            high: { type: 'number', minimum: 0 },
            medium: { type: 'number', minimum: 0 },
            low: { type: 'number', minimum: 0 },
            info: { type: 'number', minimum: 0 },
            reportPath: { type: 'string' },
          },
          required: ['total', 'critical', 'high', 'medium', 'low', 'info'],
        },
        config: { type: 'object' },
      },
      required: ['summary'],
    },
  },
  {
    name: 'detect_tty',
    description: 'Detect TTY and color preferences for the current environment',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_env_color_prefs',
    description: 'Get environment color preferences (NO_COLOR, FORCE_COLOR, TERM)',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'generate_json_report',
    description: 'Generate JSON accessibility report from findings',
    inputSchema: {
      type: 'object',
      properties: {
        findings: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              rule: { type: 'string' },
              wcag: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
              level: { type: 'string', enum: ['A', 'AA', 'AAA'] },
              element: { type: 'string' },
              url: { type: 'string', format: 'uri' },
              severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low', 'info'] },
              message: { type: 'string' },
              nextStep: { type: 'string' },
            },
            required: ['rule', 'wcag', 'level', 'element', 'url', 'severity'],
          },
        },
        summary: {
          type: 'object',
          properties: {
            total: { type: 'number', minimum: 0 },
            critical: { type: 'number', minimum: 0 },
            high: { type: 'number', minimum: 0 },
            medium: { type: 'number', minimum: 0 },
            low: { type: 'number', minimum: 0 },
            info: { type: 'number', minimum: 0 },
            reportPath: { type: 'string' },
          },
          required: ['total', 'critical', 'high', 'medium', 'low', 'info'],
        },
        tool: { type: 'string' },
        version: { type: 'string' },
      },
      required: ['findings', 'summary'],
    },
  },
  {
    name: 'generate_html_report',
    description: 'Generate HTML accessibility report from findings',
    inputSchema: {
      type: 'object',
      properties: {
        findings: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              rule: { type: 'string' },
              wcag: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
              level: { type: 'string', enum: ['A', 'AA', 'AAA'] },
              element: { type: 'string' },
              url: { type: 'string', format: 'uri' },
              severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low', 'info'] },
              message: { type: 'string' },
              nextStep: { type: 'string' },
            },
            required: ['rule', 'wcag', 'level', 'element', 'url', 'severity'],
          },
        },
        summary: {
          type: 'object',
          properties: {
            total: { type: 'number', minimum: 0 },
            critical: { type: 'number', minimum: 0 },
            high: { type: 'number', minimum: 0 },
            medium: { type: 'number', minimum: 0 },
            low: { type: 'number', minimum: 0 },
            info: { type: 'number', minimum: 0 },
            reportPath: { type: 'string' },
          },
          required: ['total', 'critical', 'high', 'medium', 'low', 'info'],
        },
        options: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            lang: { type: 'string' },
            includeStyles: { type: 'boolean' },
          },
        },
      },
      required: ['findings', 'summary'],
    },
  },
  {
    name: 'get_output_schema',
    description: 'Get JSON schema for output formats (finding, progress, summary, jsonReport, htmlReport)',
    inputSchema: {
      type: 'object',
      properties: {
        schema: { type: 'string', enum: ['finding', 'progress', 'summary', 'jsonReport', 'htmlReport', 'config'] },
      },
    },
  },
] as const;

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'validate_cli_output':
      case 'validate_output': {
        const input = ValidateOutputInputSchema.parse(args);
        const result = await skill.validateCliOutputTool(input);
        return result;
      }
      case 'format_finding': {
        const input = FormatFindingInputSchema.parse(args);
        const result = await skill.formatFindingTool(input);
        return result;
      }
      case 'format_progress': {
        const input = FormatProgressInputSchema.parse(args);
        const result = await skill.formatProgressTool(input);
        return result;
      }
      case 'format_summary': {
        const input = FormatSummaryInputSchema.parse(args);
        const result = await skill.formatSummaryTool(input);
        return result;
      }
      case 'detect_tty': {
        const result = await skill.detectTTYTool(args);
        return result;
      }
      case 'get_env_color_prefs': {
        const result = await skill.getEnvColorPrefsTool(args);
        return result;
      }
      case 'generate_json_report': {
        const input = GenerateJSONReportInputSchema.parse(args);
        const result = await skill.generateJSONReportTool(input);
        return result;
      }
      case 'generate_html_report': {
        const input = GenerateHTMLReportInputSchema.parse(args);
        const result = await skill.generateHTMLReportTool(input);
        return result;
      }
      case 'get_output_schema': {
        const input = z.object({
          schema: z.enum(['finding', 'progress', 'summary', 'jsonReport', 'htmlReport', 'config']).optional(),
        }).parse(args);
        const result = await skill.getOutputSchemaTool(input);
        return result;
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('accessible-cli-output MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});