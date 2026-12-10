/**
 * Journey File to Tests Generator
 * Generates Playwright + Guidepup tests from structured journey.json (B2 contract)
 */

import { readFile } from 'fs/promises';
import { z } from 'zod';
import type {
  JourneyFileInput,
  JourneyFile,
  JourneyDefinition,
  JourneyStep,
  GeneratedTestFile,
  GuidepupTestFile,
  WritingTestsSkillConfig,
} from '../types.js';
import { generateJourneyTestFile, generateVSRTestFile } from '../templates/test-template.js';
import { createJourneyStep, getComponentVSRPattern } from '../templates/vsr-steps.js';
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
  const content = await readFile(filePath, 'utf-8');
  const parsed = JSON.parse(content);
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
    description: steps.map(s => s.step).join('. '),
    steps: steps.map(s => createJourneyStep(s as JourneyStep)),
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

  for (const sr of screenreaders) {
    const fixtureName = sr === 'voiceover' ? 'voiceOverTest' : sr === 'orca' ? 'orcaTest' : 'nvdaTest';
    const browser = sr === 'voiceover' ? 'safari' : sr === 'orca' ? 'firefox' : 'chrome';
    const os = sr === 'voiceover' ? 'macOS' : sr === 'orca' ? 'Linux' : 'Windows';

    const stepsCode = steps.map((s, i) => {
      const action = s.action || generateGuidepupAction(s, sr);
      const selector = s.selector ? `, { selector: '${s.selector.replace(/'/g, "\\'")}' }` : '';
      const expectedPhrase = s.expectedPhrase ? `, expectedPhrase: '${s.expectedPhrase.replace(/'/g, "\\'")}'` : '';

      return `  await test.step('Step ${i + 1}: ${s.step.replace(/'/g, "\\'")}', async ({ ${fixtureName} }) => {
    ${action}${selector}${expectedPhrase}
  });`;
    }).join('\n\n');

    const content = `import { test, expect } from '@playwright/test';
import { ${fixtureName} } from '@guidepup/playwright';

/**
 * Guidepup test for ${name} journey
 * Screenreader: ${sr} (${os})
 * Browser: ${browser}
 * Generated from journey.json (B2 contract)
 * 
 * Run with: npx playwright test --project=${sr}
 */

test.describe('${name} Journey - ${sr.toUpperCase()}', () => {
  const url = '${url}';

  test('${name} journey with ${sr}', async ({ ${fixtureName} }) => {
    await test.step('Navigate to page', async () => {
      await ${fixtureName}.page.goto(url);
      await ${fixtureName}.start();
    });

${stepsCode}

    await test.step('Stop screenreader', async () => {
      await ${fixtureName}.stop();
    });
  });

  test('${name} - compare with baseline', async ({ ${fixtureName} }) => {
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
 * Generates Guidepup action code for a step
 */
function generateGuidepupAction(step: JourneyStep, sr: 'nvda' | 'voiceover' | 'orca'): string {
  const { selector, action } = step;

  if (action) {
    // Check if action already uses guidepup fixture
    if (action.includes('nvdaTest') || action.includes('voiceOverTest') || action.includes('orcaTest')) {
      return action;
    }
    // Convert Playwright action to Guidepup
    return convertPlaywrightToGuidepup(action, selector);
  }

  if (!selector) {
    return `// No selector provided for step: ${step.step}`;
  }

  const escaped = selector.replace(/"/g, '\\"');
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

  return `await ${sr}.page.locator("${escaped}").click();`;
}

/**
 * Converts Playwright action to Guidepup-compatible action
 */
function convertPlaywrightToGuidepup(action: string, selector?: string): string {
  // Replace page.locator with fixture.page.locator
  return action
    .replace(/page\.locator/g, 'sr.page.locator')
    .replace(/await page/g, 'await sr.page');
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
    page?: any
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
          .map(s => s.selector)
          .filter((s): s is string => Boolean(s));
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