/**
 * @bit-a11y/accessible-story-writer — Fix Mode
 * Corrects story + diff + justification per correction (WCAG + Three-Tier)
 */

import type { StoryInput, FixResult, DiffItem, Justification, TierCoverage, MissingAC, WeakAC, AcceptanceCriterion } from './types.js';
import { getCriterion, getTierCoverage } from '@bit-a11y/a11y-quality-shared';
import { reviewStory } from './review.js';

export async function fixStory(input: StoryInput): Promise<FixResult> {
  const { existingACs = [] } = input;

  // First, review to identify gaps
  const review = await reviewStory(input);

  // Build corrected ACs list
  const correctedACs = buildCorrectedACs(existingACs, review.missing, review.weak);

  // Generate diff
  const diff = generateDiff(existingACs, correctedACs);

  // Generate justifications
  const justifications = generateJustifications(review.missing, review.weak);

  // Build corrected story markdown
  const correctedStory = buildCorrectedStory(input.story, correctedACs);

  return {
    correctedStory,
    diff,
    justifications
  };
}

function buildCorrectedACs(
  existingACs: AcceptanceCriterion[],
  missing: MissingAC[],
  weak: WeakAC[]
): AcceptanceCriterion[] {
  const corrected = [...existingACs];

  // Add missing ACs
  for (const missingAC of missing) {
    corrected.push({
      id: missingAC.suggestedAC.id,
      text: missingAC.suggestedAC.text,
      wcagCriteria: missingAC.suggestedAC.wcagCriteria,
      testable: true,
      tierCoverage: missingAC.suggestedAC.tierCoverage
    });
  }

  // Fix weak ACs (mark as testable, add WCAG mapping)
  for (const weakAC of weak) {
    const idx = corrected.findIndex(ac => ac.text === weakAC.originalAC);
    if (idx >= 0) {
      const existing = corrected[idx]!;
      corrected[idx] = {
        id: existing.id,
        text: existing.text,
        wcagCriteria: inferWCAGCriteria(weakAC.suggestion),
        testable: true,
        tierCoverage: computeTierCoverage(inferWCAGCriteria(weakAC.suggestion))
      };
    }
  }

  return corrected;
}

function inferWCAGCriteria(suggestion: string): string[] {
  const criteria: string[] = [];
  if (suggestion.includes('label')) criteria.push('1.3.1', '3.3.2');
  if (suggestion.includes('focus indicator')) criteria.push('2.4.7');
  if (suggestion.includes('error announcement') || suggestion.includes('live region')) criteria.push('3.3.1', '4.1.3');
  if (suggestion.includes('heading')) criteria.push('1.3.1', '2.4.6');
  if (suggestion.includes('link')) criteria.push('2.4.4');
  if (suggestion.includes('zoom') || suggestion.includes('reflow')) criteria.push('1.4.10');
  if (suggestion.includes('color')) criteria.push('1.4.1');
  if (suggestion.includes('button') || suggestion.includes('name')) criteria.push('4.1.2');
  return criteria.length > 0 ? criteria : ['1.3.1'];
}

function generateDiff(existingACs: AcceptanceCriterion[], correctedACs: AcceptanceCriterion[]): DiffItem[] {
  const diff: DiffItem[] = [];
  const existingMap = new Map(existingACs.map(ac => [ac.id ?? ac.text, ac]));
  const correctedMap = new Map(correctedACs.map(ac => [ac.id ?? ac.text, ac]));

  // Find added
  for (const [key, ac] of correctedMap) {
    if (!existingMap.has(key)) {
      diff.push({
        type: 'added',
        acId: ac.id ?? `new-${key}`,
        newText: ac.text
      });
    }
  }

  // Find modified
  for (const [key, ac] of correctedMap) {
    const existing = existingMap.get(key);
    if (existing && JSON.stringify(existing) !== JSON.stringify(ac)) {
      diff.push({
        type: 'modified',
        acId: ac.id ?? key,
        oldText: existing.text,
        newText: ac.text
      });
    }
  }

  // Find removed
  for (const [key, ac] of existingMap) {
    if (!correctedMap.has(key)) {
      diff.push({
        type: 'removed',
        acId: ac.id ?? key,
        oldText: ac.text,
        newText: ''
      });
    }
  }

  return diff;
}

function generateJustifications(missing: MissingAC[], weak: WeakAC[]): Justification[] {
  const justifications: Justification[] = [];

  for (const missingAC of missing) {
    const criterion = missingAC.wcagCriteria[0]!;
    const crit = getCriterion(criterion);
    justifications.push({
      acId: missingAC.suggestedAC.id,
      wcagCriterion: criterion,
      wcagTitle: crit?.title ?? 'Unknown',
      rationale: missingAC.suggestedAC.rationale,
      tierImpact: missingAC.suggestedAC.tierCoverage,
      obliqueComponent: missingAC.suggestedAC.obliqueComponent
    });
  }

  for (const weakAC of weak) {
    const criteria = inferWCAGCriteria(weakAC.suggestion);
    const criterion = criteria[0]!;
    const crit = getCriterion(criterion);
    justifications.push({
      acId: weakAC.originalAC,
      wcagCriterion: criterion,
      wcagTitle: crit?.title ?? 'Unknown',
      rationale: `Fixed vague AC: ${weakAC.issue}. ${weakAC.suggestion}`,
      tierImpact: computeTierCoverage(criteria),
      obliqueComponent: undefined
    });
  }

  return justifications;
}

function computeTierCoverage(criteria: string[]): TierCoverage {
  const coverage = criteria.map(getTierCoverage);
  return {
    automatedTestGeneration: coverage.some(tierCoverage => tierCoverage.automatedTestGeneration),
    regressionATTests: coverage.some(tierCoverage => tierCoverage.regressionATTests),
    manualDevTests: coverage.some(tierCoverage => tierCoverage.manualDevTests),
    manualATTests: coverage.some(tierCoverage => tierCoverage.manualATTests)
  };
}

function buildCorrectedStory(originalStory: string, correctedACs: AcceptanceCriterion[]): string {
  // Find AC section and replace
  const lines = originalStory.split('\n');
  const acStart = lines.findIndex(line => line.toLowerCase().includes('acceptance criteria'));
  
  if (acStart === -1) {
    // No AC section, append at end
    return originalStory + '\n\n### Accessibility Acceptance Criteria\n' + 
      correctedACs.map(ac => `- [ ] ${ac.id}: ${ac.text}`).join('\n');
  }

  // Replace from AC section to end
  const beforeAC = lines.slice(0, acStart + 1);
  const acLines = correctedACs.map(ac => `- [ ] ${ac.id}: ${ac.text}`);
  return [...beforeAC, '', '### Accessibility Acceptance Criteria', '', ...acLines].join('\n');
}