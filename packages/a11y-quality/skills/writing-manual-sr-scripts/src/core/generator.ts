/**
 * Core script generation logic for manual SR test scripts
 */

import type {
  ManualSRScript,
  ManualSRScriptInput,
  SRScriptMetadata,
  SRScriptCombination,
  SRScriptStep,
  SRCombination,
  OutputFormatConfig,
} from '../types.js';
import {
  STANDARD_P1_COMBINATIONS,
  type SRAnnouncementProfile,
} from '../types.js';
import { generateScriptId, getAnnouncementProfile, mergeOutputFormat, formatStep, formatHeading, formatKeyValue, formatBullet, formatIcon } from '../config.js';
import { writeFileAsync, ensureDirAsync, resolveSafePath, logWriteAccess } from '@bit-a11y/a11y-quality-shared';
import * as yaml from 'yaml';
import path from 'path';

export interface GenerateScriptResult {
  script: ManualSRScript;
  markdownPath: string;
  jsonPath: string;
  yamlPath: string;
}

/**
 * Generate a manual SR test script from input
 */
export async function generateManualSRScript(
  input: ManualSRScriptInput,
  projectRoot: string = process.cwd()
): Promise<GenerateScriptResult> {
  // Determine combinations to use
  const combinations = input.targetCombinations?.length
    ? input.targetCombinations
    : STANDARD_P1_COMBINATIONS;

  // Build metadata
  const metadata: SRScriptMetadata = {
    scriptId: generateScriptId(input.sourceRef),
    targetUrl: '', // Will be filled from source
    wcagCriteria: input.wcagCriteria ?? [],
    combinations,
    createdAt: new Date().toISOString(),
    author: 'a11y-team', // TODO: get from git config
    source: input.source,
    sourceRef: input.sourceRef,
  };

  // Generate steps for each combination
  const scriptCombinations: SRScriptCombination[] = [];

  for (const combo of combinations) {
    const steps = generateStepsForCombination(combo, input, metadata);
    scriptCombinations.push({ combination: combo, steps });
  }

  const script: ManualSRScript = { metadata, combinations: scriptCombinations };

  // Write outputs
  const outputFormat = mergeOutputFormat(input.outputFormat);
  const { markdownPath, jsonPath, yamlPath } = await writeScriptOutputs(script, outputFormat, projectRoot);

  return { script, markdownPath, jsonPath, yamlPath };
}

/**
 * Generate test steps for a specific SR/browser/OS combination
 */
function generateStepsForCombination(
  combo: SRCombination,
  input: ManualSRScriptInput,
  _metadata: SRScriptMetadata
): SRScriptStep[] {
  const profile = getAnnouncementProfile(combo.screenreader);

  // In a real implementation, this would parse the source (journey/component/diff)
  // and generate specific steps. For now, we return a template structure.
  const steps = generateTemplateSteps(combo, profile, input.sourceRef);

  return steps;
}

/**
 * Generate template steps based on source reference
 * In production, this would parse actual journey/component data
 */
function generateTemplateSteps(
  combo: SRCombination,
  profile: SRAnnouncementProfile,
  _sourceRef: string
): SRScriptStep[] {
  // This is a simplified template - real implementation would parse the source
  const baseSteps: Omit<SRScriptStep, 'stepNumber'>[] = [
    {
      title: 'Open Page',
      action: `Navigate to target URL`,
      expectedAnnouncement: getExpectedAnnouncement(combo.screenreader, 'page_load', profile),
      expectedRole: 'document',
      expectedState: 'focused',
      verification: 'Screenreader announces page title and landmark structure',
      wcagCriteria: ['2.4.1', '1.3.1'],
    },
    {
      title: 'Navigate to Main Content',
      action: 'Press Skip Link or navigate to main landmark',
      expectedAnnouncement: getExpectedAnnouncement(combo.screenreader, 'main_landmark', profile),
      expectedRole: 'main',
      expectedState: 'focused',
      verification: 'Focus moves to main content; SR announces "Hauptinhalt" or "Main"',
      wcagCriteria: ['2.4.1'],
    },
    {
      title: 'Tab Through Interactive Elements',
      action: 'Press Tab repeatedly through all focusable elements',
      expectedAnnouncement: getExpectedAnnouncement(combo.screenreader, 'focus_order', profile),
      expectedRole: 'various',
      expectedState: 'focused',
      verification: 'Focus order is logical; each element announces role, name, state',
      wcagCriteria: ['2.4.3', '2.1.1'],
    },
    {
      title: 'Test Form Interaction',
      action: 'Fill form fields and submit',
      expectedAnnouncement: getExpectedAnnouncement(combo.screenreader, 'form_interaction', profile),
      expectedRole: 'textbox',
      expectedState: 'focused',
      verification: 'Each field announces label, role, state; errors announced via live region',
      wcagCriteria: ['1.3.1', '3.3.2', '4.1.2'],
    },
    {
      title: 'Test Error Handling',
      action: 'Submit invalid data',
      expectedAnnouncement: getExpectedAnnouncement(combo.screenreader, 'error_announcement', profile),
      expectedRole: 'alert',
      expectedState: 'visible',
      verification: 'Error message announced immediately via ARIA live region',
      wcagCriteria: ['3.3.1', '4.1.3'],
    },
  ];

  return baseSteps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));
}

