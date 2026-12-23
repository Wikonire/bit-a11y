/**
 * Code to Tests Generator
 * Generates Playwright accessibility tests from component code/selectors
 */

import type { GenerationInput, CodeInput, GeneratedTestFile, WritingTestsSkillConfig, GenerationResult } from '../types.js';
import type { Page } from '@playwright/test';
import { generateComponentTestFile } from '../templates/test-template.js';
import { escapeForJSString, escapeForTestName, escapeForURL, rankSelectors } from '@bit-a11y/a11y-quality-shared';
import { SelectorValidator } from '../validators/selector-validator.js';

/**
 * Generates test files from CodeInput
 */
export class CodeToTestsGenerator {
  private config: WritingTestsSkillConfig;
  private validator: SelectorValidator;

  constructor(config: WritingTestsSkillConfig) {
    this.config = config;
    this.validator = new SelectorValidator(config);
  }

  /**
   * Generates test files for a component
   */
  async generate(input: GenerationInput, page?: Page): Promise<GeneratedTestFile[]> {
    if (input.type !== 'code') {
      throw new Error('CodeToTestsGenerator expects CodeInput');
    }

    const codeInput = input;
    const files: GeneratedTestFile[] = [];
    const warnings: string[] = [];

    // Validate selectors if page provided
    if (page && this.config.selectorValidation.enabled) {
      const validationResults = await this.validator.validateSelectors(codeInput.selectors, page);
      for (const result of validationResults) {
        if (!result.valid) {
          warnings.push(`Selector "${result.selector}": ${result.warnings.join('; ')}`);
        }
      }
    }

    // Generate main component test file
    const testContent = generateComponentTestFile(codeInput, this.config);
    const testFileName = `${codeInput.component.toLowerCase().replace(/[^a-z0-9]/g, '-')}.a11y.spec.ts`;

    files.push({
      path: `${this.config.output.testsDir}/${testFileName}`,
      content: testContent,
      type: 'component',
    });

    // Generate VSR file if enabled and separate file configured
    if (this.config.vsr.enabled && this.config.vsr.separateFile) {
      const vsrContent = this.generateVSRTestFile(codeInput);
      const vsrFileName = `${codeInput.component.toLowerCase().replace(/[^a-z0-9]/g, '-')}.vsr.spec.ts`;

      files.push({
        path: `${this.config.output.vsrDir}/${vsrFileName}`,
        content: vsrContent,
        type: 'vsr',
      });
    }

    return files;
  }

  /**
   * Generates test files from CodeInput (convenience method for tests)
   * Returns wrapped result with files and warnings
   */
  async generateFromCode(input: CodeInput): Promise<GenerationResult> {
    const files = await this.generate(input);
    return { files, config: this.config, warnings: [] };
  }

  /**
   * Generates a VSR-specific test file for component
   */
  private generateVSRTestFile(input: CodeInput): string {
    const { component, selectors, url = '/' } = input;
    const safeComponent = escapeForTestName(component);
    const safeUrl = escapeForURL(url);

    // Create basic VSR steps for each selector
    const vsrSteps = selectors
      .map((sel, index) => {
        const escaped = escapeForJSString(sel);
        return `
  await test.step('Focus element ${index + 1}', async () => {
    await page.locator("${escaped}").focus();
    const phrases = await vsr.getSpokenPhrases();
    console.log('VSR phrases for ${escaped}:', phrases);
  });`;
      })
      .join('\n');

    const vsrSetup = `import { VirtualScreenReader } from '@guidepup/virtual-screen-reader';\n`;
    const vsrBoilerplate = `
  const vsr = new VirtualScreenReader(page);
  await vsr.start();

  // ... test steps ...

  await vsr.stop();
`;

    return `import { test, expect } from '@playwright/test';
${vsrSetup}

test.describe('${safeComponent} VSR Regression', () => {
  const url = '${safeUrl}';

  test('VSR announces component elements correctly', async ({ page }) => {
${vsrBoilerplate}

${vsrSteps}
  });
});`;
  }

  /**
   * Ranks selectors by quality for reporting
   */
  rankSelectors(selectors: string[]) {
    return rankSelectors(selectors, this.config.selectorValidation.customHeuristics);
  }

  /**
   * Gets best selector recommendation
   */
  getBestSelector(selectors: string[]): string | null {
    return this.validator.getBestSelector(selectors);
  }
}

/**
 * Creates a code-to-tests generator instance
 */
export function createCodeToTestsGenerator(config: WritingTestsSkillConfig): CodeToTestsGenerator {
  return new CodeToTestsGenerator(config);
}