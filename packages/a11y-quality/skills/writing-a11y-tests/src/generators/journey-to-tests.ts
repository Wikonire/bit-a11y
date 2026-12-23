/**
 * Journey to Tests Generator
 * Generates Playwright accessibility tests from natural language journey descriptions
 */

import type {
  GenerationInput, JourneyInput, JourneyDefinition, JourneyStep, GeneratedTestFile, WritingTestsSkillConfig,
} from '../types.js';
import type { Page } from '@playwright/test';
import { generateJourneyTestFile, generateVSRTestFile } from '../templates/test-template.js';
import { createJourneyStep } from '../templates/vsr-steps.js';
import { SelectorValidator } from '../validators/selector-validator.js';

/**
 * Parses natural language journey into structured steps
 */
export class JourneyParser {
  /**
   * Parses a journey description into structured steps
   * This is a simple heuristic-based parser - can be extended with NLP
   */
  parse(input: JourneyInput): JourneyDefinition {
    const { name, description, wcagCriteria, url = '/' } = input;

    // Simple parsing: split by sentences and common patterns
    const steps = this.parseDescription(description);

    return {
      name,
      steps,
      manualDevTests: true,
      manualATTests: true,
      wcagCriteria: wcagCriteria || [],
      url,
    };
  }

  /**
   * Parses description text into journey steps
   */
  private parseDescription(description: string): JourneyStep[] {
    const steps: JourneyStep[] = [];
    const sentences = description.split(/[.!?]+/).filter(sentence => sentence.trim().length > 0);

    for (let index = 0; index < sentences.length; index++) {
      const sentence = sentences[index];
      if (!sentence) continue;
      const trimmed = sentence.trim();
      const step = this.parseSentence(trimmed, index);
      if (step) {
        steps.push(step);
      }
    }

    return steps;
  }

  /**
   * Parses a single sentence into a journey step
   */
  private parseSentence(sentence: string, index: number): JourneyStep | null {
    const lower = sentence.toLowerCase();

    // Navigation patterns
    if (lower.match(/^(go to|navigate to|open|visit)\s+/)) {
      const match = sentence.match(/(?:go to|navigate to|open|visit)\s+["']?([^"']+)["']?/i);
      return {
        step: sentence,
        action: match ? `await page.goto('${match[1]}');` : `// Navigate: ${sentence}`,
        expectedPhrase: 'page loaded',
      };
    }

    // Click patterns
    if (lower.match(/^(click|press|tap|activate)\s+/)) {
      const target = this.extractTarget(sentence);
      return {
        step: sentence,
        selector: target.selector,
        action: target.selector ? `await page.locator("${target.selector}").click();` : `// Click: ${sentence}`,
        expectedPhrase: target.expectedPhrase || 'pressed',
      };
    }

    // Fill/type patterns
    if (lower.match(/^(fill|type|enter|input)\s+/)) {
      const target = this.extractTarget(sentence);
      return {
        step: sentence,
        selector: target.selector,
        action: target.selector ? `await page.locator("${target.selector}").fill('test input');` : `// Fill: ${sentence}`,
        expectedPhrase: 'editing',
      };
    }

    // Select/choose patterns
    if (lower.match(/^(select|choose|pick)\s+/)) {
      const target = this.extractTarget(sentence);
      return {
        step: sentence,
        selector: target.selector,
        action: target.selector ? `await page.locator("${target.selector}").selectOption({ index: 0 });` : `// Select: ${sentence}`,
        expectedPhrase: 'selected',
      };
    }

    // Check/tick patterns
    if (lower.match(/^(check|tick|mark)\s+/)) {
      const target = this.extractTarget(sentence);
      return {
        step: sentence,
        selector: target.selector,
        action: target.selector ? `await page.locator("${target.selector}").check();` : `// Check: ${sentence}`,
        expectedPhrase: 'checked',
      };
    }

    // Expand/open patterns
    if (lower.match(/^(expand|open|show)\s+/)) {
      const target = this.extractTarget(sentence);
      return {
        step: sentence,
        selector: target.selector,
        action: target.selector ? `await page.locator("${target.selector}").click();` : `// Expand: ${sentence}`,
        expectedPhrase: 'expanded',
      };
    }

    // Submit patterns
    if (lower.match(/^(submit|send)\s+/)) {
      return {
        step: sentence,
        action: `await page.locator('form').evaluate(f => f.submit());`,
        expectedPhrase: 'form submitted',
      };
    }

    // Verify/expect patterns
    if (lower.match(/^(verify|expect|check that|ensure)\s+/)) {
      return {
        step: sentence,
        action: `// Verify: ${sentence}`,
        expectedPhrase: undefined,
      };
    }

    // Default: generic step
    return {
      step: sentence,
      action: `// Step ${index + 1}: ${sentence}`,
      expectedPhrase: undefined,
    };
  }

