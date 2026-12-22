/**
 * Core explanation generation logic
 */

import { loadEARLReport } from '@bit-a11y/recording-a11y-results';
import type {
  EARLReport,
  EARLAssertion,
} from '@bit-a11y/recording-a11y-results';
import type {
  ExplainInput,
  ExplanationOutput,
  ExplanationEntry,
  FactCheckResult,
  Template,
  Audience,
  Language,
  ExplanationType,
  Severity,
} from '../types.js';
import {
  DEFAULT_TEMPLATES,
  CRITERION_DESCRIPTIONS,
  CRITERION_SEVERITY,
  CRITERION_LEVEL,
  FIX_HINTS,
} from '../types.js';
import { validateExplainInput } from '../config.js';

/**
 * Generate explanations from EARL reports
 */
export async function generateExplanations(input: ExplainInput): Promise<ExplanationOutput> {
  const validatedInput = validateExplainInput(input);

  // Load all EARL reports
  const reports: EARLReport[] = [];
  for (const path of validatedInput.earlReportPaths) {
    reports.push(await loadEARLReport(path));
  }

  // Combine all assertions
  let allAssertions: EARLAssertion[] = [];
  for (const report of reports) {
    allAssertions = allAssertions.concat(report.assertions);
  }

  // Filter by scope
  const filteredAssertions = filterAssertions(allAssertions, validatedInput.scope);

  // Separate by outcome
  const failed = filteredAssertions.filter(assertion => assertion.result.outcome === 'failed');
  const passed = filteredAssertions.filter(assertion => assertion.result.outcome === 'passed');
  const cantTell = filteredAssertions.filter(assertion => assertion.result.outcome === 'cantTell');
  const inapplicable = filteredAssertions.filter(assertion => assertion.result.outcome === 'inapplicable');
  const suppressed = filteredAssertions.filter(assertion =>
    assertion.result.outcome === 'cantTell' && assertion.result.description?.includes('[SUPPRESSED]')
  );

  // Generate explanations
  const explanations: ExplanationEntry[] = [];

  // Violations (failed)
  for (const assertion of failed) {
    explanations.push(await createViolationExplanation(assertion, validatedInput));
  }

  // Passes (if requested)
  if (validatedInput.includePasses) {
    for (const assertion of passed) {
      explanations.push(await createPassExplanation(assertion, validatedInput));
    }
  }

  // Suppressions
  if (validatedInput.includeSuppressed) {
    for (const assertion of suppressed) {
      explanations.push(await createSuppressionExplanation(assertion, validatedInput));
    }
  }

  // Fact-check all explanations
  const factCheck = factCheckExplanations(explanations, allAssertions);

  // Build output
  const output: ExplanationOutput = {
    generatedAt: new Date().toISOString(),
    audience: validatedInput.audience,
    language: validatedInput.language,
    summary: {
      totalAssertions: allAssertions.length,
      passed: passed.length,
      failed: failed.length,
      cantTell: cantTell.length,
      inapplicable: inapplicable.length,
      suppressed: suppressed.length,
    },
    explanations,
    factCheck,
  };

  return output;
}

/**
 * Filter assertions by scope criteria
 */
function filterAssertions(assertions: EARLAssertion[], scope?: ExplainInput['scope']): EARLAssertion[] {
  if (!scope) return assertions;

  return assertions.filter(assertion => {
    if (scope.criteria?.length && assertion.test.wcagCriterion && !scope.criteria.includes(assertion.test.wcagCriterion)) {
      return false;
    }
    if (scope.modes?.length && !scope.modes.includes(assertion.mode)) {
      return false;
    }
    if (scope.outcomes?.length && !scope.outcomes.includes(assertion.result.outcome)) {
      return false;
    }
    return true;
  });
}

/**
 * Create violation explanation
 */
