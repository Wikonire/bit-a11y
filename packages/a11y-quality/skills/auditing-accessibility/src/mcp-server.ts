/**
 * @bit-a11y/auditing-accessibility — MCP Server Entry Point
 * Runs the skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createAuditingAccessibilitySkill } from './index.js';
import {
  RunAuditInputSchema,
  GetAuditStatusInputSchema,
  GetAuditResultsInputSchema,
  GetGapsInputSchema,
  GenerateReportInputSchema,
  ListAuditsInputSchema,
  CancelAuditInputSchema,
} from './index.js';

// Create skill instance
const skill = createAuditingAccessibilitySkill();

// Create MCP server
const server = new Server(
  {
    name: 'auditing-accessibility',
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
    name: 'run_audit',
    description: 'Execute full accessibility audit workflow (async, returns audit ID)',
    inputSchema: {
      type: 'object',
      properties: {
        config: {
          type: 'object',
          properties: {
            organization: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'], default: 'privat' },
                name: { type: 'string', minLength: 1 },
                canton: { type: 'string' },
                legalForm: { type: 'string' },
              },
              required: ['name'],
            },
            project: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['new', 'existing', 'redesign'], default: 'existing' },
                scope: { type: 'string', enum: ['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed'], default: 'website' },
                wcagTarget: { type: 'string', enum: ['2.2-aa'], default: '2.2-aa' },
                urls: { type: 'array', items: { type: 'string', format: 'uri' }, minItems: 1 },
                components: { type: 'array', items: { type: 'string' } },
                journeys: { type: 'array', items: { type: 'object' } },
              },
              required: ['urls'],
            },
            tiers: {
              type: 'object',
              properties: {
                automated: { type: 'boolean', default: true },
                screenReader: { type: 'boolean', default: true },
                manual: { type: 'boolean', default: true },
              },
            },
            schedule: {
              type: 'object',
              properties: {
                automatedFrequency: { type: 'string', enum: ['commit', 'daily', 'weekly'], default: 'commit' },
                screenReaderFrequency: { type: 'string', enum: ['nightly', 'weekly'], default: 'nightly' },
                manualFrequency: { type: 'string', enum: ['pre-release', 'quarterly'], default: 'pre-release' },
              },
            },
            output: {
              type: 'object',
              properties: {
                formats: { type: 'array', items: { type: 'string', enum: ['html', 'pdf', 'json', 'earl', 'sarif'] }, default: ['html', 'json', 'earl'] },
                executiveSummary: { type: 'boolean', default: true },
                technicalReport: { type: 'boolean', default: true },
                accessibilityStatement: { type: 'boolean', default: true },
                remediationRoadmap: { type: 'boolean', default: true },
              },
            },
          },
          required: ['organization', 'project'],
        },
        existingEarlReports: { type: 'array', items: { type: 'string' } },
        allowedOrigins: { type: 'array', items: { type: 'string', format: 'uri' }, description: 'Explicit origins allowed for local/private URLs, e.g. http://localhost:4200' },
        suppressions: { type: 'array', items: { type: 'object' } },
        execute: { type: 'boolean', description: 'If true, actually run Playwright + axe-core tests inline (default: false)' },
        executionOptions: {
          type: 'object',
          properties: {
            timeout: { type: 'number', description: 'Test timeout in ms', default: 60000 },
            headless: { type: 'boolean', description: 'Run headless', default: true },
            workers: { type: 'number', description: 'Parallel workers', default: 1 },
            retries: { type: 'number', description: 'Retry failed tests', default: 0 },
          },
        },
      },
      required: ['config'],
    },
  },
  {
    name: 'get_audit_status',
    description: 'Returns current status of running audit',
    inputSchema: {
      type: 'object',
      properties: {
        auditId: { type: 'string', minLength: 1 },
      },
      required: ['auditId'],
    },
  },
  {
    name: 'get_audit_results',
    description: 'Returns completed audit results',
    inputSchema: {
      type: 'object',
      properties: {
        auditId: { type: 'string', minLength: 1 },
        format: { type: 'string', enum: ['json', 'summary'] },
      },
      required: ['auditId'],
    },
  },
  {
    name: 'get_gaps',
    description: 'Returns identified gaps with optional severity filter',
    inputSchema: {
      type: 'object',
      properties: {
        auditId: { type: 'string', minLength: 1 },
        severity: { type: 'array', items: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] } },
      },
      required: ['auditId'],
    },
  },
  {
    name: 'generate_report',
    description: 'Generates specified report format',
    inputSchema: {
      type: 'object',
      properties: {
        auditId: { type: 'string', minLength: 1 },
        type: { type: 'string', enum: ['executive', 'technical', 'accessibility-statement', 'remediation', 'all'] },
        format: { type: 'string', enum: ['html', 'pdf', 'json', 'earl', 'sarif'] },
      },
      required: ['auditId', 'type'],
    },
  },
  {
    name: 'list_audits',
    description: 'Lists all audits with status',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['running', 'completed', 'failed', 'partial', 'cancelled'] },
        organization: { type: 'string' },
        limit: { type: 'number' },
        offset: { type: 'number' },
      },
    },
  },
  {
    name: 'cancel_audit',
    description: 'Cancels running audit',
    inputSchema: {
      type: 'object',
      properties: {
        auditId: { type: 'string', minLength: 1 },
      },
      required: ['auditId'],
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
      case 'run_audit': {
        const input = RunAuditInputSchema.parse(args);
        const result = await skill.runAuditTool(input);
        return result;
      }
      case 'get_audit_status': {
        const input = GetAuditStatusInputSchema.parse(args);
        const result = await skill.getAuditStatusTool(input);
        return result;
      }
      case 'get_audit_results': {
        const input = GetAuditResultsInputSchema.parse(args);
        const result = await skill.getAuditResultsTool(input);
        return result;
      }
      case 'get_gaps': {
        const input = GetGapsInputSchema.parse(args);
        const result = await skill.getGapsTool(input);
        return result;
      }
      case 'generate_report': {
        const input = GenerateReportInputSchema.parse(args);
        const result = await skill.generateReportTool(input);
        return result;
      }
      case 'list_audits': {
        const input = ListAuditsInputSchema.parse(args);
        const result = await skill.listAuditsTool(input);
        return result;
      }
      case 'cancel_audit': {
        const input = CancelAuditInputSchema.parse(args);
        const result = await skill.cancelAuditTool(input);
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
  console.error('auditing-accessibility MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});