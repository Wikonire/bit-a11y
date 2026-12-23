/**
 * @bit-a11y/advising-a11y-obligations
 * MCP Skill for checking accessibility legal obligations in Switzerland
 * Uses Fedlex (Swiss Federal Law) for live law data
 */

import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import { ObligationChecker } from './core/obligation-checker.js';
import type { AdvisingConfig } from './config.js';
import type { FedlexClient } from '@bit-a11y/fedlex-lookup';

type AdvisingSkillConfig = Partial<AdvisingConfig> & { fedlexClient?: FedlexClient };
import type {
  ObligationCheckInput,
  ObligationResult,
  DeadlinesInput,
  DeadlinesResult,
  GapAnalysisInput,
  GapAnalysisResult,
  LawDetailsInput,
  LawDetailsResult,
  ListLawsInput,
  ListLawsResult,
} from './types.js';

// Re-export types for consumers
export type {
  ObligationCheckInput,
  DeadlinesInput,
  GapAnalysisInput,
  LawDetailsInput,
  ListLawsInput,
  ObligationResult,
  DeadlinesResult,
  GapAnalysisResult,
  LawDetailsResult,
  ListLawsResult,
  OrganizationInfo,
  ProjectInfo,
  OrganizationType,
  ProjectType,
  ProjectScope,
  WCAGTarget,
  Language,
  ApplicableArticle,
  ApplicableLaw,
  Deadline,
  WCAGCriterionRef,
  Gap,
  Recommendation,
  DataQuality,
} from './types.js';

// ============================================
// Zod Schemas for Input Validation
// ============================================

const OrganizationSchema = z.object({
  type: z.enum(['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat']),
  name: z.string().min(1),
  canton: z.string().optional(),
  legalForm: z.string().optional(),
  mandate: z.string().optional(),
});

const ProjectSchema = z.object({
  type: z.enum(['new', 'existing', 'redesign']),
  scope: z.enum(['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed']),
  wcagTarget: z.enum(['2.1-aa', '2.2-aa']),
});

const ObligationCheckInputSchema = z.object({
  organization: OrganizationSchema,
  project: ProjectSchema.optional(),
  language: z.enum(['de', 'fr', 'it']).optional(),
});

const DeadlinesInputSchema = z.object({
  laws: z.array(z.string()).optional(),
  organization: OrganizationSchema.optional(),
  language: z.enum(['de', 'fr', 'it']).optional(),
});

const GapAnalysisInputSchema = z.object({
  earlReportPath: z.string().min(1),
  organization: OrganizationSchema,
  project: ProjectSchema.optional(),
  language: z.enum(['de', 'fr', 'it']).optional(),
});

const LawDetailsInputSchema = z.object({
  srNumber: z.string().min(1),
  article: z.string().optional(),
  language: z.enum(['de', 'fr', 'it']).optional(),
  date: z.string().optional(),
});

const ListLawsInputSchema = z.object({
  category: z.enum(['all', 'at-crp', 'ict', 'procurement', 'social']).optional(),
  language: z.enum(['de', 'fr', 'it']).optional(),
});

// ============================================
// Skill Class
// ============================================

export class AdvisingA11yObligationsSkill {
  public readonly name = 'advising-a11y-obligations';
  public readonly version = '0.1.0';
  public readonly description = 'Checks accessibility legal obligations using Swiss Federal Law (Fedlex)';

  private checker: ObligationChecker;

  constructor(config?: AdvisingSkillConfig) {
    this.checker = new ObligationChecker(config);
  }

  // ============================================
  // MCP Tool: check_obligations
  // ============================================

  async checkObligationsTool(args: unknown): Promise<CallToolResult> {
    const input = ObligationCheckInputSchema.parse(args);
    const result = await this.checker.checkObligations(input);

    return this.formatResult(result);
  }

  // ============================================
  // MCP Tool: get_deadlines
  // ============================================

  async getDeadlinesTool(args: unknown): Promise<CallToolResult> {
    const input = DeadlinesInputSchema.parse(args);
    const result = await this.checker.getDeadlines(input);

    return this.formatResult(result);
  }

  // ============================================
  // MCP Tool: gap_analysis
  // ============================================

