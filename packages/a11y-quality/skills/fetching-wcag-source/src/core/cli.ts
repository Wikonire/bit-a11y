/**
 * @bit-a11y/fetching-wcag-source
 * CLI entry point for the fetching-wcag-source skill
 */

import { Command } from 'commander';
import { createFetchingWCAGSourceSkill, type FetchingWCAGSourceSkill } from '../index.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type {
  WCAGVersion,
  ConformanceLevel,
  FetchResult,
  VerifyToolkitResult,
  CheckUpdatesResult,
  CacheStatus,
} from '../types.js';

function parseJson<T>(text: string): T {
  return JSON.parse(text) as T;
}

interface FetchOptions {
  criterion: string;
  version: string;
  understanding: boolean;
  force: boolean;
  screenReader: boolean;
  color: boolean;
}

interface FetchAllOptions {
  version: string;
  level: string;
  force: boolean;
  screenReader: boolean;
  color: boolean;
}

interface UnderstandingOptions {
  criterion: string;
  version: string;
  screenReader: boolean;
  color: boolean;
}

interface VerifyOptions {
  version: string;
  level: string;
  screenReader: boolean;
  color: boolean;
}

interface CheckUpdatesOptions {
  version: string;
  screenReader: boolean;
  color: boolean;
}

interface CacheStatusOptions {
  version: string;
  screenReader: boolean;
  color: boolean;
}


async function createInitializedSkill(): Promise<FetchingWCAGSourceSkill> {
  const skill = createFetchingWCAGSourceSkill();
  await skill.initialize();
  return skill;
}

function firstTextContent(result: CallToolResult): string | null {
  const content = result.content[0];
  return content && 'text' in content ? content.text : null;
}

const program = new Command();

program
  .name('fetching-wcag-source')
  .description('Fetch and verify WCAG source documents from W3C GitHub')
  .version('0.1.0');

program
  .command('fetch')
  .description('Fetch a specific criterion')
  .requiredOption('--criterion <number>', 'Criterion number (e.g., 1.1.1)')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--no-understanding', 'Skip understanding document')
  .option('--force', 'Force refresh cache')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: FetchOptions) => {
    const skill = await createInitializedSkill();

    const result = await skill.fetchCriterionTool({
      criterion: options.criterion,
      version: options.version as WCAGVersion,
      includeUnderstanding: options.understanding,
    });

    const text = firstTextContent(result);
    if (text) {
      console.log(skill.formatFetchResult(parseJson<FetchResult>(text)));
    }
  });

program
  .command('fetch-all')
  .description('Fetch all criteria for a level')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--level <level>', 'Conformance level', 'AA')
  .option('--force', 'Force refresh cache')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: FetchAllOptions) => {
    const skill = await createInitializedSkill();

    const result = await skill.fetchAllCriteriaTool({
      version: options.version as WCAGVersion,
      level: options.level as ConformanceLevel,
      forceRefresh: options.force,
    });

    const text = firstTextContent(result);
    if (text) {
      console.log(skill.formatFetchResult(parseJson<FetchResult>(text)));
    }
  });

program
  .command('understanding')
  .description('Fetch understanding document for a criterion')
  .requiredOption('--criterion <number>', 'Criterion number (e.g., 1.1.1)')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: UnderstandingOptions) => {
    const skill = await createInitializedSkill();

    const result = await skill.fetchUnderstandingTool({
      criterion: options.criterion,
      version: options.version as WCAGVersion,
    });

    const text = firstTextContent(result);
    if (text) {
      console.log(text);
    }
  });

program
  .command('verify')
  .description('Verify toolkit criteria against WCAG source')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--level <level>', 'Conformance level', 'AA')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: VerifyOptions) => {
    const skill = await createInitializedSkill();

    const result = await skill.verifyToolkitCriteriaTool({
      version: options.version as WCAGVersion,
      level: options.level as ConformanceLevel,
    });

    const text = firstTextContent(result);
    if (text) {
      console.log(skill.formatVerifyResult(parseJson<VerifyToolkitResult>(text)));
    }
  });

program
  .command('check-updates')
  .description('Check for upstream WCAG changes')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: CheckUpdatesOptions) => {
    const skill = await createInitializedSkill();

    const result = await skill.checkUpdatesTool({
      version: options.version as WCAGVersion,
    });

    const text = firstTextContent(result);
    if (text) {
      const data = parseJson<CheckUpdatesResult>(text);
      console.log('Update Check Result');
      console.log(`State: ${data.state}`);
      console.log(`Implemented: ${data.implemented}`);
      console.log(`Reason: ${data.reason}`);
    }
    process.exitCode = 1;
  });

program
  .command('cache-status')
  .description('Show cache status')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options: CacheStatusOptions) => {
    const skill = await createInitializedSkill();

    const result = await skill.getCacheStatusTool({
      version: options.version as WCAGVersion,
    });

    const text = firstTextContent(result);
    if (text) {
      console.log(skill.formatCacheStatus(parseJson<CacheStatus>(text)));
    }
  });

program.parse();