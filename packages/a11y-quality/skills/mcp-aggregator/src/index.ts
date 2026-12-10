/**
 * @bit-a11y/a11y-quality — MCP Aggregator
 * Single MCP server that mounts all a11y-quality skills' tools.
 * 
 * Usage: node dist/mcp-aggregator.js
 * 
 * Tools are namespaced by skill: a11y:<skill>:<tool>
 * e.g., a11y:validate:validate_content, a11y:cli:format_finding
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

// Skill factory imports
import { createAccessibleCLIOutputSkill } from '@bit-a11y/accessible-cli-output';
import { createAccessibleStoryWriterSkill } from '@bit-a11y/accessible-story-writer';
import { createAdvisingA11yObligationsSkill } from '@bit-a11y/advising-a11y-obligations';
import { createAuditingAccessibilitySkill } from '@bit-a11y/auditing-accessibility';
import { createCheckingScreenReaderSupportSkill } from '@bit-a11y/checking-screen-reader-support';
import { createExplainingA11yResultsSkill } from '@bit-a11y/explaining-a11y-results';
import { createFetchingWCAGSourceSkill } from '@bit-a11y/fetching-wcag-source';
import { createRecordingA11yResultsSkill } from '@bit-a11y/recording-a11y-results';
import { createValidatingA11yOutputSkill } from '@bit-a11y/validating-a11y-output';
import { createWritingA11yTestsSkill } from '@bit-a11y/writing-a11y-tests';
import { createWritingManualSRScriptsSkill } from '@bit-a11y/writing-manual-sr-scripts';
import { createGuidepupSkill } from '@bit-a11y/guidepup';
import { createACTLookupSkill } from '@bit-a11y/act-lookup';

// Tool namespace prefix
const NAMESPACE = 'a11y';

// Type for tool definition (loose to accommodate variations)
type ToolDef = {
  name: string;
  description: string;
  inputSchema: object;
  handler: (args: unknown) => Promise<{
    content: Array<{ type: string; text: string }>;
    isError?: boolean;
  }>;
};

// Helper to wrap skill tool results
function wrapResult(result: unknown): { content: Array<{ type: string; text: string }>; isError?: boolean } {
  if (result && typeof result === 'object' && 'content' in result) {
    return result as { content: Array<{ type: string; text: string }>; isError?: boolean };
  }
  return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
}

// Create skill tool adapters
function createValidateTools(): ToolDef[] {
  const skill = createValidatingA11yOutputSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'validate_content',
      description: 'Validate files against accessibility rules',
      inputSchema: {
        type: 'object',
        properties: {
          paths: { type: 'array', items: { type: 'string' }, minItems: 1 },
          rules: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'string', enum: ['error', 'warning', 'off'] } } } },
          fix: { type: 'boolean', default: false },
          format: { type: 'string', enum: ['console', 'json', 'sarif'], default: 'console' },
          ignorePatterns: { type: 'array', items: { type: 'string' } },
        },
        required: ['paths'],
      },
      handler: makeHandler(skill.validateOutputTool.bind(skill)),
    },
    {
      name: 'validate_output',
      description: 'Validate files against accessibility rules (legacy name)',
      inputSchema: {
        type: 'object',
        properties: {
          paths: { type: 'array', items: { type: 'string' }, minItems: 1 },
          rules: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'string', enum: ['error', 'warning', 'off'] } } } },
          fix: { type: 'boolean', default: false },
          format: { type: 'string', enum: ['console', 'json', 'sarif'], default: 'console' },
          ignorePatterns: { type: 'array', items: { type: 'string' } },
        },
        required: ['paths'],
      },
      handler: makeHandler(skill.validateOutputTool.bind(skill)),
    },
    {
      name: 'get_rules',
      description: 'Get all available validation rules',
      inputSchema: { type: 'object', properties: {} },
      handler: makeHandler(skill.getRulesTool.bind(skill)),
    },
    {
      name: 'fix_violations',
      description: 'Validate and attempt to fix accessibility violations',
      inputSchema: {
        type: 'object',
        properties: {
          paths: { type: 'array', items: { type: 'string' }, minItems: 1 },
          rules: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'string', enum: ['error', 'warning', 'off'] } } } },
          format: { type: 'string', enum: ['console', 'json', 'sarif'], default: 'console' },
          ignorePatterns: { type: 'array', items: { type: 'string' } },
        },
        required: ['paths'],
      },
      handler: makeHandler(async (args) => {
        const input = z.object({
          paths: z.array(z.string()).min(1),
          rules: z.array(z.object({ id: z.string(), severity: z.enum(['error', 'warning', 'off']) })).optional(),
          format: z.enum(['console', 'json', 'sarif']).default('console'),
          ignorePatterns: z.array(z.string()).optional(),
        }).parse(args);
        return skill.validate({ ...input, fix: true });
      }),
    },
    {
      name: 'validate_cli_help',
      description: 'Validate CLI help output for accessibility',
      inputSchema: {
        type: 'object',
        properties: {
          command: { type: 'string', minLength: 1 },
          args: { type: 'array', items: { type: 'string' } },
        },
        required: ['command'],
      },
      handler: makeHandler(async (args) => {
        const input = z.object({ command: z.string().min(1), args: z.array(z.string()).optional() }).parse(args);
        return { command: input.command, message: 'CLI help validation not yet implemented' };
      }),
    },
  ];
}

function createCLITools(): ToolDef[] {
  const skill = createAccessibleCLIOutputSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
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
              labels: { type: 'object', properties: { error: { type: 'string' }, warning: { type: 'string' }, ok: { type: 'string' }, info: { type: 'string' } } },
              progressTemplate: { type: 'string' },
              summaryTemplate: { type: 'string' },
              useColor: { type: 'boolean' },
            },
          },
        },
        required: ['text'],
      },
      handler: makeHandler(skill.validateCliOutputTool.bind(skill)),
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
              labels: { type: 'object', properties: { error: { type: 'string' }, warning: { type: 'string' }, ok: { type: 'string' }, info: { type: 'string' } } },
              progressTemplate: { type: 'string' },
              summaryTemplate: { type: 'string' },
              useColor: { type: 'boolean' },
            },
          },
        },
        required: ['text'],
      },
      handler: makeHandler(skill.validateCliOutputTool.bind(skill)),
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
      handler: makeHandler(skill.formatFindingTool.bind(skill)),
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
      handler: makeHandler(skill.formatProgressTool.bind(skill)),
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
      handler: makeHandler(skill.formatSummaryTool.bind(skill)),
    },
    {
      name: 'detect_tty',
      description: 'Detect TTY and color preferences for the current environment',
      inputSchema: { type: 'object', properties: {} },
      handler: makeHandler(skill.detectTTYTool.bind(skill)),
    },
    {
      name: 'get_env_color_prefs',
      description: 'Get environment color preferences (NO_COLOR, FORCE_COLOR, TERM)',
      inputSchema: { type: 'object', properties: {} },
      handler: makeHandler(skill.getEnvColorPrefsTool.bind(skill)),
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
      handler: makeHandler(skill.generateJSONReportTool.bind(skill)),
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
      handler: makeHandler(skill.generateHTMLReportTool.bind(skill)),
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
      handler: makeHandler(skill.getOutputSchemaTool.bind(skill)),
    },
  ];
}

function createStoryTools(): ToolDef[] {
  const skill = createAccessibleStoryWriterSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'extend_story',
      description: 'Analyze a user story and add accessibility acceptance criteria, WCAG mapping, and Three-Tier DoD',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string', description: 'Raw story markdown/text' },
          demandCoverage: {
            type: 'array',
            items: { type: 'string', enum: ['screen_reader_navigation', 'keyboard_navigation', 'zoom_reflow', 'high_contrast', 'reduced_motion', 'voice_control', 'switch_control', 'cognitive_load', 'captions_transcripts', 'color_independent'] },
            description: 'WCAG 2.2 AA Demand Coverage Areas (all mandatory by default)',
          },
          wcagLevel: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'], default: 'wcag22-aa' },
          projectContext: { type: 'string', description: 'e.g., BIT/FOITT, Oblique components' },
          existingACs: { type: 'array', items: { type: 'object' } },
        },
        required: ['story'],
      },
      handler: makeHandler((args: unknown) => skill.extend(args as any)),
    },
    {
      name: 'review_story',
      description: 'Gap analysis: missing ACs, missing WCAG criteria, weak testability',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string' },
          demandCoverage: { type: 'array', items: { type: 'string' } },
          wcagLevel: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
          projectContext: { type: 'string' },
          existingACs: { type: 'array' },
        },
        required: ['story'],
      },
      handler: makeHandler((args: unknown) => skill.review(args as any)),
    },
    {
      name: 'fix_story',
      description: 'Correct story with diff and justifications (WCAG + Three-Tier)',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string' },
          demandCoverage: { type: 'array', items: { type: 'string' } },
          wcagLevel: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
          projectContext: { type: 'string' },
          existingACs: { type: 'array' },
        },
        required: ['story'],
      },
      handler: makeHandler((args: unknown) => skill.fix(args as any)),
    },
    {
      name: 'validate_story',
      description: 'Validate story against DoD with evidence',
      inputSchema: {
        type: 'object',
        properties: {
          story: { type: 'string' },
          existingACs: { type: 'array' },
          evidence: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                acId: { type: 'string' },
                source: { type: 'string', enum: ['axe', 'guidepup', 'manual-dev', 'manual-expert', 'unknown'] },
                details: { type: 'string' },
                passed: { type: 'boolean' },
              },
              required: ['acId', 'source', 'details', 'passed'],
            },
          },
          dod: {
            type: 'object',
            properties: {
              automatedTestGeneration: { type: 'boolean' },
              regressionATTests: { type: 'boolean' },
              manualDevTests: { type: 'boolean' },
              manualATTests: { type: 'boolean' },
            },
            required: ['automatedTestGeneration', 'regressionATTests', 'manualDevTests', 'manualATTests'],
          },
        },
        required: ['story', 'evidence', 'dod'],
      },
      handler: makeHandler(async (args: unknown) => {
        const input = z.object({
          story: z.string().min(1),
          existingACs: z.array(z.object({})).optional(),
          demandCoverage: z.array(z.string()).optional(),
          wcagLevel: z.enum(['ech0059-v3', 'wcag22-aa']).optional(),
          projectContext: z.string().optional(),
          evidence: z.array(z.object({ acId: z.string(), source: z.enum(['axe', 'guidepup', 'manual-dev', 'manual-expert', 'unknown']), details: z.string(), passed: z.boolean() })),
          dod: z.object({ automatedTestGeneration: z.boolean(), regressionATTests: z.boolean(), manualDevTests: z.boolean(), manualATTests: z.boolean() }),
        }).parse(args);
        const storyInput = { story: input.story, demandCoverage: input.demandCoverage, wcagLevel: input.wcagLevel, projectContext: input.projectContext, existingACs: input.existingACs };
        return skill.validate(storyInput as any, input.evidence, input.dod);
      }),
    },
  ];
}

function createObligationsTools(): ToolDef[] {
  const skill = createAdvisingA11yObligationsSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'check_obligations',
      description: 'Check accessibility legal obligations for an organization and project',
      inputSchema: {
        type: 'object',
        properties: {
          organization: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'] },
              name: { type: 'string', minLength: 1 },
              canton: { type: 'string' },
              legalForm: { type: 'string' },
              mandate: { type: 'string' },
            },
            required: ['type', 'name'],
          },
          project: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['new', 'existing', 'redesign'] },
              scope: { type: 'string', enum: ['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed'] },
              wcagTarget: { type: 'string', enum: ['2.1-aa', '2.2-aa'] },
            },
          },
          language: { type: 'string', enum: ['de', 'fr', 'it'] },
        },
        required: ['organization'],
      },
      handler: makeHandler(skill.checkObligationsTool.bind(skill)),
    },
  ];
}

function createAuditTools(): ToolDef[] {
  const skill = createAuditingAccessibilitySkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'run_audit',
      description: 'Run full accessibility audit (8 phases)',
      inputSchema: {
        type: 'object',
        properties: {
          urls: { type: 'array', items: { type: 'string', format: 'uri' }, minItems: 1 },
          config: {
            type: 'object',
            properties: {
              wcagLevel: { type: 'string', enum: ['wcag22-aa', 'ech0059-v3'] },
              includeManualTests: { type: 'boolean' },
              includeRegressionTests: { type: 'boolean' },
            },
          },
        },
        required: ['urls'],
      },
      handler: makeHandler(skill.runAuditTool.bind(skill)),
    },
    {
      name: 'get_audit_status',
      description: 'Get status of running audit',
      inputSchema: {
        type: 'object',
        properties: { auditId: { type: 'string', minLength: 1 } },
        required: ['auditId'],
      },
      handler: makeHandler(skill.getAuditStatusTool.bind(skill)),
    },
    {
      name: 'cancel_audit',
      description: 'Cancel running audit',
      inputSchema: {
        type: 'object',
        properties: { auditId: { type: 'string', minLength: 1 } },
        required: ['auditId'],
      },
      handler: makeHandler(skill.cancelAuditTool.bind(skill)),
    },
  ];
}

function createSrSupportTools(): ToolDef[] {
  const skill = createCheckingScreenReaderSupportSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'generate_ci_config',
      description: 'Generate GitHub Actions workflow for screenreader regression testing (NVDA, VoiceOver, Orca)',
      inputSchema: { type: 'object', properties: {} },
      handler: makeHandler(skill.generateCiConfigTool.bind(skill)),
    },
  ];
}

function createExplainTools(): ToolDef[] {
  const skill = createExplainingA11yResultsSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'explain_assertion',
      description: 'Explain a single assertion from an EARL report',
      inputSchema: {
        type: 'object',
        properties: {
          assertionId: { type: 'string', minLength: 1 },
          earlReportPath: { type: 'string', minLength: 1 },
          audience: { type: 'string', enum: ['developer', 'product-owner', 'executive', 'screenreader-user'] },
          language: { type: 'string', enum: ['de', 'fr', 'it', 'en'] },
        },
        required: ['assertionId', 'earlReportPath'],
      },
      handler: makeHandler(skill.explainAssertionTool.bind(skill)),
    },
  ];
}

function createWcagTools(): ToolDef[] {
  const skill = createFetchingWCAGSourceSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'check_updates',
      description: 'Check for WCAG source updates from W3C',
      inputSchema: {
        type: 'object',
        properties: { version: { type: 'string', enum: ['2.0', '2.1', '2.2'] } },
      },
      handler: makeHandler(skill.checkUpdatesTool.bind(skill)),
    },
  ];
}

function createRecordTools(): ToolDef[] {
  const skill = createRecordingA11yResultsSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'add_suppression',
      description: 'Add suppression entry to an EARL report',
      inputSchema: {
        type: 'object',
        properties: {
          reportPath: { type: 'string', minLength: 1 },
          suppression: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              ruleId: { type: 'string' },
              tool: { type: 'string' },
              selector: { type: 'string' },
              justification: { type: 'string' },
              responsible: { type: 'string' },
              createdAt: { type: 'string' },
              expiresAt: { type: 'string' },
              status: { type: 'string', enum: ['active', 'expired', 'revoked'] },
            },
            required: ['id', 'ruleId', 'tool', 'selector', 'justification', 'responsible', 'createdAt'],
          },
        },
        required: ['reportPath', 'suppression'],
      },
      handler: makeHandler(skill.addSuppressionTool.bind(skill)),
    },
  ];
}

function createTestGenTools(): ToolDef[] {
  const skill = createWritingA11yTestsSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'analyze_component',
      description: 'Analyze component code and return test-needs.json (B1)',
      inputSchema: {
        type: 'object',
        properties: {
          componentPath: { type: 'string' },
          sourceCode: { type: 'string' },
          profile: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
          designSystemDoc: { type: 'string' },
        },
      },
      handler: makeHandler(skill.analyzeComponentTool.bind(skill)),
    },
  ];
}

function createSrScriptsTools(): ToolDef[] {
  const skill = createWritingManualSRScriptsSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'generate_script',
      description: 'Generate human-executable manual screenreader test script',
      inputSchema: {
        type: 'object',
        properties: {
          source: { type: 'string', enum: ['journey', 'component', 'diff'] },
          sourceRef: { type: 'string', minLength: 1 },
          targetCombinations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                screenreader: { type: 'string', enum: ['nvda', 'voiceover', 'jaws', 'talkback', 'orca'] },
                browser: { type: 'string', enum: ['chrome', 'firefox', 'safari', 'edge'] },
                os: { type: 'string', enum: ['windows', 'macos', 'ios', 'android', 'linux'] },
                priority: { type: 'string', enum: ['P1', 'P2', 'P3'] },
                label: { type: 'string' },
                announcementNotes: { type: 'string' },
              },
              required: ['screenreader', 'browser', 'os', 'priority', 'label'],
            },
          },
          wcagCriteria: { type: 'array', items: { type: 'string' } },
          outputFormat: {
            type: 'object',
            properties: {
              verbosity: { type: 'string', enum: ['compact', 'standard', 'verbose', 'screenreader-friendly'] },
              iconMode: { type: 'string', enum: ['emoji', 'text', 'none', 'sr-only'] },
              useHeadings: { type: 'boolean' },
              includeTimestamps: { type: 'boolean' },
              includeStepNumbers: { type: 'boolean' },
              explicitLabels: { type: 'boolean' },
              lineLength: { type: 'number' },
            },
          },
        },
        required: ['source', 'sourceRef'],
      },
      handler: makeHandler(skill.generateScriptTool.bind(skill)),
    },
  ];
}

function createGuidepupTools(): ToolDef[] {
  const skill = createGuidepupSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'guidepup_action',
      description: 'Perform a navigation or interaction action with Guidepup',
      inputSchema: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['next', 'previous', 'act', 'click', 'type', 'press', 'interact', 'stopInteracting'] },
          selector: { type: 'string' },
          text: { type: 'string' },
          key: { type: 'string' },
          screenReader: { type: 'string', enum: ['voiceover', 'nvda'] },
        },
        required: ['action'],
      },
      handler: makeHandler(skill.actionTool.bind(skill)),
    },
  ];
}

function createActTools(): ToolDef[] {
  const skill = createACTLookupSkill();
  const makeHandler = (method: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await method(args));

  return [
    {
      name: 'act_get_assistive_tech',
      description: 'Get assistive technologies described for a consideration',
      inputSchema: {
        type: 'object',
        properties: { alias: { type: 'string', minLength: 1 } },
        required: ['alias'],
      },
      handler: makeHandler(async (args: unknown) => {
        const input = z.object({ alias: z.string().min(1) }).parse(args);
        return skill.getAssistiveTech(input.alias);
      }),
    },
  ];
}

interface ACTAssistiveTech {
  name: string;
  description: string;
  platform: string;
}

// All skill definitions
const skillFactories: Array<{
  namespace: string;
  metadata: { name: string; version: string; description: string };
  toolDefinitions: () => ToolDef[];
}> = [
  { namespace: 'validate', metadata: { name: 'validating-a11y-output', version: '0.1.0', description: 'Validates accessibility of code, documentation, and CLI output' }, toolDefinitions: createValidateTools },
  { namespace: 'cli', metadata: { name: 'accessible-cli-output', version: '0.1.0', description: 'Formats and validates screenreader-accessible CLI output' }, toolDefinitions: createCLITools },
  { namespace: 'story', metadata: { name: 'accessible-story-writer', version: '0.1.0', description: 'Embed accessibility into user stories from the start (shift-left)' }, toolDefinitions: createStoryTools },
  { namespace: 'obligations', metadata: { name: 'advising-a11y-obligations', version: '0.1.0', description: 'Checks accessibility legal obligations using Swiss Federal Law (Fedlex)' }, toolDefinitions: createObligationsTools },
  { namespace: 'audit', metadata: { name: 'auditing-accessibility', version: '0.1.0', description: 'Orchestrates full accessibility audits using all a11y skills' }, toolDefinitions: createAuditTools },
  { namespace: 'sr-support', metadata: { name: 'checking-screen-reader-support', version: '0.1.0', description: 'Real screenreader regression testing (NVDA, VoiceOver, Orca)' }, toolDefinitions: createSrSupportTools },
  { namespace: 'explain', metadata: { name: 'explaining-a11y-results', version: '0.1.0', description: 'Generates fact-checked explanations from EARL accessibility test results' }, toolDefinitions: createExplainTools },
  { namespace: 'wcag', metadata: { name: 'fetching-wcag-source', version: '0.1.0', description: 'Fetches and verifies WCAG source documents from W3C GitHub' }, toolDefinitions: createWcagTools },
  { namespace: 'record', metadata: { name: 'recording-a11y-results', version: '0.1.0', description: 'Records and aggregates accessibility test results into EARL 1.0 JSON-LD' }, toolDefinitions: createRecordTools },
  { namespace: 'testgen', metadata: { name: 'writing-a11y-tests', version: '0.1.0', description: 'Generates accessibility tests from component code, user journeys' }, toolDefinitions: createTestGenTools },
  { namespace: 'sr-scripts', metadata: { name: 'writing-manual-sr-scripts', version: '0.1.0', description: 'Generates human-executable manual screenreader test scripts' }, toolDefinitions: createSrScriptsTools },
  { namespace: 'guidepup', metadata: { name: 'guidepup', version: '0.1.0', description: 'Guidepup screen reader automation (Playwright + Guidepup + virtual SR)' }, toolDefinitions: createGuidepupTools },
  { namespace: 'act', metadata: { name: 'act-lookup', version: '0.1.0', description: 'Microsoft Accessibility Considerations Toolkit (ACT) lookup' }, toolDefinitions: createActTools },
];

// Build tool list with namespaced names
const allTools = skillFactories.flatMap(({ namespace, metadata, toolDefinitions }) =>
  toolDefinitions().map(tool => ({
    ...tool,
    name: `${NAMESPACE}:${namespace}:${tool.name}`,
    skillNamespace: namespace,
    toolName: tool.name,
  }))
);

// Create MCP server
const server = new Server(
  {
    name: 'a11y-quality',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: allTools };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // Parse namespaced tool name: a11y:<skill>:<tool>
  const parts = name.split(':');
  if (parts.length !== 3 || parts[0] !== NAMESPACE) {
    throw new Error(`Invalid tool name format: ${name}. Expected: a11y:<skill>:<tool>`);
  }

  const [, skillNamespace, toolName] = parts;

  // Find skill and tool
  const skillDef = skillFactories.find(factory => factory.namespace === skillNamespace);
  if (!skillDef) {
    throw new Error(`Unknown skill: ${skillNamespace}`);
  }

  const tools = skillDef.toolDefinitions();
  const tool = tools.find(toolDef => toolDef.name === toolName);
  if (!tool) {
    throw new Error(`Unknown tool: ${toolName} in skill: ${skillNamespace}`);
  }

  try {
    const result = await tool.handler(args);
    return result;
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
  console.error('a11y-quality MCP aggregator running on stdio');
  console.error(`Registered ${allTools.length} tools across ${skillFactories.length} skills`);
  console.error('Skills:', skillFactories.map(factory => `${factory.namespace} (${factory.toolDefinitions().length} tools)`).join(', '));
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});