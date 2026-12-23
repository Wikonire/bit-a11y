/**
 * Explaining A11y Results Skill
 * MCP Skill for generating fact-checked explanations from EARL accessibility test results
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { EARLAssertion } from '@bit-a11y/recording-a11y-results';
import { resolveSafePath } from '@bit-a11y/a11y-quality-shared';

import type {
  ExplainInput,
  ExplanationOutput,
  ExplanationEntry,
  ExplainAssertionInput,
  Audience,
  Language,
  Template,
} from './types.js';
import { DEFAULT_TEMPLATES } from './types.js';
import { validateExplainInput, validateExplainAssertionInput, getAudienceDisplayName, getLanguageDisplayName } from './config.js';
import { generateExplanations, explainAssertion } from './core/index.js';

// Re-export types for consumers
export type {
  ExplainInput,
  ExplanationOutput,
  ExplanationEntry,
  ExplainAssertionInput,
  Audience,
  Language,
  ExplanationType,
  Severity,
  Template,
  FactCheckResult,
} from './types.js';

export class ExplainingA11yResultsSkill {
  public readonly name = 'explaining-a11y-results';
  public readonly version = '0.1.0';
  public readonly description = 'Generates fact-checked explanations from EARL accessibility test results';

  /**
   * Generate explanations from EARL reports
   */
  async explainReport(input: ExplainInput): Promise<ExplanationOutput> {
    const safePaths = await Promise.all(input.earlReportPaths.map(path => resolveSafePath(path)));
    return generateExplanations({ ...input, earlReportPaths: safePaths });
  }

  /**
   * Explain a single assertion
   */
  async explainAssertion(input: ExplainAssertionInput): Promise<ExplanationEntry | null> {
    const safePath = await resolveSafePath(input.earlReportPath);
    return explainAssertion(input.assertionId, safePath, input.audience, input.language);
  }

  /**
   * Get available templates
   */
  getTemplates(filters?: { audience?: Audience; language?: Language; type?: string }): Template[] {
    let templates = DEFAULT_TEMPLATES;

    if (filters?.audience) {
      templates = templates.filter(template => template.audience === filters.audience);
    }
    if (filters?.language) {
      templates = templates.filter(template => template.language === filters.language);
    }
    if (filters?.type) {
      templates = templates.filter(template => template.type === filters.type);
    }

    return templates;
  }

  /**
   * Fact-check an explanation against EARL reports
   */
  async factCheck(explanation: string, earlReportPaths: string[]): Promise<{
    totalMentioned: number;
    verified: number;
    unverified: number;
    unverifiedIds: string[];
    message: string;
  }> {
    const { loadEARLReport } = await import('@bit-a11y/recording-a11y-results');
    const allAssertions: EARLAssertion[] = [];

    for (const path of earlReportPaths) {
      const report = await loadEARLReport(await resolveSafePath(path));
      allAssertions.push(...report.assertions);
    }

    // Simple fact-check: verify assertion IDs mentioned in explanation exist
    const assertionIds = new Set(allAssertions.map(assertion => assertion.assertionId));
    // Match full UUID format: urn:uuid:xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    const mentionedIds = explanation.match(/urn:uuid:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g) ?? [];

    const verified = mentionedIds.filter(id => assertionIds.has(id));
    const unverified = mentionedIds.filter(id => !assertionIds.has(id));

    return {
      totalMentioned: mentionedIds.length,
      verified: verified.length,
      unverified: unverified.length,
      unverifiedIds: unverified,
      message: unverified.length > 0
        ? `WARNING: ${unverified.length} assertion ID(s) not found in EARL reports`
        : 'All referenced assertions verified',
    };
  }

  /**
   * MCP Tool: explain_report
   */
  async explainReportTool(args: unknown): Promise<CallToolResult> {
    const input = validateExplainInput(args);
    const result = await this.explainReport(input);

    // Format output for the audience
    const formatted = this.formatOutput(result);

    return {
      content: [{
        type: 'text',
        text: formatted,
      }],
    };
  }

  /**
   * MCP Tool: explain_assertion
   */
  async explainAssertionTool(args: unknown): Promise<CallToolResult> {
    const input = validateExplainAssertionInput(args);
    const result = await this.explainAssertion(input);

    if (!result) {
      return {
        content: [{
          type: 'text',
          text: `Assertion ${input.assertionId} not found in ${input.earlReportPath}`,
        }],
        isError: true,
      };
    }

    return {
      content: [{
        type: 'text',
        text: result.explanation,
      }],
    };
  }

  /**
   * MCP Tool: get_templates
   */
  async getTemplatesTool(args: unknown): Promise<CallToolResult> {
    await Promise.resolve();
    const filters = z.object({
      audience: z.enum(['developer', 'product-owner', 'executive', 'screenreader-user']).optional(),
      language: z.enum(['de', 'fr', 'it', 'en']).optional(),
      type: z.string().optional(),
    }).optional().parse(args);
    const templates = this.getTemplates(filters);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(templates.map(template => ({
          id: template.id,
          name: template.name,
          audience: template.audience,
          language: template.language,
          type: template.type,
          variables: template.variables,
        })), null, 2),
      }],
    };
  }

  /**
   * MCP Tool: fact_check
   */
  async factCheckTool(args: unknown): Promise<CallToolResult> {
    const { explanation, earlReportPaths } = z.object({
      explanation: z.string().min(1),
      earlReportPaths: z.array(z.string().min(1)).min(1),
    }).parse(args);

    const result = await this.factCheck(explanation, earlReportPaths);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  /**
   * Format output based on audience
   */
  private formatOutput(output: ExplanationOutput): string {
    const { audience, language, summary, explanations, factCheck } = output;

    const audienceName = getAudienceDisplayName(audience, language);
    const languageName = getLanguageDisplayName(language);

    let result = `# Accessibility Explanation Report\n\n`;
    result += `**Audience:** ${audienceName} (${languageName})\n`;
    result += `**Generated:** ${output.generatedAt}\n\n`;

    result += `## Summary\n\n`;
    result += `- Total Assertions: ${summary.totalAssertions}\n`;
    result += `- Passed: ${summary.passed}\n`;
    result += `- Failed: ${summary.failed}\n`;
    result += `- Cannot Tell: ${summary.cantTell}\n`;
    result += `- Inapplicable: ${summary.inapplicable}\n`;
    result += `- Suppressed: ${summary.suppressed}\n\n`;

    result += `## Fact-Check\n\n`;
    result += `- Checked: ${factCheck.checked}\n`;
    result += `- Verified: ${factCheck.verified}\n`;
    result += `- Flagged: ${factCheck.flagged}\n`;
    if (factCheck.hallucinated.length > 0) {
      result += `- Hallucinated: ${factCheck.hallucinated.length}\n`;
      for (const hallucinatedEntry of factCheck.hallucinated) {
        result += `  - ${hallucinatedEntry}\n`;
      }
    }
    result += `\n`;

    result += `## Explanations\n\n`;
    for (const exp of explanations) {
      result += `${exp.explanation}\n\n`;
    }

    return result;
  }
}

export function createExplainingA11yResultsSkill(): ExplainingA11yResultsSkill {
  return new ExplainingA11yResultsSkill();
}

export * from './types.js';
export * from './config.js';
export * from './core/index.js';