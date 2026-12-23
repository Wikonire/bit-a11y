/**
 * Eval for deriveTestNeeds function
 * Tests that the function produces expected test-needs output for various components and profiles
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { deriveTestNeeds } from '../src/wcag/derive-test-needs.js';
import type { TestNeeds } from '../src/wcag/derive-test-needs.js';

const FIXTURES_DIR = join(__dirname, 'fixtures', 'derive-test-needs');

interface TestCase {
  name: string;
  code: string;
  profile: 'ech0059-v3' | 'wcag22-aa';
  expectedFile: string;
}

const TEST_CASES: TestCase[] = [
  {
    name: 'Button component (ech0059-v3)',
    code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-button',
  template: '<button data-testid="submit-btn" type="submit">Submit</button>'
})
export class ButtonComponent {}`,
    profile: 'ech0059-v3',
    expectedFile: 'button.ech0059-v3.expected.json'
  },
  {
    name: 'Button component (wcag22-aa)',
    code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-button',
  template: '<button data-testid="submit-btn" type="submit">Submit</button>'
})
export class ButtonComponent {}`,
    profile: 'wcag22-aa',
    expectedFile: 'button.wcag22-aa.expected.json'
  },
  {
    name: 'Heading component (ech0059-v3)',
    code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-heading',
  template: '<h1>Page Title</h1>'
})
export class HeadingComponent {}`,
    profile: 'ech0059-v3',
    expectedFile: 'heading.ech0059-v3.expected.json'
  },
  {
    name: 'Heading component (wcag22-aa)',
    code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-heading',
  template: '<h1>Page Title</h1>'
})
export class HeadingComponent {}`,
    profile: 'wcag22-aa',
    expectedFile: 'heading.wcag22-aa.expected.json'
  },
  {
    name: 'Navigation component (ech0059-v3)',
    code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-nav',
  template: '<nav><ul><li><a href="/">Home</a></li></ul></nav>'
})
export class NavComponent {}`,
    profile: 'ech0059-v3',
    expectedFile: 'nav.ech0059-v3.expected.json'
  },
  {
    name: 'Navigation component (wcag22-aa)',
    code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-nav',
  template: '<nav><ul><li><a href="/">Home</a></li></ul></nav>'
})
export class NavComponent {}`,
    profile: 'wcag22-aa',
    expectedFile: 'nav.wcag22-aa.expected.json'
  }
];

function normalizeTestNeeds(tb: TestNeeds): Omit<TestNeeds, 'generatedAt'> & { generatedAt?: TestNeeds['generatedAt'] } {
  // Remove generatedAt for comparison (it's dynamic)
  const rest: Omit<TestNeeds, 'generatedAt'> & { generatedAt?: TestNeeds['generatedAt'] } = { ...tb };
  delete rest.generatedAt;
  // Sort testNeeds by criterion for stable comparison
  if (rest.testNeeds) {
    rest.testNeeds.sort((first, second) => first.criterion.localeCompare(second.criterion));
  }
  return rest;
}

function loadExpected(file: string): TestNeeds {
  const content = readFileSync(join(FIXTURES_DIR, file), 'utf-8');
  return JSON.parse(content) as TestNeeds;
}

describe('deriveTestNeeds Eval', () => {
  for (const tc of TEST_CASES) {
    it(tc.name, () => {
      const result = deriveTestNeeds({
        componentCode: tc.code,
        componentPath: `src/app/${tc.name.toLowerCase().split(' ')[0]}.component.ts`,
        profile: tc.profile
      });

      const expected = loadExpected(tc.expectedFile);

      // Normalize both for comparison (remove generatedAt, sort testNeeds)
      const normalizedResult = normalizeTestNeeds(result);
      const normalizedExpected = normalizeTestNeeds(expected);

      expect(normalizedResult).toEqual(normalizedExpected);
    });
  }
});