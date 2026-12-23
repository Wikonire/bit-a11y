/**
 * @bit-a11y/advising-a11y-obligations
 * CLI entry point for the advising-a11y-obligations skill
 */

import { Command } from 'commander';
import { createAdvisingA11yObligationsSkill } from '../index.js';
import type { Language, OrganizationType, ProjectType, ProjectScope, WCAGTarget, OrganizationInfo, ListLawsInput } from '../types.js';

interface CheckOptions {
  orgType: string;
  orgName: string;
  canton?: string;
  legalForm?: string;
  mandate?: string;
  projectType: string;
  scope: string;
  wcagTarget: string;
  lang: string;
}

interface DeadlinesOptions {
  laws?: string;
  orgType?: string;
  orgName?: string;
  canton?: string;
  lang: string;
}

interface GapOptions {
  earl: string;
  orgType: string;
  orgName: string;
  canton?: string;
  legalForm?: string;
  projectType: string;
  scope: string;
  wcagTarget: string;
  lang: string;
}

interface LawOptions {
  sr: string;
  article?: string;
  lang: string;
  date?: string;
}

interface ListOptions {
  category?: string;
  lang: string;
}

const program = new Command();

program
  .name('advising-a11y-obligations')
  .description('Check accessibility legal obligations using Swiss Federal Law (Fedlex)')
  .version('0.1.0');

program
  .command('check')
  .description('Check legal obligations for an organization/project')
  .requiredOption('--org-type <type>', 'Organization type', 'bund')
  .requiredOption('--org-name <name>', 'Organization name')
  .option('--canton <canton>', 'Canton code (for kanton/gemeinde)')
  .option('--legal-form <form>', 'Legal form')
  .option('--mandate <mandate>', 'Federal mandate reference')
  .option('--project-type <type>', 'Project type', 'new')
  .option('--scope <scope>', 'Project scope', 'website')
  .option('--wcag-target <target>', 'WCAG target', '2.2-aa')
  .option('--lang <lang>', 'Language', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: CheckOptions) => {
    const skill = createAdvisingA11yObligationsSkill();

    const input = {
      organization: {
        type: options.orgType as OrganizationType,
        name: options.orgName,
        canton: options.canton,
        legalForm: options.legalForm,
        mandate: options.mandate,
      },
      project: {
        type: options.projectType as ProjectType,
        scope: options.scope as ProjectScope,
        wcagTarget: options.wcagTarget as WCAGTarget,
      },
      language: options.lang as Language,
    };

    const result = await skill.checkObligationsTool(input);
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('deadlines')
  .description('List upcoming and passed deadlines')
  .option('--laws <laws>', 'Comma-separated SR numbers')
  .option('--org-type <type>', 'Organization type for filtering')
  .option('--org-name <name>', 'Organization name')
  .option('--canton <canton>', 'Canton code')
  .option('--lang <lang>', 'Language', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: DeadlinesOptions) => {
    const skill = createAdvisingA11yObligationsSkill();

    const input: { language: Language; laws?: string[]; organization?: OrganizationInfo } = {
      language: options.lang as Language,
    };

    if (options.laws) {
      input.laws = options.laws.split(',').map((part: string) => part.trim());
    }

    if (options.orgType) {
      input.organization = {
        type: options.orgType as OrganizationType,
        name: options.orgName || 'Unknown',
        canton: options.canton,
      };
    }

    const result = await skill.getDeadlinesTool(input);
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('gap')
  .description('Gap analysis against EARL report')
  .requiredOption('--earl <path>', 'Path to EARL report')
  .requiredOption('--org-type <type>', 'Organization type')
  .requiredOption('--org-name <name>', 'Organization name')
  .option('--canton <canton>', 'Canton code')
  .option('--legal-form <form>', 'Legal form')
  .option('--project-type <type>', 'Project type', 'new')
  .option('--scope <scope>', 'Project scope', 'website')
  .option('--wcag-target <target>', 'WCAG target', '2.2-aa')
  .option('--lang <lang>', 'Language', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: GapOptions) => {
    const skill = createAdvisingA11yObligationsSkill();

    const input = {
      earlReportPath: options.earl,
      organization: {
        type: options.orgType as OrganizationType,
        name: options.orgName,
        canton: options.canton,
        legalForm: options.legalForm,
      },
      project: {
        type: options.projectType as ProjectType,
        scope: options.scope as ProjectScope,
        wcagTarget: options.wcagTarget as WCAGTarget,
      },
      language: options.lang as Language,
    };

    const result = await skill.gapAnalysisTool(input);
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('law')
  .description('Get details for a specific law/article')
  .requiredOption('--sr <srNumber>', 'SR number (e.g., 151.3)')
  .option('--article <article>', 'Article number')
  .option('--lang <lang>', 'Language', 'de')
  .option('--date <date>', 'Specific version date (ISO)')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: LawOptions) => {
    const skill = createAdvisingA11yObligationsSkill();

    const input = {
      srNumber: options.sr,
      article: options.article,
      language: options.lang as Language,
      date: options.date,
    };

    const result = await skill.getLawDetailsTool(input);
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('list')
  .description('List registered federal laws')
  .option('--category <category>', 'Filter by category')
  .option('--lang <lang>', 'Language', 'de')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: ListOptions) => {
    const skill = createAdvisingA11yObligationsSkill();

    const input: ListLawsInput = {
      category: options.category as ListLawsInput['category'],
      language: options.lang as Language,
    };

    const result = await skill.listRegisteredLawsTool(input);
    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program.parse();