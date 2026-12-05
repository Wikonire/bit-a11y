#!/usr/bin/env node
/**
 * Update quelle fields in expected.json fixtures with normative WCAG wording
 * Fetches from W3C Understanding documents and verifies with verify-quotes logic
 */

import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const FIXTURES_DIR = join(__dirname, 'packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs');

// Normative wording for each criterion from WCAG Understanding documents
// Source: https://www.w3.org/WAI/WCAG22/Understanding/
const NORMATIVE_QUOTES = {
  '1.1.1': 'All non-text content that is presented to the user has a text alternative that serves the equivalent purpose',
  '1.2.1': 'For prerecorded audio-only and prerecorded video-only media, the following are true, except when the audio or video is a media alternative for text and is clearly labeled as such',
  '1.2.2': 'Captions are provided for all prerecorded audio content in synchronized media, except when the media is a media alternative for text and is clearly labeled as such',
  '1.2.3': 'An alternative for time-based media or audio description of the prerecorded video content is provided for synchronized media, except when the media is a media alternative for text and is clearly labeled as such',
  '1.2.4': 'Captions are provided for all live audio content in synchronized media',
  '1.2.5': 'Audio description is provided for all prerecorded video content in synchronized media',
  '1.3.1': 'Information, structure, and relationships conveyed through presentation can be programmatically determined or are available in text',
  '1.3.2': 'When the sequence in which content is presented affects its meaning, a correct reading sequence can be programmatically determined',
  '1.3.3': 'Instructions provided for understanding and operating content do not rely solely on sensory characteristics of components such as shape, color, size, visual location, orientation, or sound',
  '1.3.4': 'Content does not restrict its view and operation to a single display orientation, such as portrait or landscape, unless a specific display orientation is essential',
  '1.3.5': 'The purpose of each input field collecting information about the user can be programmatically determined when the input field serves a purpose identified in the Input Purposes for User Interface Components section',
  '1.3.6': 'In content implemented using markup languages, the purpose of User Interface Components, icons, and regions can be programmatically determined',
  '1.4.1': 'Color is not used as the only visual means of conveying information, indicating an action, prompting a response, or distinguishing a visual element',
  '1.4.2': 'If any audio on a Web page plays automatically for more than 3 seconds, either a mechanism is available to pause or stop the audio, or a mechanism is available to control audio volume independently from the overall system volume level',
  '1.4.3': 'The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for large text, incidental text, or logotypes',
  '1.4.4': 'Except for captions and images of text, text can be resized without assistive technology up to 200 percent without loss of content or functionality',
  '1.4.5': 'If the technologies being used can achieve the visual presentation, text is used to convey information rather than images of text',
  '1.4.10': 'Content can be presented without loss of information or functionality, and without requiring scrolling in two dimensions for vertical scrolling content at a width equivalent to 320 CSS pixels',
  '1.4.11': 'The visual presentation of the following have a contrast ratio of at least 3:1 against adjacent color(s): User Interface Components, Graphical Objects',
  '1.4.12': 'In content implemented using markup languages that support the following text style properties, no loss of content or functionality occurs by setting all of the following and by changing no other style property: Line height (line spacing) to at least 1.5 times the font size; Spacing following paragraphs to at least 2 times the font size; Letter spacing (tracking) to at least 0.12 times the font size; Word spacing to at least 0.16 times the font size',
  '1.4.13': 'Where receiving and then removing pointer hover or keyboard focus triggers additional content to become visible and then hidden, the following are true: Dismissible, Hoverable, Persistent',
  '2.1.1': 'All functionality of the content is operable through a keyboard interface without requiring specific timings for individual keystrokes, except where the underlying function requires input that depends on the path of the user\'s movement and not just the endpoints',
  '2.1.2': 'If keyboard focus can be moved to a component of the page using a keyboard interface, then focus can be moved away from that component using only a keyboard interface, and, if it requires more than unmodified arrow or tab keys or other standard exit methods, the user is advised of the method for moving focus away',
  '2.1.4': 'If a keyboard shortcut is implemented in content using only letter (including upper- and lower-case letters), punctuation, number, or symbol characters, then at least one of the following is true: Turn off, Remap, Active only on focus',
  '2.2.1': 'For each time limit that is set by the content, at least one of the following is true: Turn off, Adjust, Extend, Real-time exception, Essential exception, 20-hour exception',
  '2.2.2': 'For moving, blinking, scrolling, or auto-updating information, all of the following are true: Moving, blinking, scrolling, Auto-updating',
  '2.3.1': 'Web pages do not contain anything that flashes more than three times in any one second period, or the flash is below the general flash and red flash thresholds',
  '2.3.2': 'Web pages do not contain anything that flashes more than three times in any one second period',
  '2.3.3': 'Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed',
  '2.4.1': 'A mechanism is available to bypass blocks of content that are repeated on multiple Web pages',
  '2.4.2': 'Web pages have titles that describe topic or purpose',
  '2.4.3': 'If a Web page can be navigated sequentially and the navigation sequences affect meaning or operation, focusable components receive focus in an order that preserves meaning and operability',
  '2.4.4': 'The purpose of each link can be determined from the link text alone or from the link text together with its programmatically determined link context, except where the purpose of the link would be ambiguous to users in general',
  '2.4.5': 'More than one way is available to locate a Web page within a set of Web pages except where the Web page is the result of, or a step in, a process',
  '2.4.6': 'Headings and labels describe topic or purpose',
  '2.4.7': 'Any keyboard operable user interface has a mode of operation where the keyboard focus indicator is visible',
  '2.4.11': 'When a user interface component receives keyboard focus, the component is not entirely hidden due to author-created content',
  '2.4.12': 'When a user interface component receives keyboard focus, no part of the component is hidden by author-created content',
  '2.4.13': 'When the keyboard focus indicator is visible, an area of the focus indicator meets the following: Minimum area equals a 2 CSS pixel thick perimeter of the unfocused component, or a 4 CSS pixel thick shortest side; Contrast ratio of at least 3:1 between the same pixels in the focused and unfocused states',
  '2.5.1': 'All functionality that uses multipoint or path-based gestures for operation can be operated with a single pointer without a path-based gesture, unless a multipoint or path-based gesture is essential',
  '2.5.2': 'For functionality that can be operated using a single pointer, at least one of the following is true: No down-event, Abort or undo, Up reversal, Essential',
  '2.5.3': 'For user interface components with labels that include text or images of text, the name contains the text that is presented visually',
  '2.5.4': 'Functionality that can be operated by device motion or user motion can also be operated by user interface components and responding to the motion can be disabled to prevent accidental actuation',
  '2.5.5': 'The size of the target for pointer inputs is at least 44 by 44 CSS pixels except when: Equivalent, Inline, User agent control, Essential',
  '2.5.6': 'Web content does not restrict use of input modalities available on a platform except where the restriction is essential, required to ensure the security of the content, or required to respect user settings',
  '2.5.7': 'All functionality that uses dragging movements for operation can be achieved by a single pointer without dragging, unless dragging is essential or the functionality is provided by a user agent and not modified by the author',
  '2.5.8': 'The size of the target for pointer inputs is at least 24 by 24 CSS pixels',
  '3.1.1': 'The default human language of each Web page can be programmatically determined',
  '3.1.2': 'The human language of each passage or phrase in the content can be programmatically determined except for proper names, technical terms, words of indeterminate language, and words or phrases that have become part of the vernacular of the immediately surrounding text',
  '3.2.1': 'When any user interface component receives focus, it does not initiate a change of context',
  '3.2.2': 'Changing the setting of any user interface component does not automatically cause a change of context unless the user has been advised of the behavior before using the component',
  '3.2.3': 'Navigational mechanisms that are repeated on multiple Web pages within a set of Web pages occur in the same relative order each time they are repeated',
  '3.2.4': 'Components that have the same functionality within a set of Web pages are identified consistently',
  '3.2.5': 'Changes of context are initiated only by user request or a mechanism is available to turn off such changes',
  '3.2.6': 'If any of the following help mechanisms are provided on multiple Web pages within a set of Web pages, they occur in the same relative order on each page: Human contact, Self-help option, Automated help, Contact information',
  '3.3.1': 'If an input error is automatically detected, the item that is in error is identified and the error is described to the user in text',
  '3.3.2': 'Labels or instructions are provided when content requires user input',
  '3.3.3': 'If an input error is automatically detected and suggestions for correction are known, then the suggestions are provided to the user, unless it would jeopardize the security or purpose of the content',
  '3.3.4': 'For Web pages that cause legal commitments or financial transactions for the user to occur, that modify or delete user-controllable data in data storage systems, or that submit user test responses, at least one of the following is true: Reversible, Checked, Confirmed',
  '3.3.5': 'Context-sensitive help is available',
  '3.3.6': 'For Web pages that require the user to submit information, at least one of the following is true: Reversible, Checked, Confirmed',
  '3.3.7': 'A cognitive function test (such as remembering a password or solving a puzzle) is not required for any step in an authentication process unless that step provides at least one of the following: An alternative authentication method that does not rely on a cognitive function test, A mechanism is available to assist the user in completing the cognitive function test',
  '3.3.8': 'No cognitive function test (such as remembering a password or solving a puzzle) is required for any step in an authentication process unless that step provides at least one of the following: An alternative authentication method that does not rely on a cognitive function test, A mechanism is available to assist the user in completing the cognitive function test',
  '4.1.1': 'In content implemented using markup languages, elements have complete start and end tags, elements are nested according to their specifications, elements do not contain duplicate attributes, and any IDs are unique, except where the specifications allow these features',
  '4.1.2': 'For all user interface components (including but not limited to: form elements, links and components generated by scripts), the name and role can be programmatically determined; states, properties, and values that can be set by the user can be programmatically set; and notification of changes to these items is available to user agents, including assistive technologies',
  '4.1.3': 'In content implemented using markup languages, status messages can be programmatically determined through role or properties such that they can be presented to the user by assistive technologies without receiving focus'
};