  async gapAnalysisTool(args: unknown): Promise<CallToolResult> {
    const input = GapAnalysisInputSchema.parse(args);
    const result = await this.checker.gapAnalysis(input);

    return this.formatResult(result);
  }

  // ============================================
  // MCP Tool: get_law_details
  // ============================================

  async getLawDetailsTool(args: unknown): Promise<CallToolResult> {
    const input = LawDetailsInputSchema.parse(args);
    const result = await this.checker.getLawDetails(input);

    return this.formatResult(result);
  }

  // ============================================
  // MCP Tool: list_registered_laws
  // ============================================

  async listRegisteredLawsTool(args: unknown): Promise<CallToolResult> {
    const input = ListLawsInputSchema.parse(args);
    const result = await this.checker.listRegisteredLaws(input);

    return this.formatResult(result);
  }

  // ============================================
  // Helper: Format Result
  // ============================================

  // ============================================
  // Public API Methods (for testing and direct use)
  // ============================================

  async checkObligations(input: ObligationCheckInput): Promise<ObligationResult> {
    return this.checker.checkObligations(input);
  }

  async getDeadlines(input: DeadlinesInput): Promise<DeadlinesResult> {
    return this.checker.getDeadlines(input);
  }

  async gapAnalysis(input: GapAnalysisInput): Promise<GapAnalysisResult> {
    return this.checker.gapAnalysis(input);
  }

  async getLawDetails(input: LawDetailsInput): Promise<LawDetailsResult> {
    return this.checker.getLawDetails(input);
  }

  async listRegisteredLaws(input: ListLawsInput): Promise<ListLawsResult> {
    return this.checker.listRegisteredLaws(input);
  }

