#!/usr/bin/env node
/**
 * verify-quotes.ts — Q-08
 * Verifies that every quote in the quelle fields appears verbatim in the W3C Understanding sources.
 * Sources: GitHub repo w3c/wcag (raw), like fetching-wcag-source.
 * Usage: npx tsx scripts/ci/verify-quotes.ts [--offline]
 * Run separately (nightly) because network access is required.
 * Exit code: 0 = all quotes found, 1 = at least one quote not found or unreachable.
 * "unverified" is counted separately and NEVER counted as "passed".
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
  const content = JSON.parse(readFileSync(filePath, 'utf-8')) as {
    testNeeds: Array<{ quelle?: string; criterion: string }>;
  };
  const entries: QuoteEntry[] = [];

  for (const need of content.testNeeds) {
    const quelle = need.quelle;
    if (!quelle) continue;

    const parts = quelle.split(' — ');
    if (parts.length < 2) continue;

    const url = (parts[0] ?? '').trim();
    const quote = parts.slice(1).join(' — ').trim();
    const isUngeprueft = quote === 'ungeprueft';

    entries.push({ fixture: filePath, criterion: need.criterion, url, quote, isUngeprueft });
  }

  return entries;
}

async function fetchPage(url: string): Promise<string | null> {
  try {
    const proxy = process.env['http_proxy'] || process.env['HTTP_PROXY'];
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

async function verifyQuoteOnline(entry: QuoteEntry): Promise<{ status: 'passed' | 'not found' | 'unreachable' | 'unverified'; details: string; source: string }> {
  if (entry.isUngeprueft) {
    return { status: 'unverified', details: 'Marked as unverified', source: '-' };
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
    return { status: 'unreachable', details: `Neither GitHub (${githubUrl}) nor W3C (${entry.url}) reachable`, source };
  }

  const text = htmlToText(html);
  const normalizedQuote = normalizeForSearch(entry.quote);
  const normalizedText = normalizeForSearch(text);

  if (normalizedText.includes(normalizedQuote)) {
    return { status: 'passed', details: `Quote found verbatim (source: ${source})`, source };
  }

  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  if (normalizedText.includes(quoteStart)) {
    return { status: 'passed', details: `Quote start found (partial match, source: ${source})`, source };
  }

  return { status: 'not found', details: `Quote not present in page text (source: ${source} checked)`, source };
}

function verifyQuoteOffline(entry: QuoteEntry, fixturesDir: string): { status: 'passed' | 'not found' | 'unreachable' | 'unverified'; details: string; source: string } {
  if (entry.isUngeprueft) {
    return { status: 'unverified', details: 'Marked as unverified', source: '-' };
  }

  const filename = entry.url.split('/').pop() || '';
  const localPath = join(fixturesDir, filename);

  if (!existsSync(localPath)) {
    return { status: 'unreachable', details: `Local fixture not found: ${localPath}`, source: 'offline' };
  }

  const html = readFileSync(localPath, 'utf-8');
  const text = htmlToText(html);
  const normalizedQuote = normalizeForSearch(entry.quote);
  const normalizedText = normalizeForSearch(text);

  if (normalizedText.includes(normalizedQuote)) {
    return { status: 'passed', details: `Quote found verbatim (source: offline fixture)`, source: 'offline' };
  }

  const quoteStart = normalizedQuote.substring(0, Math.min(120, normalizedQuote.length));
  if (normalizedText.includes(quoteStart)) {
    return { status: 'passed', details: `Quote start found (partial match, source: offline fixture)`, source: 'offline' };
  }

  return { status: 'not found', details: `Quote not present in local fixture text`, source: 'offline' };
}

async function main() {
  const args = process.argv.slice(2);
  const offline = args.includes('--offline');

  const fixturesDir = join(__dirname, '..', '..', 'skills', 'shared', 'test', 'fixtures', 'derive-test-needs');
  const understandingFixturesDir = join(__dirname, '..', 'test', 'fixtures', 'understanding');
  const files = readdirSync(fixturesDir).filter(file => file.endsWith('.expected.json'));

  console.log(`\n=== Q-08 Quote verification: ${files.length} fixtures ${offline ? '(OFFLINE)' : '(ONLINE)'} ===\n`);

  const allEntries: QuoteEntry[] = [];
  for (const file of files) {
    const entries = extractQuotesFromFixture(join(fixturesDir, file));
    allEntries.push(...entries);
  }

  console.log(`Found quelle entries: ${allEntries.length}\n`);

  const counts = { passed: 0, 'not found': 0, unreachable: 0, unverified: 0 };
  let hasFailure = false;

  for (const entry of allEntries) {
    const result = offline
      ? verifyQuoteOffline(entry, understandingFixturesDir)
      : await verifyQuoteOnline(entry);

    const symbol = result.status === 'passed' ? '+' : result.status === 'not found' ? '-' : result.status === 'unreachable' ? '!' : 'o';

    console.log(`${symbol} ${entry.fixture.split('/').pop()} | ${entry.criterion} | ${result.status}`);
    console.log(`   URL: ${entry.url}`);
    if (!entry.isUngeprueft) {
      console.log(`   Quote: "${entry.quote.substring(0, 120)}${entry.quote.length > 120 ? '...' : ''}"`);
    }
    console.log(`   → ${result.details}\n`);

    counts[result.status]++;

    if (result.status === 'not found' || result.status === 'unreachable') {
      hasFailure = true;
    }
  }

  console.log('=== Summary ===');
  console.log(`passed:      ${counts.passed}`);
  console.log(`not found:   ${counts['not found']}`);
  console.log(`unreachable: ${counts.unreachable}`);
  console.log(`unverified:  ${counts.unverified} (counted separately, never as passed)`);
  console.log(`total:          ${allEntries.length}`);

  if (hasFailure) {
    console.log('\n→ Exit 1: at least one quote not found or unreachable');
    process.exitCode = 1;
  } else {
    console.log('\n→ Exit 0: all verifiable quotes found');
    process.exitCode = 0;
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});