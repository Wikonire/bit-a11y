/**
 * @bit-a11y/a11y-quality-shared
 * WCAG Criteria Registry - Single source of truth for all criteria
 * Profile:
 * - ech0059-v3: WCAG 2.1 AA (50 criteria), legally binding for Swiss Federal (Bund)
 * - wcag22-aa: WCAG 2.2 AA (55 criteria), voluntary, exceeds eCH-0059 V3
 * Source: W3C WCAG 2.2 (https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
 * 
 * Relevance model (see relevance.ts):
 * - profile: Criterion belongs to selected profile
 * - project: Mandatory for this project (requires rationale)
 * - voluntary: Additional testing without obligation
 */

// Local type definitions to avoid circular dependency and index signature issues
export type WCAGProfile = 'ech0059-v3' | 'wcag22-aa';
export type WCAGVersion = '2.0' | '2.1' | '2.2';
export type WCAGLevel = 'A' | 'AA' | 'AAA';

export interface WCAGCriterion {
  id: string;
  level: WCAGLevel;
  version: WCAGVersion;
  title: string;
  description: string;
  principle: 'perceivable' | 'operable' | 'understandable' | 'robust';
  removedIn?: WCAGVersion;
  // profile deprecated: use RelevanceEntry from relevance.ts instead
  profile?: WCAGProfile | WCAGProfile[];
}

type Profile = WCAGProfile | 'both' | 'none';

interface WCAGCriterionWithProfile extends Omit<WCAGCriterion, 'profile'> {
  profile: Profile | Profile[];
}