  private formatResult<T>(data: T): CallToolResult {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(data, null, 2),
      }],
    };
  }

  // ============================================
  // Helper: Format Console Output
  // ============================================

  formatConsoleOutput(result: ObligationResult): string {
    const lines: string[] = [];

    lines.push('Accessibility Legal Obligations Check');
    lines.push('═'.repeat(50));
    lines.push('');

    // Organization info
    lines.push(`Organization: ${result.organization.name} (${result.organization.type})`);
    if (result.organization.canton) {
      lines.push(`Canton: ${result.organization.canton}`);
    }
    if (result.organization.legalForm) {
      lines.push(`Legal Form: ${result.organization.legalForm}`);
    }
    lines.push('');

    // Project info
    if (result.project) {
      lines.push(`Project: ${result.project.type} ${result.project.scope} (WCAG ${result.project.wcagTarget})`);
      lines.push('');
    }

    // Applicable Laws
    lines.push('Applicable Laws:');
    lines.push('-'.repeat(30));
    for (const law of result.applicableLaws) {
      const abbr = law.abbreviation[result.language] || law.abbreviation.de;
      lines.push(`  ${abbr} (SR ${law.srNumber}) - ${law.status}`);
      for (const article of law.articles) {
        const req = article.requirement === 'mandatory' ? '[MANDATORY]' : article.requirement;
        lines.push(`    Art. ${article.number}: ${article.title[result.language] || article.title.de} ${req}`);
        if (article.wcagMapping && article.wcagMapping.length > 0) {
          lines.push(`      WCAG: ${article.wcagMapping.join(', ')}`);
        }
      }
    }
    lines.push('');

    // Deadlines
    if (result.deadlines.length > 0) {
      lines.push('Deadlines:');
      lines.push('-'.repeat(30));
      for (const deadline of result.deadlines) {
        const statusLabel = deadline.status === 'upcoming'
          ? `UPCOMING (${deadline.daysRemaining} days)`
          : deadline.status === 'passed'
            ? 'PASSED'
            : 'ONGOING';
        const abbr = deadline.lawAbbreviation[result.language] || deadline.lawAbbreviation.de;
        lines.push(`  ${abbr} Art. ${deadline.article}: ${deadline.requirement}`);
        lines.push(`    Deadline: ${deadline.deadline} - ${statusLabel}`);
      }
      lines.push('');
    }

    // Required Criteria
    lines.push('Required WCAG Criteria:');
    lines.push('-'.repeat(30));
    for (const criterion of result.requiredCriteria) {
      const mandatory = criterion.mandatory ? ' (mandatory)' : ' (recommended)';
      lines.push(`  ${criterion.criterion} ${criterion.title} [${criterion.level}]${mandatory}`);
      lines.push(`    Legal basis: ${criterion.legalBasis.join(', ')}`);
    }
    lines.push('');

    // Recommendations
    if (result.recommendations.length > 0) {
      lines.push('Recommendations:');
      lines.push('-'.repeat(30));
      for (const rec of result.recommendations) {
        lines.push(`  [${rec.priority.toUpperCase()}] ${rec.action}`);
        lines.push(`    Legal basis: ${rec.legalBasis}`);
        lines.push(`    Effort: ${rec.effort}`);
        if (rec.wcagCriteria && rec.wcagCriteria.length > 0) {
          lines.push(`    WCAG: ${rec.wcagCriteria.join(', ')}`);
        }
      }
    }

    return lines.join('\n');
  }

  formatDeadlinesConsole(result: DeadlinesResult): string {
    const lines: string[] = [];

    lines.push('Accessibility Deadlines');
    lines.push('═'.repeat(50));
    lines.push('');

    lines.push(`Total: ${result.summary.total} | Upcoming: ${result.summary.upcoming} | Ongoing: ${result.summary.ongoing} | Passed: ${result.summary.passed}`);
    lines.push('');

    for (const deadline of result.deadlines) {
      const statusLabel = deadline.status === 'upcoming'
        ? `UPCOMING (${deadline.daysRemaining} days)`
        : deadline.status === 'passed'
          ? 'PASSED'
          : 'ONGOING';
      const abbr = deadline.lawAbbreviation.de;
      lines.push(`  ${abbr} Art. ${deadline.article} - ${statusLabel}`);
      lines.push(`    ${deadline.requirement}`);
      lines.push(`    Deadline: ${deadline.deadline}`);
      lines.push('');
    }

    return lines.join('\n');
  }

  formatGapAnalysisConsole(result: GapAnalysisResult): string {
    const lines: string[] = [];

    lines.push('Accessibility Gap Analysis');
    lines.push('═'.repeat(50));
    lines.push('');

    lines.push(`Organization: ${result.organization.name} (${result.organization.type})`);
    lines.push(`EARL Report: ${result.earlReportPath}`);
    lines.push('');

    lines.push('Summary:');
    lines.push(`  Total Required: ${result.summary.totalRequired}`);
    lines.push(`  Passed: ${result.summary.passed}`);
    lines.push(`  Failed: ${result.summary.failed}`);
    lines.push(`  Not Tested: ${result.summary.notTested}`);
    lines.push(`  Critical Gaps: ${result.summary.criticalGaps}`);
    lines.push(`  High Gaps: ${result.summary.highGaps}`);
    lines.push('');

    if (result.gaps.length > 0) {
      lines.push('Gaps:');
      lines.push('-'.repeat(30));
      for (const gap of result.gaps) {
        lines.push(`  [${gap.severity.toUpperCase()}] WCAG ${gap.criterion}: ${gap.title}`);
        lines.push(`    ${gap.description}`);
        lines.push(`    Legal basis: ${gap.legalBasis}`);
        lines.push(`    Recommendation: ${gap.recommendation}`);
        lines.push(`    Effort: ${gap.effort}`);
        lines.push('');
      }
    }

    if (result.recommendations.length > 0) {
      lines.push('Recommendations:');
      lines.push('-'.repeat(30));
      for (const rec of result.recommendations) {
        lines.push(`  [${rec.priority.toUpperCase()}] ${rec.action}`);
        lines.push(`    Legal basis: ${rec.legalBasis}`);
        lines.push(`    Effort: ${rec.effort}`);
        lines.push('');
      }
    }

    return lines.join('\n');
  }
}

// ============================================
// Factory Function
// ============================================

export function createAdvisingA11yObligationsSkill(
  config?: AdvisingSkillConfig
): AdvisingA11yObligationsSkill {
  return new AdvisingA11yObligationsSkill(config);
}

// ============================================
// Export Types
// Export Zod schemas for MCP server
export {
  ObligationCheckInputSchema,
  DeadlinesInputSchema,
  GapAnalysisInputSchema,
  LawDetailsInputSchema,
  ListLawsInputSchema,
};