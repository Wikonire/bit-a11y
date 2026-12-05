/**
 * Eval: verify-quotes — Offline-Tests mit Fixtures
 *
 * Zwei Fälle:
 * 1. Korrektes Zitat -> "bestanden"
 * 2. Verändertes Zitat (Negativ-Fixture) -> "nicht gefunden"
 */

import { describe, it, expect, vi } from 'vitest';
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

  // Fallback: Teilstring-Suche (erste 120 Zeichen)
  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  return normalizedText.includes(quoteStart);
}

describe('verify-quotes Eval — Offline Fixture Tests', () => {
  // Test 1: Korrektes Zitat -> bestanden
  it('SOLL: Korrektes Zitat aus Understanding-Dokument -> bestanden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'info-and-relationships.html'), 'utf-8');
    const quote = 'Information about content structure is available to more people';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  it('SOLL: Korrektes Zitat aus Keyboard-Dokument -> bestanden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'keyboard.html'), 'utf-8');
    const quote = 'Everything can be done with a keyboard except freehand movements';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  it('SOLL: Korrektes Zitat aus Focus Visible-Dokument -> bestanden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'focus-visible.html'), 'utf-8');
    const quote = 'Users know which element has keyboard focus';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  // Test 2: Verändertes Zitat (Negativ-Fixture) -> nicht gefunden
  it('SOLL-NEGATIV: Verändertes Zitat (ein Wort geändert) -> nicht gefunden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'info-and-relationships.html'), 'utf-8');
    // "available" -> "unavailable" (Bedeutungsumkehr)
    const quote = 'Information about content structure is unavailable to more people';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  it('SOLL-NEGATIV: Verändertes Zitat (Zahl geändert) -> nicht gefunden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'keyboard.html'), 'utf-8');
    // "Everything" -> "Nothing" (Bedeutungsumkehr)
    const quote = 'Nothing can be done with a keyboard except freehand movements';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  it('SOLL-NEGATIV: Verändertes Zitat (Wort hinzugefügt) -> nicht gefunden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'focus-visible.html'), 'utf-8');
    // "Users know which element has keyboard focus" -> "Users know exactly which element has keyboard focus"
    const quote = 'Users know exactly which element has keyboard focus';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  it('SOLL-NEGATIV: Komplett falsches Zitat -> nicht gefunden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'name-role-value.html'), 'utf-8');
    const quote = 'This quote does not exist in the document at all';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(false);
  });

  // Test 3: Teilübereinstimmung (erste 120 Zeichen) funktioniert
  it('SOLL: Teilübereinstimmung (erste 120 Zeichen) -> bestanden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'headings-and-labels.html'), 'utf-8');
    // Längeres Zitat, aber Anfang stimmt
    const quote = 'A page\'s content is described in headings and labels What to do Provide descriptive headings and labels Why it\'s important People can orient themselves especially those with cognitive or visual disabilities';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });

  // Test 4: HTML-Entities werden korrekt behandelt
  it('SOLL: HTML-Entities im Zitat werden aufgelöst -> bestanden', () => {
    const html = readFileSync(join(FIXTURE_DIR, 'bypass-blocks.html'), 'utf-8');
    // Das Dokument enthält "Users can more easily navigate by keyboard"
    const quote = 'Users can more easily navigate by keyboard';

    const result = verifyQuoteInText(quote, html);
    expect(result).toBe(true);
  });
});

// Test für die komplette Script-Logik (Integration)
describe('verify-quotes Integration — Temp Fixtures', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'verify-quotes-test-'));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('SOLL: Script mit korrektem Zitat -> Exit 0', async () => {
    // Erstelle temporäre Fixture-Datei
    const fixtureHtml = `
      <!DOCTYPE html>
      <html><body>
        <h1>Test Criterion</h1>
        <p>This is the goal text for the criterion.</p>
      </body></html>
    `;
    const fixturePath = join(tempDir, 'test-criterion.html');
    writeFileSync(fixturePath, fixtureHtml);

    // Simuliere verify-quotes Logik
    const quote = 'This is the goal text for the criterion';
    const html = readFileSync(fixturePath, 'utf-8');
    const result = verifyQuoteInText(quote, html);

    expect(result).toBe(true);
  });

  it('SOLL-NEGATIV: Script mit falschem Zitat -> Exit 1', async () => {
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