// All criteria with their profiles
// version: when introduced (2.0, 2.1, 2.2)
// removedIn: version where removed (e.g., '2.2' for 4.1.1)
// profile: which profile(s) this criterion belongs to
const ALL_CRITERIA: WCAGCriterionWithProfile[] = [
  // Principle 1: Perceivable
  { id: '1.1.1', level: 'A', version: '2.0', title: 'Non-text Content', description: 'All non-text content has a text alternative', principle: 'perceivable', profile: 'both' },
  { id: '1.2.1', level: 'A', version: '2.0', title: 'Audio-only and Video-only (Prerecorded)', description: 'Alternatives for prerecorded audio-only and video-only content', principle: 'perceivable', profile: 'both' },
  { id: '1.2.2', level: 'A', version: '2.0', title: 'Captions (Prerecorded)', description: 'Captions for all prerecorded audio content', principle: 'perceivable', profile: 'both' },
  { id: '1.2.3', level: 'A', version: '2.0', title: 'Audio Description or Media Alternative (Prerecorded)', description: 'Audio description or media alternative for prerecorded video', principle: 'perceivable', profile: 'both' },
  { id: '1.2.4', level: 'AA', version: '2.0', title: 'Captions (Live)', description: 'Captions for all live audio content', principle: 'perceivable', profile: 'both' },
  { id: '1.2.5', level: 'AA', version: '2.0', title: 'Audio Description (Prerecorded)', description: 'Audio description for all prerecorded video content', principle: 'perceivable', profile: 'both' },
  { id: '1.2.6', level: 'AAA', version: '2.0', title: 'Sign Language (Prerecorded)', description: 'Sign language interpretation for prerecorded audio content', principle: 'perceivable', profile: 'none' },
  { id: '1.2.7', level: 'AAA', version: '2.0', title: 'Extended Audio Description (Prerecorded)', description: 'Extended audio description for prerecorded video', principle: 'perceivable', profile: 'none' },
  { id: '1.2.8', level: 'AAA', version: '2.0', title: 'Media Alternative (Prerecorded)', description: 'Media alternative for prerecorded video', principle: 'perceivable', profile: 'none' },
  { id: '1.3.1', level: 'A', version: '2.0', title: 'Info and Relationships', description: 'Information, structure, and relationships conveyed through presentation are programmatically determinable', principle: 'perceivable', profile: 'both' },
  { id: '1.3.2', level: 'A', version: '2.0', title: 'Meaningful Sequence', description: 'Correct reading sequence programmatically determinable', principle: 'perceivable', profile: 'both' },
  { id: '1.3.3', level: 'A', version: '2.0', title: 'Sensory Characteristics', description: 'Instructions not solely reliant on sensory characteristics', principle: 'perceivable', profile: 'both' },
  { id: '1.3.4', level: 'AA', version: '2.1', title: 'Orientation', description: 'Content does not restrict view and operation to a single display orientation', principle: 'perceivable', profile: 'both' },
  { id: '1.3.5', level: 'AA', version: '2.1', title: 'Identify Input Purpose', description: 'Input purpose programmatically determinable for user data', principle: 'perceivable', profile: 'both' },
  { id: '1.3.6', level: 'AAA', version: '2.1', title: 'Identify Purpose', description: 'Purpose of UI components programmatically determinable', principle: 'perceivable', profile: 'none' },
  { id: '1.4.1', level: 'A', version: '2.0', title: 'Use of Color', description: 'Color not used as only visual means of conveying information', principle: 'perceivable', profile: 'both' },
  { id: '1.4.2', level: 'A', version: '2.0', title: 'Audio Control', description: 'Mechanism to pause, stop, or control volume of auto-playing audio', principle: 'perceivable', profile: 'both' },
  { id: '1.4.3', level: 'AA', version: '2.0', title: 'Contrast (Minimum)', description: 'Text and images of text have contrast ratio of at least 4.5:1', principle: 'perceivable', profile: 'both' },
  { id: '1.4.4', level: 'AA', version: '2.0', title: 'Resize Text', description: 'Text can be resized up to 200% without loss of content/functionality', principle: 'perceivable', profile: 'both' },
  { id: '1.4.5', level: 'AA', version: '2.0', title: 'Images of Text', description: 'Text used instead of images of text where possible', principle: 'perceivable', profile: 'both' },
  { id: '1.4.6', level: 'AAA', version: '2.0', title: 'Contrast (Enhanced)', description: 'Text and images of text have contrast ratio of at least 7:1', principle: 'perceivable', profile: 'none' },
  { id: '1.4.7', level: 'AAA', version: '2.0', title: 'Low or No Background Audio', description: 'Audio content has no background or background can be turned off', principle: 'perceivable', profile: 'none' },
  { id: '1.4.8', level: 'AAA', version: '2.0', title: 'Visual Presentation', description: 'Text blocks have specific formatting options', principle: 'perceivable', profile: 'none' },
  { id: '1.4.9', level: 'AAA', version: '2.0', title: 'Images of Text (No Exception)', description: 'Text used instead of images of text', principle: 'perceivable', profile: 'none' },
  { id: '1.4.10', level: 'AA', version: '2.1', title: 'Reflow', description: 'Content reflows without horizontal scrolling at 320px width', principle: 'perceivable', profile: 'both' },
  { id: '1.4.11', level: 'AA', version: '2.1', title: 'Non-text Contrast', description: 'UI components and graphical objects have 3:1 contrast ratio', principle: 'perceivable', profile: 'both' },
  { id: '1.4.12', level: 'AA', version: '2.1', title: 'Text Spacing', description: 'No loss of content/functionality with adapted text spacing', principle: 'perceivable', profile: 'both' },
  { id: '1.4.13', level: 'AA', version: '2.1', title: 'Content on Hover or Focus', description: 'Additional content on hover/focus is dismissible, hoverable, persistent', principle: 'perceivable', profile: 'both' },

  // Principle 2: Operable
  { id: '2.1.1', level: 'A', version: '2.0', title: 'Keyboard', description: 'All functionality operable through keyboard interface', principle: 'operable', profile: 'both' },
  { id: '2.1.2', level: 'A', version: '2.0', title: 'No Keyboard Trap', description: 'Keyboard focus not trapped in content', principle: 'operable', profile: 'both' },
  { id: '2.1.3', level: 'AAA', version: '2.0', title: 'Keyboard (No Exception)', description: 'All functionality operable through keyboard without exception', principle: 'operable', profile: 'none' },
  { id: '2.1.4', level: 'A', version: '2.1', title: 'Character Key Shortcuts', description: 'Shortcuts using only character keys are turnable off, remappable, or active only on focus', principle: 'operable', profile: 'both' },
  { id: '2.2.1', level: 'A', version: '2.0', title: 'Timing Adjustable', description: 'Time limits are adjustable, extendable, or warnable', principle: 'operable', profile: 'both' },
  { id: '2.2.2', level: 'A', version: '2.0', title: 'Pause, Stop, Hide', description: 'Moving, blinking, scrolling content can be paused, stopped, hidden', principle: 'operable', profile: 'both' },
  { id: '2.2.3', level: 'AAA', version: '2.0', title: 'No Timing', description: 'Timing not essential to activity', principle: 'operable', profile: 'none' },
  { id: '2.2.4', level: 'AAA', version: '2.1', title: 'Interruptions', description: 'Interruptions can be postponed or suppressed', principle: 'operable', profile: 'none' },
  { id: '2.2.5', level: 'AAA', version: '2.1', title: 'Re-authenticating', description: 'Re-authentication does not lose data', principle: 'operable', profile: 'none' },
  { id: '2.2.6', level: 'AAA', version: '2.1', title: 'Timeouts', description: 'Users warned of inactivity timeout', principle: 'operable', profile: 'none' },
  { id: '2.3.1', level: 'A', version: '2.0', title: 'Three Flashes or Below Threshold', description: 'Content does not flash more than three times per second', principle: 'operable', profile: 'both' },
  { id: '2.3.2', level: 'AAA', version: '2.0', title: 'Three Flashes', description: 'Content does not flash more than three times per second (stricter)', principle: 'operable', profile: 'none' },
  { id: '2.3.3', level: 'AAA', version: '2.1', title: 'Animation from Interactions', description: 'Motion animation triggered by interaction can be disabled', principle: 'operable', profile: 'none' },
  { id: '2.4.1', level: 'A', version: '2.0', title: 'Bypass Blocks', description: 'Mechanism to bypass repeated blocks of content', principle: 'operable', profile: 'both' },
  { id: '2.4.2', level: 'A', version: '2.0', title: 'Page Titled', description: 'Web pages have titles that describe topic or purpose', principle: 'operable', profile: 'both' },
  { id: '2.4.3', level: 'A', version: '2.0', title: 'Focus Order', description: 'Focusable components receive focus in meaningful sequence', principle: 'operable', profile: 'both' },
  { id: '2.4.4', level: 'A', version: '2.0', title: 'Link Purpose (In Context)', description: 'Link purpose determinable from link text or context', principle: 'operable', profile: 'both' },
  { id: '2.4.5', level: 'AA', version: '2.0', title: 'Multiple Ways', description: 'More than one way to locate a web page within a set', principle: 'operable', profile: 'both' },
  { id: '2.4.6', level: 'AA', version: '2.0', title: 'Headings and Labels', description: 'Headings and labels describe topic or purpose', principle: 'operable', profile: 'both' },
  { id: '2.4.7', level: 'AA', version: '2.0', title: 'Focus Visible', description: 'Keyboard focus indicator is visible', principle: 'operable', profile: 'both' },
  { id: '2.4.8', level: 'AAA', version: '2.0', title: 'Location', description: 'Information about user location within a set of pages', principle: 'operable', profile: 'none' },
  { id: '2.4.9', level: 'AAA', version: '2.0', title: 'Link Purpose (Link Only)', description: 'Link purpose determinable from link text alone', principle: 'operable', profile: 'none' },
  { id: '2.4.10', level: 'AAA', version: '2.0', title: 'Section Headings', description: 'Section headings organize content', principle: 'operable', profile: 'none' },
  // WCAG 2.2 new criteria
  { id: '2.4.11', level: 'AA', version: '2.2', title: 'Focus Not Obscured (Minimum)', description: 'Focused component not entirely hidden by author-created content', principle: 'operable', profile: 'wcag22-aa' },
  { id: '2.4.12', level: 'AAA', version: '2.2', title: 'Focus Not Obscured (Enhanced)', description: 'No part of focused component hidden by author-created content', principle: 'operable', profile: 'none' },
  { id: '2.4.13', level: 'AAA', version: '2.2', title: 'Focus Appearance', description: 'Focus indicator meets minimum size and contrast', principle: 'operable', profile: 'none' },
  { id: '2.5.1', level: 'A', version: '2.1', title: 'Pointer Gestures', description: 'Multipoint/path-based gestures operable with single pointer', principle: 'operable', profile: 'both' },
  { id: '2.5.2', level: 'A', version: '2.1', title: 'Pointer Cancellation', description: 'Completion on up-event; cancellation available', principle: 'operable', profile: 'both' },
  { id: '2.5.3', level: 'A', version: '2.1', title: 'Label in Name', description: 'Accessible name contains visible label text', principle: 'operable', profile: 'both' },
  { id: '2.5.4', level: 'A', version: '2.1', title: 'Motion Actuation', description: 'Functionality operable by motion also operable by UI components', principle: 'operable', profile: 'both' },
  { id: '2.5.5', level: 'AAA', version: '2.1', title: 'Target Size', description: 'Target size at least 44x44 CSS pixels', principle: 'operable', profile: 'none' },
  { id: '2.5.6', level: 'AAA', version: '2.1', title: 'Concurrent Input Mechanisms', description: 'Multiple input mechanisms supported simultaneously', principle: 'operable', profile: 'none' },
  // WCAG 2.2 new criteria
  { id: '2.5.7', level: 'AA', version: '2.2', title: 'Dragging Movements', description: 'Dragging functionality achievable by single pointer', principle: 'operable', profile: 'wcag22-aa' },
  { id: '2.5.8', level: 'AA', version: '2.2', title: 'Target Size (Minimum)', description: 'Target size at least 24x24 CSS pixels', principle: 'operable', profile: 'wcag22-aa' },

  // Principle 3: Understandable
  { id: '3.1.1', level: 'A', version: '2.0', title: 'Language of Page', description: 'Default human language of each page programmatically determinable', principle: 'understandable', profile: 'both' },
  { id: '3.1.2', level: 'AA', version: '2.0', title: 'Language of Parts', description: 'Human language of each passage/phrase programmatically determinable', principle: 'understandable', profile: 'both' },
  { id: '3.1.3', level: 'AAA', version: '2.0', title: 'Unusual Words', description: 'Mechanism for identifying unusual words', principle: 'understandable', profile: 'none' },
  { id: '3.1.4', level: 'AAA', version: '2.0', title: 'Abbreviations', description: 'Mechanism for identifying abbreviations', principle: 'understandable', profile: 'none' },
  { id: '3.1.5', level: 'AAA', version: '2.0', title: 'Reading Level', description: 'Reading level of content available', principle: 'understandable', profile: 'none' },
  { id: '3.1.6', level: 'AAA', version: '2.0', title: 'Pronunciation', description: 'Mechanism for identifying pronunciation', principle: 'understandable', profile: 'none' },
  { id: '3.2.1', level: 'A', version: '2.0', title: 'On Focus', description: 'Component receiving focus does not initiate change of context', principle: 'understandable', profile: 'both' },
  { id: '3.2.2', level: 'A', version: '2.0', title: 'On Input', description: 'Changing UI component setting does not automatically change context', principle: 'understandable', profile: 'both' },
  { id: '3.2.3', level: 'AA', version: '2.0', title: 'Consistent Navigation', description: 'Navigational mechanisms repeated in same relative order', principle: 'understandable', profile: 'both' },
  { id: '3.2.4', level: 'AA', version: '2.0', title: 'Consistent Identification', description: 'Components with same functionality identified consistently', principle: 'understandable', profile: 'both' },
  { id: '3.2.5', level: 'AAA', version: '2.1', title: 'Change on Request', description: 'Changes of context initiated only by user request', principle: 'understandable', profile: 'none' },
  // WCAG 2.2 new criteria
  { id: '3.2.6', level: 'A', version: '2.2', title: 'Consistent Help', description: 'Help mechanisms occur in same relative order', principle: 'understandable', profile: 'wcag22-aa' },
  { id: '3.3.1', level: 'A', version: '2.0', title: 'Error Identification', description: 'Input errors automatically detected and described to user', principle: 'understandable', profile: 'both' },
  { id: '3.3.2', level: 'A', version: '2.0', title: 'Labels or Instructions', description: 'Labels or instructions provided when content requires user input', principle: 'understandable', profile: 'both' },
  { id: '3.3.3', level: 'AA', version: '2.0', title: 'Error Suggestion', description: 'Suggestions for correction provided when input error detected', principle: 'understandable', profile: 'both' },
  { id: '3.3.4', level: 'AA', version: '2.0', title: 'Error Prevention (Legal, Financial, Data)', description: 'Submissions reversible, checked, or confirmed for legal/financial/data', principle: 'understandable', profile: 'both' },
  { id: '3.3.5', level: 'AAA', version: '2.1', title: 'Help', description: 'Context-sensitive help available', principle: 'understandable', profile: 'none' },
  { id: '3.3.6', level: 'AAA', version: '2.1', title: 'Error Prevention (All)', description: 'Submissions reversible, checked, or confirmed for all', principle: 'understandable', profile: 'none' },
  // WCAG 2.2 new criteria
  { id: '3.3.7', level: 'A', version: '2.2', title: 'Redundant Entry', description: 'Information previously entered not required to be re-entered', principle: 'understandable', profile: 'wcag22-aa' },
  { id: '3.3.8', level: 'AA', version: '2.2', title: 'Accessible Authentication (Minimum)', description: 'Authentication not relying on cognitive function test', principle: 'understandable', profile: 'wcag22-aa' },
  { id: '3.3.9', level: 'AAA', version: '2.2', title: 'Accessible Authentication (Enhanced)', description: 'No cognitive function test required for authentication', principle: 'understandable', profile: 'none' },

  // Principle 4: Robust
  { id: '4.1.1', level: 'A', version: '2.0', title: 'Parsing', description: 'Markup languages have complete start/end tags, proper nesting, no duplicate attributes', principle: 'robust', removedIn: '2.2', profile: 'ech0059-v3' },
  { id: '4.1.2', level: 'A', version: '2.0', title: 'Name, Role, Value', description: 'Name, role, state, value programmatically determinable for all UI components', principle: 'robust', profile: 'both' },
  { id: '4.1.3', level: 'AA', version: '2.1', title: 'Status Messages', description: 'Status messages programmatically determinable via role or properties', principle: 'robust', profile: 'both' },
];

