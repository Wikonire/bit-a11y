/**
 * @bit-a11y/accessible-story-writer — Extend Mode
 * Adds accessibility ACs, WCAG mapping, Three-Tier plan to existing story
 */

import type {
  StoryInput,
  ExtendedStory,
  AccessibilityAC,
  WCAGMapping,
  ThreeTierPlan,
  DoDChecklist,
  TierCoverage,
} from './types.js';
import { getTierCoverage, getCriterion } from './wcag-mapping.js';

interface ACDefinition {
  id: string;
  text: string;
  wcagCriteria: string[];
  severity: 'critical' | 'high' | 'medium' | 'low';
  rationale: string;
  obliqueComponent?: string;
}

export const AC_DEFINITIONS: ACDefinition[] = [
  {
    id: 'AC-A11y-1',
    text: 'All inputs have programmatically associated labels (`<label for>`, `aria-label`, or `aria-labelledby`)',
    wcagCriteria: ['1.3.1', '3.3.2'],
    severity: 'critical',
    rationale: 'Screenreader users need programmatic label association. Placeholder alone is insufficient per WCAG 3.3.2.',
    obliqueComponent: 'ob-input'
  },
  {
    id: 'AC-A11y-2',
    text: 'Required fields marked with `aria-required="true"` and visible indicator (not color alone)',
    wcagCriteria: ['1.3.1', '3.3.2', '1.4.1'],
    severity: 'critical',
    rationale: 'Required state must be conveyed programmatically and visually without relying on color alone.',
    obliqueComponent: 'ob-input'
  },
  {
    id: 'AC-A11y-3',
    text: 'Error messages announced via `aria-live="polite"` and linked to field via `aria-describedby`',
    wcagCriteria: ['3.3.1', '4.1.3'],
    severity: 'critical',
    rationale: 'Dynamic errors must be announced without focus loss. Status messages require live region per WCAG 4.1.3.',
    obliqueComponent: 'ob-alert'
  },
  {
    id: 'AC-A11y-4',
    text: 'Focus order logical; visible focus indicator 3px solid #005ea5 on all interactive elements',
    wcagCriteria: ['2.4.3', '2.4.7'],
    severity: 'high',
    rationale: 'Keyboard users must see focus. BIT/FOITT brand blue #005ea5 meets 3:1 contrast against white.',
    obliqueComponent: 'ob-button, ob-input, ob-select, ob-master-layout'
  },
  {
    id: 'AC-A11y-5',
    text: 'Submit button has accessible name describing action (e.g., "Submit contact form")',
    wcagCriteria: ['4.1.2'],
    severity: 'critical',
    rationale: 'Icon-only buttons require aria-label. Button purpose must be clear to screenreader users.',
    obliqueComponent: 'ob-button'
  },
  {
    id: 'AC-A11y-6',
    text: 'Form works at 200% zoom, no horizontal scroll (reflow)',
    wcagCriteria: ['1.4.10'],
    severity: 'high',
    rationale: 'Low vision users zoom to 200%+. Content must reflow without horizontal scrolling.',
    obliqueComponent: 'ob-master-layout'
  },
  {
    id: 'AC-A11y-7',
    text: 'Color not sole indicator for required/error state (icon + text, or pattern)',
    wcagCriteria: ['1.4.1'],
    severity: 'high',
    rationale: 'Colorblind users cannot distinguish red/green alone. Required/error must have non-color indicator.',
    obliqueComponent: 'ob-input, ob-alert'
  },
  {
    id: 'AC-A11y-8',
    text: 'Form completion announced; focus moves to success message',
    wcagCriteria: ['3.3.2', '4.1.3'],
    severity: 'high',
    rationale: 'Success feedback must be announced. Focus management prevents disorientation after submit.',
    obliqueComponent: 'ob-alert, ob-master-layout'
  },
  {
    id: 'AC-A11y-9',
    text: 'Headings form logical hierarchy (h1 → h2 → h3); no skipped levels',
    wcagCriteria: ['1.3.1', '2.4.6'],
    severity: 'high',
    rationale: 'Screenreader users navigate by heading structure. Skipped levels break mental model.',
    obliqueComponent: 'ob-master-layout'
  },
  {
    id: 'AC-A11y-10',
    text: 'Link text describes destination/purpose; no "click here" or "read more" without context',
    wcagCriteria: ['2.4.4'],
    severity: 'high',
    rationale: 'Link purpose must be clear from text alone. Screenreader users often list links out of context.',
    obliqueComponent: 'ob-button (as link), ob-master-layout navigation'
  },
  {
    id: 'AC-A11y-11',
    text: 'Page has unique, descriptive `<title>` and `lang` attribute',
    wcagCriteria: ['2.4.2', '3.1.1'],
    severity: 'high',
    rationale: 'Page title identifies content in tabs/history. Lang attribute enables correct SR pronunciation.',
    obliqueComponent: 'ob-master-layout'
  },
  {
    id: 'AC-A11y-12',
    text: 'Skip to main content link as first focusable element',
    wcagCriteria: ['2.4.1'],
    severity: 'critical',
    rationale: 'Keyboard users bypass repetitive navigation. Provided by ob-master-layout automatically.',
    obliqueComponent: 'ob-master-layout'
  }
];

