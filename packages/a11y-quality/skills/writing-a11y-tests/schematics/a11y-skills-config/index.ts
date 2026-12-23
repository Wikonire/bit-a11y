/**
 * A11y Skills Config Schematic
 * Angular Schematic for generating .a11yrc.json for ALL a11y-quality skills
 */

import type { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { apply, url, template, move } from '@angular-devkit/schematics';
import { applyTemplateWithGuard } from '../template-utils.js';
import { strings } from '@angular-devkit/core';
import { DEFAULT_WCAG22_AA_TAGS } from '@bit-a11y/a11y-quality-shared';

export interface A11ySkillsConfigSchematicOptions {
  outputDir?: string;
  vsrSeparateFile?: boolean;
  vsrInlineSteps?: boolean;
  projectType?: 'angular' | 'react' | 'vue' | 'vanilla' | 'svelte';
  componentLibrary?: string;
  axeTags?: string[];
  wcagVersion?: '2.1' | '2.2';
  wcagLevel?: 'A' | 'AA' | 'AAA';
  failOnViolations?: boolean;
  failOnNewViolations?: boolean;
  forceOverwrite?: boolean;
  skipExisting?: boolean;
}

/**
 * Generates .a11yrc.json configuration file for ALL a11y-quality skills
 */
export function a11ySkillsConfigSchematic(options: A11ySkillsConfigSchematicOptions): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const defaultOptions: Required<A11ySkillsConfigSchematicOptions> = {
      outputDir: options.outputDir || 'tests/a11y',
      vsrSeparateFile: options.vsrSeparateFile ?? true,
      vsrInlineSteps: options.vsrInlineSteps ?? true,
      projectType: options.projectType || 'vanilla',
      componentLibrary: options.componentLibrary || 'custom',
      axeTags: options.axeTags || DEFAULT_WCAG22_AA_TAGS,
      wcagVersion: options.wcagVersion || '2.2',
      wcagLevel: options.wcagLevel || 'AA',
      failOnViolations: options.failOnViolations ?? false,
      failOnNewViolations: options.failOnNewViolations ?? true,
      forceOverwrite: options.forceOverwrite ?? false,
      skipExisting: options.skipExisting ?? false,
    };

    const templateSource = apply(url('./files'), [
      template({
        ...defaultOptions,
        ...strings,
      }),
      move('/'),
    ]);

    return applyTemplateWithGuard(tree, context, '.a11yrc.json', templateSource, defaultOptions.forceOverwrite, defaultOptions.skipExisting);
  };
}

export default a11ySkillsConfigSchematic;