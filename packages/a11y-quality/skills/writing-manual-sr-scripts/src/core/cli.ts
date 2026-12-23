/**
 * CLI for generating manual SR test scripts
 */

import { Command } from 'commander';
import { generateManualSRScript } from './generator.js';
import { resolveSafePath } from '@bit-a11y/a11y-quality-shared';

const program = new Command();

const priorities: string[] = [];

program
  .name('generate-sr-script')
  .description('Generate human-executable manual screenreader test scripts')
  .version('0.1.0')
  .requiredOption('-s, --source <journey|component|diff>', 'Source type')
  .requiredOption('-r, --source-ref <string>', 'Source reference (journey ID, component name, diff ID)')
  .option('-c, --criteria <criteria...>', 'WCAG criteria to cover')
  .option('--priority <P1|P2|P3>', 'Combination priority filter (can repeat)', (val: string) => {
    priorities.push(val);
    return priorities;
  }, [])
  .option('--icon-friendly', 'Use icon-friendly output format (text icons like [Action], no timestamps)', false)
  .option('--output-dir <dir>', 'Output directory', 'sr-scripts')
  .option('--project-root <path>', 'Project root directory', process.cwd())
  .option('--dry-run', 'Print script to stdout instead of writing files')
  .option('--screen-reader', 'Force screenreader-friendly output (text-only, no color)', false)
  .option('--no-color', 'Disable color output', false);

program.parse();

const options = program.opts();

async function main() {
  const input = {
    source: options['source'] as 'journey' | 'component' | 'diff',
    sourceRef: options['sourceRef'],
    wcagCriteria: options['criteria'],
    outputFormat: options['iconFriendly'] ? { verbosity: 'standard' as const, iconMode: 'text' as const, includeTimestamps: false } : undefined,
  };

  console.log('Generating manual SR test script...');
  console.log(`Source: ${input.source} (${input.sourceRef})`);
  if (priorities.length > 0) {
    console.log(`Priority filter: ${priorities.join(', ')}`);
  }
  if (options['iconFriendly']) {
    console.log('Output format: Icon-friendly (text icons)');
  } else {
    console.log('Output format: Screenreader-friendly (default, no icons, timestamps)');
  }

  try {
    const projectRoot = await resolveSafePath(options['projectRoot'], { mustExist: false });
    const result = await generateManualSRScript(input, projectRoot);

    if (options['dryRun']) {
      const fs = await import('fs/promises');
      const content = await fs.readFile(result.markdownPath, 'utf-8');
      console.log('\n--- GENERATED SCRIPT ---\n');
      console.log(content);
    } else {
      console.log('\n✅ Script generated successfully:');
      console.log(`   Markdown: ${result.markdownPath}`);
      console.log(`   JSON:     ${result.jsonPath}`);
      console.log(`   YAML:     ${result.yamlPath}`);
    }
  } catch (error) {
    console.error('❌ Script generation failed:', error);
    process.exitCode = 1;
  }
}

main();