/**
 * CI/CD Configuration Generation Tools
 * MCP Tools: generate_ci_config, generate_accessibility_statement
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { WritingA11yTestsSkill } from '../index.js';
import { formatTextOutput } from './types.js';
import { writeFileAsync, resolveSafePath } from '@bit-a11y/a11y-quality-shared';
import { getMessage } from '@bit-a11y/a11y-quality-shared';

// Zod schemas
const CiConfigSchema = z.object({
  projectRoot: z.string().optional(),
  ciSystem: z.enum(['github-actions', 'gitlab-ci', 'jenkins', 'all']).optional(),
  outputDir: z.string().optional(),
  projectName: z.string().optional(),
  tiers: z.object({
    automated: z.object({
      enabled: z.boolean().optional(),
      trigger: z.enum(['push', 'pr', 'schedule']).optional(),
      tools: z.array(z.string()).optional(),
      failOnViolations: z.boolean().optional(),
      failOnNewViolations: z.boolean().optional(),
    }).optional(),
    screenReader: z.object({
      enabled: z.boolean().optional(),
      trigger: z.enum(['schedule', 'manual', 'pr']).optional(),
      schedule: z.string().optional(),
      timezone: z.string().optional(),
      matrix: z.array(z.object({
        screenreader: z.enum(['nvda', 'voiceover', 'orca']),
        os: z.string(),
        browser: z.string(),
      })).optional(),
      failOnViolations: z.boolean().optional(),
      failOnNewViolations: z.boolean().optional(),
    }).optional(),
    manual: z.object({
      enabled: z.boolean().optional(),
      trigger: z.enum(['manual', 'schedule', 'release']).optional(),
      schedule: z.string().optional(),
      testers: z.array(z.object({
        role: z.enum(['developer', 'expert']),
        count: z.number(),
      })).optional(),
      compensation: z.object({
        expertHourlyRate: z.number(),
        currency: z.string(),
        equalPayForDevelopers: z.boolean(),
      }).optional(),
      devicePolicy: z.enum(['own', 'provided']).optional(),
      flexibleScheduling: z.boolean().optional(),
    }).optional(),
  }).optional(),
  artifacts: z.object({
    retentionDays: z.number().optional(),
    includeEarl: z.boolean().optional(),
    includeHtmlReports: z.boolean().optional(),
    includeScreenshots: z.boolean().optional(),
    includeTraces: z.boolean().optional(),
  }).optional(),
  notifications: z.object({
    enabled: z.boolean().optional(),
    channels: z.array(z.enum(['email', 'slack', 'teams', 'mattermost', 'webhook'])).optional(),
    onFailureOnly: z.boolean().optional(),
    recipients: z.array(z.string()).optional(),
  }).optional(),
});

const AccessibilityStatementSchema = z.object({
  projectRoot: z.string().optional(),
  organizationName: z.string().optional(),
  projectName: z.string().optional(),
  contactEmail: z.string().optional(),
  contactUrl: z.string().optional(),
  wcagVersion: z.enum(['2.1', '2.2']).optional(),
  wcagLevel: z.enum(['A', 'AA', 'AAA']).optional(),
  status: z.enum(['full', 'partial', 'non-conformant']).optional(),
  lastAuditDate: z.string().optional(),
  auditor: z.string().optional(),
  knownIssues: z.array(z.string()).optional(),
  remediationTimeline: z.string().optional(),
  testingMethodology: z.string().optional(),
  technologies: z.array(z.string()).optional(),
  supportedEnvironments: z.array(z.string()).optional(),
});

/**
 * MCP Tool: generate_ci_config
 * Generates CI/CD pipeline configuration for three-tier accessibility testing
 */
export async function generateCiConfigTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { projectRoot = process.cwd(), ...options } = CiConfigSchema.parse(args);

  // Generate CI config files content
  const files = this.generateCiConfigFiles(options);
  const outputDir = options.outputDir || '.ci';
  const fullOutputDir = `${projectRoot}/${outputDir}`;

  // Write all generated files
  for (const [fileName, content] of Object.entries(files)) {
    const filePath = `${fullOutputDir}/${fileName}`;
    await writeFileAsync(await resolveSafePath(filePath, { root: projectRoot, mustExist: false }), content);
  }

  return formatTextOutput(
    `Generated CI/CD pipeline configuration in ${fullOutputDir}:\n${Object.keys(files).map(fileName => `  - ${fileName}`).join('\n')}`
  );
}

/**
 * MCP Tool: generate_accessibility_statement
 * Generates ACCESSIBILITY.md for GitHub accessibility statements
 */
export async function generateAccessibilityStatementTool(
  this: WritingA11yTestsSkill,
  args: unknown
): Promise<CallToolResult> {
  const { projectRoot = process.cwd(), ...options } = AccessibilityStatementSchema.parse(args);

  const content = this.generateAccessibilityStatement(options);
  const filePath = `${projectRoot}/ACCESSIBILITY.md`;
  await writeFileAsync(await resolveSafePath(filePath, { root: projectRoot, mustExist: false }), content);

  return formatTextOutput(getMessage('testsGenerated', 'en', { path: filePath }));
}