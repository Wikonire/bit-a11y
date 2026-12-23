/**
 * Accessibility output validation rules
 * Re-exports all rules from category-specific modules
 */

export * from './text-content.js';
export * from './structure.js';
export * from './output-specific.js';
import type { Rule } from '../types.js';
import {
  noAllCapsWordsRule,
  noUnicodeSymbolsRule,
  noBracketsAnnouncedRule,
  noEmojiRule,
  noParenthesesAnnouncedRule,
} from './text-content.js';
import {
  headingHierarchyRule,
  headingDescriptiveRule,
  lineLengthRule,
  explicitLabelsRule,
} from './structure.js';
import {
  cliNoProgressSpinnerRule,
  cliExplicitStatusRule,
  markdownNoHtmlRule,
  noTablesAsciiRule,
  noColorOnlyMeaningRule,
  progressReportedRule,
  importantAtEndRule,
  longOutputExportRule,
  plainErrorMessagesRule,
  numberedMenusRule,
} from './output-specific.js';

/** All rules exported as array */
export const ALL_RULES: Rule[] = [
  noAllCapsWordsRule,
  noUnicodeSymbolsRule,
  noBracketsAnnouncedRule,
  noEmojiRule,
  noParenthesesAnnouncedRule,
  headingHierarchyRule,
  headingDescriptiveRule,
  lineLengthRule,
  explicitLabelsRule,
  cliNoProgressSpinnerRule,
  cliExplicitStatusRule,
  markdownNoHtmlRule,
  // New rules from accessible-cli-output (Sampath et al. CHI 2021)
  noTablesAsciiRule,
  noColorOnlyMeaningRule,
  progressReportedRule,
  importantAtEndRule,
  longOutputExportRule,
  plainErrorMessagesRule,
  numberedMenusRule,
];