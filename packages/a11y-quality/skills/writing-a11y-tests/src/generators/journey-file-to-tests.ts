/**
 * Journey File to Tests Generator
 * Generates Playwright + Guidepup tests from structured journey.json
 */

import { readFile } from 'fs/promises';
import { z } from 'zod';
import type {
  JourneyFileInput,
  JourneyDefinition,
  JourneyStep,
  GeneratedTestFile,
  GuidepupTestFile,
  WritingTestsSkillConfig,
} from '../types.js';
import type { Page } from '@playwright/test';
import { generateJourneyTestFile, generateVSRTestFile } from '../templates/test-template.js';
import { createJourneyStep } from '../templates/vsr-steps.js';
import {
  escapeForJSString,
  escapeForSelector,
  escapeForStepName,
  escapeForTestName,
  escapeForURL,
  generateStepAction,
  resolveSafePath,
} from '@bit-a11y/a11y-quality-shared';
import { SelectorValidator } from '../validators/selector-validator.js';

/**
 * Schema for journey.json file validation
 */
const JourneyStepSchema = z.object({
  step: z.string(),
  action: z.string().optional(),
  selector: z.string().optional(),
  expectedPhrase: z.string().optional(),
  wcagCriterion: z.string().optional(),
  navigationMode: z.enum(['tab', 'virtual-cursor', 'screenreader-cursor', 'touch-swipe']).optional(),
  componentType: z.string().optional(),
});

const JourneyDefinitionSchema = z.object({
  name: z.string(),
  steps: z.array(JourneyStepSchema),
  manualDevTests: z.boolean(),
  manualATTests: z.boolean(),
  url: z.string().optional(),
  wcagCriteria: z.array(z.string()).optional(),
});

const JourneyFileSchema = z.object({
  version: z.literal('1.0'),
  journeys: z.array(JourneyDefinitionSchema),
  criticalFlows: z.array(z.string()),
});

export type ValidatedJourneyFile = z.infer<typeof JourneyFileSchema>;

/**
 * Loads and validates a journey.json file
 */
export async function loadJourneyFile(filePath: string): Promise<ValidatedJourneyFile> {
  const content = await readFile(await resolveSafePath(filePath), 'utf-8');
  const parsed = JSON.parse(content) as unknown;
  return JourneyFileSchema.parse(parsed);
}

/**
 * Generates Playwright tests from a JourneyDefinition
 */
export function generatePlaywrightTestsFromJourney(
  journey: JourneyDefinition,
  config: WritingTestsSkillConfig
): GeneratedTestFile[] {
  const files: GeneratedTestFile[] = [];
  const { name, steps, wcagCriteria, url = '/' } = journey;

  // Convert to ParsedJourney format for existing template
  const parsedJourney = {
    name,
    description: steps.map(step => step.step).join('. '),
    steps: steps.map(step => createJourneyStep(step)),
    wcagCriteria: wcagCriteria || [],
    screenreader: 'vsr' as const,
    url,
  };

  // Main journey test file
  const journeyContent = generateJourneyTestFile(parsedJourney, config);
  const journeyFileName = `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.journey.spec.ts`;

  files.push({
    path: `${config.output.journeysDir}/${journeyFileName}`,
    content: journeyContent,
    type: 'journey',
  });

  // Separate VSR file if configured
  if (config.vsr.enabled && config.vsr.separateFile && config.vsr.generateSeparateVSRFile) {
    const vsrContent = generateVSRTestFile(parsedJourney, config);
    const vsrFileName = `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.vsr.spec.ts`;

    files.push({
      path: `${config.output.vsrDir}/${vsrFileName}`,
      content: vsrContent,
      type: 'vsr',
    });
  }

  return files;
}

/**
 * Generates Guidepup tests for real screen readers (NVDA, VoiceOver, Orca)
 */
