/**
 * Test generation from code
 * Generates Playwright/Guidepup tests from component code/selectors
 * Independent module - no imports from component analysis
 * Optionally accepts test-needs.json from component analysis to focus test generation
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import type {
  CodeInput,
  GeneratedTestFile,
  WritingTestsSkillConfig,
} from './types.js';
import type { Page } from '@playwright/test';
import { validateWritingTestsConfig } from './config.js';
import { createCodeToTestsGenerator } from './generators/code-to-tests.js';
import { validateTestNeeds, type TestNeeds } from '@bit-a11y/a11y-quality-shared';

/**
 * Test generator class
 * Wrapper around generators/code-to-tests.ts that adds test-needs integration
 */
export class WritingTestsCodeGenerator {
  private config: WritingTestsSkillConfig;
  private codeGenerator: ReturnType<typeof createCodeToTestsGenerator>;

  constructor(config: WritingTestsSkillConfig) {
    this.config = validateWritingTestsConfig(config);
    this.codeGenerator = createCodeToTestsGenerator(this.config);
  }

  updateConfig(config: Partial<WritingTestsSkillConfig>): void {
    this.config = validateWritingTestsConfig({ ...this.config, ...config });
    this.codeGenerator = createCodeToTestsGenerator(this.config);
  }

  /**
   * Generates tests from code input
   * Optionally uses test-needs from component analysis to focus test generation
   */
  async generateFromCode(
    input: CodeInput,
    page?: Page
  ): Promise<{ files: GeneratedTestFile[]; warnings: string[] }> {
    // If test-needs is provided, use it to enrich wcagCriteria and add metadata
    if (input.testNeeds) {
      const testNeeds = input.testNeeds as TestNeeds;
      const validation = validateTestNeeds(testNeeds);
      if (!validation.valid) {
        throw new Error(`Invalid test-needs.json: ${validation.errors.join(', ')}`);
      }
      // Merge criteria from test-needs with any explicitly provided
      const testNeedsCriteria = testNeeds.testNeeds.map(need => need.criterion);
      const combinedCriteria = [...new Set([...(input.wcagCriteria || []), ...testNeedsCriteria])];
      input = { ...input, wcagCriteria: combinedCriteria };
    }

    const files = await this.codeGenerator.generate(input, page);
    return { files, warnings: [] };
  }

  /**
   * MCP Tool: generate_tests (code input path)
   */
  async generateFromCodeTool(args: unknown): Promise<CallToolResult> {
    // The input schema is validated by the main skill's GenerationInputSchema
    const input = args as CodeInput;

    const result = await this.generateFromCode(input);

    const output: { files: Array<{ path: string; type: string }>; warnings: string[] } = {
      files: result.files.map(file => ({ path: file.path, type: file.type })),
      warnings: result.warnings,
    };

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(output, null, 2),
      }],
    };
  }
}

/**
 * Factory function to create test generator
 */
export function createWritingTestsGenerator(config: WritingTestsSkillConfig): WritingTestsCodeGenerator {
  return new WritingTestsCodeGenerator(config);
}