// Export flat list for backward compatibility (without profile field)
export const WCAG_CRITERIA: WCAGCriterion[] = ALL_CRITERIA.map(({ profile: _profile, ...criterion }) => criterion);

// WCAG 2.2 AA criteria (new in 2.2, A/AA only)
export const WCAG_22_AA_CRITERIA: WCAGCriterion[] = ALL_CRITERIA
  .filter(criterion => criterion.version === '2.2' && (criterion.level === 'A' || criterion.level === 'AA'))
  .map(({ profile: _profile, ...criterion }) => criterion);

// Baseline for BIT/FOITT: WCAG 2.2 Level AA (55 criteria = 50 from 2.1 AA - 1 removed (4.1.1) + 6 new A/AA)
export const WCAG_22_AA_BASELINE = ALL_CRITERIA
  .filter(criterion => criterion.profile === 'both' || criterion.profile === 'wcag22-aa')
  .map(({ profile: _profile, ...criterion }) => criterion);

// eCH-0059 V3 baseline: WCAG 2.1 AA (50 criteria, includes 4.1.1)
export const ECH0059_V3_BASELINE = ALL_CRITERIA
  .filter(criterion => criterion.profile === 'both' || criterion.profile === 'ech0059-v3')
  .map(({ profile: _profile, ...criterion }) => criterion);

