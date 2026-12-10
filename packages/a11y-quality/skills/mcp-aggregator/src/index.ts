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
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  SubscribeRequestSchema,
  UnsubscribeRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

// Import validation helpers
import {
  VALID_WCAG_LEVELS,
  VALID_PROFILES,
  VALID_ORG_TYPES,
  VALID_PROJECT_TYPES,
  VALID_SCOPES,
  validateWcagLevel,
  validateProfile,
  validateOrgType,
  validateProjectType,
  validateScope,
  validateBooleanString,
  type ValidWcagLevel,
  type ValidProfile,
  type ValidOrgType,
  type ValidProjectType,
  type ValidScope,
} from './validation.js';

// Re-export for testing
export {
  VALID_WCAG_LEVELS,
  VALID_PROFILES,
  VALID_ORG_TYPES,
  VALID_PROJECT_TYPES,
  VALID_SCOPES,
  validateWcagLevel,
  validateProfile,
  validateOrgType,
  validateProjectType,
  validateScope,
  validateBooleanString,
  type ValidWcagLevel,
  type ValidProfile,
  type ValidOrgType,
  type ValidProjectType,
  type ValidScope,
};

// Skill factory imports
import { createAccessibleCLIOutputSkill } from '@bit-a11y/accessible-cli-output';
import { createAccessibleStoryWriterSkill, type StoryInput, type ValidationEvidence } from '@bit-a11y/accessible-story-writer';
import { createAdvisingA11yObligationsSkill } from '@bit-a11y/advising-a11y-obligations';
import { createAuditingAccessibilitySkill } from '@bit-a11y/auditing-accessibility';
import { createCheckingScreenReaderSupportSkill } from '@bit-a11y/checking-screen-reader-support';
import { createExplainingA11yResultsSkill } from '@bit-a11y/explaining-a11y-results';
import { createFetchingWCAGSourceSkill } from '@bit-a11y/fetching-wcag-source';
import { createRecordingA11yResultsSkill } from '@bit-a11y/recording-a11y-results';
import { createValidatingA11yOutputSkill } from '@bit-a11y/validating-a11y-output';
import { createWritingA11yTestsSkill } from '@bit-a11y/writing-a11y-tests';
import {
  generateTestsUnifiedTool,
  analyzeComponentTool,
  generateTestCasesTool,
} from '@bit-a11y/writing-a11y-tests/tools';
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
      description: 'Analyze a user story and add accessibility acceptance criteria, WCAG mapping, and test tiers (automated, manual, manual AT)',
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
      handler: makeHandler((args: unknown) => skill.extend(args as StoryInput)),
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
      handler: makeHandler((args: unknown) => skill.review(args as StoryInput)),
    },
    {
      name: 'fix_story',
      description: 'Correct story with diff and justifications (WCAG + test tiers: automated, manual, manual AT)',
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
      handler: makeHandler((args: unknown) => skill.fix(args as StoryInput)),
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
        return skill.validate(storyInput as StoryInput, input.evidence as ValidationEvidence[], input.dod);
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
  const makeHandler = (fn: (args: unknown) => Promise<unknown>) => async (args: unknown) => wrapResult(await fn(args));

  return [
    {
      name: 'analyze_component',
      description: 'Analyze component code and return test-needs.json',
      inputSchema: {
        type: 'object',
        properties: {
          componentPath: { type: 'string' },
          sourceCode: { type: 'string' },
          profile: { type: 'string', enum: ['ech0059-v3', 'wcag22-aa'] },
          designSystemDoc: { type: 'string' },
        },
      },
      handler: makeHandler(analyzeComponentTool.bind(skill)),
    },
    {
      name: 'generate_test_cases',
      description: 'Generates deterministic test case definitions from prose requirements + code artifacts',
      inputSchema: {
        type: 'object',
        properties: {
          proseRequirements: { type: 'string', minLength: 10, description: 'Prose requirements text (user stories, acceptance criteria, specs)' },
          codeArtifacts: { type: 'array', minItems: 1, items: { type: 'object', properties: { tagName: { type: 'string' }, attributes: { type: 'object' }, className: { type: 'string' } }, required: ['tagName'] } },
          wcagProfile: { type: 'string', enum: ['wcag22-aa', 'ech0059-v3'], default: 'wcag22-aa' },
          projectContext: { type: 'string' },
          existingTests: { type: 'array' },
          options: {
            type: 'object',
            properties: {
              minConfidence: { type: 'string', enum: ['high', 'medium', 'low'] },
              includeBaseline: { type: 'boolean' },
              includeAPG: { type: 'boolean' },
              includeContextRules: { type: 'boolean' },
              includeProseTests: { type: 'boolean' },
              tiers: { type: 'array', items: { type: 'string' } },
              componentTypes: { type: 'array', items: { type: 'string' } },
              maxTests: { type: 'number' },
              includeESLintRules: { type: 'boolean' },
              lintFramework: { type: 'string', enum: ['angular', 'react', 'vue', 'none'] },
            },
          },
        },
        required: ['proseRequirements', 'codeArtifacts'],
      },
      handler: makeHandler(generateTestCasesTool.bind(skill)),
    },
    {
      name: 'generate_tests',
      description: 'Generates executable Playwright accessibility tests with full-page axe-core scan',
      inputSchema: {
        type: 'object',
        properties: {
          source: { type: 'string', enum: ['component', 'journey', 'journey-file'], description: 'Input source type' },
          component: { type: 'string', description: 'Component name (for component source)' },
          selectors: { type: 'array', items: { type: 'string' }, description: 'CSS selectors to test (for component source)' },
          journeyFile: { type: 'string', description: 'Path to journey.json (for journey-file source)' },
          name: { type: 'string', description: 'Journey name (for journey source)' },
          description: { type: 'string', description: 'Journey description (for journey source)' },
          steps: { type: 'array', items: { type: 'object' }, description: 'Journey steps (for journey source)' },
          wcagCriteria: { type: 'array', items: { type: 'string' } },
          wcagProfile: { type: 'string', enum: ['wcag22-aa', 'ech0059-v3'] },
          screenreader: { type: 'string', enum: ['vsr', 'nvda', 'voiceover', 'orca'] },
          url: { type: 'string' },
          outputDir: { type: 'string', description: 'Output directory (default: tests/a11y)' },
          includeGuidepup: { type: 'boolean' },
          includeVSR: { type: 'boolean' },
          testTimeout: { type: 'number' },
        },
        required: ['source'],
      },
      handler: makeHandler(generateTestsUnifiedTool.bind(skill)),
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

// ============================================
// Prompt Registry
// ============================================

type PromptDef = {
  name: string;
  description: string;
  arguments?: Array<{ name: string; description: string; required?: boolean }>;
  // Optional annotations for the prompt (audience, priority)
  annotations?: {
    audience?: string[];
    priority?: 'low' | 'medium' | 'high' | 'critical';
  };
  template: (args: Record<string, string>) => Array<{
    role: 'user' | 'assistant';
    content: string;
    // Message annotations
    annotations?: {
      audience?: string[];
      priority?: 'low' | 'medium' | 'high' | 'critical';
    };
  }>;
};

const promptFactories: Array<{
  namespace: string;
  prompts: () => PromptDef[];
}> = [
  {
    namespace: 'validate',
    prompts: () => [
      {
        name: 'check_component',
        description: 'Check a component for WCAG 2.2 AA accessibility violations',
        annotations: {
          audience: ['developer', 'qa-engineer'],
          priority: 'high',
        },
        arguments: [
          { name: 'componentPath', description: 'Path to the component file', required: true },
          { name: 'profile', description: 'WCAG profile (wcag22-aa or ech0059-v3)', required: false },
        ],
        template: ({ componentPath = '', profile = 'wcag22-aa' }) => {
          const validatedProfile = validateProfile(profile);
          return [
            { 
              role: 'user' as const, 
              content: `Analyze the component at \`${componentPath}\` for accessibility per ${validatedProfile}. Use tool \`a11y:testgen:analyze_component\` and generate test cases with \`a11y:testgen:generate_test_cases\`.`,
              annotations: {
                audience: ['developer', 'qa-engineer'],
                priority: 'high',
              },
            },
          ];
        },
      },
      {
        name: 'validate_cli_output',
        description: 'Validate CLI output for screen reader accessibility',
        annotations: {
          audience: ['developer', 'devops'],
          priority: 'medium',
        },
        arguments: [
          { name: 'command', description: 'The CLI command (e.g. "npm run build")', required: true },
          { name: 'args', description: 'Arguments as JSON array', required: false },
        ],
        template: ({ command, args = '[]' }) => [
          { 
            role: 'user' as const, 
            content: `Run command \`${command}\` with args ${args} and check output for screen reader accessibility (linear text structure, no spinners/tables/emoji, Title-Case labels). Use tool \`a11y:cli:validate_cli_output\`.`,
            annotations: {
              audience: ['developer', 'devops'],
              priority: 'medium',
            },
          },
        ],
      },
    ],
  },
  {
    namespace: 'story',
    prompts: () => [
      {
        name: 'extend_with_a11y',
        description: 'Extend user story with accessibility ACs, WCAG mapping, and test tiers (automated, manual, manual AT)',
        annotations: {
          audience: ['product-owner', 'developer', 'qa-engineer'],
          priority: 'high',
        },
        arguments: [
          { name: 'story', description: 'Raw user story text', required: true },
          { name: 'projectContext', description: 'Project context (e.g. BIT/FOITT, Oblique)', required: false },
          { name: 'wcagLevel', description: 'WCAG level (wcag22-aa or ech0059-v3)', required: false },
        ],
        template: ({ story = '', projectContext = 'BIT/FOITT', wcagLevel = 'wcag22-aa' }) => {
          const validatedWcagLevel = validateWcagLevel(wcagLevel);
          return [
            { 
              role: 'user' as const, 
              content: `Extend this user story with accessibility acceptance criteria, WCAG ${validatedWcagLevel} mapping, and test tiers (automated, manual, manual AT):\n\n${story}\n\nProject: ${projectContext}\n\nUse tool \`a11y:story:extend_story\`.`,
              annotations: {
                audience: ['product-owner', 'developer', 'qa-engineer'],
                priority: 'high',
              },
            },
          ];
        },
      },
      {
        name: 'review_story',
        description: 'Gap analysis: missing ACs, missing WCAG criteria, weak testability',
        annotations: {
          audience: ['product-owner', 'qa-engineer'],
          priority: 'medium',
        },
        arguments: [
          { name: 'story', description: 'User story text', required: true },
          { name: 'projectContext', description: 'Project context', required: false },
        ],
        template: ({ story, projectContext = 'BIT/FOITT' }) => [
          { 
            role: 'user' as const, 
            content: `Check this user story for gaps in accessibility ACs, WCAG 2.2 AA coverage, and testability:\n\n${story}\n\nProject: ${projectContext}\n\nUse tool \`a11y:story:review_story\`.`,
            annotations: {
              audience: ['product-owner', 'qa-engineer'],
              priority: 'medium',
            },
          },
        ],
      },
    ],
  },
  {
    namespace: 'audit',
    prompts: () => [
      {
        name: 'run_full',
        description: 'Run full accessibility audit for URLs (8 phases)',
        annotations: {
          audience: ['qa-engineer', 'accessibility-expert', 'project-manager'],
          priority: 'critical',
        },
        arguments: [
          { name: 'urls', description: 'Comma-separated list of URLs', required: true },
          { name: 'wcagLevel', description: 'WCAG level (wcag22-aa or ech0059-v3)', required: false },
          { name: 'includeManual', description: 'Include manual tests (true/false)', required: false },
        ],
        template: ({ urls = '', wcagLevel = 'wcag22-aa', includeManual = 'false' }) => {
          const validatedWcagLevel = validateWcagLevel(wcagLevel);
          const validatedIncludeManual = validateBooleanString(includeManual);
          return [
            { 
              role: 'user' as const, 
              content: `Run a full accessibility audit (8 phases) for these URLs:\n${urls}\n\nWCAG Level: ${validatedWcagLevel}\nManual tests: ${validatedIncludeManual}\n\nUse tool \`a11y:audit:run_audit\`.`,
              annotations: {
                audience: ['qa-engineer', 'accessibility-expert', 'project-manager'],
                priority: 'critical',
              },
            },
          ];
        },
      },
    ],
  },
  {
    namespace: 'obligations',
    prompts: () => [
      {
        name: 'check_project',
        description: 'Check legal accessibility obligations for a project',
        annotations: {
          audience: ['legal', 'project-manager', 'compliance-officer'],
          priority: 'high',
        },
        arguments: [
          { name: 'orgType', description: 'Organization type (bund, kanton, gemeinde, oeffentliches-unternehmen, privat)', required: true },
          { name: 'orgName', description: 'Organization name', required: true },
          { name: 'projectType', description: 'Project type (new, existing, redesign)', required: true },
          { name: 'scope', description: 'Scope (website, webapp, mobile, document, kiosk, mixed)', required: true },
          { name: 'canton', description: 'Canton (if kanton/gemeinde)', required: false },
        ],
        template: ({ orgType = '', orgName = '', projectType = '', scope = '', canton = '' }) => {
          const validatedOrgType = validateOrgType(orgType);
          const validatedProjectType = validateProjectType(projectType);
          const validatedScope = validateScope(scope);
          return [
            { 
              role: 'user' as const, 
              content: `Check legal accessibility obligations for:\n- Organization: ${orgName} (${validatedOrgType}${canton ? `, Canton: ${canton}` : ''})\n- Project: ${validatedProjectType}, Scope: ${validatedScope}\n\nUse tool \`a11y:obligations:check_obligations\`.`,
              annotations: {
                audience: ['legal', 'project-manager', 'compliance-officer'],
                priority: 'high',
              },
            },
          ];
        },
      },
    ],
  },
  {
    namespace: 'sr-scripts',
    prompts: () => [
      {
        name: 'generate_for_journey',
        description: 'Generate manual screen reader test script for a user journey',
        annotations: {
          audience: ['qa-engineer', 'accessibility-tester'],
          priority: 'medium',
        },
        arguments: [
          { name: 'journeyRef', description: 'Reference to journey (path or ID)', required: true },
          { name: 'combinations', description: 'SR/Browser/OS combinations as JSON', required: false },
        ],
        template: ({ journeyRef, combinations = '[]' }) => [
          { 
            role: 'user' as const, 
            content: `Generate a manual screen reader test script for journey \`${journeyRef}\`.\nCombinations: ${combinations}\n\nUse tool \`a11y:sr-scripts:generate_script\` with source="journey".`,
            annotations: {
              audience: ['qa-engineer', 'accessibility-tester'],
              priority: 'medium',
            },
          },
        ],
      },
    ],
  },
  {
    namespace: 'explain',
    prompts: () => [
      {
        name: 'assertion_for_dev',
        description: 'Explain an EARL assertion for developers (fact-checked)',
        annotations: {
          audience: ['developer', 'qa-engineer'],
          priority: 'high',
        },
        arguments: [
          { name: 'assertionId', description: 'Assertion ID from EARL report', required: true },
          { name: 'earlReportPath', description: 'Path to EARL report', required: true },
        ],
        template: ({ assertionId, earlReportPath }) => [
          { 
            role: 'user' as const, 
            content: `Explain assertion \`${assertionId}\` from EARL report \`${earlReportPath}\` for developers - fact-checked, with code example and fix hint.\n\nUse tool \`a11y:explain:explain_assertion\` with audience="developer".`,
            annotations: {
              audience: ['developer', 'qa-engineer'],
              priority: 'high',
            },
          },
        ],
      },
    ],
  },
];

// Flatten all prompts with namespaced names
const allPrompts = promptFactories.flatMap(({ namespace, prompts }) =>
  prompts().map(p => ({ ...p, name: `a11y:${namespace}:${p.name}` }))
);

// ============================================
// Resource Registry
// ============================================

type ResourceDef = {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
  loader?: (uri: string) => Promise<string | object>;
  content?: string | object;
};

const resourceFactories: Array<{
  namespace: string;
  resources: () => ResourceDef[];
}> = [
  {
    namespace: 'wcag',
    resources: () => [
      {
        uri: 'a11y:wcag://criteria',
        name: 'WCAG 2.2 AA Kriterien-Katalog',
        description: 'Alle 55 WCAG 2.2 AA Kriterien mit Level, Beschreibung, axe-Tags',
        mimeType: 'application/json',
        loader: async () => {
          const { WCAG_CRITERIA } = await import('@bit-a11y/a11y-quality-shared');
          return WCAG_CRITERIA.filter((c) => c.level === 'AA' && !c.removedIn);
        },
      },
      {
        uri: 'a11y:wcag://axe-mapping',
        name: 'WCAG → axe-core Tag Mapping',
        description: 'Mapping of WCAG criteria to axe-core tags for automated testing',
        mimeType: 'application/json',
        loader: async () => {
          const { WCAG_TO_AXE_TAGS } = await import('@bit-a11y/a11y-quality-shared');
          return WCAG_TO_AXE_TAGS;
        },
      },
      {
        uri: 'a11y:wcag://criteria-all',
        name: 'All WCAG Criteria (incl. AAA, removed)',
        description: 'Complete list of all 57 WCAG criteria (55 active + 2 removed)',
        mimeType: 'application/json',
        loader: async () => {
          const { WCAG_CRITERIA } = await import('@bit-a11y/a11y-quality-shared');
          return WCAG_CRITERIA;
        },
      },
    ],
  },
  {
    namespace: 'legal',
    resources: () => [
      {
        uri: 'a11y:legal://ch-bund',
        name: 'Swiss Federal Law – Accessibility',
        description: 'BehiG, W013, eCH-0059, DigiV, EMBAG, EN 301 549 with articles & citations',
        mimeType: 'application/json',
        loader: async () => {
          // From references/legal-ch-bund.md or shared config
          return {
            behig: { sr: '151.3', articles: [8, 9, 10], title: 'Disability Equality Act (BehiG)' },
            w013: { version: '1.0', date: '2026-01-01', title: 'W013 – Accessible Websites' },
            ech0059: { version: '3.0', title: 'eCH-0059 V3 – Accessibility of Web Offerings' },
            digiv: { sr: '172.019.1', title: 'Digitalization Ordinance (DigiV)' },
            embag: { title: 'Federal Act on the Use of Electronic Means for the Fulfillment of Tasks (EMBAG)' },
            en301549: { 
              version: '3.2.1', 
              date: '2021', 
              title: 'EN 301 549 V3.2.1 – Accessibility requirements for ICT products and services',
              description: 'European harmonized standard (ETSI/CEN/CENELEC) referenced by Swiss law (BehiV, EMBAG) for WCAG 2.1 AA compliance',
              scope: ['web', 'non-web-documents', 'software', 'mobile-apps', 'hardware', 'support-services'],
              wcagReference: 'WCAG 2.1 Level AA (normative)',
              legalStatus: 'Harmonized standard under EU Web Accessibility Directive (2016/2102) and European Accessibility Act (2019/882)'
            },
          };
        },
      },
      {
        uri: 'a11y:legal://eu',
        name: 'EU Accessibility Standards & Directives',
        description: 'EN 301 549, Web Accessibility Directive, European Accessibility Act',
        mimeType: 'application/json',
        loader: async () => {
          return {
            en301549: { 
              version: '3.2.1', 
              date: '2021', 
              title: 'EN 301 549 V3.2.1 – Accessibility requirements for ICT products and services',
              description: 'European harmonized standard (ETSI/CEN/CENELEC) for ICT accessibility',
              scope: ['web', 'non-web-documents', 'software', 'mobile-apps', 'hardware', 'support-services'],
              wcagReference: 'WCAG 2.1 Level AA (normative for web)',
              legalStatus: 'Harmonized standard under EU Web Accessibility Directive (2016/2102) and European Accessibility Act (2019/882)'
            },
            webAccessibilityDirective: { 
              directive: '2016/2102', 
              title: 'Directive (EU) 2016/2102 on the accessibility of the websites and mobile applications of public sector bodies',
              scope: 'Public sector websites and mobile apps',
              complianceStandard: 'EN 301 549 (WCAG 2.1 AA)',
              deadline: '2018-09-23 (new sites), 2020-09-23 (existing sites), 2021-06-23 (mobile apps)'
            },
            europeanAccessibilityAct: { 
              directive: '2019/882', 
              title: 'Directive (EU) 2019/882 on the accessibility requirements for products and services (European Accessibility Act)',
              scope: ['e-commerce', 'banking', 'e-books', 'e-ticketing', 'audiovisual media', 'telephony', 'transport', 'banking-atms'],
              complianceStandard: 'EN 301 549',
              deadline: '2025-06-28'
            },
          };
        },
      },
    ],
  },
  {
    namespace: 'cli',
    resources: () => [
      {
        uri: 'a11y:cli://validation-rules',
        name: 'Validation Rules for CLI Output',
        description: 'All 12 validation rules (ALL CAPS, brackets, emoji, spinners, tables, etc.)',
        mimeType: 'application/json',
        loader: async () => {
          const skill = await import('@bit-a11y/validating-a11y-output');
          const validator = skill.createValidatingA11yOutputSkill();
          const rules = await validator.getRulesTool();
          return rules;
        },
      },
      {
        uri: 'a11y:cli://output-schemas',
        name: 'Output Schemas for CLI Reporting',
        description: 'JSON schemas for finding, progress, summary, jsonReport, htmlReport, config',
        mimeType: 'application/json',
        loader: async () => {
          const skill = await import('@bit-a11y/accessible-cli-output');
          const cli = skill.createAccessibleCLIOutputSkill();
          // Load all schemas
          const allSchemas = await Promise.all([
            cli.getOutputSchemaTool({ schema: 'finding' }),
            cli.getOutputSchemaTool({ schema: 'progress' }),
            cli.getOutputSchemaTool({ schema: 'summary' }),
            cli.getOutputSchemaTool({ schema: 'jsonReport' }),
            cli.getOutputSchemaTool({ schema: 'htmlReport' }),
            cli.getOutputSchemaTool({ schema: 'config' }),
          ]);
          return {
            finding: allSchemas[0],
            progress: allSchemas[1],
            summary: allSchemas[2],
            jsonReport: allSchemas[3],
            htmlReport: allSchemas[4],
            config: allSchemas[5],
          };
        },
      },
    ],
  },
  {
    namespace: 'earl',
    resources: () => [
      {
        uri: 'a11y:earl://report/{reportId}',
        name: 'EARL 1.0 JSON-LD Report',
        description: 'Generierter EARL Report (ersetze {reportId} mit echter ID)',
        mimeType: 'application/ld+json',
        loader: async (uri) => {
          const reportId = uri.split('/').pop()?.replace('.earl.json', '') || '';
          const fs = await import('fs/promises');
          const path = `./reports/${reportId}.earl.json`;
          try {
            const content = await fs.readFile(path, 'utf-8');
            return JSON.parse(content);
          } catch {
            return { error: `Report not found: ${reportId}` };
          }
        },
      },
    ],
  },
];

// Flatten all resources with namespaced URIs
const allResources = resourceFactories.flatMap(({ resources }) =>
  resources().map(r => ({ ...r, uri: r.uri }))
);

// Build tool list with namespaced names
const allTools = skillFactories.flatMap(({ namespace, toolDefinitions }) =>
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
      prompts: {},
      resources: {},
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

// ============================================
// Prompt Handlers
// ============================================

server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return { prompts: allPrompts.map(p => ({
    name: p.name,
    description: p.description,
    arguments: p.arguments,
    annotations: p.annotations,
  })) };
});

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // Parse namespaced prompt name: a11y:<skill>:<prompt>
  const parts = name.split(':');
  if (parts.length !== 3 || parts[0] !== NAMESPACE) {
    throw new Error(`Invalid prompt name format: ${name}. Expected: a11y:<skill>:<prompt>`);
  }

  const [, skillNamespace, promptName] = parts;

  const factory = promptFactories.find(f => f.namespace === skillNamespace);
  if (!factory) {
    throw new Error(`Unknown skill for prompt: ${skillNamespace}`);
  }

  const prompt = factory.prompts().find(p => p.name === promptName);
  if (!prompt) {
    throw new Error(`Unknown prompt: ${promptName} in skill: ${skillNamespace}`);
  }

  const promptArgs = (args as Record<string, string>) || {};
  const messages = prompt.template(promptArgs);
  
  return { 
    messages,
    description: prompt.description,
    annotations: prompt.annotations,
  };
});

