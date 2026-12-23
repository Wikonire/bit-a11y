/**
 * Configuration Generation Tools
 * MCP Tools: generate_skills_config, generate_config (deprecated), get_config_schema
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import { formatJsonOutput, formatTextOutput } from './types.js';
import { getMessage } from '@bit-a11y/a11y-quality-shared';
import { writeFileAsync, resolveSafePath } from '@bit-a11y/a11y-quality-shared';

// Zod schemas
const SkillsConfigSchema = z.object({
  projectRoot: z.string().optional(),
  outputDir: z.string().optional(),
  vsrSeparateFile: z.boolean().optional(),
  vsrInlineSteps: z.boolean().optional(),
  projectType: z.enum(['angular', 'react', 'vue', 'vanilla', 'svelte']).optional(),
  componentLibrary: z.string().optional(),
  axeTags: z.array(z.string()).optional(),
  wcagVersion: z.enum(['2.1', '2.2']).optional(),
  wcagLevel: z.enum(['A', 'AA', 'AAA']).optional(),
  failOnViolations: z.boolean().optional(),
  failOnNewViolations: z.boolean().optional(),
});

/**
 * MCP Tool: generate_skills_config
 * Generates .a11yrc.json configuration file for ALL a11y-quality skills
 */
export async function generateSkillsConfigTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { projectRoot = process.cwd() } = SkillsConfigSchema.parse(args);

  // Generate config with options
  const config = this.generateExampleConfig();
  const configPath = await resolveSafePath(`${projectRoot}/.a11yrc.json`, { root: projectRoot, mustExist: false });
  await writeFileAsync(configPath, config);

  return formatTextOutput(getMessage('testsGenerated', 'en', { path: configPath }));
}

/**
 * MCP Tool: generate_config (deprecated alias for generate_skills_config)
 */
export async function generateConfigTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  return generateSkillsConfigTool.call(this, args);
}

/**
 * MCP Tool: get_config_schema
 * Returns the JSON schema for skill configuration
 */
export async function getConfigSchemaTool(
  this: WritingA11yTestsSkill
): Promise<CallToolResult> {
  const { SkillConfigSchema } = await import('../index.js');
  return formatJsonOutput(SkillConfigSchema.shape);
}