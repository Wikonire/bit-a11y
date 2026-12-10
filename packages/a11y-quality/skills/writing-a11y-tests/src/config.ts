/**
 * Configuration for writing-a11y-tests skill
 * Extends shared SkillConfig with skill-specific options
 */

import { DEFAULT_SKILL_CONFIG } from '@bit-a11y/a11y-quality-shared';
import type { WritingTestsSkillConfig } from './types.js';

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
    includeAxeSelectorTests: true,   // Per-selector axe-core tests
    testTimeout: 30000,
    testNaming: {
      prefix: undefined,        // optional: "Example" | "Test" | "Case" | undefined
      startNumber: 1,           // default: 1 (when prefix is set)
      format: '{prefix} {number}: {name}',  // optional format
    },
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
    if (typeof gen['includeAxeSelectorTests'] !== 'boolean') {
      throw new Error('generator.includeAxeSelectorTests must be a boolean');
    }
    if (typeof gen['testTimeout'] !== 'number') {
      throw new Error('generator.testTimeout must be a number');
    }
    // Validate testNaming config
    const testNaming = gen['testNaming'];
    if (testNaming && typeof testNaming === 'object') {
      const tn = testNaming as Record<string, unknown>;
      if (tn['prefix'] !== undefined && typeof tn['prefix'] !== 'string') {
        throw new Error('generator.testNaming.prefix must be a string');
      }
      if (tn['startNumber'] !== undefined && typeof tn['startNumber'] !== 'number') {
        throw new Error('generator.testNaming.startNumber must be a number');
      }
      if (tn['format'] !== undefined && typeof tn['format'] !== 'string') {
        throw new Error('generator.testNaming.format must be a string');
      }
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
      for (const customHeuristic of customHeuristics) {
        if (!customHeuristic || typeof customHeuristic !== 'object') {
          throw new Error('customHeuristics must be an array of objects');
        }
        const heuristic = customHeuristic as Record<string, unknown>;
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
 * Only overrides values that differ from DEFAULT_WRITING_TESTS_CONFIG
 */
export function generateExampleConfig(): string {
  const example: WritingTestsSkillConfig = {
    ...DEFAULT_WRITING_TESTS_CONFIG,
    // Override only values that differ from defaults
    output: {
      baseDir: 'tests/a11y',
      testsDir: 'tests',
      snapshotsDir: 'snapshots',
      journeysDir: 'journeys',
      vsrDir: 'vsr',
      guidepupDir: 'guidepup',
      earlDir: 'earl-reports',
    },
    // vsr: only override generateJourneyVSR, generateSeparateVSRFile, includePhraseAssertions
    vsr: {
      ...DEFAULT_WRITING_TESTS_CONFIG.vsr,
      generateJourneyVSR: true,
      generateSeparateVSRFile: true,
      includePhraseAssertions: true,
    },
    // snapshot: only override directory
    snapshot: {
      ...DEFAULT_WRITING_TESTS_CONFIG.snapshot,
      directory: 'snapshots/aria',
    },
    // axe: same as default, no override needed
    project: {
      ...DEFAULT_WRITING_TESTS_CONFIG.project,
      componentLibrary: 'custom',
    },
    // viewports: same as default, no override needed
    // wcag: same as default, no override needed
    // ci: same as default, no override needed
    // generator: only override if different from default
    generator: {
      ...DEFAULT_WRITING_TESTS_CONFIG.generator,
      includeFocusOrderTest: true,
      includeReflowTest: true,
      includeFocusVisibleTest: true,
      includeAriaSnapshotTest: true,
      includeAxeSelectorTests: true,
      testTimeout: 30000,
      // testNaming is optional - uncomment to enable numbering
      // testNaming: {
      //   prefix: 'Example',        // "Example" | "Test" | "Case" | undefined
      //   startNumber: 1,           // start at 1
      //   format: '{prefix} {number}: {name}',  // or '{name}', '{number}. {name}'
      // },
    },
    // selectorValidation: same as default, no override needed
    selectorValidation: {
      ...DEFAULT_WRITING_TESTS_CONFIG.selectorValidation,
      customHeuristics: [],
    },
  };

  return JSON.stringify(example, null, 2);
}