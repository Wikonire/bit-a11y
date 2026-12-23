/**
 * Shared schematic template guard for generated files.
 */

import type { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { mergeWith, chain, MergeStrategy, noop } from '@angular-devkit/schematics';

export function applyTemplateWithGuard(
  tree: Tree,
  context: SchematicContext,
  configPath: string,
  templateSource: Parameters<typeof mergeWith>[0],
  forceOverwrite: boolean,
  skipExisting: boolean
): Rule {
  const fileExisted = tree.exists(configPath);

  if (fileExisted && skipExisting && !forceOverwrite) {
    context.logger.info(`Skipped (exists): ${configPath}`);
    return noop();
  }

  if (fileExisted && !forceOverwrite && !skipExisting) {
    throw new Error(`File already exists: ${configPath}. Use --force-overwrite to overwrite or --skip-existing to skip.`);
  }

  const mergeStrategy = forceOverwrite ? MergeStrategy.Overwrite : undefined;

  return chain([
    mergeWith(templateSource, mergeStrategy),
    (resultTree: Tree, resultContext: SchematicContext) => {
      if (fileExisted && forceOverwrite) {
        resultContext.logger.info(`Overwritten: ${configPath}`);
      }
      return resultTree;
    },
  ]);
}