async function createViolationExplanation(assertion: EARLAssertion, input: ExplainInput): Promise<ExplanationEntry> {
  const template = findTemplate('violation', input.audience, input.language);
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const rule = assertion.test.actRule ?? assertion.test.title;
  const selector = assertion.result.pointer ?? 'document';
  const mode = assertion.mode;
  const tool = assertion.testedBy.name;

  const variables = {
    criterion,
    rule,
    selector,
    mode,
    assertionId: assertion.assertionId,
    tool,
    resultDescription: assertion.result.description ?? 'No description',
    criterionDescription: getCriterionDescription(criterion, input.language),
    wcagDescription: getWCAGDescription(criterion, input.language),
    fixHint: getFixHint(rule, input.language),
    severity: getSeverity(criterion),
    plainLanguageDescription: getPlainLanguageDescription(assertion, input.language),
    userImpact: getUserImpact(assertion, input.language),
    level: getWCAGLevel(criterion),
  };

  const explanation = renderTemplate(template.template, variables);
  const citations = [assertion.assertionId];

  return {
    assertionId: assertion.assertionId,
    criterion,
    rule,
    outcome: 'failed',
    selector,
    mode,
    explanation,
    citations,
    fixHint: variables.fixHint,
    businessImpact: variables.userImpact,
    severity: variables.severity,
    type: 'violation',
  };
}

/**
 * Create pass explanation
 */
async function createPassExplanation(assertion: EARLAssertion, input: ExplainInput): Promise<ExplanationEntry> {
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const rule = assertion.test.actRule ?? assertion.test.title;
  const selector = assertion.result.pointer ?? 'document';
  const mode = assertion.mode;

  const explanation = input.language === 'de'
    ? `## ${criterion} (${rule}) — BESTANDEN\n\nSelektor: \`${selector}\`\nModus: ${mode}\nAssertion: ${assertion.assertionId}\n\nWas geprüft wurde: ${assertion.result.description ?? 'Keine Beschreibung'}\n\nQuellen: ${assertion.assertionId}`
    : `## ${criterion} (${rule}) — PASSED\n\nSelector: \`${selector}\`\nMode: ${mode}\nAssertion: ${assertion.assertionId}\n\nWhat was checked: ${assertion.result.description ?? 'No description'}\n\nCitations: ${assertion.assertionId}`;

  return {
    assertionId: assertion.assertionId,
    criterion,
    rule,
    outcome: 'passed',
    selector,
    mode,
    explanation,
    citations: [assertion.assertionId],
    type: 'pass',
  };
}

/**
 * Create suppression explanation
 */
async function createSuppressionExplanation(assertion: EARLAssertion, input: ExplainInput): Promise<ExplanationEntry> {
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const rule = assertion.test.actRule ?? assertion.test.title;
  const selector = assertion.result.pointer ?? 'document';

  // Extract suppression info from description
  const desc = assertion.result.description ?? '';
  const suppressionMatch = desc.match(/\[SUPPRESSED\]\s*(.+?)\s*\((.+?)\)/);
  const justification = suppressionMatch?.[1] ?? 'Keine Begründung angegeben';
  const supId = suppressionMatch?.[2] ?? 'unknown';

  const explanation = input.language === 'de'
    ? `## SUPPRESSION — ${criterion} — ${rule}\n\n**Selektor:** \`${selector}\`\n**Begründung:** ${justification}\n**Suppression-ID:** ${supId}\n**Assertion:** ${assertion.assertionId}\n\n**Quellen:** ${assertion.assertionId}`
    : `## SUPPRESSION — ${criterion} — ${rule}\n\n**Selector:** \`${selector}\`\n**Justification:** ${justification}\n**Suppression ID:** ${supId}\n**Assertion:** ${assertion.assertionId}\n\n**Citations:** ${assertion.assertionId}`;

  return {
    assertionId: assertion.assertionId,
    criterion,
    rule,
    outcome: 'cantTell',
    selector,
    mode: assertion.mode,
    explanation,
    citations: [assertion.assertionId],
    type: 'suppression',
  };
}

/**
 * Find template for type/audience/language
 */