// ============================================
// Resource Handlers
// ============================================

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: allResources.map(r => ({
      uri: r.uri,
      name: r.name,
      description: r.description,
      mimeType: r.mimeType,
    })),
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  const resource = allResources.find(r => r.uri === uri);
  if (!resource) {
    throw new Error(`Resource not found: ${uri}`);
  }

  let content: string | object;
  if (resource.loader) {
    content = await resource.loader(uri);
  } else if (resource.content !== undefined) {
    content = resource.content;
  } else {
    content = { error: 'No content or loader defined' };
  }

  return {
    contents: [{
      uri,
      mimeType: resource.mimeType,
      text: typeof content === 'string' ? content : JSON.stringify(content, null, 2),
    }],
  };
});

// ============================================
// Resource Subscription Handlers
// ============================================

// Track subscriptions: uri -> Set of session IDs
const resourceSubscriptions = new Map<string, Set<string>>();

function notifyResourceUpdated(uri: string): void {
  const sessions = resourceSubscriptions.get(uri);
  if (sessions?.size) {
    try {
      // Broadcast notification to all connected clients
      // The MCP SDK handles session routing internally
      server.notification({
        method: 'notifications/resources/updated',
        params: { uri },
      });
    } catch {
      // If notification fails, clear subscriptions for this URI
      resourceSubscriptions.delete(uri);
    }
  }
}

