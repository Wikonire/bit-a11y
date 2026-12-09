/**
 * Configuration for writing-a11y-tests skill
 * Extends shared SkillConfig with skill-specific options
 */

import { SkillConfig, DEFAULT_SKILL_CONFIG } from '@bit-a11y/a11y-quality-shared';
import type { WritingTestsSkillConfig, SelectorHeuristic } from './types.js';

/**
 * Default skill-specific configuration
 */
export const DEFAULT_WRITING_TESTS_CONFIG: WritingTestsSkillConfig = {
  ...DEFAULT_SKILL_CONFIG,
  vsr: {
    ...DEFAULT_SKILL_CONFIG.vsr,
    enabled: true,
    separateFile: true,
    inlineSteps: true,
    screenreader: 'vsr',
    generateJourneyVSR: true,
    generateSeparateVSRFile: true,
    includePhraseAssertions: true,
  },
  generator: {
    includeFocusOrderTest: true,
    includeReflowTest: true,
    includeFocusVisibleTest: true,
    includeAriaSnapshotTest: true,
    testTimeout: 30000,
  },
  selectorValidation: {
    enabled: true,
    failOnInvalid: false,
    runtimeCheck: true,
    customHeuristics: [],
  },
};

/**
 * Merges user config with defaults
 */
export function mergeWritingTestsConfig(
  userConfig: Partial<WritingTestsSkillConfig> = {}
): WritingTestsSkillConfig {
  const baseConfig = { ...DEFAULT_WRITING_TESTS_CONFIG };

  // Deep merge vsr config
  if (userConfig.vsr) {
    baseConfig.vsr = { ...baseConfig.vsr, ...userConfig.vsr };
  }

  // Deep merge generator config
  if (userConfig.generator) {
    baseConfig.generator = { ...baseConfig.generator, ...userConfig.generator };
  }

  // Deep merge selectorValidation config
  if (userConfig.selectorValidation) {
    baseConfig.selectorValidation = { ...baseConfig.selectorValidation, ...userConfig.selectorValidation };
  }

  // Merge other top-level properties
  Object.assign(baseConfig, userConfig);

  return baseConfig;
}

/**
 * Validates skill configuration
 */
export function validateWritingTestsConfig(config: unknown): WritingTestsSkillConfig {
  if (!config || typeof config !== 'object') {
    throw new Error('Configuration must be an object');
  }

  const cfg = config as Record<string, unknown>;

  // Validate vsr config
  const vsrConfig = cfg['vsr'];
  if (vsrConfig && typeof vsrConfig === 'object') {
    const vsr = vsrConfig as Record<string, unknown>;
    if (typeof vsr['enabled'] !== 'boolean') {
      throw new Error('vsr.enabled must be a boolean');
    }
    if (typeof vsr['separateFile'] !== 'boolean') {
      throw new Error('vsr.separateFile must be a boolean');
    }
    if (typeof vsr['inlineSteps'] !== 'boolean') {
      throw new Error('vsr.inlineSteps must be a boolean');
    }
  }

  // Validate generator config
  const generatorConfig = cfg['generator'];
  if (generatorConfig && typeof generatorConfig === 'object') {
    const gen = generatorConfig as Record<string, unknown>;
    if (typeof gen['includeFocusOrderTest'] !== 'boolean') {
      throw new Error('generator.includeFocusOrderTest must be a boolean');
    }
    if (typeof gen['includeReflowTest'] !== 'boolean') {
      throw new Error('generator.includeReflowTest must be a boolean');
    }
    if (typeof gen['includeFocusVisibleTest'] !== 'boolean') {
      throw new Error('generator.includeFocusVisibleTest must be a boolean');
    }
    if (typeof gen['includeAriaSnapshotTest'] !== 'boolean') {
      throw new Error('generator.includeAriaSnapshotTest must be a boolean');
    }
    if (typeof gen['testTimeout'] !== 'number') {
      throw new Error('generator.testTimeout must be a number');
    }
  }

  // Validate selectorValidation config
  const selectorConfig = cfg['selectorValidation'];
  if (selectorConfig && typeof selectorConfig === 'object') {
    const sel = selectorConfig as Record<string, unknown>;
    if (typeof sel['enabled'] !== 'boolean') {
      throw new Error('selectorValidation.enabled must be a boolean');
    }
    if (typeof sel['failOnInvalid'] !== 'boolean') {
      throw new Error('selectorValidation.failOnInvalid must be a boolean');
    }
    if (typeof sel['runtimeCheck'] !== 'boolean') {
      throw new Error('selectorValidation.runtimeCheck must be a boolean');
    }
    const customHeuristics = sel['customHeuristics'];
    if (Array.isArray(customHeuristics)) {
      for (const h of customHeuristics) {
        if (!h || typeof h !== 'object') {
          throw new Error('customHeuristics must be an array of objects');
        }
        const heuristic = h as Record<string, unknown>;
        if (typeof heuristic['pattern'] !== 'string') {
          throw new Error('heuristic.pattern must be a string');
        }
        if (typeof heuristic['priority'] !== 'number') {
          throw new Error('heuristic.priority must be a number');
        }
        if (typeof heuristic['description'] !== 'string') {
          throw new Error('heuristic.description must be a string');
        }
      }
    }
  }

  return mergeWritingTestsConfig(config as Partial<WritingTestsSkillConfig>);
}

/**
 * Creates example .a11yrc.json for writing-a11y-tests
 */
export function generateExampleConfig(): string {
  const example: WritingTestsSkillConfig = {
    ...DEFAULT_WRITING_TESTS_CONFIG,
    output: {
      baseDir: 'tests/a11y',
      testsDir: 'tests',
      snapshotsDir: 'snapshots',
      journeysDir: 'journeys',
      vsrDir: 'vsr',
      guidepupDir: 'guidepup',
      earlDir: 'earl-reports',
    },
    vsr: {
      enabled: true,
      separateFile: true,
      inlineSteps: true,
      screenreader: 'vsr',
      generateJourneyVSR: true,
      generateSeparateVSRFile: true,
      includePhraseAssertions: true,
    },
    snapshot: {
      enabled: true,
      requireApproval: true,
      directory: 'snapshots/aria',
    },
    axe: {
      tags: ['wcag2aa', 'wcag21aa', 'wcag22aa'],
    },
    project: {
      componentLibrary: 'custom',
    },
    viewports: [
      { name: 'desktop', width: 1280, height: 720 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 375, height: 667 },
    ],
    wcag: {
      version: '2.2',
      level: 'AA',
    },
    ci: {
      failOnViolations: false,
      failOnNewViolations: true,
    },
    generator: {
      includeFocusOrderTest: true,
      includeReflowTest: true,
      includeFocusVisibleTest: true,
      includeAriaSnapshotTest: true,
      testTimeout: 30000,
    },
    selectorValidation: {
      enabled: true,
      failOnInvalid: false,
      runtimeCheck: true,
      customHeuristics: [],
    },
  };

  return JSON.stringify(example, null, 2);
}