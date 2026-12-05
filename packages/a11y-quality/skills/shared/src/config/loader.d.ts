/**
 * Configuration Loader
 * Loads config from multiple sources with precedence:
 * 1. CLI arguments (highest)
 * 2. .a11yrc.json
 * 3. package.json (a11yQuality key)
 * 4. Defaults (lowest)
 */
import { SkillConfig, GenerationInput } from './schema.js';
/**
 * Finds project root by looking for package.json
 */
export declare function findProjectRoot(startDir?: string): string;
/**
 * Loads configuration with full precedence chain
 */
export declare function loadConfig(overrides?: Partial<SkillConfig>, projectRoot?: string): SkillConfig;
/**
 * Validates and parses generation input
 */
export declare function parseGenerationInput(input: unknown): GenerationInput;
/**
 * Gets absolute output paths from config
 */
export declare function getOutputPaths(config: SkillConfig, projectRoot?: string): {
    base: string;
    tests: string;
    snapshots: string;
    journeys: string;
    vsr: string;
    earl: string;
};
/**
 * Creates example .a11yrc.json content
 */
export declare function generateExampleConfig(): string;
//# sourceMappingURL=loader.d.ts.map