export async function extendStory(input: StoryInput): Promise<ExtendedStory> {
  const { personas = [], wcagLevel = '2.2 AA' } = input;

  // Select ACs based on personas and wcagLevel
  const selectedACs = selectACs(personas, wcagLevel);

  // Build accessibility ACs with full metadata
  const accessibilityACs: AccessibilityAC[] = selectedACs.map(def => {
    const tierCoverage = computeTierCoverage(def.wcagCriteria);
    return {
      id: def.id,
      text: def.text,
      wcagCriteria: def.wcagCriteria,
      severity: def.severity,
      rationale: def.rationale,
      tierCoverage,
      obliqueComponent: def.obliqueComponent
    };
  });

  // WCAG Mapping
  const wcagMapping: WCAGMapping[] = accessibilityACs.flatMap(ac =>
    ac.wcagCriteria.map(cid => {
      const criterion = getCriterion(cid);
      return {
        acId: ac.id,
        wcagCriteria: criterion ? [criterion] : [{ id: cid, title: '', level: 'AA' as const, principle: 'perceivable' as const }]
      };
    })
  );

  // Three-Tier Plan
  const threeTierPlan = buildThreeTierPlan(accessibilityACs);

  // DoD Checklist
  const dod: DoDChecklist = {
    tier1: true,
    tier2: true,
    tier3a: true,
    tier3b: true
  };

  return {
    story: input,
    accessibilityACs,
    wcagMapping,
    threeTierPlan,
    dod
  };
}

function selectACs(personas: string[], wcagLevel: string): ACDefinition[] {
  const personaCriteria = getPersonaCriteria(personas);
  return AC_DEFINITIONS.filter(def => {
    // Filter by WCAG level (2.1 AA vs 2.2 AA)
    if (wcagLevel === '2.1 AA') {
      // All current ACs are valid for 2.1 AA
    }
    // Match persona needs
    return def.wcagCriteria.some(c => personaCriteria.includes(c)) || personas.length === 0;
  });
}

function getPersonaCriteria(personas: string[]): string[] {
  const personaMap: Record<string, string[]> = {
    screen_reader_user: ['1.1.1', '1.3.1', '2.4.1', '2.4.3', '2.4.4', '2.4.6', '3.3.1', '3.3.2', '4.1.2', '4.1.3'],
    keyboard_only_user: ['2.1.1', '2.1.2', '2.4.1', '2.4.3', '2.4.7'],
    low_vision_user: ['1.4.3', '1.4.4', '1.4.10', '1.4.11', '2.4.7'],
    cognitive_disability_user: ['3.2.1', '3.2.2', '3.3.1', '3.3.2', '3.3.3', '3.3.4'],
    motor_impairment_user: ['2.1.1', '2.1.2', '2.5.1', '2.5.2', '2.5.7', '2.5.8'],
    deaf_hoh_user: ['1.2.1', '1.2.2', '1.2.4', '1.2.5']
  };
  return personas.flatMap(p => personaMap[p] ?? []);
}

function computeTierCoverage(criteria: string[]): TierCoverage {
  const coverage = criteria.map(getTierCoverage);
  return {
    tier1: coverage.some(c => c.tier1),
    tier2: coverage.some(c => c.tier2),
    tier3a: coverage.some(c => c.tier3a),
    tier3b: coverage.some(c => c.tier3b)
  };
}

function buildThreeTierPlan(acs: AccessibilityAC[]): ThreeTierPlan {
  const tier1Acs = acs.filter(ac => ac.tierCoverage.tier1).map(ac => ac.id);
  const tier2Acs = acs.filter(ac => ac.tierCoverage.tier2).map(ac => ac.id);
  const tier3aAcs = acs.filter(ac => ac.tierCoverage.tier3a).map(ac => ac.id);
  const tier3bAcs = acs.filter(ac => ac.tierCoverage.tier3b).map(ac => ac.id);

  return {
    tier1: {
      tool: 'axe-core + Playwright',
      coveredACs: tier1Acs,
      testApproach: 'Automated: labels, ARIA, contrast, focus-visible, color-only, landmarks, skip-link',
      automationLevel: tier1Acs.length > 0 ? 'full' : 'partial'
    },
    tier2: {
      tool: 'Guidepup (NVDA/VoiceOver/Orca)',
      coveredACs: tier2Acs,
      testApproach: 'Screenreader: error announcement, focus order, live regions, heading nav, landmark nav',
      automationLevel: tier2Acs.length > 0 ? 'full' : 'partial'
    },
    tier3a: {
      tool: 'Developers (DoD + User Journey)',
      coveredACs: tier3aAcs,
      testApproach: 'Keyboard-only flow, zoom 200%, high contrast, focus indicator, form validation, link context',
      automationLevel: 'manual'
    },
    tier3b: {
      tool: 'Paid disabled experts (per feature/release per DoD)',
      coveredACs: tier3bAcs,
      testApproach: 'Cognitive walkthrough, assistive tech combos (SR + Braille, voice control), motor impairment, real workflows',
      automationLevel: 'manual'
    }
  };
}