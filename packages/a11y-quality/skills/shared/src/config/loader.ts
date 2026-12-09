/**
 * Configuration Loader
 * Loads config from multiple sources with precedence:
 * 1. CLI arguments (highest)
 * 2. .a11yrc.json
 * 3. package.json (a11yQuality key)
 * 4. Defaults (lowest)
 */

import { readFileSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { SkillConfig, DEFAULT_SKILL_CONFIG, CodeInput, JourneyInput, GenerationInput } from './schema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Finds project root by looking for package.json
 */
export function findProjectRoot(startDir: string = process.cwd()): string {
  let currentDir = resolve(startDir);
  while (currentDir !== dirname(currentDir)) {
    if (existsSync(join(currentDir, 'package.json'))) {
      return currentDir;
    }
    currentDir = dirname(currentDir);
  }
  return process.cwd();
}

/**
 * Loads .a11yrc.json config file
 */
function loadDotA11yrc(projectRoot: string): Partial<SkillConfig> | null {
  const configPath = join(projectRoot, '.a11yrc.json');
  if (!existsSync(configPath)) return null;

  try {
    const content = readFileSync(configPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/**
 * Loads package.json a11yQuality config
 */
function loadPackageJsonConfig(projectRoot: string): Partial<SkillConfig> | null {
  const pkgPath = join(projectRoot, 'package.json');
  if (!existsSync(pkgPath)) return null;

  try {
    const content = readFileSync(pkgPath, 'utf-8');
    const pkg = JSON.parse(content);
    return pkg.a11yQuality || null;
  } catch {
    return null;
  }
}

/**
 * Deep merges two objects (target gets source properties)
 */
function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result = { ...target };
  for (const key of Object.keys(source) as (keyof T)[]) {
    const sourceValue = source[key];
    const targetValue = target[key];

    if (
      sourceValue !== null &&
      typeof sourceValue === 'object' &&
      !Array.isArray(sourceValue) &&
      targetValue !== null &&
      typeof targetValue === 'object' &&
      !Array.isArray(targetValue)
    ) {
      result[key] = deepMerge(targetValue, sourceValue);
    } else if (sourceValue !== undefined) {
      result[key] = sourceValue as T[keyof T];
    }
  }
  return result;
}

/**
 * Loads configuration with full precedence chain
 */
export function loadConfig(
  overrides: Partial<SkillConfig> = {},
  projectRoot: string = findProjectRoot()
): SkillConfig {
  const dotA11yrc = loadDotA11yrc(projectRoot);
  const packageJson = loadPackageJsonConfig(projectRoot);

  // Merge in precedence order: defaults < package.json < .a11yrc.json < overrides
  let config = DEFAULT_SKILL_CONFIG;
  if (packageJson) config = deepMerge(config, packageJson);
  if (dotA11yrc) config = deepMerge(config, dotA11yrc);
  config = deepMerge(config, overrides);

  return config;
}

/**
 * Validates and parses generation input
 */
export function parseGenerationInput(input: unknown): GenerationInput {
  // This would use the schema from schema.ts
  // For now, basic validation
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid input: must be an object');
  }

  const obj = input as Record<string, unknown>;

  const inputType = obj['type'] as string | undefined;

  if (inputType === 'code') {
    const component = obj['component'];
    const selectors = obj['selectors'];
    if (!component || typeof component !== 'string') {
      throw new Error('Code input requires "component" string');
    }
    if (!Array.isArray(selectors) || selectors.length === 0) {
      throw new Error('Code input requires non-empty "selectors" array');
    }
    return input as CodeInput;
  }

  if (inputType === 'journey') {
    const name = obj['name'];
    const description = obj['description'];
    if (!name || typeof name !== 'string') {
      throw new Error('Journey input requires "name" string');
    }
    if (!description || typeof description !== 'string') {
      throw new Error('Journey input requires "description" string');
    }
    return input as JourneyInput;
  }

  throw new Error('Input must have type "code" or "journey"');
}

/**
 * Gets absolute output paths from config
 */
export function getOutputPaths(config: SkillConfig, projectRoot: string = findProjectRoot()) {
  const base = resolve(projectRoot, config.output.baseDir);
  return {
    base,
    tests: resolve(base, config.output.testsDir),
    snapshots: resolve(base, config.output.snapshotsDir),
    journeys: resolve(base, config.output.journeysDir),
    vsr: resolve(base, config.output.vsrDir),
    guidepup: resolve(base, config.output.guidepupDir),
    earl: resolve(projectRoot, config.output.earlDir),
  };
}

/**
 * Creates example .a11yrc.json content
 */
export function generateExampleConfig(): string {
  const example: SkillConfig = {
    ...DEFAULT_SKILL_CONFIG,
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
  };

  return JSON.stringify(example, null, 2);
}