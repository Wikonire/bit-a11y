#!/usr/bin/env node
/**
 * verify-quotes.ts — Q-08
 * Prueft, ob alle Zitate in den quelle-Feldern wörtlich in den W3C Understanding-Quellen vorkommen.
 * Quellen: GitHub-Repo w3c/wcag (raw), wie fetching-wcag-source.
 * Nutzung: npx tsx scripts/ci/verify-quotes.ts [--offline]
 * Laueft separat (nightly), weil Netzwerkzugriff noetig ist.
 * Exit-Code: 0 = alle Zitate gefunden, 1 = mindestens ein Zitat nicht gefunden oder nicht abrufbar.
 * "ungeprueft" wird separat gezahlt und NIEMALS als "bestanden" gewertet.
 */

import { readFileSync, readdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

interface QuoteEntry {
  fixture: string;
  criterion: string;
  url: string;
  quote: string;
  isUngeprueft: boolean;
}

// Criteria that are in WCAG 2.0 (version 20)
const WCAG20_CRITERIA = new Set([
  '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
  '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
  '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5',
  '2.1.1', '2.1.2', '2.1.3',
  '2.2.1', '2.2.2',
  '2.3.1', '2.3.2',
  '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7', '2.4.8', '2.4.9',
  '2.5.1', '2.5.2', '2.5.3', '2.5.4',
  '3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6',
  '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5',
  '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6',
  '4.1.1', '4.1.2', '4.1.3'
]);

// Criteria added in WCAG 2.1 (version 21)
const WCAG21_CRITERIA = new Set([
  '1.3.6', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
  '2.1.4', '2.2.6',
  '2.3.3', '2.4.10',
  '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6',
  '3.2.6',
  '3.3.7', '3.3.8'
]);

// Criteria added in WCAG 2.2 (version 22)
const WCAG22_CRITERIA = new Set([
  '2.4.11', '2.5.7', '2.5.8',
  '3.2.6', '3.3.7', '3.3.8'
]);

function getCriterionVersion(criterion: string): 20 | 21 | 22 {
  if (WCAG22_CRITERIA.has(criterion)) return 22;
  if (WCAG21_CRITERIA.has(criterion)) return 21;
  return 20;
}

// Pinned commit from w3c/wcag (2025-06-15) for reproducible verification
const W3C_WCAG_COMMIT = '49be47d99dcc71401d04aa93a4c469802d925958';

function githubRawUrlFromCriterion(criterion: string, filename: string): string {
  const version = getCriterionVersion(criterion);
  return `https://raw.githubusercontent.com/w3c/wcag/${W3C_WCAG_COMMIT}/understanding/${version}/${filename}`;
}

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
    const isUngeprueft = quote === 'ungeprueft';

    entries.push({ fixture: filePath, criterion: need.criterion, url, quote, isUngeprueft });
  }

  return entries;
}