  /**
   * Extracts target element from sentence
   */
  private extractTarget(sentence: string): { selector?: string; expectedPhrase?: string } {
    // Look for quoted text as selector
    const quotedMatch = sentence.match(/["']([^"']+)["']/);
    if (quotedMatch) {
      return { selector: quotedMatch[1] };
    }

    // Look for common patterns like "the X button", "the Y link", etc.
    const patterns = [
      /the\s+(\w+)\s+button/i,
      /the\s+(\w+)\s+link/i,
      /the\s+(\w+)\s+field/i,
      /the\s+(\w+)\s+input/i,
      /the\s+(\w+)\s+checkbox/i,
      /the\s+(\w+)\s+menu/i,
      /the\s+(\w+)\s+dialog/i,
      /the\s+(\w+)\s+tab/i,
    ];

    for (const pattern of patterns) {
      const match = sentence.match(pattern);
      if (match && match[1]) {
        const target = match[1].toLowerCase();
        return {
          selector: `[data-testid="${target}"]`, // Default to data-testid
          expectedPhrase: target,
        };
      }
    }

    return {};
  }
}

/**
 * Generates test files from JourneyInput
 */
export class JourneyToTestsGenerator {
  private config: WritingTestsSkillConfig;
  private parser: JourneyParser;
  private validator: SelectorValidator;

  constructor(config: WritingTestsSkillConfig) {
    this.config = config;
    this.parser = new JourneyParser();
    this.validator = new SelectorValidator(config);
  }

  /**
   * Generates test files for a journey
   */
  async generate(input: GenerationInput, page?: Page): Promise<GeneratedTestFile[]> {
    if (input.type !== 'journey') {
      throw new Error('JourneyToTestsGenerator expects JourneyInput');
    }

    const journeyInput = input;
    const files: GeneratedTestFile[] = [];
    const warnings: string[] = [];

    // Parse journey description
    const parsedJourney = this.parser.parse(journeyInput);

    // Enhance steps with actions
    const enhancedSteps = parsedJourney.steps.map(step => createJourneyStep(step));

    // Create enhanced journey
    const enhancedJourney: JourneyDefinition = {
      ...parsedJourney,
      steps: enhancedSteps,
    };
    const screenreader = journeyInput.screenreader ?? this.config.vsr.screenreader;

    // Validate selectors if page provided
    if (page && this.config.selectorValidation.enabled) {
      const selectors = enhancedSteps.map(step => step.selector).filter(Boolean) as string[];
      if (selectors.length > 0) {
        const validationResults = await this.validator.validateSelectors(selectors, page);
        for (const result of validationResults) {
          if (!result.valid) {
            warnings.push(`Selector "${result.selector}": ${result.warnings.join('; ')}`);
          }
        }
      }
    }

    // Generate main journey test file
    const journeyContent = generateJourneyTestFile(enhancedJourney, this.config, screenreader);
    const journeyFileName = `${journeyInput.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.journey.spec.ts`;

    files.push({
      path: `${this.config.output.journeysDir}/${journeyFileName}`,
      content: journeyContent,
      type: 'journey',
    });

    // Generate separate VSR file if configured
    if (this.config.vsr.enabled && this.config.vsr.separateFile && this.config.vsr.generateSeparateVSRFile) {
      const vsrContent = generateVSRTestFile(enhancedJourney, this.config, screenreader);
      const vsrFileName = `${journeyInput.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.vsr.spec.ts`;

      files.push({
        path: `${this.config.output.vsrDir}/${vsrFileName}`,
        content: vsrContent,
        type: 'vsr',
      });
    }

    return files;
  }

  /**
   * Gets the parser for direct use
   */
  getParser(): JourneyParser {
    return this.parser;
  }
}

/**
 * Creates a journey-to-tests generator instance
 */
export function createJourneyToTestsGenerator(config: WritingTestsSkillConfig): JourneyToTestsGenerator {
  return new JourneyToTestsGenerator(config);
}