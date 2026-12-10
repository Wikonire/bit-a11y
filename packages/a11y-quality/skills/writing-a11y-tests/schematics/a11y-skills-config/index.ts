/**
 * A11y Skills Config Schematic
 * Angular Schematic for generating .a11yrc.json for ALL a11y-quality skills
 */

import type { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { apply, url, template, move, mergeWith, chain, MergeStrategy, noop } from '@angular-devkit/schematics';
import { strings } from '@angular-devkit/core';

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
      axeTags: options.axeTags || ['wcag2aa', 'wcag21aa', 'wcag22aa'],
      wcagVersion: options.wcagVersion || '2.2',
      wcagLevel: options.wcagLevel || 'AA',
      failOnViolations: options.failOnViolations ?? false,
      failOnNewViolations: options.failOnNewViolations ?? true,
      forceOverwrite: options.forceOverwrite ?? false,
      skipExisting: options.skipExisting ?? false,
    };

    const force = defaultOptions.forceOverwrite;
    const skipExisting = defaultOptions.skipExisting;

    // Check if file exists BEFORE applying template
    const configPath = '.a11yrc.json';
    const fileExisted = tree.exists(configPath);

    // If file exists and we should skip, don't generate
    if (fileExisted && skipExisting && !force) {
      context.logger.info(`Skipped (exists): ${configPath}`);
      return noop();
    }

    // If file exists and not force and not skip, error
    if (fileExisted && !force && !skipExisting) {
      throw new Error(`File already exists: ${configPath}. Use --force-overwrite to overwrite or --skip-existing to skip.`);
    }

    const mergeStrategy = force ? MergeStrategy.Overwrite : undefined;

    const templateSource = apply(url('./files'), [
      template({
        ...defaultOptions,
        ...strings,
      }),
      move('/'),
    ]);

    return chain([
      mergeWith(templateSource, mergeStrategy),
      (tree: Tree, context: SchematicContext) => {
        if (fileExisted && force) {
          context.logger.info(`Overwritten: ${configPath}`);
        }
        return tree;
      },
    ])(tree, context);
  };
}

export default a11ySkillsConfigSchematic;