function findTemplate(type: ExplanationType, audience: Audience, language: Language): Template {
  // Try exact match
  let template = DEFAULT_TEMPLATES.find(candidate => candidate.type === type && template.audience === audience && template.language === language);
  if (template) return template;

  // Fallback: same type, same language, any audience
  template = DEFAULT_TEMPLATES.find(candidate => candidate.type === type && template.language === language);
  if (template) return template;

  // Fallback: any template of this type in English
  template = DEFAULT_TEMPLATES.find(candidate => candidate.type === type && template.language === 'en');
  if (template) return template;

  // Last resort: first template of this type
  template = DEFAULT_TEMPLATES.find(candidate => candidate.type === type);
  if (template) return template;

  // Ultimate fallback - DEFAULT_TEMPLATES is guaranteed non-empty
  return DEFAULT_TEMPLATES[0]!;
}

/**
 * Simple template renderer
 */
function renderTemplate(template: string, variables: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
  }
  return result;
}

/**
 * Fact-check explanations against EARL assertions
 */
export function factCheckExplanations(explanations: ExplanationEntry[], allAssertions: EARLAssertion[]): FactCheckResult {
  const assertionMap = new Map(allAssertions.map(assertion => [assertion.assertionId, assertion]));
  let checked = 0;
  let verified = 0;
  const hallucinated: string[] = [];

  for (const exp of explanations) {
    checked++;

    // Check that assertion exists
    const assertion = assertionMap.get(exp.assertionId);
    if (!assertion) {
      hallucinated.push(`Assertion ${exp.assertionId} not found in EARL`);
      continue;
    }

    // Check criterion matches
    if (assertion.test.wcagCriterion !== exp.criterion) {
      hallucinated.push(`Criterion mismatch for ${exp.assertionId}: expected ${assertion.test.wcagCriterion}, got ${exp.criterion}`);
      continue;
    }

    // Check outcome matches
    if (assertion.result.outcome !== exp.outcome) {
      hallucinated.push(`Outcome mismatch for ${exp.assertionId}: expected ${assertion.result.outcome}, got ${exp.outcome}`);
      continue;
    }

    // Check selector matches
    if (assertion.result.pointer !== exp.selector) {
      hallucinated.push(`Selector mismatch for ${exp.assertionId}: expected ${assertion.result.pointer}, got ${exp.selector}`);
      continue;
    }

    verified++;
  }

  return {
    checked,
    verified,
    flagged: checked - verified,
    hallucinated,
  };
}

/**
 * Get criterion description in language
 */
function getCriterionDescription(criterion: string, language: Language): string {
  const desc = CRITERION_DESCRIPTIONS[criterion];
  if (!desc) return 'Keine Beschreibung verfügbar';
  const localized = desc[language] ?? desc.en;
  return localized.text;
}

/**
 * Get WCAG Understanding doc description
 */
function getWCAGDescription(criterion: string, language: Language): string {
  const base = language === 'de' ? 'Siehe WCAG 2.2 Understanding' : 'See WCAG 2.2 Understanding';
  return `${base} for ${criterion}`;
}

/**
 * Get fix hint for rule
 */
function getFixHint(rule: string, language: Language): string {
  const hint = FIX_HINTS[rule];
  if (!hint) return language === 'de' ? 'Kein spezifischer Fix-Hinweis verfügbar' : 'No specific fix hint available';
  const localized = hint[language] ?? hint.en;
  return localized.text;
}

/**
 * Get severity for criterion
 */
function getSeverity(criterion: string): Severity {
  return CRITERION_SEVERITY[criterion] ?? 'medium';
}

/**
 * Get plain language description for product owners
 */
function getPlainLanguageDescription(assertion: EARLAssertion, language: Language): string {
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const desc = getCriterionDescription(criterion, language);

  if (language === 'de') {
    return `Die Komponente erfüllt "${desc}" nicht. ${assertion.result.description ?? ''}`;
  }
  return `Component fails "${desc}". ${assertion.result.description ?? ''}`;
}

/**
 * Get user impact description
 */
