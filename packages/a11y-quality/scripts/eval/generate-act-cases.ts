/**
 * @bit-a11y/a11y-quality – generate-act-cases.ts
 * Generates W3C ACT Rules test cases from Context Rules
 * Creates HTML snippets with expected pass/fail/inapplicable outcomes
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { CONTEXT_RULES } from '../../skills/writing-a11y-tests/src/generators/test-case-generator/data/context-rules.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const ACT_DIR = join(PROJECT_ROOT, 'evals', 'act-cases');

// ACT Test Case structure (W3C ACT format)
interface ACTTestCase {
  ruleId: string;
  testCaseId: string;
  html: string;
  expected: 'passed' | 'failed' | 'inapplicable';
  description: string;
  wcagCriterion: string;
}

// HTML templates for common patterns
const HTML_TEMPLATES = {
  // Minimal valid HTML document with proper structure to avoid false positives
  base: (content: string, lang = 'en') => `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>ACT Test Case</title>
</head>
<body>
  <a href="#main" class="skip-link">Skip to main content</a>
  <header role="banner">Header</header>
  <nav role="navigation" aria-label="Main navigation"><a href="#">Nav</a></nav>
  <main id="main" role="main">
    <h1>Test Page</h1>
${content}
  </main>
  <footer role="contentinfo">Footer</footer>
</body>
</html>`,

  // Image with alt
  img: (alt: string, src = 'test.png') => `<img src="${src}" alt="${alt}">`,

  // Form with label
  formWithLabel: (inputId: string, labelText: string, inputType = 'text') =>
    `<label for="${inputId}">${labelText}</label><input id="${inputId}" type="${inputType}">`,

  // Form without label (fail)
  formWithoutLabel: (inputId: string, inputType = 'text') =>
    `<input id="${inputId}" type="${inputType}">`,

  // Heading structure
  heading: (level: number, text: string) => `<h${level}>${text}</h${level}>`,

  // Link with accessible name
  link: (href: string, text: string) => `<a href="${href}">${text}</a>`,

  // Button
  button: (text: string) => `<button>${text}</button>`,

  // Div as button (anti-pattern)
  divAsButton: (text: string) => `<div role="button" tabindex="0">${text}</div>`,

  // Table with caption
  tableWithCaption: (caption: string) => `<table><caption>${caption}</caption><tr><th>Header</th></tr><tr><td>Cell</td></tr></table>`,

  // Table without caption
  tableWithoutCaption: () => `<table><tr><th>Header</th></tr><tr><td>Cell</td></tr></table>`,

  // Landmark
  landmark: (role: string, label: string) => `<${role === 'main' ? 'main' : 'section'} role="${role}" aria-label="${label}">Content</${role === 'main' ? 'main' : 'section'}>`,

  // Skip link
  skipLink: () => `<a href="#main" class="skip-link">Skip to main content</a><main id="main">Content</main>`,

  // Lang attribute
  langAttr: (lang: string) => `<html lang="${lang}">`,

  // Video with captions
  videoWithCaptions: () => `<video><track kind="captions" src="captions.vtt"></video>`,

  // Video without captions
  videoWithoutCaptions: () => `<video src="video.mp4"></video>`,

  // ARIA combobox
  combobox: () => `<div role="combobox" aria-expanded="false" aria-controls="listbox1"><input type="text" aria-autocomplete="list"></div>
<ul role="listbox" id="listbox1"><li role="option">Option 1</li></ul>`,

  // ARIA dialog
  dialog: (modal = true) => `<div role="dialog" aria-modal="${modal}" aria-labelledby="dialog-title">
  <h2 id="dialog-title">Dialog Title</h2>
  <button>Close</button>
</div>`,

  // Focus indicator
  focusStyle: () => `<style>a:focus { outline: 2px solid blue; }</style><a href="#">Link</a>`,

  // No focus style
  noFocusStyle: () => `<style>a:focus { outline: none; }</style><a href="#">Link</a>`,

  // Contrast
  contrastPass: () => `<p style="color: #000000; background: #ffffff;">Text with 21:1 contrast</p>`,
  contrastFail: () => `<p style="color: #777777; background: #ffffff;">Text with 4.5:1 contrast (fail for normal text)</p>`,

  // Skip link missing
  skipLinkMissing: () => `<nav><a href="#">Link 1</a><a href="#">Link 2</a></nav><main>Content</main>`,

  // Heading order
  headingOrderCorrect: () => `<h1>Main</h1><h2>Section</h2><h3>Subsection</h3>`,
  headingOrderWrong: () => `<h1>Main</h1><h3>Subsection</h3><h2>Section</h2>`,

  // List
  listCorrect: () => `<ul><li>Item 1</li><li>Item 2</li></ul>`,
  listWrong: () => `<div><div>Item 1</div><div>Item 2</div></div>`,

  // Figure
  figureCorrect: () => `<figure><img src="test.jpg" alt="Description"><figcaption>Caption</figcaption></figure>`,
  figureWrong: () => `<div><img src="test.jpg" alt="Description"><p>Caption</p></div>`,

  // Details/summary
  detailsCorrect: () => `<details><summary>Summary</summary>Content</details>`,
  detailsWrong: () => `<div><button>Summary</button><div>Content</div></div>`,

  // Time
  timeCorrect: () => `<time datetime="2026-12-10">10 December 2026</time>`,
  timeWrong: () => `<span>10 December 2026</span>`,

  // Code
  codeCorrect: () => `<pre><code>const x = 1;</code></pre>`,
  codeWrong: () => `<div>const x = 1;</div>`,

  // Blockquote
  blockquoteCorrect: () => `<blockquote cite="https://example.com">Quote</blockquote>`,
  blockquoteWrong: () => `<div>Quote</div>`,

  // Address
  addressCorrect: () => `<address>Contact: <a href="mailto:test@example.com">test@example.com</a></address>`,
  addressWrong: () => `<div>Contact: test@example.com</div>`,

  // Abbr
  abbrCorrect: () => `<abbr title="HyperText Markup Language">HTML</abbr>`,
  abbrWrong: () => `<span>HTML</span>`,

  // Canvas fallback
  canvasCorrect: () => `<canvas aria-label="Chart showing data">Fallback: Data shows upward trend</canvas>`,
  canvasWrong: () => `<canvas>Fallback content</canvas>`,

  // Meter
  meterCorrect: () => `<meter value="0.7" min="0" max="1">70%</meter>`,
  meterWrong: () => `<div>70%</div>`,

  // Datalist
  datalistCorrect: () => `<input list="browsers"><datalist id="browsers"><option value="Chrome"><option value="Firefox"></datalist>`,
  datalistWrong: () => `<input>`,

  // Output
  outputCorrect: () => `<output for="a b">Result</output>`,
  outputWrong: () => `<div>Result</div>`,

  // Reduced motion
  reducedMotionCorrect: () => `<style>@media (prefers-reduced-motion: reduce) { * { animation: none; } }</style>`,
  reducedMotionWrong: () => `<style>.spin { animation: spin 1s infinite; }</style>`,

  // High contrast
  highContrastCorrect: () => `<style>@media (prefers-contrast: high) { .btn { border: 2px solid; } }</style>`,
  highContrastWrong: () => `<style>.btn { background: blue; color: white; }</style>`,

  // Zoom reflow
  zoomReflowCorrect: () => `<style>.container { display: flex; flex-wrap: wrap; }</style>`,
  zoomReflowWrong: () => `<style>.container { width: 1200px; }</style>`,

  // ARIA label overrides
  ariaLabelOverridesCorrect: () => `<button aria-label="Submit form">Send</button>`,
  ariaLabelOverridesWrong: () => `<button aria-label="Submit" title="Click here">Send</button>`,

  // Clickable non-interactive
  clickableNonInteractiveWrong: () => `<div onclick="doSomething()">Click me</div>`,
  clickableNonInteractiveCorrect: () => `<button onclick="doSomething()">Click me</button>`,

  // Link as button
  linkAsButtonWrong: () => `<a href="#" role="button">Submit</a>`,
  linkAsButtonCorrect: () => `<button>Submit</button>`,

  // Div as button
  divAsButtonWrong: () => `<div role="button" tabindex="0">Click</div>`,
  divAsButtonCorrect: () => `<button>Click</button>`,

  // Heading role misuse
  headingRoleMisuseWrong: () => `<div role="heading" aria-level="1">Title</div>`,
  headingRoleMisuseCorrect: () => `<h1>Title</h1>`,

  // Specific axe rule triggers for FAIL cases
  // 1.1.1 - image-alt
  imgMissingAlt: () => `<img src="test.png">`,
  imgEmptyAlt: () => `<img src="test.png" alt="">`,

  // 1.3.1 - label
  inputNoLabel: () => `<input type="text" id="email">`,
  inputWithLabel: () => `<label for="email">Email</label><input type="text" id="email">`,

  // 1.3.1 - table headers
  tableNoHeaders: () => `<table><tr><td>Cell</td></tr></table>`,
  tableWithHeaders: () => `<table><caption>Caption</caption><tr><th scope="col">Header</th></tr><tr><td>Cell</td></tr></table>`,

  // 1.4.3 - color-contrast
  contrastFailLarge: () => `<p style="color: #999999; background: #ffffff; font-size: 24px;">Large text 3:1</p>`,
  contrastPassLarge: () => `<p style="color: #767676; background: #ffffff; font-size: 24px;">Large text 4.5:1</p>`,

  // 2.1.1 - keyboard focusable
  divAsButtonFocusable: () => `<div role="button" tabindex="0">Click</div>`,
  buttonNative: () => `<button>Click</button>`,

  // 2.4.1 - skip link
  pageWithSkipLink: () => `<a href="#main" class="skip-link">Skip to main</a><main id="main"><h1>Title</h1></main>`,
  pageWithoutSkipLink: () => `<nav><a href="#">Link</a></nav><main><h1>Title</h1></main>`,

  // 2.4.2 - document title
  pageWithTitle: () => ``, // Handled by base template
  pageWithoutTitle: () => ``,

  // 2.4.4 - link name
  linkWithName: () => `<a href="https://example.com">Descriptive link text</a>`,
  linkWithoutNameExternal: () => `<a href="https://example.com">Click here</a>`,

  // 2.4.6 - heading order
  headingOrderPass: () => `<h1>Main</h1><h2>Section</h2><h3>Sub</h3>`,
  headingOrderFail: () => `<h1>Main</h1><h3>Sub</h3><h2>Section</h2>`,

  // 2.4.7 - focus visible
  focusVisiblePass: () => `<style>:focus { outline: 2px solid blue; }</style><a href="#">Link</a><button>Button</button>`,
  focusVisibleFail: () => `<style>:focus { outline: none; }</style><a href="#">Link</a><button>Button</button>`,

  // 3.1.1 - html has lang
  htmlWithLang: () => ``, // Handled by base
  htmlWithoutLang: () => `<html><head><title>Test</title></head><body><h1>Test</h1></body></html>`,

  // 4.1.2 - button name
  buttonWithName: () => `<button>Submit</button>`,
  buttonWithoutName: () => `<button></button>`,
  buttonWithAriaLabel: () => `<button aria-label="Submit form">Send</button>`,

  // 4.1.2 - link name
  linkWithAriaLabel: () => `<a href="#" aria-label="Close dialog">×</a>`,
  linkWithoutName: () => `<a href="#">Click here</a>`,

  // 3.1.2 - Language of Parts (language mismatch)
  // Element mode: explicit lang attribute wrong
  langMismatchElementPass: () => `<p lang="en">This is English text</p>`,
  langMismatchElementFail: () => `<p lang="de">This is English text</p>`,
  langMismatchElementPass2: () => `<span lang="fr">Ceci est du français</span>`,
  langMismatchElementFail2: () => `<span lang="en">Ceci est du français</span>`,

  // Chunk mode: inherited lang wrong (missing lang on language change)
  langMismatchChunkPass: (baseLang = 'de') => `<html lang="${baseLang}"><body><p>Dies ist deutscher Text</p></body></html>`,
  langMismatchChunkFail: (baseLang = 'de') => `<html lang="${baseLang}"><body><p>This is English text without lang attribute</p></body></html>`,
  langMismatchChunkPass2: (baseLang = 'de') => `<html lang="${baseLang}"><body><ul><li>Deutscher Eintrag</li></ul></body></html>`,
  langMismatchChunkFail2: (baseLang = 'de') => `<html lang="${baseLang}"><body><ul><li>English list item without lang</li></ul></body></html>`,
  langMismatchChunkPass3: (baseLang = 'de') => `<html lang="${baseLang}"><body><td>Deutsche Zelle</td></body></html>`,
  langMismatchChunkFail3: (baseLang = 'de') => `<html lang="${baseLang}"><body><td>English table cell</td></body></html>`,
};

// Criteria with reliable axe-core rule mappings
const AXE_TESTABLE_CRITERIA = new Set([
  '1.1.1',    // image-alt
  '1.3.1',    // label, table headers, landmark-one-main, region
  '1.4.3',    // color-contrast
  '2.1.1',    // keyboard-focusable, skip-link (partial)
  '2.4.1',    // skip-link
  '2.4.2',    // document-title
  '2.4.4',    // link-name
  '2.4.6',    // heading-order
  '2.4.7',    // focus-visible
  '3.1.1',    // html-has-lang
  '3.1.2',    // language-of-parts (custom validation via check-lang-mismatch)
  '4.1.2',    // button-name, link-name, aria-input-field-name
]);

// Axe rule to criterion mapping for targeted test generation
const AXE_RULE_TEMPLATES: Record<string, { pass: string; fail: string; inapplicable?: string }> = {
  '1.1.1': {
    pass: HTML_TEMPLATES.img('Descriptive alt text'),
    fail: HTML_TEMPLATES.imgMissingAlt(),
    inapplicable: `<p>Text only, no images</p>`,
  },
  '1.3.1': {
    // Multiple axe rules: label, td-has-header, landmark-one-main, region
    // We'll generate multiple test cases per criterion
    pass: HTML_TEMPLATES.inputWithLabel(), // for label rule
    fail: HTML_TEMPLATES.inputNoLabel(),
    inapplicable: `<p>Text only, no forms</p>`,
  },
  '1.3.1-table': {
    pass: HTML_TEMPLATES.tableWithHeaders(),
    fail: HTML_TEMPLATES.tableNoHeaders(),
    inapplicable: `<p>Text only, no tables</p>`,
  },
  '1.3.1-landmark': {
    pass: HTML_TEMPLATES.landmark('main', 'Main content'),
    fail: `<div>Content without landmark</div>`,
    inapplicable: `<p>No landmarks needed</p>`,
  },
  '1.4.3': {
    pass: HTML_TEMPLATES.contrastPass(),
    fail: HTML_TEMPLATES.contrastFail(),
  },
  '2.1.1': {
    pass: HTML_TEMPLATES.focusVisiblePass(),
    fail: HTML_TEMPLATES.focusVisibleFail(),
  },
  '2.1.1-skip': {
    pass: HTML_TEMPLATES.pageWithSkipLink(),
    fail: HTML_TEMPLATES.pageWithoutSkipLink(),
  },
  '2.1.1-button': {
    pass: HTML_TEMPLATES.buttonNative(),
    fail: HTML_TEMPLATES.divAsButtonFocusable(),
  },
  '2.1.1-link-as-button': {
    pass: HTML_TEMPLATES.linkAsButtonCorrect(),
    fail: HTML_TEMPLATES.linkAsButtonWrong(),
  },
  '2.1.1-clickable': {
    pass: HTML_TEMPLATES.clickableNonInteractiveCorrect(),
    fail: HTML_TEMPLATES.clickableNonInteractiveWrong(),
  },
  '2.4.1': {
    pass: HTML_TEMPLATES.pageWithSkipLink(),
    fail: HTML_TEMPLATES.pageWithoutSkipLink(),
  },
  '2.4.4': {
    pass: HTML_TEMPLATES.linkWithName(),
    fail: HTML_TEMPLATES.linkWithoutName(),
  },
  '2.4.6': {
    pass: HTML_TEMPLATES.headingOrderPass(),
    fail: HTML_TEMPLATES.headingOrderFail(),
  },
  '2.4.7': {
    pass: HTML_TEMPLATES.focusVisiblePass(),
    fail: HTML_TEMPLATES.focusVisibleFail(),
  },
  '3.1.1': {
    pass: HTML_TEMPLATES.htmlWithLang(),
    fail: HTML_TEMPLATES.htmlWithoutLang(),
  },
  '3.1.2': {
    // Base templates for 3.1.2 - delegates to element mode
    pass: HTML_TEMPLATES.langMismatchElementPass(),
    fail: HTML_TEMPLATES.langMismatchElementFail(),
    inapplicable: `<p>No lang attributes</p>`,
  },
  '3.1.2-element': {
    // Element mode: explicit lang attribute on element
    pass: HTML_TEMPLATES.langMismatchElementPass(),
    fail: HTML_TEMPLATES.langMismatchElementFail(),
    inapplicable: `<p>No lang attributes</p>`,
  },
  '3.1.2-chunk': {
    // Chunk mode: inherited lang, missing lang on language change
    pass: HTML_TEMPLATES.langMismatchChunkPass('de'),
    fail: HTML_TEMPLATES.langMismatchChunkFail('de'),
    inapplicable: `<html lang="de"><body><p>Only German content</p></body></html>`,
  },
  '3.1.2-chunk-list': {
    pass: HTML_TEMPLATES.langMismatchChunkPass2('de'),
    fail: HTML_TEMPLATES.langMismatchChunkFail2('de'),
    inapplicable: `<html lang="de"><body><ul><li>Nur Deutsch</li></ul></body></html>`,
  },
  '3.1.2-chunk-table': {
    pass: HTML_TEMPLATES.langMismatchChunkPass3('de'),
    fail: HTML_TEMPLATES.langMismatchChunkFail3('de'),
    inapplicable: `<html lang="de"><body><table><tr><td>Nur Deutsch</td></tr></table></body></html>`,
  },
  '4.1.2': {
    pass: HTML_TEMPLATES.buttonWithName(),
    fail: HTML_TEMPLATES.buttonWithoutName(),
  },
  '4.1.2-link': {
    pass: HTML_TEMPLATES.linkWithAriaLabel(),
    fail: HTML_TEMPLATES.linkWithoutName(),
  },
  '4.1.2-dialog': {
    pass: `<div role="dialog" aria-modal="true" aria-labelledby="title"><h2 id="title">Title</h2></div>`,
    fail: `<div role="dialog" aria-modal="true">No label</div>`,
  },
  '4.1.2-combobox': {
    pass: `<div role="combobox" aria-expanded="false" aria-label="Combobox"><input aria-label="Search"></div>`,
    fail: `<div role="combobox" aria-expanded="false">No label</div>`,
  },
};

// Generate test cases for a specific context rule
function generateCasesForRule(rule: typeof CONTEXT_RULES[0]): ACTTestCase[] {
  const cases: ACTTestCase[] = [];
  const baseId = rule.id.replace(/[^a-z0-9-]/gi, '-').toLowerCase();

  for (const criterion of rule.impliedCriteria) {
    // Only generate for criteria with reliable axe mappings
    if (!AXE_TESTABLE_CRITERIA.has(criterion)) continue;
    
    const criterionDir = criterion.replace('.', '-');
    const templates = AXE_RULE_TEMPLATES[criterion];

    if (!templates) continue;

    // Generate PASS case
    cases.push({
      ruleId: `act-${criterionDir}`,
      testCaseId: `${baseId}-pass-${criterionDir}`,
      html: HTML_TEMPLATES.base(templates.pass),
      expected: 'passed',
      description: `Pass: ${rule.description} - ${criterion}`,
      wcagCriterion: criterion,
    });

    // Generate FAIL case
    cases.push({
      ruleId: `act-${criterionDir}`,
      testCaseId: `${baseId}-fail-${criterionDir}`,
      html: HTML_TEMPLATES.base(templates.fail),
      expected: 'failed',
      description: `Fail: ${rule.description} - ${criterion}`,
      wcagCriterion: criterion,
    });

    // Generate INAPPLICABLE case if available
    if (templates.inapplicable) {
      cases.push({
        ruleId: `act-${criterionDir}`,
        testCaseId: `${baseId}-inapp-${criterionDir}`,
        html: HTML_TEMPLATES.base(templates.inapplicable),
        expected: 'inapplicable',
        description: `Inapplicable: ${rule.description} - ${criterion}`,
        wcagCriterion: criterion,
      });
    }

    // For 1.3.1, also generate table and landmark sub-tests
    if (criterion === '1.3.1') {
      const tableTemplates = AXE_RULE_TEMPLATES['1.3.1-table'];
      const landmarkTemplates = AXE_RULE_TEMPLATES['1.3.1-landmark'];
      
      if (tableTemplates) {
        cases.push({
          ruleId: `act-1-3-1`,
          testCaseId: `${baseId}-pass-1-3-1-table`,
          html: HTML_TEMPLATES.base(tableTemplates.pass),
          expected: 'passed',
          description: `Pass: ${rule.description} - 1.3.1 (table headers)`,
          wcagCriterion: '1.3.1',
        });
        cases.push({
          ruleId: `act-1-3-1`,
          testCaseId: `${baseId}-fail-1-3-1-table`,
          html: HTML_TEMPLATES.base(tableTemplates.fail),
          expected: 'failed',
          description: `Fail: ${rule.description} - 1.3.1 (table headers)`,
          wcagCriterion: '1.3.1',
        });
      }
      
      if (landmarkTemplates) {
        cases.push({
          ruleId: `act-1-3-1`,
          testCaseId: `${baseId}-pass-1-3-1-landmark`,
          html: HTML_TEMPLATES.base(landmarkTemplates.pass),
          expected: 'passed',
          description: `Pass: ${rule.description} - 1.3.1 (landmark)`,
          wcagCriterion: '1.3.1',
        });
        cases.push({
          ruleId: `act-1-3-1`,
          testCaseId: `${baseId}-fail-1-3-1-landmark`,
          html: HTML_TEMPLATES.base(landmarkTemplates.fail),
          expected: 'failed',
          description: `Fail: ${rule.description} - 1.3.1 (landmark)`,
          wcagCriterion: '1.3.1',
        });
      }
    }

    // For 2.1.1, generate sub-tests for different patterns
    if (criterion === '2.1.1') {
      const subTests = [
        { key: '2.1.1-skip', name: 'skip-link' },
        { key: '2.1.1-button', name: 'div-as-button' },
        { key: '2.1.1-link-as-button', name: 'link-as-button' },
        { key: '2.1.1-clickable', name: 'clickable-noninteractive' },
      ];
      
      for (const sub of subTests) {
        const subTemplates = AXE_RULE_TEMPLATES[sub.key];
        if (subTemplates) {
          cases.push({
            ruleId: `act-2-1-1`,
            testCaseId: `${baseId}-pass-${sub.name}`,
            html: HTML_TEMPLATES.base(subTemplates.pass),
            expected: 'passed',
            description: `Pass: ${rule.description} - 2.1.1 (${sub.name})`,
            wcagCriterion: '2.1.1',
          });
          cases.push({
            ruleId: `act-2-1-1`,
            testCaseId: `${baseId}-fail-${sub.name}`,
            html: HTML_TEMPLATES.base(subTemplates.fail),
            expected: 'failed',
            description: `Fail: ${rule.description} - 2.1.1 (${sub.name})`,
            wcagCriterion: '2.1.1',
          });
        }
      }
    }

    // For 4.1.2, generate sub-tests
    if (criterion === '4.1.2') {
      const subTests = [
        { key: '4.1.2-link', name: 'link-name' },
        { key: '4.1.2-dialog', name: 'dialog' },
        { key: '4.1.2-combobox', name: 'combobox' },
      ];
      
      for (const sub of subTests) {
        const subTemplates = AXE_RULE_TEMPLATES[sub.key];
        if (subTemplates) {
          cases.push({
            ruleId: `act-4-1-2`,
            testCaseId: `${baseId}-pass-${sub.name}`,
            html: HTML_TEMPLATES.base(subTemplates.pass),
            expected: 'passed',
            description: `Pass: ${rule.description} - 4.1.2 (${sub.name})`,
            wcagCriterion: '4.1.2',
          });
          cases.push({
            ruleId: `act-4-1-2`,
            testCaseId: `${baseId}-fail-${sub.name}`,
            html: HTML_TEMPLATES.base(subTemplates.fail),
            expected: 'failed',
            description: `Fail: ${rule.description} - 4.1.2 (${sub.name})`,
            wcagCriterion: '4.1.2',
          });
        }
      }
    }

    // For 3.1.2, generate sub-tests for element and chunk modes
    if (criterion === '3.1.2') {
      const subTests = [
        { key: '3.1.2-element', name: 'element-mismatch' },
        { key: '3.1.2-chunk', name: 'chunk-mismatch' },
        { key: '3.1.2-chunk-list', name: 'chunk-list-mismatch' },
        { key: '3.1.2-chunk-table', name: 'chunk-table-mismatch' },
      ];
      
      for (const sub of subTests) {
        const subTemplates = AXE_RULE_TEMPLATES[sub.key];
        if (subTemplates) {
          cases.push({
            ruleId: `act-3-1-2`,
            testCaseId: `${baseId}-pass-${sub.name}`,
            html: HTML_TEMPLATES.base(subTemplates.pass),
            expected: 'passed',
            description: `Pass: ${rule.description} - 3.1.2 (${sub.name})`,
            wcagCriterion: '3.1.2',
          });
          cases.push({
            ruleId: `act-3-1-2`,
            testCaseId: `${baseId}-fail-${sub.name}`,
            html: HTML_TEMPLATES.base(subTemplates.fail),
            expected: 'failed',
            description: `Fail: ${rule.description} - 3.1.2 (${sub.name})`,
            wcagCriterion: '3.1.2',
          });
          if (subTemplates.inapplicable) {
            cases.push({
              ruleId: `act-3-1-2`,
              testCaseId: `${baseId}-inapp-${sub.name}`,
              html: HTML_TEMPLATES.base(subTemplates.inapplicable),
              expected: 'inapplicable',
              description: `Inapplicable: ${rule.description} - 3.1.2 (${sub.name})`,
              wcagCriterion: '3.1.2',
            });
          }
        }
      }
    }
  }

  return cases;
}

// Main generation
function main() {
  console.log('Generating ACT test cases from Context Rules...\n');

  const allCases: ACTTestCase[] = [];

  for (const rule of CONTEXT_RULES) {
    const cases = generateCasesForRule(rule);
    allCases.push(...cases);
    console.log(`  ${rule.id}: ${cases.length} test cases (${rule.impliedCriteria.length} criteria)`);
  }

  console.log(`\nTotal generated: ${allCases.length} test cases`);

  // Write files by criterion
  const byCriterion = new Map<string, ACTTestCase[]>();
  for (const tc of allCases) {
    const key = tc.wcagCriterion.replace('.', '-');
    if (!byCriterion.has(key)) byCriterion.set(key, []);
    byCriterion.get(key)!.push(tc);
  }

  for (const [criterion, cases] of byCriterion) {
    const dir = join(ACT_DIR, criterion);
    mkdirSync(dir, { recursive: true });

    for (const tc of cases) {
      const filepath = join(dir, `${tc.testCaseId}.json`);
      writeFileSync(filepath, JSON.stringify(tc, null, 2), 'utf-8');
    }
    console.log(`  Written ${cases.length} cases to evals/act-cases/${criterion}/`);
  }

  console.log('\nOkay: ACT test cases generated');
}

try {
  main();
} catch (error) {
  console.error(error);
}