/**
 * analyzing-components
 * Analyzes component code and produces test-needs.json
 * Independent module - no imports from test generation module
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import type { WritingTestsSkillConfig } from './types.js';
import { validateWritingTestsConfig } from './config.js';
import { deriveTestNeeds, validateTestNeeds, type DeriveTestNeedsInput, type TestNeeds } from '@bit-a11y/a11y-quality-shared';

/**
 * Input schema for analyze_component tool
 * Accepts componentPath OR sourceCode (at least one required)
 */
const AnalyzeComponentInputSchema = z.object({
  componentPath: z.string().optional(),
  sourceCode: z.string().optional(),
  profile: z.enum(['ech0059-v3', 'wcag22-aa']).default('wcag22-aa'),
  designSystemDoc: z.string().optional(),
}).refine(data => data.componentPath || data.sourceCode, {
  message: 'Either componentPath or sourceCode is required',
});

/**
 * Component analyzer class
 */
export class WritingTestsComponentAnalyzer {
  private config: WritingTestsSkillConfig;

  constructor(config: WritingTestsSkillConfig) {
    this.config = validateWritingTestsConfig(config);
  }

  updateConfig(config: Partial<WritingTestsSkillConfig>): void {
    this.config = validateWritingTestsConfig({ ...this.config, ...config });
  }

  /**
   * Analyzes component code and produces test-needs.json
   * Uses shared deriveTestNeeds() function
   */
  analyzeComponent(input: DeriveTestNeedsInput): Promise<TestNeeds> {
    const result = deriveTestNeeds(input);

    // Validate output against schema
    const validation = validateTestNeeds(result);
    if (!validation.valid) {
      throw new Error(`Generated test-needs invalid: ${validation.errors.join(', ')}`);
    }

    return Promise.resolve(result);
  }

  /**
   * MCP Tool: analyze_component
   * Analyzes component code and returns test-needs.json
   */
  async analyzeComponentTool(args: unknown): Promise<CallToolResult> {
    const input = AnalyzeComponentInputSchema.parse(args);

    const result = await this.analyzeComponent({
      componentCode: input.sourceCode || '',
      componentPath: input.componentPath || '',
      profile: input.profile,
      designSystemDoc: input.designSystemDoc,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2),
      }],
    };
  }

  /**
   * Returns the JSON schema for the analyze_component tool
   */
  getAnalyzeComponentSchema(): z.ZodTypeAny {
    return AnalyzeComponentInputSchema;
  }
}

/**
 * Factory function to create the writing-tests analyzer
 */
export function createWritingTestsAnalyzer(config: WritingTestsSkillConfig): WritingTestsComponentAnalyzer {
  return new WritingTestsComponentAnalyzer(config);
}