function getUserImpact(assertion: EARLAssertion, language: Language): string {
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const severity = CRITERION_SEVERITY[criterion] ?? 'medium';

  const impacts: Record<Severity, Record<Language, string>> = {
    critical: {
      de: 'Blockiert Nutzer mit Behinderungen vollständig',
      en: 'Completely blocks users with disabilities',
      fr: 'Bloque complètement les utilisateurs en situation de handicap',
      it: 'Blocca completamente gli utenti con disabilità',
    },
    high: {
      de: 'Erschwert die Nutzung massiv für Nutzer mit Behinderungen',
      en: 'Severely hinders use for users with disabilities',
      fr: 'Entrave fortement l\'utilisation pour les utilisateurs en situation de handicap',
      it: 'Ostacola gravemente l\'uso per utenti con disabilità',
    },
    medium: {
      de: 'Erschwert die Nutzung für einige Nutzer mit Behinderungen',
      en: 'Hinders use for some users with disabilities',
      fr: 'Gêne l\'utilisation pour certains utilisateurs en situation de handicap',
      it: 'Ostacola l\'uso per alcuni utenti con disabilità',
    },
    low: {
      de: 'Kosmetisches Problem, geringe Auswirkung',
      en: 'Cosmetic issue, minor impact',
      fr: 'Problème cosmétique, impact mineur',
      it: 'Problema cosmetico, impatto minore',
    },
  };

  return impacts[severity]?.[language] ?? impacts[severity]?.en ?? 'Unbekannte Auswirkung';
}

/**
 * Get WCAG level (A/AA/AAA)
 */
function getWCAGLevel(criterion: string): 'A' | 'AA' | 'AAA' {
  return CRITERION_LEVEL[criterion] ?? 'AA';
}

/**
 * Explain a single assertion
 */
export async function explainAssertion(
  assertionId: string,
  earlReportPath: string,
  audience: Audience,
  language: Language
): Promise<ExplanationEntry | null> {
  const report = await loadEARLReport(earlReportPath);
  const assertion = report.assertions.find(assertionItem => assertionItem.assertionId === assertionId);

  if (!assertion) return null;

  const input = { audience, language } as ExplainInput;

  switch (assertion.result.outcome) {
    case 'failed':
      return createViolationExplanation(assertion, input);
    case 'passed':
      return createPassExplanation(assertion, input);
    case 'cantTell':
      if (assertion.result.description?.includes('[SUPPRESSED]')) {
        return createSuppressionExplanation(assertion, input);
      }
      return createCantTellExplanation(assertion, input);
    default:
      return createInapplicableExplanation(assertion, input);
  }
}

async function createCantTellExplanation(assertion: EARLAssertion, input: ExplainInput): Promise<ExplanationEntry> {
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const rule = assertion.test.actRule ?? assertion.test.title;
  const selector = assertion.result.pointer ?? 'document';

  const explanation = input.language === 'de'
    ? `## ${criterion} — ${rule} — NICHT BEURTEILBAR\n\n**Selektor:** \`${selector}\`\n**Grund:** ${assertion.result.description ?? 'Keine Begründung'}\n\n**Quellen:** ${assertion.assertionId}`
    : `## ${criterion} — ${rule} — CANNOT TELL\n\n**Selector:** \`${selector}\`\n**Reason:** ${assertion.result.description ?? 'No reason'}\n\n**Citations:** ${assertion.assertionId}`;

  return {
    assertionId: assertion.assertionId,
    criterion,
    rule,
    outcome: 'cantTell',
    selector,
    mode: assertion.mode,
    explanation,
    citations: [assertion.assertionId],
    type: 'violation',
  };
}

async function createInapplicableExplanation(assertion: EARLAssertion, input: ExplainInput): Promise<ExplanationEntry> {
  const criterion = assertion.test.wcagCriterion ?? 'unknown';
  const rule = assertion.test.actRule ?? assertion.test.title;
  const selector = assertion.result.pointer ?? 'document';

  const explanation = input.language === 'de'
    ? `## ${criterion} — ${rule} — NICHT ANWENDBAR\n\n**Selektor:** \`${selector}\`\n**Grund:** Kriterium nicht anwendbar auf dieses Element\n\n**Quellen:** ${assertion.assertionId}`
    : `## ${criterion} — ${rule} — INAPPLICABLE\n\n**Selector:** \`${selector}\`\n**Reason:** Criterion not applicable to this element\n\n**Citations:** ${assertion.assertionId}`;

  return {
    assertionId: assertion.assertionId,
    criterion,
    rule,
    outcome: 'inapplicable',
    selector,
    mode: assertion.mode,
    explanation,
    citations: [assertion.assertionId],
    type: 'violation',
  };
}