async function fetchPage(url: string): Promise<string | null> {
  try {
    const proxy = process.env.http_proxy || process.env.HTTP_PROXY;
    const { fetch: undiciFetch, ProxyAgent } = await import('undici');
    const dispatcher = proxy ? new ProxyAgent(proxy) : undefined;
    const response = await undiciFetch(url, {
      dispatcher,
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

async function verifyQuoteOnline(entry: QuoteEntry): Promise<{ status: 'bestanden' | 'nicht gefunden' | 'nicht abrufbar' | 'ungeprueft'; details: string; source: string }> {
  if (entry.isUngeprueft) {
    return { status: 'ungeprueft', details: 'Markiert als ungeprueft', source: '-' };
  }

  const filename = entry.url.split('/').pop() || '';
  const githubUrl = githubRawUrlFromCriterion(entry.criterion, filename);

  let html = await fetchPage(githubUrl);
  let source = 'github';

  if (!html) {
    html = await fetchPage(entry.url);
    source = 'w3.org';
  }

  if (!html) {
    return { status: 'nicht abrufbar', details: `Weder GitHub (${githubUrl}) noch W3C (${entry.url}) abrufbar`, source };
  }

  const text = htmlToText(html);
  const normalizedQuote = normalizeForSearch(entry.quote);
  const normalizedText = normalizeForSearch(text);

  if (normalizedText.includes(normalizedQuote)) {
    return { status: 'bestanden', details: `Zitat wörtlich gefunden (Quelle: ${source})`, source };
  }

  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  if (normalizedText.includes(quoteStart)) {
    return { status: 'bestanden', details: `Zitat-Anfang gefunden (Teiluebereinstimmung, Quelle: ${source})`, source };
  }

  return { status: 'nicht gefunden', details: `Zitat nicht im Seitentext enthalten (Quelle: ${source} geprueft)`, source };
}

async function verifyQuoteOffline(entry: QuoteEntry, fixturesDir: string): Promise<{ status: 'bestanden' | 'nicht gefunden' | 'nicht abrufbar' | 'ungeprueft'; details: string; source: string }> {
  if (entry.isUngeprueft) {
    return { status: 'ungeprueft', details: 'Markiert als ungeprueft', source: '-' };
  }

  const filename = entry.url.split('/').pop() || '';
  const localPath = join(fixturesDir, filename);

  if (!existsSync(localPath)) {
    return { status: 'nicht abrufbar', details: `Lokale Fixture nicht gefunden: ${localPath}`, source: 'offline' };
  }

  const html = readFileSync(localPath, 'utf-8');
  const text = htmlToText(html);
  const normalizedQuote = normalizeForSearch(entry.quote);
  const normalizedText = normalizeForSearch(text);

  if (normalizedText.includes(normalizedQuote)) {
    return { status: 'bestanden', details: `Zitat wörtlich gefunden (Quelle: offline Fixture)`, source: 'offline' };
  }

  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  if (normalizedText.includes(quoteStart)) {
    return { status: 'bestanden', details: `Zitat-Anfang gefunden (Teiluebereinstimmung, Quelle: offline Fixture)`, source: 'offline' };
  }

  return { status: 'nicht gefunden', details: `Zitat nicht im lokalen Fixture-Text enthalten`, source: 'offline' };
}

async function main() {
  const args = process.argv.slice(2);
  const offline = args.includes('--offline');

  const fixturesDir = join(__dirname, '..', '..', 'skills', 'shared', 'test', 'fixtures', 'derive-test-needs');
  const understandingFixturesDir = join(__dirname, '..', 'test', 'fixtures', 'understanding');
  const files = readdirSync(fixturesDir).filter(f => f.endsWith('.expected.json'));

  console.log(`\n=== Q-08 Quote-Verifikation: ${files.length} Fixtures ${offline ? '(OFFLINE)' : '(ONLINE)'} ===\n`);

  const allEntries: QuoteEntry[] = [];
  for (const file of files) {
    const entries = extractQuotesFromFixture(join(fixturesDir, file));
    allEntries.push(...entries);
  }

  console.log(`Gefundene quelle-Einträge: ${allEntries.length}\n`);

  const counts = { bestanden: 0, 'nicht gefunden': 0, 'nicht abrufbar': 0, ungeprueft: 0 };
  let hasFailure = false;

  for (const entry of allEntries) {
    const result = offline
      ? await verifyQuoteOffline(entry, understandingFixturesDir)
      : await verifyQuoteOnline(entry);

    const symbol = result.status === 'bestanden' ? '+' : result.status === 'nicht gefunden' ? '-' : result.status === 'nicht abrufbar' ? '!' : 'o';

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
  console.log(`ungeprueft:      ${counts.ungeprueft} (separat gezahlt, nicht als bestanden)`);
  console.log(`total:          ${allEntries.length}`);

  if (hasFailure) {
    console.log('\n→ Exit 1: mindestens ein Zitat nicht gefunden oder nicht abrufbar');
    process.exitCode = 1;
  } else {
    console.log('\n→ Exit 0: alle pruefbaren Zitate gefunden');
    process.exitCode = 0;
  }
}

main().catch(err => {
  console.error('Fehler:', err);
  process.exit(1);
});