server.setRequestHandler(SubscribeRequestSchema, async (request) => {
  const { uri } = request.params;
  
  // Verify resource exists (support template URIs like a11y:earl://report/{reportId})
  const resource = allResources.find(r => r.uri === uri);
  if (!resource) {
    throw new Error(`Resource not found: ${uri}`);
  }
  
  // Track subscription using session ID from request context
  // Note: In stdio transport, sessionId may not be available, use a fallback
  const sessionId = (request as { sessionId?: string }).sessionId || 'default';
  
  if (!resourceSubscriptions.has(uri)) {
    resourceSubscriptions.set(uri, new Set());
  }
  resourceSubscriptions.get(uri)!.add(sessionId);
  
  console.error(`Resource subscribed: ${uri} (session: ${sessionId})`);
  return { subscribed: true };
});

server.setRequestHandler(UnsubscribeRequestSchema, async (request) => {
  const { uri } = request.params;
  const sessionId = (request as { sessionId?: string }).sessionId || 'default';
  
  const sessions = resourceSubscriptions.get(uri);
  if (sessions) {
    sessions.delete(sessionId);
    if (sessions.size === 0) {
      resourceSubscriptions.delete(uri);
    }
  }
  
  console.error(`Resource unsubscribed: ${uri} (session: ${sessionId})`);
  return { subscribed: false };
});

// Export for testing
export { notifyResourceUpdated, resourceSubscriptions };

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('a11y-quality MCP aggregator running on stdio');
  console.error(`Registered ${allTools.length} tools across ${skillFactories.length} skills`);
  console.error(`Registered ${allPrompts.length} prompts across ${promptFactories.length} namespaces`);
  console.error(`Registered ${allResources.length} resources across ${resourceFactories.length} namespaces`);
  console.error('Skills:', skillFactories.map(factory => `${factory.namespace} (${factory.toolDefinitions().length} tools)`).join(', '));
  console.error('Prompts:', promptFactories.map(factory => `${factory.namespace} (${factory.prompts().length} prompts)`).join(', '));
  console.error('Resources:', resourceFactories.map(factory => `${factory.namespace} (${factory.resources().length} resources)`).join(', '));
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});