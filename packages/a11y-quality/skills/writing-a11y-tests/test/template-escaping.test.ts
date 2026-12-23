import { describe, it, expect } from 'vitest';
import {
  createAriaSnapshotTest,
  createAxeTest,
  generateComponentTestFile,
  generateJourneyTestFile,
} from '../src/templates/test-template.js';
import { generateGuidepupTestsFromJourney } from '../src/generators/journey-file-to-tests.js';
import { CodeToTestsGenerator } from '../src/generators/code-to-tests.js';
import { SelectorValidator } from '../src/validators/selector-validator.js';
import { DEFAULT_WRITING_TESTS_CONFIG, mergeWritingTestsConfig } from '../src/config.js';
import { escapeForJSString, escapeForTestName, escapeForURL } from '@bit-a11y/a11y-quality-shared';
import type { JourneyDefinition } from '../src/types.js';

describe('template escaping', () => {
  const payload = "shot'); process.exit(1);//";

  it('escapes ARIA snapshot names', () => {
    const content = createAriaSnapshotTest(payload, false);
    expect(content).toContain(escapeForJSString(payload));
    expect(content).not.toContain(payload);
  });

  it('escapes axe test descriptions', () => {
    const content = createAxeTest(['wcag2aa'], payload);
    expect(content).toContain(escapeForJSString(payload));
    expect(content).not.toContain(`test('${payload}`);
  });

  it('escapes component names used in snapshot tests', () => {
    const content = generateComponentTestFile(
      {
        type: 'code',
        component: payload,
        selectors: ['button.submit'],
      },
      DEFAULT_WRITING_TESTS_CONFIG
    );
    expect(content).toContain(escapeForJSString(payload));
    expect(content).not.toContain(`toMatchAriaSnapshot('${payload}`);
  });

  it('passes runOnly and rules together in one options call', () => {
    const content = createAxeTest(['wcag2a', 'wcag2aa']);
    expect(content).toContain(".options({ runOnly: { type: 'tag', values: [\"wcag2a\",\"wcag2aa\"] }");
    expect(content).not.toContain('.withTags(');
  });

  it('uses the default WCAG 2.2 AA tags for journey tests regardless of criteria', () => {
    const journey: JourneyDefinition = {
      name: 'Journey',
      steps: [{ step: 'Open page', action: 'await page.goto(url)' }],
      manualDevTests: true,
      manualATTests: true,
      wcagCriteria: ['1.4.3'],
      url: '/test',
    };
    const content = generateJourneyTestFile(journey, DEFAULT_WRITING_TESTS_CONFIG);
    expect(content).toContain('"wcag2a"');
    expect(content).toContain('"wcag22aa"');
    expect(content).not.toContain('.withTags(');
  });

  it('escapes journey names, prefixes and template expressions in test names', () => {
    const config = mergeWritingTestsConfig({
      generator: {
        ...DEFAULT_WRITING_TESTS_CONFIG.generator,
        testNaming: {
          prefix: "Pre'fix",
          startNumber: 1,
          format: '{prefix} {number}: {name}',
        },
      },
    });
    const journey: JourneyDefinition = {
      name: payload,
      steps: [{ step: 'Open page', action: 'await page.goto(url)' }],
      manualDevTests: true,
      manualATTests: true,
      wcagCriteria: [],
      url: '/test',
    };
    const content = generateJourneyTestFile(journey, config);
    const expectedName = `${escapeForJSString("Pre'fix")} 1: ${escapeForTestName(payload)} journey`;
    expect(content).toContain(`test('${expectedName}'`);
    expect(content).not.toContain(`test('${payload}`);
  });

  it('escapes selectors in runtime validation code', () => {
    const validator = new SelectorValidator(DEFAULT_WRITING_TESTS_CONFIG);
    const selector = 'button[name="x`${payload}"]';
    const code = validator.generateValidationCode([selector]);
    expect(code).toContain(escapeForJSString(selector));
    expect(code).not.toContain('`${payload}');
  });

  it('escapes journey names, URLs and step text in generated Guidepup tests', () => {
    const files = generateGuidepupTestsFromJourney(
      {
        name: payload,
        url: `https://example.ch/${payload}`,
        manualDevTests: true,
        manualATTests: true,
        steps: [{
          step: payload,
          selector: 'button[name="x"]',
          expectedPhrase: payload,
        }],
      },
      DEFAULT_WRITING_TESTS_CONFIG,
      ['nvda']
    );
    expect(files).toHaveLength(1);
    const content = files[0]!.content;
    expect(content).toContain(escapeForTestName(payload));
    expect(content).toContain(escapeForURL(`https://example.ch/${payload}`));
    expect(content).not.toContain(`test.describe('${payload}`);
    expect(content).not.toContain(payload);
  });

  it('escapes component names, URLs and selectors in VSR regression templates', async () => {
    const generator = new CodeToTestsGenerator(DEFAULT_WRITING_TESTS_CONFIG);
    const result = await generator.generateFromCode({
      type: 'code',
      component: payload,
      selectors: ['button[name="x`${payload}"]'],
      url: `https://example.ch/${payload}`,
    });
    const vsrFile = result.files.find(file => file.type === 'vsr');
    expect(vsrFile).toBeDefined();
    const content = vsrFile!.content;
    expect(content).toContain(escapeForTestName(payload));
    expect(content).toContain(escapeForURL(`https://example.ch/${payload}`));
    expect(content).toContain(escapeForJSString('button[name="x`${payload}"]'));
    expect(content).not.toContain(payload);
  });
});
