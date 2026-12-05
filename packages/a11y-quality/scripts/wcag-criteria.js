"use strict";
/**
 * @bit-a11y/a11y-quality – WCAG 2.1 Criteria Registry
 * Complete list of WCAG 2.1 Level A + AA criteria (50 total)
 * Used by coverage-matrix, fact-check, and other scripts
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_WCAG_CRITERIA = exports.WCAG_22_AA_BASELINE = exports.WCAG_22_AA_CRITERIA = exports.WCAG_CRITERIA = void 0;
exports.getCriterion = getCriterion;
exports.getCriteriaByLevel = getCriteriaByLevel;
exports.getCriteriaByPrinciple = getCriteriaByPrinciple;
exports.isAdditionalCriterion = isAdditionalCriterion;
exports.WCAG_CRITERIA = [
    // Principle 1: Perceivable
    { id: '1.1.1', level: 'A', version: '2.1', title: 'Non-text Content', description: 'All non-text content has a text alternative', principle: 'perceivable' },
    { id: '1.2.1', level: 'A', version: '2.1', title: 'Audio-only and Video-only (Prerecorded)', description: 'Alternatives for prerecorded audio-only and video-only content', principle: 'perceivable' },
    { id: '1.2.2', level: 'A', version: '2.1', title: 'Captions (Prerecorded)', description: 'Captions for all prerecorded audio content', principle: 'perceivable' },
    { id: '1.2.3', level: 'A', version: '2.1', title: 'Audio Description or Media Alternative (Prerecorded)', description: 'Audio description or media alternative for prerecorded video', principle: 'perceivable' },
    { id: '1.2.4', level: 'AA', version: '2.1', title: 'Captions (Live)', description: 'Captions for all live audio content', principle: 'perceivable' },
    { id: '1.2.5', level: 'AA', version: '2.1', title: 'Audio Description (Prerecorded)', description: 'Audio description for all prerecorded video content', principle: 'perceivable' },
    { id: '1.3.1', level: 'A', version: '2.1', title: 'Info and Relationships', description: 'Information, structure, and relationships conveyed through presentation are programmatically determinable', principle: 'perceivable' },
    { id: '1.3.2', level: 'A', version: '2.1', title: 'Meaningful Sequence', description: 'Correct reading sequence programmatically determinable', principle: 'perceivable' },
    { id: '1.3.3', level: 'A', version: '2.1', title: 'Sensory Characteristics', description: 'Instructions not solely reliant on sensory characteristics', principle: 'perceivable' },
    { id: '1.3.4', level: 'AA', version: '2.1', title: 'Orientation', description: 'Content does not restrict view and operation to a single display orientation', principle: 'perceivable' },
    { id: '1.3.5', level: 'AA', version: '2.1', title: 'Identify Input Purpose', description: 'Input purpose programmatically determinable for user data', principle: 'perceivable' },
    { id: '1.4.1', level: 'A', version: '2.1', title: 'Use of Color', description: 'Color not used as only visual means of conveying information', principle: 'perceivable' },
    { id: '1.4.2', level: 'A', version: '2.1', title: 'Audio Control', description: 'Mechanism to pause, stop, or control volume of auto-playing audio', principle: 'perceivable' },
    { id: '1.4.3', level: 'AA', version: '2.1', title: 'Contrast (Minimum)', description: 'Text and images of text have contrast ratio of at least 4.5:1', principle: 'perceivable' },
    { id: '1.4.4', level: 'AA', version: '2.1', title: 'Resize Text', description: 'Text can be resized up to 200% without loss of content/functionality', principle: 'perceivable' },
    { id: '1.4.5', level: 'AA', version: '2.1', title: 'Images of Text', description: 'Text used instead of images of text where possible', principle: 'perceivable' },
    { id: '1.4.10', level: 'AA', version: '2.1', title: 'Reflow', description: 'Content reflows without horizontal scrolling at 320px width', principle: 'perceivable' },
    { id: '1.4.11', level: 'AA', version: '2.1', title: 'Non-text Contrast', description: 'UI components and graphical objects have 3:1 contrast ratio', principle: 'perceivable' },
    { id: '1.4.12', level: 'AA', version: '2.1', title: 'Text Spacing', description: 'No loss of content/functionality with adapted text spacing', principle: 'perceivable' },
    { id: '1.4.13', level: 'AA', version: '2.1', title: 'Content on Hover or Focus', description: 'Additional content on hover/focus is dismissible, hoverable, persistent', principle: 'perceivable' },
    // Principle 2: Operable
    { id: '2.1.1', level: 'A', version: '2.1', title: 'Keyboard', description: 'All functionality operable through keyboard interface', principle: 'operable' },
    { id: '2.1.2', level: 'A', version: '2.1', title: 'No Keyboard Trap', description: 'Keyboard focus not trapped in content', principle: 'operable' },
    { id: '2.1.4', level: 'A', version: '2.1', title: 'Character Key Shortcuts', description: 'Shortcuts using only character keys are turnable off, remappable, or active only on focus', principle: 'operable' },
    { id: '2.2.1', level: 'A', version: '2.1', title: 'Timing Adjustable', description: 'Time limits are adjustable, extendable, or warnable', principle: 'operable' },
    { id: '2.2.2', level: 'A', version: '2.1', title: 'Pause, Stop, Hide', description: 'Moving, blinking, scrolling content can be paused, stopped, hidden', principle: 'operable' },
    { id: '2.3.1', level: 'A', version: '2.1', title: 'Three Flashes or Below Threshold', description: 'Content does not flash more than three times per second', principle: 'operable' },
    { id: '2.4.1', level: 'A', version: '2.1', title: 'Bypass Blocks', description: 'Mechanism to bypass repeated blocks of content', principle: 'operable' },
    { id: '2.4.2', level: 'A', version: '2.1', title: 'Page Titled', description: 'Web pages have titles that describe topic or purpose', principle: 'operable' },
    { id: '2.4.3', level: 'A', version: '2.1', title: 'Focus Order', description: 'Focusable components receive focus in meaningful sequence', principle: 'operable' },
    { id: '2.4.4', level: 'A', version: '2.1', title: 'Link Purpose (In Context)', description: 'Link purpose determinable from link text or context', principle: 'operable' },
    { id: '2.4.5', level: 'AA', version: '2.1', title: 'Multiple Ways', description: 'More than one way to locate a web page within a set', principle: 'operable' },
    { id: '2.4.6', level: 'AA', version: '2.1', title: 'Headings and Labels', description: 'Headings and labels describe topic or purpose', principle: 'operable' },
    { id: '2.4.7', level: 'AA', version: '2.1', title: 'Focus Visible', description: 'Keyboard focus indicator is visible', principle: 'operable' },
    { id: '2.5.1', level: 'A', version: '2.1', title: 'Pointer Gestures', description: 'Multipoint/path-based gestures operable with single pointer', principle: 'operable' },
    { id: '2.5.2', level: 'A', version: '2.1', title: 'Pointer Cancellation', description: 'Completion on up-event; cancellation available', principle: 'operable' },
    { id: '2.5.3', level: 'A', version: '2.1', title: 'Label in Name', description: 'Accessible name contains visible label text', principle: 'operable' },
    { id: '2.5.4', level: 'A', version: '2.1', title: 'Motion Actuation', description: 'Functionality operable by motion also operable by UI components', principle: 'operable' },
    // Principle 3: Understandable
    { id: '3.1.1', level: 'A', version: '2.1', title: 'Language of Page', description: 'Default human language of each page programmatically determinable', principle: 'understandable' },
    { id: '3.1.2', level: 'AA', version: '2.1', title: 'Language of Parts', description: 'Human language of each passage/phrase programmatically determinable', principle: 'understandable' },
    { id: '3.2.1', level: 'A', version: '2.1', title: 'On Focus', description: 'Component receiving focus does not initiate change of context', principle: 'understandable' },
    { id: '3.2.2', level: 'A', version: '2.1', title: 'On Input', description: 'Changing UI component setting does not automatically change context', principle: 'understandable' },
    { id: '3.2.3', level: 'AA', version: '2.1', title: 'Consistent Navigation', description: 'Navigational mechanisms repeated in same relative order', principle: 'understandable' },
    { id: '3.2.4', level: 'AA', version: '2.1', title: 'Consistent Identification', description: 'Components with same functionality identified consistently', principle: 'understandable' },
    { id: '3.3.1', level: 'A', version: '2.1', title: 'Error Identification', description: 'Input errors automatically detected and described to user', principle: 'understandable' },
    { id: '3.3.2', level: 'A', version: '2.1', title: 'Labels or Instructions', description: 'Labels or instructions provided when content requires user input', principle: 'understandable' },
    { id: '3.3.3', level: 'AA', version: '2.1', title: 'Error Suggestion', description: 'Suggestions for correction provided when input error detected', principle: 'understandable' },
    { id: '3.3.4', level: 'AA', version: '2.1', title: 'Error Prevention (Legal, Financial, Data)', description: 'Submissions reversible, checked, or confirmed for legal/financial/data', principle: 'understandable' },
    // Principle 4: Robust
    { id: '4.1.1', level: 'A', version: '2.1', title: 'Parsing', description: 'Markup languages have complete start/end tags, proper nesting, no duplicate attributes', principle: 'robust' },
    { id: '4.1.2', level: 'A', version: '2.1', title: 'Name, Role, Value', description: 'Name, role, state, value programmatically determinable for all UI components', principle: 'robust' },
    { id: '4.1.3', level: 'AA', version: '2.1', title: 'Status Messages', description: 'Status messages programmatically determinable via role or properties', principle: 'robust' }
];
// WCAG 2.2 AA criteria (9 new criteria) - part of baseline for BIT/FOITT
// eCH-0059 V3 requires WCAG 2.1 AA (50 criteria); BIT applies WCAG 2.2 AA (59 criteria) as current state of the art
exports.WCAG_22_AA_CRITERIA = [
    { id: '2.4.11', level: 'AA', version: '2.2', title: 'Focus Not Obscured (Minimum)', description: 'Focused component not entirely hidden by author-created content', principle: 'operable' },
    { id: '2.4.12', level: 'AA', version: '2.2', title: 'Focus Not Obscured (Enhanced)', description: 'No part of focused component hidden by author-created content', principle: 'operable' },
    { id: '2.5.7', level: 'AA', version: '2.2', title: 'Dragging Movements', description: 'Dragging functionality achievable by single pointer', principle: 'operable' },
    { id: '2.5.8', level: 'AA', version: '2.2', title: 'Target Size (Minimum)', description: 'Target size at least 24x24 CSS pixels', principle: 'operable' },
    { id: '3.2.6', level: 'A', version: '2.2', title: 'Consistent Help', description: 'Help mechanisms occur in same relative order', principle: 'understandable' },
    { id: '3.3.7', level: 'A', version: '2.2', title: 'Redundant Entry', description: 'Information previously entered not required to be re-entered', principle: 'understandable' },
    { id: '3.3.8', level: 'AA', version: '2.2', title: 'Accessible Authentication (Minimum)', description: 'Authentication not relying on cognitive function test', principle: 'understandable' },
    { id: '3.3.9', level: 'AAA', version: '2.2', title: 'Accessible Authentication (Enhanced)', description: 'No cognitive function test required for authentication', principle: 'understandable' }
];
// Baseline for BIT/FOITT: WCAG 2.2 Level AA (59 criteria = 50 from 2.1 + 9 from 2.2)
exports.WCAG_22_AA_BASELINE = [...exports.WCAG_CRITERIA, ...exports.WCAG_22_AA_CRITERIA];
// All criteria including AAA
exports.ALL_WCAG_CRITERIA = [...exports.WCAG_CRITERIA, ...exports.WCAG_22_AA_CRITERIA];
// Lookup helpers
function getCriterion(id) {
    return exports.ALL_WCAG_CRITERIA.find(c => c.id === id);
}
function getCriteriaByLevel(level) {
    return exports.ALL_WCAG_CRITERIA.filter(c => c.level === level);
}
function getCriteriaByPrinciple(principle) {
    return exports.ALL_WCAG_CRITERIA.filter(c => c.principle === principle);
}
function isAdditionalCriterion(id) {
    return WCAG_22_ADDITIONAL_CRITERIA.some(c => c.id === id);
}
//# sourceMappingURL=wcag-criteria.js.map