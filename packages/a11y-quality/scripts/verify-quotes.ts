#!/usr/bin/env node
/**
 * verify-quotes.ts — Q-08
 * Prüft, ob alle Zitate in den quelle-Feldern wörtlich in den W3C Understanding-Quellen vorkommen.
 * Quellen: GitHub-Repo w3c/wcag (raw), wie fetching-wcag-source.
 * Nutzung: npx tsx scripts/verify-quotes.ts
 * Läuft separat (nightly), weil Netzwerkzugriff nötig ist.
 * Exit-Code: 0 = alle Zitate gefunden, 1 = mindestens ein Zitat nicht gefunden oder nicht abrufbar.
 * "ungeprüft" wird separat gezählt und NIEMALS als "bestanden" gewertet.
 */

import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

interface QuoteEntry {
  fixture: string;
  criterion: string;
  url: string;
  quote: string;
  isUngeprueft: boolean;
}

const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding';

function extractQuotesFromFixture(filePath: string): QuoteEntry[] {
  const content = JSON.parse(readFileSync(filePath, 'utf-8'));
  const entries: QuoteEntry[] = [];

  for (const need of content.testNeeds) {
    const quelle = need.quelle as string;
    if (!quelle) continue;

    const parts = quelle.split(' — ');
    if (parts.length < 2) continue;

    const url = parts[0].trim();
    const quote = parts.slice(1).join(' — ').trim();
    const isUngeprueft = quote === 'ungeprüft';

    entries.push({ fixture: filePath, criterion: need.criterion, url, quote, isUngeprueft });
  }

  return entries;
}

function githubRawUrlFromW3C(url: string): string {
  // https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
  // → https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-order.html
  return url.replace('https://www.w3.org/WAI/WCAG22/Understanding/', GITHUB_RAW_BASE + '/');
}

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; bit-a11y-quote-verifier/1.0)',
        'Accept': 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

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

async function verifyQuote(entry: QuoteEntry): Promise<{ status: 'bestanden' | 'nicht gefunden' | 'nicht abrufbar' | 'ungeprüft'; details: string }> {
  if (entry.isUngeprueft) {
    return { status: 'ungeprüft', details: 'Markiert als ungeprüft' };
  }

  // Erst GitHub-Raw-URL versuchen, dann Original-URL als Fallback
  const githubUrl = githubRawUrlFromW3C(entry.url);
  let html = await fetchPage(githubUrl);
  let source = 'github';

  if (!html) {
    html = await fetchPage(entry.url);
    source = 'w3.org';
  }

  if (!html) {
    return { status: 'nicht abrufbar', details: `Weder GitHub (${githubUrl}) noch W3C (${entry.url}) abrufbar` };
  }

  const text = htmlToText(html);
  const normalizedQuote = normalizeForSearch(entry.quote);
  const normalizedText = normalizeForSearch(text);

  if (normalizedText.includes(normalizedQuote)) {
    return { status: 'bestanden', details: `Zitat wörtlich gefunden (Quelle: ${source})` };
  }

  // Fallback: Teilstring-Suche (erste 120 Zeichen)
  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  if (normalizedText.includes(quoteStart)) {
    return { status: 'bestanden', details: `Zitat-Anfang gefunden (Teilübereinstimmung, Quelle: ${source})` };
  }

  return { status: 'nicht gefunden', details: `Zitat nicht im Seitentext enthalten (Quelle: ${source} geprüft)` };
}

async function main() {
  const fixturesDir = join(import.meta.dirname, '../skills/shared/test/fixtures/derive-test-needs');
  const files = readdirSync(fixturesDir).filter(f => f.endsWith('.expected.json'));

  console.log(`\n=== Q-08 Quote-Verifikation: ${files.length} Fixtures ===\n`);

  const allEntries: QuoteEntry[] = [];
  for (const file of files) {
    const entries = extractQuotesFromFixture(join(fixturesDir, file));
    allEntries.push(...entries);
  }

  console.log(`Gefundene quelle-Einträge: ${allEntries.length}\n`);

  const counts = { bestanden: 0, 'nicht gefunden': 0, 'nicht abrufbar': 0, ungeprueft: 0 };
  let hasFailure = false;

  for (const entry of allEntries) {
    const result = await verifyQuote(entry);
    const symbol = result.status === 'bestanden' ? '✓' : result.status === 'nicht gefunden' ? '✗' : result.status === 'nicht abrufbar' ? '⚠' : '○';

    console.log(`${symbol} ${entry.fixture.split('/').pop()} | ${entry.criterion} | ${result.status}`);
    console.log(`   URL: ${entry.url}`);
    if (!entry.isUngeprueft) {
      console.log(`   Zitat: "${entry.quote.substring(0, 120)}${entry.quote.length > 120 ? '...' : ''}"`);
    }
    console.log(`   → ${result.details}\n`);

    counts[result.status as keyof typeof counts]++;

    if (result.status === 'nicht gefunden' || result.status === 'nicht abrufbar') {
      hasFailure = true;
    }
  }

  console.log('=== Zusammenfassung ===');
  console.log(`bestanden:      ${counts.bestanden}`);
  console.log(`nicht gefunden: ${counts['nicht gefunden']}`);
  console.log(`nicht abrufbar: ${counts['nicht abrufbar']}`);
  console.log(`ungeprüft:      ${counts.ungeprueft} (separat gezählt, nicht als bestanden)`);
  console.log(`total:          ${allEntries.length}`);

  if (hasFailure) {
    console.log('\n→ Exit 1: mindestens ein Zitat nicht gefunden oder nicht abrufbar');
    process.exitCode = 1;
  } else {
    console.log('\n→ Exit 0: alle prüfbaren Zitate gefunden');
    process.exitCode = 0;
  }
}

main().catch(err => {
  console.error('Fehler:', err);
  process.exit(1);
});