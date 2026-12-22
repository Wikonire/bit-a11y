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
  DemandCoverage,
  ACTConsiderationRef,
} from './types.js';
import { getTierCoverage, getCriterion } from '@bit-a11y/a11y-quality-shared';
import { getDemandCoverageCriteria, ALL_DEMAND_COVERAGE, DEFAULT_WCAG_LEVEL } from './types.js';
import { createACTLookupSkill } from '@bit-a11y/act-lookup';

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
    obliqueComponent: 'ob-autocomplete, ob-file-upload, ob-nested-form, ob-date'
  },
  {
    id: 'AC-A11y-2',
    text: 'Required fields marked with `aria-required="true"` and visible indicator (not color alone)',
    wcagCriteria: ['1.3.1', '3.3.2', '1.4.1'],
    severity: 'critical',
    rationale: 'Required state must be conveyed programmatically and visually without relying on color alone.',
    obliqueComponent: 'ob-autocomplete, ob-file-upload, ob-nested-form, ob-date'
  },
  {
    id: 'AC-A11y-3',
    text: 'Error messages announced via `aria-live="polite"` and linked to field via `aria-describedby`',
    wcagCriteria: ['3.3.1', '4.1.3'],
    severity: 'critical',
    rationale: 'Dynamic errors must be announced without focus loss. Status messages require live region per WCAG 4.1.3.',
    obliqueComponent: 'ob-alert, ob-notification'
  },
  {
    id: 'AC-A11y-4',
    text: 'Focus order logical; visible focus indicator 3px solid #005ea5 on all interactive elements',
    wcagCriteria: ['2.4.3', '2.4.7'],
    severity: 'high',
    rationale: 'Keyboard users must see focus. BIT/FOITT brand blue #005ea5 meets 3:1 contrast against white.',
    obliqueComponent: 'ob-button, ob-autocomplete, ob-file-upload, ob-master-layout, ob-nav-tree, ob-service-navigation'
  },
  {
    id: 'AC-A11y-5',
    text: 'Submit button has accessible name describing action (e.g., "Submit contact form")',
    wcagCriteria: ['4.1.2'],
    severity: 'critical',
    rationale: 'Icon-only buttons require aria-label. Button purpose must be clear to screenreader users.',
    obliqueComponent: 'ob-button, ob-icon-button'
  },
  {
    id: 'AC-A11y-6',
    text: 'Form works at 200% zoom, no horizontal scroll (reflow)',
    wcagCriteria: ['1.4.10'],
    severity: 'high',
    rationale: 'Low vision users zoom to 200%+. Content must reflow without horizontal scrolling.',
    obliqueComponent: 'ob-master-layout, ob-column-layout'
  },
  {
    id: 'AC-A11y-7',
    text: 'Color not sole indicator for required/error state (icon + text, or pattern)',
    wcagCriteria: ['1.4.1'],
    severity: 'high',
    rationale: 'Colorblind users cannot distinguish red/green alone. Required/error must have non-color indicator.',
    obliqueComponent: 'ob-alert, ob-notification, ob-autocomplete, ob-file-upload'
  },
  {
    id: 'AC-A11y-8',
    text: 'Form completion announced; focus moves to success message',
    wcagCriteria: ['3.3.2', '4.1.3'],
    severity: 'high',
    rationale: 'Success feedback must be announced. Focus management prevents disorientation after submit.',
    obliqueComponent: 'ob-alert, ob-notification, ob-master-layout'
  },
  {
    id: 'AC-A11y-9',
    text: 'Headings form logical hierarchy (h1 → h2 → h3); no skipped levels',
    wcagCriteria: ['1.3.1', '2.4.6'],
    severity: 'high',
    rationale: 'Screenreader users navigate by heading structure. Skipped levels break mental model.',
    obliqueComponent: 'ob-master-layout, ob-master-layout-header'
  },
  {
    id: 'AC-A11y-10',
    text: 'Link text describes destination/purpose; no "click here" or "read more" without context',
    wcagCriteria: ['2.4.4'],
    severity: 'high',
    rationale: 'Link purpose must be clear from text alone. Screenreader users often list links out of context.',
    obliqueComponent: 'ob-master-layout-navigation, ob-breadcrumb, ob-service-navigation, ob-button'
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
  },
  {
    id: 'AC-A11y-13',
    text: 'Focus indicator visible on both hover and focus (not focus-only); 3px solid #005ea5 minimum',
    wcagCriteria: ['2.4.7', '1.4.11'],
    severity: 'high',
    rationale: 'Hover and focus must both show indicator per 1.4.11 Non-text Contrast. Focus-only fails for mouse users. BIT blue meets 3:1.',
    obliqueComponent: 'ob-button, ob-icon-button, ob-autocomplete, ob-file-upload, ob-master-layout, ob-nav-tree, ob-service-navigation'
  },
  {
    id: 'AC-A11y-14',
    text: 'Touch targets minimum 44×44 CSS pixels (pointer input)',
    wcagCriteria: ['2.5.8'],
    severity: 'high',
    rationale: 'WCAG 2.5.8 Target Size (Minimum) AA requires 44×44 CSS px for pointer inputs. Exceptions: inline, user-agent, essential.',
    obliqueComponent: 'ob-button, ob-icon-button, ob-autocomplete, ob-file-upload, ob-nav-tree, ob-service-navigation, ob-breadcrumb, ob-collapse, ob-selectable'
  },
  {
    id: 'AC-A11y-15',
    text: 'Reduced motion respected; no auto-play animation >5s without pause/stop/hide',
    wcagCriteria: ['2.3.3'],
    severity: 'medium',
    rationale: 'WCAG 2.3.3 Animation from Interactions (AAA). Auto-playing motion >5s must be pausable. Respect prefers-reduced-motion.',
    obliqueComponent: 'ob-spinner, ob-collapse, ob-notification'
  },
  {
    id: 'AC-A11y-16',
    text: 'Focus not obscured by sticky headers, footers, or overlays',
    wcagCriteria: ['2.4.11'],
    severity: 'high',
    rationale: 'WCAG 2.4.11 Focus Not Obscured (Minimum) AA. Sticky headers/footers must not hide focused element. Use scroll-padding.',
    obliqueComponent: 'ob-master-layout, ob-master-layout-header, ob-master-layout-footer'
  },
  {
    id: 'AC-A11y-17',
    text: 'Text spacing adjustable (line height ≥1.5, paragraph spacing ≥2×, letter spacing ≥0.12×, word spacing ≥0.16×)',
    wcagCriteria: ['1.4.12'],
    severity: 'medium',
    rationale: 'WCAG 1.4.12 Text Spacing AA. User stylesheet overrides must not lose content/functionality. No fixed heights on text containers.',
    obliqueComponent: 'ob-master-layout, ob-alert, ob-notification, ob-breadcrumb, ob-collapse'
  },
  {
    id: 'AC-A11y-18',
    text: 'Drag-and-drop has keyboard alternative (arrow keys + Enter/Space)',
    wcagCriteria: ['2.1.1', '2.5.1'],
    severity: 'high',
    rationale: 'WCAG 2.5.1 Pointer Gestures A + 2.1.1 Keyboard A. Drag operations must be operable by keyboard alone (arrow keys to move, Enter to drop).',
    obliqueComponent: 'ob-file-upload (drag zone), ob-nav-tree (reorder), ob-selectable (reorder)'
  },
  {
    id: 'AC-A11y-19',
    text: 'Interactive elements use semantic `<button>`/`<a>`, not clickable `<div>`/`<span>`',
    wcagCriteria: ['4.1.2'],
    severity: 'critical',
    rationale: 'WCAG 4.1.2 Name, Role, Value A. Clickable divs/spans lack native role, focus, and activation. Use <button type="button"> or <a href>.',
    obliqueComponent: 'ob-button, ob-icon-button, ob-service-navigation, ob-breadcrumb, ob-nav-tree'
  },
  {
    id: 'AC-A11y-20',
    text: 'Arrow key navigation within composite widgets (tabs, menu, tree, listbox, grid)',
    wcagCriteria: ['2.1.1', '2.4.3'],
    severity: 'high',
    rationale: 'WCAG 2.1.1 Keyboard A + 2.4.3 Focus Order A. Composite widgets must support arrow keys per WAI-ARIA patterns (left/right for tabs, up/down for menu/tree).',
    obliqueComponent: 'ob-nav-tree, ob-autocomplete, ob-selectable, ob-date, ob-service-navigation, ob-breadcrumb'
  }
];

