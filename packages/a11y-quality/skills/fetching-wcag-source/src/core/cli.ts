/**
 * @bit-a11y/fetching-wcag-source
 * CLI entry point for the fetching-wcag-source skill
 */

import { Command } from 'commander';
import { createFetchingWCAGSourceSkill } from '../index.js';
import type { WCAGVersion, ConformanceLevel } from '../types.js';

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
  .action(async (options) => {
    const skill = createFetchingWCAGSourceSkill();
    await skill.initialize();

    const result = await skill.fetchCriterionTool({
      criterion: options.criterion,
      version: options.version as WCAGVersion,
      includeUnderstanding: options.understanding,
    });

    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text);
      console.log(skill.formatFetchResult(data));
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
  .action(async (options) => {
    const skill = createFetchingWCAGSourceSkill();
    await skill.initialize();

    const result = await skill.fetchAllCriteriaTool({
      version: options.version as WCAGVersion,
      level: options.level as ConformanceLevel,
      forceRefresh: options.force,
    });

    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text);
      console.log(skill.formatFetchResult(data));
    }
  });

program
  .command('understanding')
  .description('Fetch understanding document for a criterion')
  .requiredOption('--criterion <number>', 'Criterion number (e.g., 1.1.1)')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options) => {
    const skill = createFetchingWCAGSourceSkill();
    await skill.initialize();

    const result = await skill.fetchUnderstandingTool({
      criterion: options.criterion,
      version: options.version as WCAGVersion,
    });

    const content = result.content[0];
    if (content && 'text' in content) {
      console.log(content.text);
    }
  });

program
  .command('verify')
  .description('Verify toolkit criteria against WCAG source')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--level <level>', 'Conformance level', 'AA')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options) => {
    const skill = createFetchingWCAGSourceSkill();
    await skill.initialize();

    const result = await skill.verifyToolkitCriteriaTool({
      version: options.version as WCAGVersion,
      level: options.level as ConformanceLevel,
    });

    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text);
      console.log(skill.formatVerifyResult(data));
    }
  });

program
  .command('check-updates')
  .description('Check for upstream WCAG changes')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options) => {
    const skill = createFetchingWCAGSourceSkill();
    await skill.initialize();

    const result = await skill.checkUpdatesTool({
      version: options.version as WCAGVersion,
    });

    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text);
      console.log('Update Check Result');
      console.log('='.repeat(50));
      console.log('');
      console.log(`Version: ${data.version}`);
      console.log(`Checked: ${data.checkedAt}`);
      console.log(`Has Updates: ${data.hasUpdates ? 'YES' : 'NO'}`);
      if (data.hasUpdates) {
        console.log(`Updated Criteria: ${data.updatedCriteria.join(', ') || 'none'}`);
      }
    }
  });

program
  .command('cache-status')
  .description('Show cache status')
  .option('--version <version>', 'WCAG version', '2.2')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false)
  .action(async (options) => {
    const skill = createFetchingWCAGSourceSkill();
    await skill.initialize();

    const result = await skill.getCacheStatusTool({
      version: options.version as WCAGVersion,
    });

    const content = result.content[0];
    if (content && 'text' in content) {
      const data = JSON.parse(content.text);
      console.log(skill.formatCacheStatus(data));
    }
  });

program.parse();