/**
 * B5: generating-tests-from-code
 * Generates Playwright/Guidepup tests from component code/selectors
 * Independent module - no imports from B1
 * Optionally accepts test-needs.json from B1 to focus test generation
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import type {
  CodeInput,
  GeneratedTestFile,
  WritingTestsSkillConfig,
} from './types.js';
import { mergeWritingTestsConfig, validateWritingTestsConfig } from './config.js';
import { createCodeToTestsGenerator } from './generators/code-to-tests.js';
import { validateTestNeeds, type TestNeeds } from '@bit-a11y/a11y-quality-shared';

/**
 * B5 Generator class for writing tests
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
   * Optionally uses test-needs from B1 to focus test generation
   */
  async generateFromCode(
    input: CodeInput,
    page?: any
  ): Promise<{ files: GeneratedTestFile[]; warnings: string[] }> {
    // If test-needs is provided, use it to enrich wcagCriteria and add metadata
    if (input.testNeeds) {
      const testNeeds = input.testNeeds as TestNeeds;
      const validation = validateTestNeeds(testNeeds);
      if (!validation.valid) {
        throw new Error(`Invalid test-needs.json: ${validation.errors.join(', ')}`);
      }
      // Merge criteria from test-needs with any explicitly provided
      const testNeedsCriteria = testNeeds.testNeeds.map(n => n.criterion);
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

    const output: any = {
      files: result.files.map(f => ({ path: f.path, type: f.type })),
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
 * Factory function to create B5 generator
 */
export function createWritingTestsGenerator(config: WritingTestsSkillConfig): WritingTestsCodeGenerator {
  return new WritingTestsCodeGenerator(config);
}