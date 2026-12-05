/**
 * Configuration for writing-a11y-tests skill
 * Extends shared SkillConfig with skill-specific options
 */
import type { WritingTestsSkillConfig } from './types.js';
/**
 * Default skill-specific configuration
 */
export declare const DEFAULT_WRITING_TESTS_CONFIG: WritingTestsSkillConfig;
/**
 * Merges user config with defaults
 */
export declare function mergeWritingTestsConfig(userConfig?: Partial<WritingTestsSkillConfig>): WritingTestsSkillConfig;
/**
 * Validates skill configuration
 */
export declare function validateWritingTestsConfig(config: unknown): WritingTestsSkillConfig;
/**
 * Creates example .a11yrc.json for writing-a11y-tests
 */
export declare function generateExampleConfig(): string;
//# sourceMappingURL=config.d.ts.map