// All criteria including AAA (for reference, includes removed criteria marked as such)
export const ALL_WCAG_CRITERIA: WCAGCriterion[] = ALL_CRITERIA.map(({ profile: _profile, ...criterion }) => criterion);

// Active criteria for WCAG 2.2 (excludes removed)
export const WCAG_22_ACTIVE_CRITERIA: WCAGCriterion[] = ALL_CRITERIA
  .filter(criterion => criterion.removedIn !== '2.2')
  .map(({ profile: _profile, ...criterion }) => criterion);

// Profile-specific getters
export function getCriteriaByProfile(profile: 'ech0059-v3' | 'wcag22-aa' | 'wcag22-aaa'): WCAGCriterion[] {
  return ALL_CRITERIA
    .filter(criterion => criterion.profile === 'both' || criterion.profile === profile)
    .map(({ profile: _p, ...criterion }) => criterion);
}

// Lookup helpers
export function getCriterion(id: string): WCAGCriterion | undefined {
  return ALL_WCAG_CRITERIA.find(criterion => criterion.id === id);
}

export function getCriterionWithProfile(id: string): WCAGCriterionWithProfile | undefined {
  return ALL_CRITERIA.find(criterion => criterion.id === id);
}

export function getCriteriaByLevel(level: 'A' | 'AA' | 'AAA'): WCAGCriterion[] {
  return ALL_WCAG_CRITERIA
    .filter(criterion => criterion.level === level)
    .map(({ profile: _profile, ...criterion }) => criterion);
}