/**
 * Get expected announcement text for a given scenario and SR profile
 */
function getExpectedAnnouncement(
  screenreader: SRCombination['screenreader'],
  scenario: string,
  _profile: SRAnnouncementProfile
): string {
  const announcements: Record<string, Record<string, string>> = {
    page_load: {
      nvda: 'Seitenname, Dokument, 12 Elemente',
      voiceover: 'Seitenname, 12 Elemente',
      jaws: 'Page name, Document, 12 items',
      talkback: 'Page name, 12 items',
      orca: 'Page name, Document, 12 items',
    },
    main_landmark: {
      nvda: 'Hauptinhalt, Bereich',
      voiceover: 'Hauptinhalt, Bereich',
      jaws: 'Main, Region',
      talkback: 'Main, Region',
      orca: 'Main, Region',
    },
    focus_order: {
      nvda: 'Elementname, Rolle, Zustand',
      voiceover: 'Elementname, Rolle',
      jaws: 'Element name, Role, State',
      talkback: 'Element name, Role',
      orca: 'Element name, Role, State',
    },
    form_interaction: {
      nvda: 'Feldname, Bearbeitungsfeld, Zustand',
      voiceover: 'Feldname, Textfeld',
      jaws: 'Field name, Edit, State',
      talkback: 'Field name, Edit box',
      orca: 'Field name, Entry, State',
    },
    error_announcement: {
      nvda: 'Fehler: Fehlermeldung, Warnung',
      voiceover: 'Fehler: Fehlermeldung, Warnung',
      jaws: 'Error: Error message, Alert',
      talkback: 'Error: Error message, Alert',
      orca: 'Error: Error message, Alert',
    },
  };

  return announcements[scenario]?.[screenreader] ?? 'Expected announcement';
}

/**
 * Write script outputs in multiple formats
 */
async function writeScriptOutputs(
  script: ManualSRScript,
  format: OutputFormatConfig,
  projectRoot: string
): Promise<{ markdownPath: string; jsonPath: string; yamlPath: string }> {
  const outputDir = await resolveSafePath(path.join(projectRoot, 'sr-scripts'), { root: projectRoot, mustExist: false });
  await ensureDirAsync(outputDir);

  const baseName = script.metadata.scriptId;

  // Markdown (human-readable)
  const markdown = generateMarkdown(script, format);
  const markdownPath = await resolveSafePath(path.join(outputDir, `${baseName}.md`), { root: projectRoot, mustExist: false });
  await writeFileAsync(markdownPath, markdown);
  logWriteAccess('writing-manual-sr-scripts:generate_script', markdownPath);

  // JSON (machine-readable)
  const jsonPath = await resolveSafePath(path.join(outputDir, `${baseName}.json`), { root: projectRoot, mustExist: false });
  await writeFileAsync(jsonPath, JSON.stringify(script, null, 2));
  logWriteAccess('writing-manual-sr-scripts:generate_script', jsonPath);

  // YAML (metadata + structure)
  const yamlPath = await resolveSafePath(path.join(outputDir, `${baseName}.yml`), { root: projectRoot, mustExist: false });
  await writeFileAsync(yamlPath, yaml.stringify(script));
  logWriteAccess('writing-manual-sr-scripts:generate_script', yamlPath);

  return { markdownPath, jsonPath, yamlPath };
}