export function generateGuidepupTestsFromJourney(
  journey: JourneyDefinition,
  config: WritingTestsSkillConfig,
  screenreaders: ('nvda' | 'voiceover' | 'orca')[]
): GuidepupTestFile[] {
  const files: GuidepupTestFile[] = [];
  const { name, steps, url = '/' } = journey;
  const testName = name.replace(/[^a-zA-Z0-9]/g, '');
  const safeName = escapeForTestName(name);
  const safeUrl = escapeForURL(url);

  for (const sr of screenreaders) {
    const fixtureName = sr === 'voiceover' ? 'voiceOverTest' : sr === 'orca' ? 'orcaTest' : 'nvdaTest';
    const browser = sr === 'voiceover' ? 'safari' : sr === 'orca' ? 'firefox' : 'chrome';
    const os = sr === 'voiceover' ? 'macOS' : sr === 'orca' ? 'Linux' : 'Windows';

    const stepsCode = steps.map((step, index) => {
      // Generate code from structured fields only. Raw action strings from
      // journey files are never interpolated as executable code.
      const action = generateGuidepupAction({ ...step, action: undefined }, sr);
      const selector = step.selector ? `, { selector: '${escapeForSelector(step.selector)}' }` : '';
      const expectedPhrase = step.expectedPhrase ? `, expectedPhrase: '${escapeForJSString(step.expectedPhrase)}'` : '';

      return `  await test.step('Step ${index + 1}: ${escapeForStepName(step.step)}', async ({ ${fixtureName} }) => {
    ${action}${selector}${expectedPhrase}
  });`;
    }).join('\n\n');

    const content = `import { test, expect } from '@playwright/test';
import { ${fixtureName} } from '@guidepup/playwright';

/**
 * Guidepup test for ${safeName} journey
 * Screenreader: ${sr} (${os})
 * Browser: ${browser}
 * Generated from journey.json
 * 
 * Run with: npx playwright test --project=${sr}
 */

test.describe('${safeName} Journey - ${sr.toUpperCase()}', () => {
  const url = '${safeUrl}';

  test('${safeName} journey with ${sr}', async ({ ${fixtureName} }) => {
    await test.step('Navigate to page', async () => {
      await ${fixtureName}.page.goto(url);
      await ${fixtureName}.start();
    });

${stepsCode}

    await test.step('Stop screenreader', async () => {
      await ${fixtureName}.stop();
    });
  });

  test('${safeName} - compare with baseline', async ({ ${fixtureName} }) => {
    await ${fixtureName}.page.goto(url);
    await ${fixtureName}.start();

    // This test compares spoken phrases with baseline
    // Baseline must be created first with: npx tsx ... save-baseline
    const phrases = await ${fixtureName}.getSpokenPhrases();
    
    // Baseline comparison would be done here
    console.log('Spoken phrases:', phrases);
    
    await ${fixtureName}.stop();
  });
});
`;

    const fileName = `${testName.toLowerCase()}-${sr}.spec.ts`;
    files.push({
      path: `guidepup/${sr}/${fileName}`,
      content,
      screenreader: sr,
      type: 'guidepup',
    });
  }

  return files;
}

/**
 * Converts Playwright action to Guidepup-compatible action
 */
function convertPlaywrightToGuidepup(action: string, _selector?: string): string {
  // Replace page.locator with fixture.page.locator
  return action
    .replace(/page\.locator/g, 'sr.page.locator')
    .replace(/await page/g, 'await sr.page');
}

/**
 * Generates Guidepup action code for a step
 * Uses shared utility with Guidepup fixture prefix and action converter
 */
function generateGuidepupAction(
  step: JourneyStep,
  sr: 'nvda' | 'voiceover' | 'orca'
): string {
  const prefix = `${sr}.page`;
  return generateStepAction(step, prefix, '', convertPlaywrightToGuidepup);
}

/**
 * Main generator class for journey-file input
 */
export class JourneyFileToTestsGenerator {
  private config: WritingTestsSkillConfig;
  private validator: SelectorValidator;

  constructor(config: WritingTestsSkillConfig) {
    this.config = config;
    this.validator = new SelectorValidator(config);
  }

  /**
   * Generates all test files from a journey.json file
   */
  async generate(
    input: JourneyFileInput,
    page?: Page
  ): Promise<{ playwright: GeneratedTestFile[]; guidepup: GuidepupTestFile[]; warnings: string[] }> {
    const warnings: string[] = [];

    // Load and validate journey file
    const journeyFile = await loadJourneyFile(input.filePath);

    const playwrightFiles: GeneratedTestFile[] = [];
    const guidepupFiles: GuidepupTestFile[] = [];

    // Determine which screenreaders to generate for
    const screenreaders: ('nvda' | 'voiceover' | 'orca')[] = ['nvda', 'voiceover'];
    // Orca is experimental - only if explicitly configured via env var
    if (process.env['INCLUDE_ORCA'] === 'true') {
      screenreaders.push('orca');
    }

    for (const journey of journeyFile.journeys) {
      // Generate Playwright tests
      const pwFiles = generatePlaywrightTestsFromJourney(journey, this.config);
      playwrightFiles.push(...pwFiles);

      // Generate Guidepup tests for each screenreader
      const gpFiles = generateGuidepupTestsFromJourney(journey, this.config, screenreaders);
      guidepupFiles.push(...gpFiles);

      // Validate selectors if page provided
      if (page && this.config.selectorValidation.enabled) {
        const selectors = journey.steps
          .map(step => step.selector)
          .filter((selector): selector is string => Boolean(selector));
        if (selectors.length > 0) {
          const validationResults = await this.validator.validateSelectors(selectors, page);
          for (const result of validationResults) {
            if (!result.valid) {
              warnings.push(`Journey "${journey.name}" - Selector "${result.selector}": ${result.warnings.join('; ')}`);
            }
          }
        }
      }
    }

    return { playwright: playwrightFiles, guidepup: guidepupFiles, warnings };
  }
}

/**
 * Creates a journey-file-to-tests generator instance
 */
export function createJourneyFileToTestsGenerator(config: WritingTestsSkillConfig): JourneyFileToTestsGenerator {
  return new JourneyFileToTestsGenerator(config);
}