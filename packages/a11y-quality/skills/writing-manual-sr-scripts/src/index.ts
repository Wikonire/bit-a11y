/**
 * Writing Manual SR Scripts Skill
 * MCP Skill for generating human-executable manual screenreader test scripts
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import type {
  ManualSRScript,
  ManualSRScriptInput,
  SRCombination,
  OutputFormatConfig,
  Priority,
} from './types.js';
import {
  STANDARD_COMBINATIONS,
  STANDARD_P1_COMBINATIONS,
  STANDARD_P2_COMBINATIONS,
  STANDARD_P3_COMBINATIONS,
  DEFAULT_OUTPUT_FORMAT,
  ICON_FRIENDLY_FORMAT,
} from './types.js';
import { generateManualSRScript } from './core/generator.js';
import { getStandardCombinations } from './config.js';

const ManualSRScriptInputSchema = z.object({
  source: z.enum(['journey', 'component', 'diff']),
  sourceRef: z.string().min(1),
  targetCombinations: z.array(z.object({
    screenreader: z.enum(['nvda', 'voiceover', 'jaws', 'talkback', 'orca']),
    browser: z.enum(['chrome', 'firefox', 'safari', 'edge']),
    os: z.enum(['windows', 'macos', 'ios', 'android', 'linux']),
    priority: z.enum(['P1', 'P2', 'P3']),
    label: z.string(),
    announcementNotes: z.string().optional(),
  })).optional(),
  wcagCriteria: z.array(z.string()).optional(),
  outputFormat: z.object({
    verbosity: z.enum(['compact', 'standard', 'verbose', 'screenreader-friendly']).optional(),
    iconMode: z.enum(['emoji', 'text', 'none', 'sr-only']).optional(),
    useHeadings: z.boolean().optional(),
    includeTimestamps: z.boolean().optional(),
    includeStepNumbers: z.boolean().optional(),
    explicitLabels: z.boolean().optional(),
    lineLength: z.number().int().positive().optional(),
  }).optional(),
});

export class WritingManualSRScriptsSkill {
  public readonly name = 'writing-manual-sr-scripts';
  public readonly version = '0.1.0';
  public readonly description = 'Generates human-executable manual screenreader test scripts for paid expert testers';

  /**
   * Generate a manual SR test script
   */
  async generateScript(input: ManualSRScriptInput): Promise<ManualSRScript> {
    const result = await generateManualSRScript(input);
    return result.script;
  }

  /**
   * Get standard combination sets
   */
  getStandardCombinations(priorities?: Priority[]): SRCombination[] {
    return getStandardCombinations(priorities);
  }

  getP1Combinations(): SRCombination[] {
    return STANDARD_P1_COMBINATIONS;
  }

  getP2Combinations(): SRCombination[] {
    return STANDARD_P2_COMBINATIONS;
  }

  getP3Combinations(): SRCombination[] {
    return STANDARD_P3_COMBINATIONS;
  }

  getAllCombinations(): SRCombination[] {
    return STANDARD_COMBINATIONS;
  }

  /**
   * Get output format configurations
   */
  getDefaultFormat(): OutputFormatConfig {
    return DEFAULT_OUTPUT_FORMAT;
  }

  getIconFriendlyFormat(): OutputFormatConfig {
    return ICON_FRIENDLY_FORMAT;
  }

  /**
   * MCP Tool: generate_script
   * Generates a manual SR test script
   */
  async generateScriptTool(args: unknown): Promise<CallToolResult> {
    const input = ManualSRScriptInputSchema.parse(args);
    const result = await this.generateScript(input);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          scriptId: result.metadata.scriptId,
          combinations: result.combinations.length,
          totalSteps: result.combinations.reduce((sum, combination) => sum + combination.steps.length, 0),
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: list_combinations
   * Lists available SR/browser/OS combinations with priorities
   */
  async listCombinationsTool(args: unknown): Promise<CallToolResult> {
    const schema = z.object({
      priority: z.enum(['P1', 'P2', 'P3']).optional(),
    });
    const { priority } = schema.parse(args);

    const combos = priority
      ? this.getStandardCombinations([priority])
      : this.getAllCombinations();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(combos, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: get_output_formats
   * Returns available output format configurations
   */
  async getOutputFormatsTool(): Promise<CallToolResult> {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          default: this.getDefaultFormat(),
          iconFriendly: this.getIconFriendlyFormat(),
          options: {
            verbosity: ['compact', 'standard', 'verbose', 'screenreader-friendly'],
            iconMode: ['emoji', 'text', 'none', 'sr-only'],
            useHeadings: [true, false],
            includeTimestamps: [true, false],
            includeStepNumbers: [true, false],
            explicitLabels: [true, false],
          },
          usage: 'Default is screenreader-friendly (no icons, timestamps, explicit labels). Use iconFriendly for text icons like [Action]. Pass outputFormat in generate_script to customize.',
        }, null, 2),
      }],
    };
  }

  /**
   * MCP Tool: preview_script
   * Generates a preview of the script structure without writing files
   */
  async previewScriptTool(args: unknown): Promise<CallToolResult> {
    const input = ManualSRScriptInputSchema.parse(args);
    const result = await this.generateScript(input);

    // Return just the structure for preview
    const preview = {
      scriptId: result.metadata.scriptId,
      targetUrl: result.metadata.targetUrl,
      wcagCriteria: result.metadata.wcagCriteria,
      combinations: result.combinations.map(combination => ({
        label: combination.combination.label,
        priority: combination.combination.priority,
        steps: combination.steps.map(step => ({
          stepNumber: step.stepNumber,
          title: step.title,
          action: step.action,
          expectedAnnouncement: step.expectedAnnouncement,
          expectedRole: step.expectedRole,
          expectedState: step.expectedState,
        })),
      })),
    };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(preview, null, 2),
      }],
    };
  }

  /**
   * Get MCP tool definitions
   */
  getTools() {
    return [
      {
        name: 'generate_script',
        description: 'Generates a human-executable manual screenreader test script (Markdown, JSON, YAML)',
        inputSchema: ManualSRScriptInputSchema,
        handler: this.generateScriptTool.bind(this),
      },
      {
        name: 'list_combinations',
        description: 'Lists available screenreader/browser/OS combinations with priority ratings (WebAIM #11, GOV.UK)',
        inputSchema: z.object({
          priority: z.enum(['P1', 'P2', 'P3']).optional(),
        }),
        handler: this.listCombinationsTool.bind(this),
      },
      {
        name: 'get_output_formats',
        description: 'Returns available output format configurations including screenreader-friendly mode',
        inputSchema: z.object({}),
        handler: this.getOutputFormatsTool.bind(this),
      },
      {
        name: 'preview_script',
        description: 'Generates a preview of the script structure without writing files',
        inputSchema: ManualSRScriptInputSchema,
        handler: this.previewScriptTool.bind(this),
      },
    ];
  }
}

export function createWritingManualSRScriptsSkill(): WritingManualSRScriptsSkill {
  return new WritingManualSRScriptsSkill();
}

export * from './types.js';
export * from './config.js';
export * from './core/index.js';