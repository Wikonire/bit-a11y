/**
 * Guidepup Tests Schematic
 * Angular Schematic for generating Guidepup test files from journey.json
 * Generates tests for NVDA, VoiceOver, and Orca screen readers
 */

import type {
  Rule,
  SchematicContext,
  Tree} from '@angular-devkit/schematics';
import {
  apply,
  url,
  template,
  move,
  mergeWith,
  chain,
  MergeStrategy,
  noop,
} from '@angular-devkit/schematics';
import { strings } from '@angular-devkit/core';
import * as fs from 'fs';
import * as path from 'path';

export interface GuidepupTestsSchematicOptions {
  journeyFile: string;
  outputDir?: string;
  screenreaders?: ('nvda' | 'voiceover' | 'orca')[];
  includeOrca?: boolean;
  includeBaselineComparison?: boolean;
  projectType?: 'angular' | 'react' | 'vue' | 'vanilla' | 'svelte';
  forceOverwrite?: boolean;
  skipExisting?: boolean;
  wcagLevel?: 'A' | 'AA' | 'AAA';
  wcagVersion?: '2.1' | '2.2';
}

// Journey file schema (B2 contract)
interface JourneyStep {
  step: string;
  action?: string;
  selector?: string;
  expectedPhrase?: string;
  wcagCriterion?: string;
  navigationMode?: 'tab' | 'virtual-cursor' | 'screenreader-cursor' | 'touch-swipe';
  componentType?: string;
}

interface JourneyDefinition {
  name: string;
  steps: JourneyStep[];
  tier3a: boolean;
  tier3b: boolean;
  url?: string;
  wcagCriteria?: string[];
}

interface JourneyFile {
  version: '1.0';
  journeys: JourneyDefinition[];
  criticalFlows: string[];
}

/**
 * Generates Guidepup test files from journey.json
 */
export function guidepupTestsSchematic(options: GuidepupTestsSchematicOptions): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const defaultOptions: Required<GuidepupTestsSchematicOptions> = {
      journeyFile: options.journeyFile,
      outputDir: options.outputDir || 'tests/a11y/guidepup',
      screenreaders: options.screenreaders || ['nvda', 'voiceover', 'orca'],
      includeOrca: options.includeOrca || false,
      includeBaselineComparison: options.includeBaselineComparison !== false,
      projectType: options.projectType || 'vanilla',
      forceOverwrite: options.forceOverwrite || false,
      skipExisting: options.skipExisting || false,
      wcagLevel: options.wcagLevel || 'AA',
      wcagVersion: options.wcagVersion || '2.2',
    };

    // Add Orca if explicitly requested
    if (defaultOptions.includeOrca && !defaultOptions.screenreaders.includes('orca')) {
      defaultOptions.screenreaders = [...defaultOptions.screenreaders, 'orca'];
    }

    // Read and validate journey file
    const journeyFilePath = path.resolve(defaultOptions.journeyFile);
    if (!fs.existsSync(journeyFilePath)) {
      context.logger.error(`Journey file not found: ${journeyFilePath}`);
      return noop();
    }

    let journeyFile: JourneyFile;
    try {
      const content = fs.readFileSync(journeyFilePath, 'utf-8');
      journeyFile = JSON.parse(content) as JourneyFile;
    } catch (error) {
      context.logger.error(`Failed to parse journey file: ${error}`);
      return noop();
    }

    if (!journeyFile.journeys || journeyFile.journeys.length === 0) {
      context.logger.error('No journeys found in journey file');
      return noop();
    }

    context.logger.info(`Generating Guidepup tests for ${journeyFile.journeys.length} journey(s)`);
    context.logger.info(`Screen readers: ${defaultOptions.screenreaders.join(', ')}`);
    context.logger.info(`Output directory: ${defaultOptions.outputDir}`);

    // Generate test files for each journey
    const templateSource = apply(url('./files'), [
      template({
        ...defaultOptions,
        ...strings,
        journeys: journeyFile.journeys,
        criticalFlows: journeyFile.criticalFlows,
        wcagTags: getWcagTags(defaultOptions.wcagVersion, defaultOptions.wcagLevel),
        now: new Date().toISOString(),
        generateGuidepupTest: generateGuidepupTest,
        generateGuidepupBaselineTest: generateGuidepupBaselineTest,
      }),
      move(defaultOptions.outputDir),
    ]);

    const mergeStrategy = defaultOptions.forceOverwrite
      ? MergeStrategy.Overwrite
      : defaultOptions.skipExisting
      ? MergeStrategy.AllowOverwriteConflict
      : MergeStrategy.Default;

    return chain([
      mergeWith(templateSource, mergeStrategy),
      (_tree: Tree, _context: SchematicContext) => {
        context.logger.info('Guidepup tests generated successfully!');
        context.logger.info(`Files created in: ${defaultOptions.outputDir}`);
        defaultOptions.screenreaders.forEach((sr) => {
          context.logger.info(`  ${sr.toUpperCase()}: ${defaultOptions.outputDir}/${sr}/`);
        });
      },
    ]);
  };
}

