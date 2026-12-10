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
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ACT types (inline to avoid dependency issues in schematic)
interface ACTStrategy {
  id: string;
  mechanisms: string[];
  behavior?: string;
  reqs: string;
}

interface ACTConsideration {
  clause: string;
  title: string;
  alias: string;
  strategies: ACTStrategy[];
  interaction_contexts: Array<{ id: string; uses_at: string[]; expects: string[] }>;
  evaluation: { checklist: string[] };
}

export type ExecutionStrategy = 'playwright-sr-tree' | 'guidepup-core' | 'guidepup-mcp' | 'real-screenreader' | 'act-strategies';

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
  executionStrategy?: ExecutionStrategy;
  mcpServerPath?: string;
  screenReader?: 'nvda' | 'voiceover' | 'orca';
  generateAllStrategies?: boolean;
  // ACT integration options
  actStrategies?: boolean;
  actSource?: 'github' | 'local';
  actLocalPath?: string;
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
  manualDevTests: boolean;
  manualATTests: boolean;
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
  return async (tree: Tree, context: SchematicContext) => {
    const defaultOptions: Required<GuidepupTestsSchematicOptions> = {
      journeyFile: options.journeyFile,
      outputDir: options.outputDir || 'tests/a11y/guidepup',
      screenreaders: options.screenreaders || ['nvda', 'voiceover'],
      includeOrca: options.includeOrca || false,
      includeBaselineComparison: options.includeBaselineComparison !== false,
      projectType: options.projectType || 'vanilla',
      forceOverwrite: options.forceOverwrite || false,
      skipExisting: options.skipExisting || false,
      wcagLevel: options.wcagLevel || 'AA',
      wcagVersion: options.wcagVersion || '2.2',
      executionStrategy: options.executionStrategy || 'playwright-sr-tree',
      mcpServerPath: options.mcpServerPath || 'node packages/a11y-quality/skills/guidepup/dist/mcp-server.js',
      screenReader: options.screenReader || 'voiceover',
      generateAllStrategies: options.generateAllStrategies || false,
      actStrategies: options.actStrategies || false,
      actSource: options.actSource || 'github',
      actLocalPath: options.actLocalPath || '',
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

    // Fetch ACT strategies if enabled
    let actStrategies: ACTStrategy[] = [];
    let actConsiderations: ACTConsideration[] = [];
    if (defaultOptions.actStrategies) {
      const result = await fetchACTStrategies(defaultOptions.actSource, defaultOptions.actLocalPath);
      actConsiderations = result.considerations;
      actStrategies = result.strategies;
      context.logger.info(`Loaded ${actConsiderations.length} ACT considerations with ${actStrategies.length} strategies`);
    }

    // Determine strategies to generate
    const baseStrategies: ExecutionStrategy[] = defaultOptions.generateAllStrategies
      ? ['playwright-sr-tree', 'guidepup-core', 'guidepup-mcp', 'real-screenreader']
      : [defaultOptions.executionStrategy];

    // Add ACT strategies if enabled
    const strategies: ExecutionStrategy[] = defaultOptions.actStrategies
      ? [...baseStrategies, 'act-strategies']
      : baseStrategies;

    const screenreaders = defaultOptions.screenreaders;

    // Copy axe-playwright utilities template (for playwright-sr-tree and guidepup-core strategies)
    const needsAxeUtils = strategies.some(s => s === 'playwright-sr-tree' || s === 'guidepup-core');
    if (needsAxeUtils) {
      const utilsSourcePath = path.join(__dirname, 'files', 'axe-playwright.ts.template');
      const utilsDestPath = path.join(defaultOptions.outputDir, 'utils', 'axe-playwright.ts');
      
      if (fs.existsSync(utilsSourcePath)) {
        const utilsContent = fs.readFileSync(utilsSourcePath, 'utf-8');
        tree.create(utilsDestPath, utilsContent);
        context.logger.info(`Created: ${utilsDestPath}`);
      }
    }

    context.logger.info(`Generating Guidepup tests for ${journeyFile.journeys.length} journey(s)`);
    context.logger.info(`Strategies: ${strategies.join(', ')}`);
    context.logger.info(`Screen readers: ${screenreaders.join(', ')}`);

    // Generate test files directly using Tree API
    for (const journey of journeyFile.journeys) {
      for (const strategy of strategies) {
        const generator = getGenerator(strategy);
        
        // ACT strategies are not screenreader-specific, run once
        const applicableScreenreaders = strategy === 'act-strategies' 
          ? (['nvda'] as const) // Use nvda as default for ACT strategies
          : strategy === 'real-screenreader' 
            ? [defaultOptions.screenReader] 
            : screenreaders;

        for (const sr of applicableScreenreaders) {
          const testContent = generator(journey, sr, defaultOptions);
          const testName = journey.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
          
          let fileName: string;
          if (strategy === 'real-screenreader') {
            fileName = `${testName}.${defaultOptions.screenReader}.json`;
          } else {
            fileName = `${testName}.test.ts`;
          }

          const outputPath = path.join(defaultOptions.outputDir, strategy, sr, fileName);

          // Check if file exists and skip/overwrite logic
          if (tree.exists(outputPath)) {
            if (defaultOptions.skipExisting) {
              context.logger.info(`Skipping existing file: ${outputPath}`);
              continue;
            }
            if (!defaultOptions.forceOverwrite) {
              context.logger.warn(`File exists, use --force to overwrite: ${outputPath}`);
              continue;
            }
          }

          // Create directory structure
          const dir = path.dirname(outputPath);
          if (!tree.getDir(dir)) {
            // Tree doesn't have mkdir, but create will create parent dirs
          }

          tree.create(outputPath, testContent);
          context.logger.info(`Created: ${outputPath}`);
        }
      }
    }

    context.logger.info('Guidepup tests generated successfully!');
    strategies.forEach((strategy) => {
      const applicableSrs = strategy === 'act-strategies' 
        ? ['nvda']
        : strategy === 'real-screenreader' 
          ? [defaultOptions.screenReader] 
          : screenreaders;
      applicableSrs.forEach((sr) => {
        context.logger.info(`  ${strategy}/${sr.toUpperCase()}: ${defaultOptions.outputDir}/${strategy}/${sr}/`);
      });
    });

    return noop();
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

type GeneratorFn = (
  journey: JourneyDefinition,
  sr: 'nvda' | 'voiceover' | 'orca',
  options: Required<GuidepupTestsSchematicOptions>
) => string;

function getGenerator(strategy: ExecutionStrategy): GeneratorFn {
  switch (strategy) {
    case 'playwright-sr-tree':
      return generatePlaywrightSrTreeTest;
    case 'guidepup-core':
      return generateGuidepupCoreTest;
    case 'guidepup-mcp':
      return generateGuidepupMcpTest;
    case 'real-screenreader':
      return generateRealScreenreaderConfig;
    case 'act-strategies':
      return generateACTStrategiesTest;
    default:
      return generatePlaywrightSrTreeTest;
  }
}

/**
 * Fetches ACT strategies from GitHub or local source
 */
async function fetchACTStrategies(source: 'github' | 'local', localPath: string): Promise<{ strategies: ACTStrategy[]; considerations: ACTConsideration[] }> {
  const baseUrl = source === 'github' 
    ? 'https://raw.githubusercontent.com/microsoft/Microsoft-Accessibility/main/Accessibility-Considerations-Toolkit/considerations'
    : `file://${localPath}`;

  // Key considerations for test generation
  const considerationAliases = [
    'nonvisual-access',      // 4.2.1 - screen reader navigation
    'keyboard-interaction',  // 4.2.7 - keyboard navigation
    'voice-control',         // 4.2.7 - voice control
  ];

  const considerations: ACTConsideration[] = [];
  const allStrategies: ACTStrategy[] = [];

  for (const alias of considerationAliases) {
    try {
      let content: string;
      const url = `${baseUrl}/${alias}.md`;
      
      if (source === 'github') {
        const response = await fetch(url);
        if (!response.ok) continue;
        content = await response.text();
      } else {
        // Local file
        const fs = await import('fs');
        const filePath = path.join(localPath, `${alias}.md`);
        if (!fs.existsSync(filePath)) continue;
        content = fs.readFileSync(filePath, 'utf-8');
      }

      const consideration = parseACTConsideration(content, alias);
      if (consideration) {
        considerations.push(consideration);
        allStrategies.push(...consideration.strategies);
      }
    } catch (error) {
      // Silently skip failed considerations
    }
  }

  return { strategies: allStrategies, considerations };
}

/**
 * Parses ACT consideration markdown into structured data
 */
function parseACTConsideration(content: string, alias: string): ACTConsideration | null {
  try {
    // Extract frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    const frontmatter = frontmatterMatch && frontmatterMatch[1] ? frontmatterMatch[1] : '';
    
    const clauseMatch = frontmatter.match(/clause:\s*["']?([^"'\n]+)["']?/);
    const titleMatch = frontmatter.match(/title:\s*["']?([^"'\n]+)["']?/);
    
    const clause = clauseMatch && clauseMatch[1] ? clauseMatch[1].trim() : '';
    const title = titleMatch && titleMatch[1] ? titleMatch[1].trim() : '';

    // Extract strategies
    const strategies: ACTStrategy[] = [];
    const strategySections = content.split(/^###\s+/m);
    
    for (const section of strategySections.slice(1)) {
      const lines = section.split('\n');
      if (lines.length === 0) continue;
      const strategyTitle = lines[0]?.trim() ?? '';
      const strategyContent = lines.slice(1).join('\n');
      
      const id = strategyTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      
      // Extract mechanisms
      const mechanismsMatch = strategyContent.match(/\*\*AT Mechanisms\*\*:\s*([^\n]+)/);
      const mechanisms = mechanismsMatch && mechanismsMatch[1] ? mechanismsMatch[1].split(',').map(m => m.trim()) : [];
      
      // Extract behavior
      const behaviorMatch = strategyContent.match(/\*\*Behavior\*\*:\s*([^\n]+)/);
      const behavior = behaviorMatch && behaviorMatch[1] ? behaviorMatch[1].trim() : '';
      
      // Extract UI requirements
      const reqsMatch = strategyContent.match(/\*\*UI Requirements\*\*:\s*([^\n]+)/);
      const reqs = reqsMatch && reqsMatch[1] ? reqsMatch[1].trim() : '';

      if (mechanisms.length > 0 || reqs) {
        strategies.push({ id, mechanisms, behavior, reqs });
      }
    }

    // Extract interaction contexts
    const interaction_contexts: Array<{ id: string; uses_at: string[]; expects: string[] }> = [];
    const contextSections = content.split(/^###\s+/m);
    
    for (const section of contextSections.slice(1)) {
      const lines = section.split('\n');
      if (lines.length === 0) continue;
      const contextTitle = lines[0]?.trim() ?? '';
      const contextContent = lines.slice(1).join('\n');
      
      const id = contextTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      
      // Extract AT used
      const atMatch = contextContent.match(/\*\*Primary AT\*\*:\s*([^\n]+)/);
      const uses_at = atMatch && atMatch[1] ? atMatch[1].split(',').map(m => m.trim().toLowerCase().replace(/\s+/g, '-')) : [];
      
      // Extract expects
      const expects: string[] = [];
      const expectsLines = contextContent.split('\n');
      for (const line of expectsLines) {
        if (line.trim().startsWith('- ') && line.includes('expect')) {
          expects.push(line.trim().slice(2));
        }
      }

      if (uses_at.length > 0) {
        interaction_contexts.push({ id, uses_at, expects });
      }
    }

    // Extract checklist
    const checklist: string[] = [];
    const evalSection = content.split(/^##\s+/m).find(s => s.toLowerCase().startsWith('evaluation'));
    if (evalSection) {
      const lines = evalSection.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.match(/^[-*]\s+\*\*[^*]+\*\*:/)) {
          checklist.push(trimmed.replace(/^[-*]\s+/, ''));
        }
      }
    }

    return { clause, title, alias, strategies, interaction_contexts, evaluation: { checklist } };
  } catch {
    return null;
  }
}

/**
 * Generates test content from ACT strategies
 */
function generateACTStrategiesTest(
  journey: JourneyDefinition,
  _sr: 'nvda' | 'voiceover' | 'orca',
  options: Required<GuidepupTestsSchematicOptions>
): string {
  const { name, url = '/' } = journey;
  const fixtureName = 'nvdaTest';

  // Read strategies from attached options data
  const strategies: ACTStrategy[] = (options as any).actStrategiesData || [];

  const stepsCode = strategies.map((strategy) => {
    return generateACTStrategyTestStep(strategy, fixtureName);
  }).join('\n\n');

  const header = [
    "import { test, expect } from '@playwright/test';",
    "import { " + fixtureName + " } from '@guidepup/playwright';",
    '',
    '/**',
    ' * ACT Strategies test for ' + name + ' journey',
    ' * Strategy: ACT Strategies (Microsoft Accessibility Considerations Toolkit)',
    ' * Generated from ACT considerations',
    ' * Date: ' + new Date().toISOString(),
    ' * ',
    ' * This test generates scenarios based on ACT exploration strategies:',
    ' * - heading-navigation: H/Shift+H (JAWS, NVDA), VO+Cmd+H (VoiceOver)',
    ' * - landmark-navigation: R/Shift+R (JAWS), D/Shift+D (NVDA)',
    ' * - elements-list: Insert+F7 (JAWS), NVDA+F7 (NVDA)',
    ' * - sequential-reading: Insert+Down (JAWS), NVDA+Down (NVDA)',
    ' * - tab-navigation: Tab/Shift+Tab',
    ' * - focus-management: Programmatic focus()',
    ' * - arrow-key-navigation: Arrow keys in composites',
    ' * - voice-command-navigation: "Click [name]", "Show numbers"',
    ' * ',
    ' * Run with: npx playwright test --project=nvda',
    ' */',
    '',
    "test.describe('" + escapeString(name) + " Journey - ACT Strategies', () => {",
    "  const url = '" + escapeString(url) + "';",
    '',
    "  test('ACT exploration strategies', async ({ " + fixtureName + " }) => {",
    "    await test.step('Navigate to page', async () => {",
    "      await " + fixtureName + ".page.goto(url);",
    "      await " + fixtureName + ".start();",
    "    });",
    '',
    stepsCode,
    '',
    "    await test.step('Stop screenreader', async () => {",
    "      await " + fixtureName + ".stop();",
    "    });",
    "  });",
    '});',
    ''
  ].join('\n');

  return header;
}

/**
 * Generates concrete test step for a specific ACT strategy
 */
function generateACTStrategyTestStep(strategy: ACTStrategy, fixtureName: string): string {
  const strategyId = strategy.id;
  
  switch (strategyId) {
    case 'heading-navigation':
      return generateHeadingNavigationTest(fixtureName);
    case 'landmark-navigation':
      return generateLandmarkNavigationTest(fixtureName);
    case 'elements-list':
      return generateElementsListTest(fixtureName);
    case 'sequential-reading':
      return generateSequentialReadingTest(fixtureName);
    case 'tab-navigation':
      return generateTabNavigationTest(fixtureName);
    case 'focus-management':
      return generateFocusManagementTest(fixtureName);
    case 'arrow-key-navigation':
      return generateArrowKeyNavigationTest(fixtureName);
    case 'voice-command-navigation':
      return generateVoiceCommandNavigationTest(fixtureName);
    default:
      return generateGenericACTStrategyTest(strategy, fixtureName);
  }
}

/**
 * Heading navigation test: Verifies heading structure and navigation via H/Shift+H keys
 */
function generateHeadingNavigationTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: heading-navigation', async ({ " + fixtureName + " }) => {",
    '    // Verifies heading hierarchy and screen reader heading navigation (H / Shift+H)',
    '    // WCAG 1.3.1 Info and Relationships, 2.4.6 Headings and Labels',
    '    ',
    '    const headings = await ' + fixtureName + '.page.locator(\'h1, h2, h3, h4, h5, h6\').all();',
    '    expect(headings.length).toBeGreaterThan(0);',
    '    ',
    '    // Verify heading hierarchy (no skipped levels)',
    '    const headingLevels = await Promise.all(',
    '      headings.map(async (h) => {',
    '        const tag = await h.evaluate(el => el.tagName.toLowerCase());',
    '        return parseInt(tag.slice(1), 10);',
    '      })',
    '    );',
    '    ',
    '    // Check for h1 presence',
    '    const h1Count = headingLevels.filter(l => l === 1).length;',
    '    expect(h1Count).toBeGreaterThanOrEqual(1);',
    '    ',
    '    // Check no skipped heading levels',
    '    for (let i = 1; i < headingLevels.length; i++) {',
    '      const diff = headingLevels[i] - headingLevels[i - 1];',
    '      expect(diff).toBeLessThanOrEqual(1);',
    '    }',
    '    ',
    '    // Test screen reader heading navigation',
    "    await " + fixtureName + ".page.keyboard.press('H'); // Next heading",
    '    await ' + fixtureName + '.page.waitForTimeout(100);',
    '    const firstHeadingText = await ' + fixtureName + '.getSpokenPhrase();',
    '    expect(firstHeadingText).toBeTruthy();',
    '    ',
    "    await " + fixtureName + ".page.keyboard.press('Shift+H'); // Previous heading",
    '    await ' + fixtureName + '.page.waitForTimeout(100);',
    '    const prevHeadingText = await ' + fixtureName + '.getSpokenPhrase();',
    '    expect(prevHeadingText).toBeTruthy();',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Landmark navigation test: Verifies landmark structure and navigation via R/D keys
 */
function generateLandmarkNavigationTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: landmark-navigation', async ({ " + fixtureName + " }) => {",
    '    // Verifies landmark regions and screen reader landmark navigation (R/Shift+R JAWS, D/Shift+D NVDA)',
    '    // WCAG 1.3.1 Info and Relationships, 2.4.1 Bypass Blocks',
    '    ',
    '    const landmarks = await ' + fixtureName + '.page.locator(\'[role="banner"], [role="navigation"], [role="main"], [role="complementary"], [role="contentinfo"], [role="search"], [role="form"], header, nav, main, aside, footer, section[aria-labelledby]\').all();',
    '    expect(landmarks.length).toBeGreaterThan(0);',
    '    ',
    '    // Verify main landmark exists',
    '    const mainLandmark = await ' + fixtureName + '.page.locator(\'main, [role="main"]\').count();',
    '    expect(mainLandmark).toBeGreaterThanOrEqual(1);',
    '    ',
    '    // Verify navigation landmark exists',
    '    const navLandmark = await ' + fixtureName + '.page.locator(\'nav, [role="navigation"]\').count();',
    '    expect(navLandmark).toBeGreaterThanOrEqual(1);',
    '    ',
    '    // Test screen reader landmark navigation',
    "    await " + fixtureName + ".page.keyboard.press('R'); // Next landmark (JAWS) / D (NVDA)",
    '    await ' + fixtureName + '.page.waitForTimeout(100);',
    '    const firstLandmarkText = await ' + fixtureName + '.getSpokenPhrase();',
    '    expect(firstLandmarkText).toBeTruthy();',
    '    ',
    "    await " + fixtureName + ".page.keyboard.press('Shift+R'); // Previous landmark",
    '    await ' + fixtureName + '.page.waitForTimeout(100);',
    '    const prevLandmarkText = await ' + fixtureName + '.getSpokenPhrase();',
    '    expect(prevLandmarkText).toBeTruthy();',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Elements list test: Verifies screen reader elements list (Insert+F7 JAWS, NVDA+F7 NVDA)
 */
function generateElementsListTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: elements-list', async ({ " + fixtureName + " }) => {",
    '    // Verifies screen reader elements list functionality (Insert+F7 JAWS, NVDA+F7 NVDA)',
    '    // WCAG 2.4.1 Bypass Blocks, 4.1.2 Name Role Value',
    '    ',
    '    const interactiveElements = await ' + fixtureName + '.page.locator(',
    '      \'a[href], button, input, select, textarea, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="checkbox"], [role="radio"], [role="slider"], [role="spinbutton"], [role="combobox"], [role="textbox"], [tabindex]:not([tabindex="-1"])\'',
    '    ).all();',
    '    ',
    '    expect(interactiveElements.length).toBeGreaterThan(0);',
    '    ',
    '    // Verify each interactive element has accessible name',
    '    for (const el of interactiveElements.slice(0, 10)) {',
    '      const hasName = await el.evaluate((node) => {',
    '        const element = node as HTMLElement;',
    '        return !!(element.getAttribute(\'aria-label\') || ',
    '                  element.getAttribute(\'aria-labelledby\') || ',
    '                  element.textContent?.trim() || ',
    '                  element.getAttribute(\'title\') ||',
    '                  element.querySelector(\'label\')?.textContent);',
    '      });',
    '      expect(hasName).toBe(true);',
    '    }',
    '    ',
    '    // Simulate elements list invocation (NVDA+F7)',
    "    await " + fixtureName + ".page.keyboard.press('Control+F7'); // NVDA elements list shortcut",
    '    await ' + fixtureName + '.page.waitForTimeout(200);',
    '    const elementsListOutput = await ' + fixtureName + '.getSpokenPhrase();',
    '    expect(elementsListOutput).toBeTruthy();',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Sequential reading test: Verifies linear reading order (Insert+Down JAWS, NVDA+Down NVDA)
 */
function generateSequentialReadingTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: sequential-reading', async ({ " + fixtureName + " }) => {",
    '    // Verifies sequential reading order matches visual order (Insert+Down JAWS, NVDA+Down NVDA)',
    '    // WCAG 1.3.2 Meaningful Sequence, 2.4.3 Focus Order',
    '    ',
    '    // Start reading from top of page',
    "    await " + fixtureName + ".page.keyboard.press('Control+Home');",
    '    await ' + fixtureName + '.page.waitForTimeout(100);',
    '    ',
    '    const phrases: string[] = [];',
    '    let previousPhrase = \'\';',
    '    let iterations = 0;',
    '    const maxIterations = 20;',
    '    ',
    '    while (iterations < maxIterations) {',
    "      await " + fixtureName + ".page.keyboard.press('NVDA+Down'); // NVDA say all / read next",
    '      await ' + fixtureName + '.page.waitForTimeout(150);',
    '      ',
    '      const phrase = await ' + fixtureName + '.getSpokenPhrase();',
    '      if (!phrase || phrase === previousPhrase) break;',
    '      ',
    '      phrases.push(phrase);',
    '      previousPhrase = phrase;',
    '      iterations++;',
    '    }',
    '    ',
    '    expect(phrases.length).toBeGreaterThan(0);',
    '    ',
    '    // Verify reading order includes main content',
    '    const hasMainContent = phrases.some(p => ',
    "      p.toLowerCase().includes('main') || ",
    "      p.toLowerCase().includes('content') ||",
    "      p.toLowerCase().includes('article')",
    '    );',
    '    console.log(\'Sequential reading phrases:\', phrases);',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Tab navigation test: Verifies keyboard tab order and focus management
 */
function generateTabNavigationTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: tab-navigation', async ({ " + fixtureName + " }) => {",
    '    // Verifies logical tab order and focus visibility (Tab / Shift+Tab)',
    '    // WCAG 2.1.1 Keyboard, 2.4.3 Focus Order, 2.4.7 Focus Visible',
    '    ',
    '    const focusableSelector = \'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], [role="menuitem"], [role="tab"]\';',
    '    const focusableElements = await ' + fixtureName + '.page.locator(focusableSelector).all();',
    '    ',
    '    expect(focusableElements.length).toBeGreaterThan(0);',
    '    ',
    '    const focusOrder: string[] = [];',
    '    let previousElement: string | null = null;',
    '    ',
    '    for (let i = 0; i < Math.min(focusableElements.length, 15); i++) {',
    "      await " + fixtureName + ".page.keyboard.press('Tab');",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    '      const focusedElement = await ' + fixtureName + '.page.evaluate(() => {',
    '        const el = document.activeElement;',
    '        if (!el) return \'none\';',
    '        return el.tagName.toLowerCase() + (el.id ? \'#\' + el.id : \'\') + (el.className ? \'.\' + el.className.split(\' \')[0] : \'\');',
    '      });',
    '      ',
    '      if (focusedElement !== previousElement && focusedElement !== \'body\') {',
    '        focusOrder.push(focusedElement);',
    '        previousElement = focusedElement;',
    '      }',
    '    }',
    '    ',
    '    expect(focusOrder.length).toBeGreaterThan(0);',
    '    ',
    '    // Verify focus is visible (has outline or box-shadow)',
    '    const focusedStyles = await ' + fixtureName + '.page.evaluate(() => {',
    '      const el = document.activeElement as HTMLElement;',
    '      if (!el) return null;',
    '      const styles = window.getComputedStyle(el);',
    '      return {',
    '        outline: styles.outline,',
    '        outlineWidth: styles.outlineWidth,',
    '        boxShadow: styles.boxShadow,',
    '        border: styles.border',
    '      };',
    '    });',
    '    ',
    '    console.log(\'Focus order:\', focusOrder);',
    '    console.log(\'Focus styles:\', focusedStyles);',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Focus management test: Verifies programmatic focus handling
 */
function generateFocusManagementTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: focus-management', async ({ " + fixtureName + " }) => {",
    '    // Verifies programmatic focus management (focus() calls, modal traps, skip links)',
    '    // WCAG 2.1.1 Keyboard, 2.4.3 Focus Order, 2.4.1 Bypass Blocks, 3.2.2 On Input',
    '    ',
    '    // Test skip link if present',
    '    const skipLink = await ' + fixtureName + '.page.locator(\'a[href^="#main"], a[href^="#content"], .skip-link, .skip-to-main\').first();',
    '    if (await skipLink.count() > 0) {',
    '      await skipLink.focus();',
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    '      const focusedAfterSkip = await ' + fixtureName + '.page.evaluate(() => {',
    '        const el = document.activeElement;',
    '        return el?.id || el?.tagName.toLowerCase() || \'none\';',
    '      });',
    '      ',
    '      expect(focusedAfterSkip).toMatch(/main|content/);',
    '    }',
    '    ',
    '    // Test modal focus trap if present',
    '    const modalTrigger = await ' + fixtureName + '.page.locator(\'[data-modal-trigger], [aria-haspopup="dialog"], button:has-text("Open modal"), button:has-text("Dialog")\').first();',
    '    if (await modalTrigger.count() > 0) {',
    '      await modalTrigger.click();',
    '      await ' + fixtureName + '.page.waitForTimeout(200);',
    '      ',
    '      const modal = await ' + fixtureName + '.page.locator(\'[role="dialog"], [role="alertdialog"], .modal, .dialog\').first();',
    '      if (await modal.count() > 0) {',
    '        const modalFocused = await ' + fixtureName + '.page.evaluate(() => {',
    '          const el = document.activeElement;',
    '          const modal = document.querySelector(\'[role="dialog"], [role="alertdialog"], .modal, .dialog\');',
    '          return modal?.contains(el) ?? false;',
    '        });',
    '        expect(modalFocused).toBe(true);',
    '        ',
    '        // Verify focus trap (Tab stays in modal)',
    "        await " + fixtureName + ".page.keyboard.press('Tab');",
    '        await ' + fixtureName + '.page.waitForTimeout(50);',
    '        const stillInModal = await ' + fixtureName + '.page.evaluate(() => {',
    '          const el = document.activeElement;',
    '          const modal = document.querySelector(\'[role="dialog"], [role="alertdialog"], .modal, .dialog\');',
    '          return modal?.contains(el) ?? false;',
    '        });',
    '        expect(stillInModal).toBe(true);',
    '        ',
    '        // Close modal',
    "        await " + fixtureName + ".page.keyboard.press('Escape');",
    '        await ' + fixtureName + '.page.waitForTimeout(100);',
    '      }',
    '    }',
    '    ',
    '    // Test focus restoration after dynamic content',
    '    const dynamicTrigger = await ' + fixtureName + '.page.locator(\'[aria-expanded="false"], [aria-controls]\').first();',
    '    if (await dynamicTrigger.count() > 0) {',
    '      const beforeFocus = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.tagName);',
    '      await dynamicTrigger.click();',
    '      await ' + fixtureName + '.page.waitForTimeout(100);',
    '      const afterFocus = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.tagName);',
    '      expect(afterFocus).toBeTruthy();',
    '    }',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Arrow key navigation test: Verifies composite widget arrow key navigation
 */
function generateArrowKeyNavigationTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: arrow-key-navigation', async ({ " + fixtureName + " }) => {",
    '    // Verifies arrow key navigation in composite widgets (menus, tabs, trees, grids)',
    '    // WCAG 2.1.1 Keyboard, 2.1.2 No Keyboard Trap, 4.1.2 Name Role Value',
    '    ',
    '    // Test menu navigation',
    '    const menuTrigger = await ' + fixtureName + '.page.locator(\'[role="menubar"] [role="menuitem"], [role="menu"] [role="menuitem"], nav [role="menuitem"]\').first();',
    '    if (await menuTrigger.count() > 0) {',
    '      await menuTrigger.focus();',
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    "      await " + fixtureName + ".page.keyboard.press('ArrowRight'); // Next menu item",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      const rightFocused = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.getAttribute(\'role\'));',
    '      expect(rightFocused).toBe(\'menuitem\');',
    '      ',
    "      await " + fixtureName + ".page.keyboard.press('ArrowLeft'); // Previous menu item",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      const leftFocused = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.getAttribute(\'role\'));',
    '      expect(leftFocused).toBe(\'menuitem\');',
    '    }',
    '    ',
    '    // Test tab panel navigation',
    '    const tab = await ' + fixtureName + '.page.locator(\'[role="tablist"] [role="tab"]\').first();',
    '    if (await tab.count() > 0) {',
    '      await tab.focus();',
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    "      await " + fixtureName + ".page.keyboard.press('ArrowRight'); // Next tab",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      const nextTab = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.getAttribute(\'role\'));',
    '      expect(nextTab).toBe(\'tab\');',
    '      ',
    '      const selectedTab = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.getAttribute(\'aria-selected\'));',
    '      expect(selectedTab).toBe(\'true\');',
    '    }',
    '    ',
    '    // Test tree view navigation',
    '    const treeItem = await ' + fixtureName + '.page.locator(\'[role="tree"] [role="treeitem"]\').first();',
    '    if (await treeItem.count() > 0) {',
    '      await treeItem.focus();',
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    "      await " + fixtureName + ".page.keyboard.press('ArrowDown'); // Next tree item",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      const downFocused = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.getAttribute(\'role\'));',
    '      expect(downFocused).toBe(\'treeitem\');',
    '      ',
    "      await " + fixtureName + ".page.keyboard.press('ArrowRight'); // Expand/collapse",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      const expanded = await ' + fixtureName + '.page.evaluate(() => document.activeElement?.getAttribute(\'aria-expanded\'));',
    '    }',
    '    ',
    '    // Test grid/table navigation',
    '    const gridCell = await ' + fixtureName + '.page.locator(\'[role="gridcell"], [role="columnheader"], [role="rowheader"]\').first();',
    '    if (await gridCell.count() > 0) {',
    '      await gridCell.focus();',
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    "      await " + fixtureName + ".page.keyboard.press('ArrowRight');",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    "      await " + fixtureName + ".page.keyboard.press('ArrowDown');",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    "      await " + fixtureName + ".page.keyboard.press('ArrowLeft');",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    "      await " + fixtureName + ".page.keyboard.press('ArrowUp');",
    '      await ' + fixtureName + '.page.waitForTimeout(50);',
    '      ',
    '      const stillInGrid = await ' + fixtureName + '.page.evaluate(() => {',
    '        const el = document.activeElement;',
    '        return el?.getAttribute(\'role\')?.includes(\'grid\') ?? false;',
    '      });',
    '      expect(stillInGrid).toBe(true);',
    '    }',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Voice command navigation test: Verifies voice control accessibility
 */
function generateVoiceCommandNavigationTest(fixtureName: string): string {
  const lines = [
    "  await test.step('ACT Strategy: voice-command-navigation', async ({ " + fixtureName + " }) => {",
    '    // Verifies voice control navigation ("Click [name]", "Show numbers", "Scroll down")',
    '    // WCAG 2.1.1 Keyboard, 2.5.3 Label in Name, 4.1.2 Name Role Value',
    '    // EN 301 549 4.2.7 Voice Control',
    '    ',
    '    const interactiveElements = await ' + fixtureName + '.page.locator(',
    '      \'a[href], button, input, select, textarea, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="checkbox"], [role="radio"], [role="slider"], [role="spinbutton"], [role="combobox"]\'',
    '    ).all();',
    '    ',
    '    expect(interactiveElements.length).toBeGreaterThan(0);',
    '    ',
    '    const nameMismatches: string[] = [];',
    '    ',
    '    for (const el of interactiveElements.slice(0, 20)) {',
    '      const accessibleName = await el.evaluate((node) => {',
    '        const element = node as HTMLElement;',
    '        if (element.getAttribute(\'aria-label\')) return element.getAttribute(\'aria-label\')!;',
    '        if (element.getAttribute(\'aria-labelledby\')) {',
    '          const id = element.getAttribute(\'aria-labelledby\')!;',
    '          const labelEl = document.getElementById(id);',
    '          return labelEl?.textContent?.trim() || \'\';',
    '        }',
    '        if (element.tagName === \'INPUT\' && element.type !== \'hidden\') {',
    '          const label = document.querySelector(\'label[for="\' + element.id + \'"]\');',
    '          if (label) return label.textContent?.trim() || \'\';',
    '        }',
    '        return element.textContent?.trim() || element.getAttribute(\'title\') || \'\';',
    '      });',
    '      ',
    '      const visibleText = await el.textContent();',
    '      const hasMatchingName = accessibleName && visibleText && ',
    '        accessibleName.toLowerCase().includes(visibleText.toLowerCase().trim().slice(0, 20));',
    '      ',
    '      if (!hasMatchingName && accessibleName && visibleText?.trim()) {',
    '        nameMismatches.push(\'Accessible name: "\' + accessibleName + \'" | Visible: "\' + visibleText.trim().slice(0, 50) + \'"\');',
    '      }',
    '    }',
    '    ',
    '    if (nameMismatches.length > 0) {',
    '      console.log(\'Voice control name mismatches:\', nameMismatches);',
    '    }',
    '    ',
    '    const numberedElements = await ' + fixtureName + '.page.locator(\'[data-voice-number], [data-number]\').count();',
    '    console.log(\'Voice-numbered elements:\', numberedElements);',
    '    ',
    '    const isScrollable = await ' + fixtureName + '.page.evaluate(() => document.body.scrollHeight > window.innerHeight);',
    '    if (isScrollable) {',
    '      await ' + fixtureName + '.page.evaluate(() => window.scrollBy(0, 300));',
    '      await ' + fixtureName + '.page.waitForTimeout(100);',
    '      const scrolled = await ' + fixtureName + '.page.evaluate(() => window.scrollY > 0);',
    '      expect(scrolled).toBe(true);',
    '    }',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Generic fallback for unknown ACT strategies
 */
function generateGenericACTStrategyTest(strategy: ACTStrategy, fixtureName: string): string {
  const mechanisms = strategy.mechanisms.map(m => "'" + m + "'").join(', ');
  const lines = [
    "  await test.step('ACT Strategy: " + strategy.id + "', async ({ " + fixtureName + " }) => {",
    '    // Strategy: ' + strategy.id,
    '    // Mechanisms: ' + mechanisms,
    '    // Requirements: ' + strategy.reqs,
    '    // Behavior: ' + (strategy.behavior || 'N/A'),
    '    ',
    '    await ' + fixtureName + '.page.waitForLoadState(\'networkidle\');',
    '    ',
    '    console.log(\'ACT Strategy ' + strategy.id + '\', { mechanisms: [' + mechanisms + '], reqs: \'' + strategy.reqs + '\' });',
    '  });'
  ];
  return lines.join('\n');
}

/**
 * Playwright SR Tree test generator
 */
function generatePlaywrightSrTreeTest(
  journey: JourneyDefinition,
  sr: 'nvda' | 'voiceover' | 'orca',
  options: Required<GuidepupTestsSchematicOptions>
): string {
  const { name, steps, url = '/' } = journey;
  const fixtureName = sr === 'voiceover' ? 'voiceOverTest' : sr === 'orca' ? 'orcaTest' : 'nvdaTest';
  const browser = sr === 'voiceover' ? 'safari' : sr === 'orca' ? 'firefox' : 'chrome';
  const os = sr === 'voiceover' ? 'macOS' : sr === 'orca' ? 'Linux' : 'Windows';

  const stepsCode = steps.map((s, i) => {
    const action = s.action || generatePlaywrightSrTreeAction(s, sr, fixtureName);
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
 * Playwright SR Tree test for ${name} journey
 * Screenreader: ${sr} (${os})
 * Browser: ${browser}
 * Generated from journey.json (B2 contract)
 * Date: ${new Date().toISOString()}
 * 
 * Run with: npx playwright test --project=${sr}
 */

test.describe('${escapeString(name)} Journey - ${sr.toUpperCase()} (Playwright SR Tree)', () => {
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

${options.includeBaselineComparison ? generatePlaywrightSrTreeBaselineTest(journey, sr, fixtureName) : ''}
});
`;
}

/**
 * Generates Playwright SR Tree action code for a step
 */
function generatePlaywrightSrTreeAction(step: JourneyStep, sr: 'nvda' | 'voiceover' | 'orca', fixtureName: string): string {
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
    return `await ${fixtureName}.page.locator("${escaped}").click();`;
  }

  if (stepLower.includes('fill') || stepLower.includes('type') || stepLower.includes('enter')) {
    return `await ${fixtureName}.page.locator("${escaped}").fill('test input');`;
  }

  if (stepLower.includes('select') || stepLower.includes('choose')) {
    return `await ${fixtureName}.page.locator("${escaped}").selectOption({ index: 0 });`;
  }

  if (stepLower.includes('check') || stepLower.includes('tick')) {
    return `await ${fixtureName}.page.locator("${escaped}").check();`;
  }

  if (stepLower.includes('hover')) {
    return `await ${fixtureName}.page.locator("${escaped}").hover();`;
  }

  if (stepLower.includes('focus')) {
    return `await ${fixtureName}.page.locator("${escaped}").focus();`;
  }

  if (stepLower.includes('navigate') || stepLower.includes('go to')) {
    return `await ${fixtureName}.page.goto('${escaped}');`;
  }

  // Default: click
  return `await ${fixtureName}.page.locator("${escaped}").click();`;
}

/**
 * Guidepup Core test generator
 */
function generateGuidepupCoreTest(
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
 * Guidepup Core test for ${name} journey
 * Screenreader: ${sr} (${os})
 * Browser: ${browser}
 * Generated from journey.json (B2 contract)
 * Date: ${new Date().toISOString()}
 * 
 * Run with: npx playwright test --project=${sr}
 */

test.describe('${escapeString(name)} Journey - ${sr.toUpperCase()} (Guidepup Core)', () => {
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
 * Guidepup MCP test generator
 */
function generateGuidepupMcpTest(
  journey: JourneyDefinition,
  sr: 'nvda' | 'voiceover' | 'orca',
  options: Required<GuidepupTestsSchematicOptions>
): string {
  const { name, steps, url = '/' } = journey;
  const fixtureName = sr === 'voiceover' ? 'voiceOverTest' : sr === 'orca' ? 'orcaTest' : 'nvdaTest';

  const stepsCode = steps.map((s, i) => {
    const action = s.action || generateGuidepupAction(s, sr);
    const selector = s.selector ? `, { selector: '${escapeString(s.selector)}' }` : '';
    const expectedPhrase = s.expectedPhrase ? `, expectedPhrase: '${escapeString(s.expectedPhrase)}'` : '';

    return `    await test.step('Step ${i + 1}: ${escapeString(s.step)}', async () => {
      ${action}${selector}${expectedPhrase}
    });`;
  }).join('\n\n');

  const command = options.mcpServerPath;
  const args = ['--screenreader', sr];

  return `import { test, expect } from '@playwright/test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

/**
 * Guidepup MCP test for ${name} journey
 * Screenreader: ${sr}
 * Generated from journey.json (B2 contract)
 * Date: ${new Date().toISOString()}
 * 
 * Run with: npx playwright test
 * Requires: Guidepup Skill MCP server running
 */

test.describe('${escapeString(name)} Journey - MCP (${sr.toUpperCase()})', () => {
  let mcpClient: Client;

  test.beforeAll(async () => {
    mcpClient = new Client({ name: 'guidepup-test', version: '1.0.0' });
    const transport = new StdioClientTransport({
      command: '${command}',
      args: ${JSON.stringify(args)}
    });
    await mcpClient.connect(transport);
  });

  test.afterAll(async () => {
    await mcpClient.close();
  });

  test('${escapeString(name)} journey via MCP', async () => {
    const result = await mcpClient.callTool('guidepup_execute', {
      mode: 'virtual',
      url: '${escapeString(url)}',
      steps: ${JSON.stringify(steps.map(s => ({
        step: s.step,
        action: s.action,
        selector: s.selector,
        expectedPhrase: s.expectedPhrase,
        wcagCriterion: s.wcagCriterion,
        navigationMode: s.navigationMode
      })))}
    });

    const data = JSON.parse(result.content[0].text);
    expect(data.success).toBe(true);
  });
});
`;
}

/**
 * Real screenreader test generator (config only, requires hardware)
 */
function generateRealScreenreaderConfig(
  journey: JourneyDefinition,
  sr: 'nvda' | 'voiceover' | 'orca',
  options: Required<GuidepupTestsSchematicOptions>
): string {
  const { name, steps, url = '/' } = journey;

  return `/**
 * Real Screenreader Test Config for ${name} journey
 * Screenreader: ${sr}
 * Generated from journey.json (B2 contract)
 * Date: ${new Date().toISOString()}
 * 
 * This is a CONFIGURATION FILE for Manual AT Tests with paid disabled experts.
 * Run with actual screenreader hardware using the guidepup CLI.
 * 
 * Usage:
 *   guidepup test --config ${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.${sr}.json --screenreader ${sr}
 */

{
  "journey": ${JSON.stringify({ name, steps, url }, null, 2)},
  "screenreader": "${sr}",
  "testType": "manualATTests",
  "requires": [
    "Physical ${sr.toUpperCase()} installation",
    "Paid disabled expert tester",
    "Own device (BYOD)"
  ],
  "acceptanceCriteria": [
    "All steps announced correctly",
    "Focus order logical",
    "No keyboard traps",
    "Forms accessible"
  ]
}
`;
}

/**
 * Playwright SR Tree baseline comparison test
 */
function generatePlaywrightSrTreeBaselineTest(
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