/**
 * Generate Markdown output with accessibility-friendly formatting
 */
function generateMarkdown(script: ManualSRScript, format: OutputFormatConfig): string {
  const lines: string[] = [];

  // Header
  lines.push(formatHeading(1, `Manual SR Test Script: ${script.metadata.scriptId}`, format));
  lines.push('');

  // Metadata table
  lines.push(formatHeading(2, 'Metadata', format));
  lines.push('');
  lines.push(formatKeyValue('Script ID', script.metadata.scriptId, format));
  lines.push(formatKeyValue('Target URL', script.metadata.targetUrl || 'TBD', format));
  lines.push(formatKeyValue('WCAG Criteria', script.metadata.wcagCriteria.join(', ') || 'TBD', format));
  lines.push(formatKeyValue('Source', `${script.metadata.source}: ${script.metadata.sourceRef}`, format));
  lines.push(formatKeyValue('Created', script.metadata.createdAt, format));
  lines.push(formatKeyValue('Author', script.metadata.author, format));
  if (script.metadata.reviewedBy) {
    lines.push(formatKeyValue('Reviewed By', script.metadata.reviewedBy, format));
  }
  if (script.metadata.reviewedAt) {
    lines.push(formatKeyValue('Reviewed At', script.metadata.reviewedAt, format));
  }
  lines.push('');

  // Combinations
  lines.push(formatHeading(2, 'Screenreader Combinations', format));
  lines.push('');
  for (const combo of script.metadata.combinations) {
    const priorityIcon = formatIcon(
      combo.priority === 'P1' ? '🔴' : combo.priority === 'P2' ? '🟡' : '🟢',
      combo.priority,
      format.iconMode
    );
    lines.push(formatBullet(
      combo.label,
      `Priority: ${combo.priority}${combo.announcementNotes ? ` - ${combo.announcementNotes}` : ''}`,
      format,
      priorityIcon,
      combo.priority
    ));
  }
  lines.push('');

  // Separator
  lines.push('---');
  lines.push('');

  // Steps per combination
  for (const comboScript of script.combinations) {
    const combo = comboScript.combination;
    lines.push(formatHeading(2, `${combo.label} – ${combo.priority}`, format));
    if (combo.announcementNotes) {
      lines.push(`*Note: ${combo.announcementNotes}*`);
      lines.push('');
    }

    for (const step of comboScript.steps) {
      lines.push(formatStep(step.stepNumber, step.title, format));
      lines.push('');
      lines.push(formatBullet('Action', step.action, format, '➡️', 'Action'));
      lines.push(formatBullet('Expected Announcement', step.expectedAnnouncement, format, '🔊', 'Expected'));
      if (step.expectedRole) {
        lines.push(formatBullet('Expected Role', step.expectedRole, format, '🏷️', 'Role'));
      }
      if (step.expectedState) {
        lines.push(formatBullet('Expected State', step.expectedState, format, '📍', 'State'));
      }
      if (step.verification) {
        lines.push(formatBullet('Verification', step.verification, format, '✅', 'Verify'));
      }
      if (step.notes) {
        lines.push(formatBullet('Notes', step.notes, format, '📝', 'Note'));
      }
      if (step.wcagCriteria?.length) {
        lines.push(formatBullet('WCAG Criteria', step.wcagCriteria.join(', '), format, '📋', 'WCAG'));
      }
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  }

  // Footer
  lines.push(formatHeading(2, 'Usage Instructions', format));
  lines.push('');
  lines.push('1. Open the target URL in the specified browser/screenreader combination.');
  lines.push('2. Follow each step in order, performing the action and verifying the expected announcement.');
  lines.push('3. Mark each step as Pass/Fail/Partial with notes.');
  lines.push('4. Report any discrepancies between expected and actual announcements.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push(`*Generated: ${new Date().toISOString()}*`);
  lines.push(`*Tool: @bit-a11y/writing-manual-sr-scripts v0.1.0*`);

  return lines.join('\n');
}