/**
 * Gets axe-core tags based on WCAG version and level
 */
function getWcagTags(version: '2.1' | '2.2', level: 'A' | 'AA' | 'AAA'): string[] {
  const tags: string[] = [];

  if (version === '2.2') {
    tags.push('wcag22a', 'wcag22aa', 'wcag22aaa');
  } else {
    tags.push('wcag21a', 'wcag21aa', 'wcag21aaa');
  }

  // Add backwards compatible tags
  tags.push('wcag2a', 'wcag2aa', 'wcag2aaa');

  // Filter by level
  if (level === 'A') {
    return tags.filter(t => t.includes('a') && !t.includes('aa') && !t.includes('aaa'));
  } else if (level === 'AA') {
    return tags.filter(t => t.includes('aa') && !t.includes('aaa'));
  }

  return tags;
}

/**
 * Generates Guidepup test content for a specific screen reader
 */
function generateGuidepupTest(
  journey: JourneyDefinition,
  sr: 'nvda' | 'voiceover' | 'orca',
  options: Required<GuidepupTestsSchematicOptions>
): string {
  const { name, steps, url = '/' } = journey;
  const fixtureName = sr === 'voiceover' ? 'voiceOverTest' : sr === 'orca' ? 'orcaTest' : 'nvdaTest';
  const browser = sr === 'voiceover' ? 'safari' : sr === 'orca' ? 'firefox' : 'chrome';
  const os = sr === 'voiceover' ? 'macOS' : sr === 'orca' ? 'Linux' : 'Windows';

  const stepsCode = steps.map((s, i) => {
    const action = s.action || generateGuidepupAction(s, sr);
    const selector = s.selector ? `, { selector: '${escapeString(s.selector)}' }` : '';
    const expectedPhrase = s.expectedPhrase ? `, expectedPhrase: '${escapeString(s.expectedPhrase)}'` : '';

    return `  await test.step('Step ${i + 1}: ${escapeString(s.step)}', async ({ ${fixtureName} }) => {
    ${action}${selector}${expectedPhrase}
  });`;
  }).join('\n\n');

  const wcagTags = getWcagTags(options.wcagVersion, options.wcagLevel);
  const tagsStr = JSON.stringify(wcagTags);

  return `import { test, expect } from '@playwright/test';
import { ${fixtureName} } from '@guidepup/playwright';
import AxeBuilder from '@axe-core/playwright';

/**
 * Guidepup test for ${name} journey
 * Screenreader: ${sr} (${os})
 * Browser: ${browser}
 * Generated from journey.json (B2 contract)
 * Date: ${new Date().toISOString()}
 * 
 * Run with: npx playwright test --project=${sr}
 */

test.describe('${escapeString(name)} Journey - ${sr.toUpperCase()}', () => {
  const url = '${escapeString(url)}';

  test('${escapeString(name)} journey with ${sr}', async ({ ${fixtureName} }) => {
    await test.step('Navigate to page', async () => {
      await ${fixtureName}.page.goto(url);
      await ${fixtureName}.start();
    });

${stepsCode}

    await test.step('Stop screenreader', async () => {
      await ${fixtureName}.stop();
    });
  });

  test('${escapeString(name)} - axe WCAG ${options.wcagVersion} ${options.wcagLevel}', async ({ ${fixtureName} }) => {
    await ${fixtureName}.page.goto(url);
    const results = await new AxeBuilder({ page: ${fixtureName}.page })
      .withTags(${tagsStr})
      .analyze();
    expect(results.violations).toEqual([]);
  });

${options.includeBaselineComparison ? generateGuidepupBaselineTest(journey, sr, fixtureName) : ''}
});
`;
}