// DemandCoverage -> ACT consideration alias mapping
const DEMAND_COVERAGE_TO_ACT: Record<DemandCoverage, string> = {
  screen_reader_navigation: 'nonvisual-access',
  keyboard_navigation: 'keyboard-interaction',
  zoom_reflow: 'nonvisual-access', // Reflow is part of nonvisual considerations
  high_contrast: 'nonvisual-access',
  reduced_motion: 'keyboard-interaction', // Reduced motion relates to keyboard/animation
  voice_control: 'voice-control',
  switch_control: 'keyboard-interaction', // Switch control uses similar navigation patterns
  cognitive_load: 'nonvisual-access', // Cognitive considerations in shared
  captions_transcripts: 'nonvisual-access', // Multimedia considerations
  color_independent: 'nonvisual-access',
};

export async function extendStory(input: StoryInput): Promise<ExtendedStory> {
  const { demandCoverage = ALL_DEMAND_COVERAGE, wcagLevel = DEFAULT_WCAG_LEVEL } = input;
  const appliedInput: StoryInput = { ...input, demandCoverage, wcagLevel };

  // Select ACs based on demand coverage areas and wcagLevel (all areas mandatory)
  const selectedACs = selectACs(demandCoverage, wcagLevel);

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
    automatedTestGeneration: true,
    regressionATTests: true,
    manualDevTests: true,
    manualATTests: true
  };

  // Fetch ACT considerations for demand coverage areas
  const actConsiderations = await fetchACTConsiderations(demandCoverage);

  return {
    story: appliedInput,
    accessibilityACs,
    wcagMapping,
    threeTierPlan,
    dod,
    actConsiderations
  };
}