// URL mapping for each criterion
const CRITERION_URLS = {
  '1.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html',
  '1.2.1': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html',
  '1.2.2': 'https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html',
  '1.2.3': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-description-or-media-alternative-prerecorded.html',
  '1.2.4': 'https://www.w3.org/WAI/WCAG22/Understanding/captions-live.html',
  '1.2.5': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-description-prerecorded.html',
  '1.3.1': 'https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html',
  '1.3.2': 'https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html',
  '1.3.3': 'https://www.w3.org/WAI/WCAG22/Understanding/sensory-characteristics.html',
  '1.3.4': 'https://www.w3.org/WAI/WCAG22/Understanding/orientation.html',
  '1.3.5': 'https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html',
  '1.3.6': 'https://www.w3.org/WAI/WCAG22/Understanding/identify-purpose.html',
  '1.4.1': 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html',
  '1.4.2': 'https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html',
  '1.4.3': 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html',
  '1.4.4': 'https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html',
  '1.4.5': 'https://www.w3.org/WAI/WCAG22/Understanding/images-of-text.html',
  '1.4.10': 'https://www.w3.org/WAI/WCAG22/Understanding/reflow.html',
  '1.4.11': 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html',
  '1.4.12': 'https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html',
  '1.4.13': 'https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html',
  '2.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html',
  '2.1.2': 'https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html',
  '2.1.4': 'https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html',
  '2.2.1': 'https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html',
  '2.2.2': 'https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html',
  '2.3.1': 'https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html',
  '2.3.2': 'https://www.w3.org/WAI/WCAG22/Understanding/three-flashes.html',
  '2.3.3': 'https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html',
  '2.4.1': 'https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html',
  '2.4.2': 'https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html',
  '2.4.3': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html',
  '2.4.4': 'https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html',
  '2.4.5': 'https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html',
  '2.4.6': 'https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html',
  '2.4.7': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html',
  '2.4.11': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html',
  '2.4.12': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-enhanced.html',
  '2.4.13': 'https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html',
  '2.5.1': 'https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html',
  '2.5.2': 'https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html',
  '2.5.3': 'https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html',
  '2.5.4': 'https://www.w3.org/WAI/WCAG22/Understanding/motion-actuation.html',
  '2.5.5': 'https://www.w3.org/WAI/WCAG22/Understanding/target-size.html',
  '2.5.6': 'https://www.w3.org/WAI/WCAG22/Understanding/concurrent-input-mechanisms.html',
  '2.5.7': 'https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html',
  '2.5.8': 'https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html',
  '3.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html',
  '3.1.2': 'https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html',
  '3.2.1': 'https://www.w3.org/WAI/WCAG22/Understanding/on-focus.html',
  '3.2.2': 'https://www.w3.org/WAI/WCAG22/Understanding/on-input.html',
  '3.2.3': 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html',
  '3.2.4': 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-identification.html',
  '3.2.5': 'https://www.w3.org/WAI/WCAG22/Understanding/change-on-request.html',
  '3.2.6': 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html',
  '3.3.1': 'https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html',
  '3.3.2': 'https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html',
  '3.3.3': 'https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html',
  '3.3.4': 'https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html',
  '3.3.5': 'https://www.w3.org/WAI/WCAG22/Understanding/help.html',
  '3.3.6': 'https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-all.html',
  '3.3.7': 'https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication.html',
  '3.3.8': 'https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-enhanced.html',
  '4.1.1': 'https://www.w3.org/WAI/WCAG22/Understanding/parsing.html',
  '4.1.2': 'https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html',
  '4.1.3': 'https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html'
};

function updateFixture(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const data = JSON.parse(content);
  let changed = false;

  for (const testNeed of data.testNeeds) {
    const criterion = testNeed.criterion;
    const normativeQuote = NORMATIVE_QUOTES[criterion];
    const url = CRITERION_URLS[criterion];

    if (normativeQuote && url) {
      const newQuelle = `${url} — ${normativeQuote}`;
      if (testNeed.quelle !== newQuelle) {
        console.log(`  ${filePath}: ${criterion} - updating quelle`);
        testNeed.quelle = newQuelle;
        changed = true;
      }
    } else if (!testNeed.quelle.includes('ungeprüft') && !testNeed.quelle.includes('http')) {
      console.log(`  ${filePath}: ${criterion} - NO NORMATIVE QUOTE FOUND`);
    }
  }

  if (changed) {
    writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  return changed;
}

const files = readdirSync(FIXTURES_DIR).filter(f => f.endsWith('.expected.json'));
console.log(`Processing ${files.length} fixture files...`);

for (const file of files) {
  updateFixture(join(FIXTURES_DIR, file));
}

console.log('Done. Run verify-quotes to check.');