export function getCriteriaByPrinciple(principle: WCAGCriterion['principle']): WCAGCriterion[] {
  return ALL_WCAG_CRITERIA
    .filter(criterion => criterion.principle === principle)
    .map(({ profile: _profile, ...criterion }) => criterion);
}

export function isCriterionInProfile(id: string, profile: 'ech0059-v3' | 'wcag22-aa' | 'wcag22-aaa'): boolean {
  const criterion = ALL_CRITERIA.find(
      criterionWithProfile => criterionWithProfile.id === id
  );
  if (!criterion) return false;
  return criterion.profile === 'both' || criterion.profile === profile;
}

export function isAdditionalCriterion(id: string): boolean {
  return WCAG_22_AA_CRITERIA.some((criterion: WCAGCriterion) => criterion.id === id);
}

export function isCriterionActiveInWCAG22(id: string): boolean {
  return !ALL_WCAG_CRITERIA.some(criterion => criterion.id === id && criterion.removedIn === '2.2');
}

// Get criterion IDs as strings for a profile
export function getCriterionIdsByProfile(profile: 'ech0059-v3' | 'wcag22-aa' | 'wcag22-aaa'): string[] {
  return getCriteriaByProfile(profile).map(criterion => criterion.id);
}

// Get all WCAG 2.2 criterion IDs (A, AA, AAA) - for fetching source validation
export function getAllWCAG22CriterionIds(): string[] {
  return ALL_WCAG_CRITERIA
    .filter(criterion => criterion.version === '2.2' || criterion.version === '2.1' || criterion.version === '2.0')
    .map(criterion => criterion.id);
}

// Check if criterion exists in the given WCAG version
export function criterionExistsInVersion(criterion: string, version: '2.0' | '2.1' | '2.2'): boolean {
  const criterionData = ALL_CRITERIA.find(wcagCriterionWithProfile => wcagCriterionWithProfile.id === criterion);
  if (!criterionData) return false;
  
  // Check if criterion was removed in this version
  if (criterionData.removedIn === version) return false;
  
  // Check if criterion's version is <= requested version
  const versionOrder: Record<string, number> = { '2.0': 0, '2.1': 1, '2.2': 2 };
  const criterionVersion = criterionData.version;
  const requestedVersion = version;
  
  const criterionOrder = versionOrder[criterionVersion];
  const requestedOrder = versionOrder[requestedVersion];
  if (criterionOrder === undefined || requestedOrder === undefined) return false;
  
  return criterionOrder <= requestedOrder;
}