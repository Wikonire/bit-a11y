/**
 * A11y Accessibility Statement Schematic
 * Angular Schematic for generating ACCESSIBILITY.md for GitHub accessibility statements
 * https://github.com/orgs/community/discussions/45554
 */

import type { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { apply, url, template, move, mergeWith, chain, MergeStrategy, noop } from '@angular-devkit/schematics';
import { strings } from '@angular-devkit/core';

export interface A11yAccessibilityStatementSchematicOptions {
  organizationName?: string;
  projectName?: string;
  contactEmail?: string;
  contactUrl?: string;
  wcagVersion?: '2.1' | '2.2';
  wcagLevel?: 'A' | 'AA' | 'AAA';
  status?: 'full' | 'partial' | 'non-conformant';
  lastAuditDate?: string;
  auditor?: string;
  knownIssues?: string[];
  remediationTimeline?: string;
  testingMethodology?: string;
  technologies?: string[];
  supportedEnvironments?: string[];
  forceOverwrite?: boolean;
  skipExisting?: boolean;
}

const DEFAULT_KNOWN_ISSUES: string[] = [
  'Some complex data visualizations lack full keyboard navigation',
  'Live region announcements may be inconsistent in dynamic content',
  'Third-party embedded content may not meet WCAG criteria',
];

const DEFAULT_TECHNOLOGIES: string[] = [
  'HTML5',
  'CSS3',
  'JavaScript/TypeScript',
  'WAI-ARIA 1.2',
];

const DEFAULT_SUPPORTED_ENVIRONMENTS: string[] = [
  'NVDA 2024+ with Firefox/Chrome on Windows 10/11',
  'VoiceOver with Safari on macOS 14+/iOS 17+',
  'Orca with Firefox on Ubuntu 22.04+/24.04+',
];

interface ResolvedOptions {
  organizationName: string;
  projectName: string;
  contactEmail: string;
  contactUrl: string;
  wcagVersion: '2.1' | '2.2';
  wcagLevel: 'A' | 'AA' | 'AAA';
  status: 'full' | 'partial' | 'non-conformant';
  lastAuditDate: string;
  auditor: string;
  knownIssues: string[];
  remediationTimeline: string;
  testingMethodology: string;
  technologies: string[];
  supportedEnvironments: string[];
  forceOverwrite: boolean;
  skipExisting: boolean;
}

/**
 * Generates ACCESSIBILITY.md for GitHub accessibility statements
 */
export function a11yAccessibilityStatementSchematic(options: A11yAccessibilityStatementSchematicOptions): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const defaultOptions: ResolvedOptions = {
      organizationName: options.organizationName || 'BIT/FOITT',
      projectName: options.projectName || 'a11y-quality',
      contactEmail: options.contactEmail || 'accessibility@bit.admin.ch',
      contactUrl: options.contactUrl || 'https://www.bit.admin.ch/accessibility-feedback',
      wcagVersion: options.wcagVersion || '2.2',
      wcagLevel: options.wcagLevel || 'AA',
      status: options.status || 'partial',
      lastAuditDate: (options.lastAuditDate ?? new Date().toISOString().split('T')[0]) as string,
      auditor: options.auditor || 'Internal audit with paid disabled experts',
      knownIssues: options.knownIssues || DEFAULT_KNOWN_ISSUES,
      remediationTimeline: options.remediationTimeline || 'Ongoing - fixes prioritized by user impact',
      testingMethodology: options.testingMethodology || 'Three-tier: Automated (axe-core/VSR every commit), Screen readers (NVDA/VoiceOver/Orca nightly), Manual (paid disabled experts pre-release)',
      technologies: options.technologies || DEFAULT_TECHNOLOGIES,
      supportedEnvironments: options.supportedEnvironments || DEFAULT_SUPPORTED_ENVIRONMENTS,
      forceOverwrite: options.forceOverwrite ?? false,
      skipExisting: options.skipExisting ?? false,
    };

    const force = defaultOptions.forceOverwrite;
    const skipExisting = defaultOptions.skipExisting;

    // Check if file exists BEFORE applying template
    const configPath = 'ACCESSIBILITY.md';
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

export default a11yAccessibilityStatementSchematic;