async function fetchACTConsiderations(demandCoverage: DemandCoverage[]): Promise<ACTConsiderationRef[]> {
  // Use local fixtures for testing, GitHub for production
  const isTest = process.env['VITEST'] === 'true' || process.env['NODE_ENV'] === 'test';
  const skill = createACTLookupSkill({
    source: isTest ? 'local' : 'github',
    local_path: isTest ? '../act-lookup/test/fixtures' : undefined
  });

  try {
    await skill.initialize();
  } catch {
    // Graceful fallback if ACT data unavailable
    return [];
  }

  // Get unique ACT aliases for the demand coverage areas
  const actAliases = new Set<string>();
  for (const area of demandCoverage) {
    const alias = DEMAND_COVERAGE_TO_ACT[area];
    if (alias) actAliases.add(alias);
  }

  const results: ACTConsiderationRef[] = [];
  for (const alias of actAliases) {
    const consideration = await skill.getByAlias(alias);
    if (consideration && consideration.status === 'elaborated') {
      results.push({
        clause: consideration.clause,
        alias: consideration.alias,
        title: consideration.title,
        strategies: consideration.strategies.map(strategy => ({
          id: strategy.id,
          mechanisms: strategy.mechanisms,
          reqs: strategy.reqs
        })),
        interactionContexts: consideration.interaction_contexts.map(ic => ({
          id: ic.id,
          uses_at: ic.uses_at,
          expects: ic.expects
        })),
        checklist: consideration.evaluation.checklist
      });
    }
  }

  return results;
}

function selectACs(demandCoverage: DemandCoverage[], wcagLevel: string): ACDefinition[] {
  const coverageCriteria = getDemandCoverageCriteria(demandCoverage);
  return AC_DEFINITIONS.filter(def => {
    // Filter by WCAG level (eCH-0059 V3 / WCAG 2.2 AA)
    if (wcagLevel === 'ech0059-v3') {
      // All current ACs are valid for eCH-0059 V3 (WCAG 2.1 AA)
    }
    // Match demand coverage needs (all areas mandatory, so this is always true when coverage is provided)
    return def.wcagCriteria.some(criterion => coverageCriteria.includes(criterion)) || demandCoverage.length === 0;
  });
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

function buildThreeTierPlan(acs: AccessibilityAC[]): ThreeTierPlan {
  const automatedTestGenerationAcs = acs.filter(ac => ac.tierCoverage.automatedTestGeneration).map(ac => ac.id);
  const regressionATTestsAcs = acs.filter(ac => ac.tierCoverage.regressionATTests).map(ac => ac.id);
  const manualDevTestsAcs = acs.filter(ac => ac.tierCoverage.manualDevTests).map(ac => ac.id);
  const manualATTestsAcs = acs.filter(ac => ac.tierCoverage.manualATTests).map(ac => ac.id);

  return {
    automatedTestGeneration: {
      tool: 'axe-core + Playwright',
      coveredACs: automatedTestGenerationAcs,
      testApproach: 'Automated: labels, ARIA, contrast, focus-visible, color-only, landmarks, skip-link',
      automationLevel: automatedTestGenerationAcs.length > 0 ? 'full' : 'partial'
    },
    regressionATTests: {
      tool: 'Guidepup (NVDA/VoiceOver/Orca)',
      coveredACs: regressionATTestsAcs,
      testApproach: 'Screenreader: error announcement, focus order, live regions, heading nav, landmark nav',
      automationLevel: regressionATTestsAcs.length > 0 ? 'full' : 'partial'
    },
    manualDevTests: {
      tool: 'Developers (DoD + User Journey)',
      coveredACs: manualDevTestsAcs,
      testApproach: 'Keyboard-only flow, zoom 200%, high contrast, focus indicator, form validation, link context',
      automationLevel: 'manual'
    },
    manualATTests: {
      tool: 'Paid disabled experts (per feature/release per DoD)',
      coveredACs: manualATTestsAcs,
      testApproach: 'Cognitive walkthrough, assistive tech combos (SR + Braille, voice control), motor impairment, real workflows',
      automationLevel: 'manual'
    }
  };
}