/**
 * Generates baseline comparison test for regression testing
 */
function generateGuidepupBaselineTest(
  journey: JourneyDefinition,
  sr: 'nvda' | 'voiceover' | 'orca',
  fixtureName: string
): string {
  const { name, url = '/' } = journey;
  const testName = name.replace(/[^a-zA-Z0-9]/g, '');

  return `  test('${escapeString(name)} - compare with baseline', async ({ ${fixtureName} }) => {
    await ${fixtureName}.page.goto('${escapeString(url)}');
    await ${fixtureName}.start();

    // This test compares spoken phrases with baseline
    // Baseline must be created first with: npx tsx scripts/save-baseline.ts --sr=${sr} --journey="${name}"
    const phrases = await ${fixtureName}.getSpokenPhrases();
    
    // TODO: Implement baseline comparison
    // const baseline = await loadBaseline('${testName.toLowerCase()}-${sr}');
    // expect(phrases).toEqual(baseline);
    
    console.log('Spoken phrases:', phrases);
    
    await ${fixtureName}.stop();
  });`;
}

/**
 * Generates Guidepup action code for a step
 */
function generateGuidepupAction(step: JourneyStep, sr: 'nvda' | 'voiceover' | 'orca'): string {
  const { selector, action } = step;

  if (action) {
    if (action.includes('nvdaTest') || action.includes('voiceOverTest') || action.includes('orcaTest')) {
      return action;
    }
    return convertPlaywrightToGuidepup(action, selector);
  }

  if (!selector) {
    return `// No selector provided for step: ${escapeString(step.step)}`;
  }

  const escaped = escapeString(selector);
  const stepLower = step.step.toLowerCase();

  if (stepLower.includes('click') || stepLower.includes('press') || stepLower.includes('activate')) {
    return `await ${sr}.page.locator("${escaped}").click();`;
  }

  if (stepLower.includes('fill') || stepLower.includes('type') || stepLower.includes('enter')) {
    return `await ${sr}.page.locator("${escaped}").fill('test input');`;
  }

  if (stepLower.includes('select') || stepLower.includes('choose')) {
    return `await ${sr}.page.locator("${escaped}").selectOption({ index: 0 });`;
  }

  if (stepLower.includes('check') || stepLower.includes('tick')) {
    return `await ${sr}.page.locator("${escaped}").check();`;
  }

  if (stepLower.includes('hover')) {
    return `await ${sr}.page.locator("${escaped}").hover();`;
  }

  if (stepLower.includes('focus')) {
    return `await ${sr}.page.locator("${escaped}").focus();`;
  }

  if (stepLower.includes('navigate') || stepLower.includes('go to')) {
    return `await ${sr}.page.goto('${escaped}');`;
  }

  // Default: click
  return `await ${sr}.page.locator("${escaped}").click();`;
}

/**
 * Converts Playwright action to Guidepup-compatible action
 */
function convertPlaywrightToGuidepup(action: string, _selector?: string): string {
  return action
    .replace(/page\.locator/g, 'sr.page.locator')
    .replace(/await page/g, 'await sr.page');
}

/**
 * Escapes string for template generation
 */
function escapeString(str: string): string {
  return str.replace(/'/g, "\\'").replace(/\\/g, '\\\\');
}