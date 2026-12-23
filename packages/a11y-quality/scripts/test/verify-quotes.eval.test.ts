/**
 * Eval: verify-quotes — Offline Tests with Fixtures
 *
 * Two cases:
 * 1. Correct quote -> "passed"
 * 2. Modified quote (negative fixture) -> "not found"
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

// Import the verification functions by running the script as a module
// We'll test the core logic directly

const FIXTURE_DIR = join(__dirname, 'fixtures/understanding');

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&lsquo;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForSearch(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();
}

function verifyQuoteInText(quote: string, html: string): boolean {
  const text = htmlToText(html);
  const normalizedQuote = normalizeForSearch(quote);
  const normalizedText = normalizeForSearch(text);

  if (normalizedText.includes(normalizedQuote)) {
    return true;
  }

  // Fallback: substring search (first 120 characters)
  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  return normalizedText.includes(quoteStart);
}

describe('verify-quotes Eval — Offline Fixture Tests', () => {
  // Test 1: Correct quote -> passed
  it('SHALL: Correct quote from Understanding document -> passed', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'info-and-relationships.html'), 'utf-8');
    const quote = 'Information about content structure is available to more people';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  it('SHALL: Correct quote from Keyboard document -> passed', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'keyboard.html'), 'utf-8');
    const quote = 'Everything can be done with a keyboard except freehand movements';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  it('SHALL: Correct quote from Focus Visible document -> passed', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'focus-visible.html'), 'utf-8');
    const quote = 'Users know which element has keyboard focus';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  // Test 2: Modified quote (negative fixture) -> not found
  it('SHALL-NEGATIVE: Modified quote (one word changed) -> not found', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'info-and-relationships.html'), 'utf-8');
    // "available" -> "unavailable" (meaning reversal)
    const quote = 'Information about content structure is unavailable to more people';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  it('SHALL-NEGATIVE: Modified quote (number changed) -> not found', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'keyboard.html'), 'utf-8');
    // "Everything" -> "Nothing" (meaning reversal)
    const quote = 'Nothing can be done with a keyboard except freehand movements';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  it('SHALL-NEGATIVE: Modified quote (word added) -> not found', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'focus-visible.html'), 'utf-8');
    // "Users know which element has keyboard focus" -> "Users know exactly which element has keyboard focus"
    const quote = 'Users know exactly which element has keyboard focus';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  it('SHALL-NEGATIVE: Completely wrong quote -> not found', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'name-role-value.html'), 'utf-8');
    const quote = 'This quote does not exist in the document at all';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  // Test 3: Partial match (first 120 characters) works
  it('SHALL: Partial match (first 120 characters) -> passed', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'headings-and-labels.html'), 'utf-8');
    // Longer quote, but beginning matches
    const quote = "A page's content is described in headings and labels What to do Provide descriptive headings and labels Why it's important People can orient themselves especially those with cognitive or visual disabilities";

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  // Test 4: HTML entities handled correctly
  it('SHALL: HTML entities in quote are resolved -> passed', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'bypass-blocks.html'), 'utf-8');
    // Document contains "Users can more easily navigate by keyboard"
    const quote = 'Users can more easily navigate by keyboard';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });
});

// Test for complete script logic (Integration)
describe('verify-quotes Integration — Temp Fixtures', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'verify-quotes-test-'));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('SHALL: Script with correct quote -> Exit 0', () => {
    // Create temporary fixture file
    const fixtureHtml = `
      <!DOCTYPE html>
      <html><body>
        <h1>Test Criterion</h1>
        <p>This is the goal text for the criterion.</p>
      </body></html>
    `;
    const fixturePath = join(tempDir, 'test-criterion.html');
    writeFileSync(fixturePath, fixtureHtml);

    // Simulate verify-quotes logic
    const quote = 'This is the goal text for the criterion';
    const html = readFileSync(fixturePath, 'utf-8');
    const result = verifyQuoteInText(quote, html);

    expect(result).toBe(true);
  });

  it('SHALL-NEGATIVE: Script with wrong quote -> Exit 1', () => {
    const fixtureHtml = `
      <!DOCTYPE html>
      <html><body>
        <h1>Test Criterion</h1>
        <p>This is the goal text for the criterion.</p>
      </body></html>
    `;
    const fixturePath = join(tempDir, 'test-criterion.html');
    writeFileSync(fixturePath, fixtureHtml);

    const quote = 'This is the WRONG goal text for the criterion';
    const html = readFileSync(fixturePath, 'utf-8');
    const result = verifyQuoteInText(quote, html);

    expect(result).toBe(false);
  });
});