#!/usr/bin/env node
/**
 * Update quelle fields in expected.json fixtures with Goal text from Understanding document fixtures
 * Extracts the "In brief / Goal" text from each HTML fixture in scripts/test/fixtures/understanding/
 */

import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(__dirname, 'packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs');
const UNDERSTANDING_FIXTURES_DIR = join(__dirname, 'packages/a11y-quality/scripts/test/fixtures/understanding');

// Criterion to fixture file mapping (based on verify-quotes.ts criterionNumberToHandle)
const CRITERION_TO_HANDLE = {
  '1.1.1': 'non-text-content',
  '1.2.1': 'audio-only-and-video-only-prerecorded',
  '1.2.2': 'captions-prerecorded',
  '1.2.3': 'audio-description-or-media-alternative-prerecorded',
  '1.2.4': 'captions-live',
  '1.2.5': 'audio-description-prerecorded',
  '1.3.1': 'info-and-relationships',
  '1.3.2': 'meaningful-sequence',
  '1.3.3': 'sensory-characteristics',
  '1.3.4': 'orientation',
  '1.3.5': 'identify-input-purpose',
  '1.3.6': 'identify-purpose',
  '1.4.1': 'use-of-color',
  '1.4.2': 'audio-control',
  '1.4.3': 'contrast-minimum',
  '1.4.4': 'resize-text',
  '1.4.5': 'images-of-text',
  '1.4.10': 'reflow',
  '1.4.11': 'non-text-contrast',
  '1.4.12': 'text-spacing',
  '1.4.13': 'content-on-hover-or-focus',
  '2.1.1': 'keyboard',
  '2.1.2': 'no-keyboard-trap',
  '2.1.4': 'character-key-shortcuts',
  '2.2.1': 'timing-adjustable',
  '2.2.2': 'pause-stop-hide',
  '2.3.1': 'three-flashes-or-below-threshold',
  '2.3.2': 'three-flashes',
  '2.3.3': 'animation-from-interactions',
  '2.4.1': 'bypass-blocks',
  '2.4.2': 'page-titled',
  '2.4.3': 'focus-order',
  '2.4.4': 'link-purpose-in-context',
  '2.4.5': 'multiple-ways',
  '2.4.6': 'headings-and-labels',
  '2.4.7': 'focus-visible',
  '2.4.11': 'focus-not-obscured-minimum',
  '2.4.12': 'focus-not-obscured-enhanced',
  '2.4.13': 'focus-appearance',
  '2.5.1': 'pointer-gestures',
  '2.5.2': 'pointer-cancellation',
  '2.5.3': 'label-in-name',
  '2.5.4': 'motion-actuation',
  '2.5.5': 'target-size',
  '2.5.6': 'concurrent-input-mechanisms',
  '2.5.7': 'dragging-movements',
  '2.5.8': 'target-size-minimum',
  '3.1.1': 'language-of-page',
  '3.1.2': 'language-of-parts',
  '3.2.1': 'on-focus',
  '3.2.2': 'on-input',
  '3.2.3': 'consistent-navigation',
  '3.2.4': 'consistent-identification',
  '3.2.5': 'change-on-request',
  '3.2.6': 'consistent-help',
  '3.3.1': 'error-identification',
  '3.3.2': 'labels-or-instructions',
  '3.3.3': 'error-suggestion',
  '3.3.4': 'error-prevention-legal-financial-data',
  '3.3.5': 'help',
  '3.3.6': 'error-prevention-all',
  '3.3.7': 'accessible-authentication',
  '3.3.8': 'accessible-authentication-enhanced',
  '4.1.1': 'parsing',
  '4.1.2': 'name-role-value',
  '4.1.3': 'status-messages'
};

function getCriterionSourceVersion(criterion) {
  const WCAG_22_REMOVED = new Set(['4.1.1']);
  const WCAG_22_NEW = new Set(['2.4.11', '2.5.7', '2.5.8', '3.2.6', '3.3.7', '3.3.8', '2.4.12', '2.4.13']);
  const WCAG_22_NEW_AAA = new Set(['2.4.12', '2.4.13', '3.3.9']);
  const WCAG_21_NEW = new Set(['1.3.4', '1.3.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13', '2.1.4', '2.2.6', '2.3.3', '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '3.2.5', '4.1.3']);
  
  if (WCAG_22_REMOVED.has(criterion)) return 'removed';
  if (WCAG_22_NEW.has(criterion) || WCAG_22_NEW_AAA.has(criterion)) return '22';
  if (WCAG_21_NEW.has(criterion)) return '21';
  return '20';
}

function githubRawUnderstandingUrl(criterion) {
  const version = getCriterionSourceVersion(criterion);
  const handle = CRITERION_TO_HANDLE[criterion];
  if (version === 'removed') {
    return `https://www.w3.org/WAI/WCAG22/Understanding/${handle}.html`;
  }
  // W3C URLs don't have version prefix, they're all under WCAG22
  return `https://www.w3.org/WAI/WCAG22/Understanding/${handle}.html`;
}

function extractGoalFromHtml(html) {
  // Find the "In brief" section and extract the Goal
  const briefMatch = html.match(/<section id="brief"[^>]*>[\s\S]*?<dt>Goal<\/dt><dd>([^<]+)<\/dd>/);
  if (briefMatch) {
    return briefMatch[1].trim();
  }
  // Alternative pattern with newlines
  const briefMatch2 = html.match(/<section id="brief"[^>]*>[\s\S]*?<dt>Goal<\/dt>\s*<dd>([^<]+)<\/dd>/);
  if (briefMatch2) {
    return briefMatch2[1].trim();
  }
  return null;
}

function getGoalFromFixture(criterion) {
  const handle = CRITERION_TO_HANDLE[criterion];
  if (!handle) return null;
  
  const fixturePath = join(UNDERSTANDING_FIXTURES_DIR, `${handle}.html`);
  try {
    const html = readFileSync(fixturePath, 'utf-8');
    return extractGoalFromHtml(html);
  } catch {
    return null;
  }
}

// URL mapping for each criterion
const CRITERION_URLS = {};
for (const [criterion, handle] of Object.entries(CRITERION_TO_HANDLE)) {
  CRITERION_URLS[criterion] = githubRawUnderstandingUrl(criterion);
}

// Override for 4.1.1 (removed in 2.2, uses 2.1 version)
CRITERION_URLS['4.1.1'] = 'https://raw.githubusercontent.com/w3c/wcag/main/understanding/21/parsing.html';

function updateFixture(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const data = JSON.parse(content);
  let changed = false;

  for (const testNeed of data.testNeeds) {
    const criterion = testNeed.criterion;
    const goal = getGoalFromFixture(criterion);
    const url = CRITERION_URLS[criterion];

    if (goal && url) {
      const newQuelle = `${url} — ${goal}`;
      if (testNeed.quelle !== newQuelle) {
        console.log(`  ${filePath}: ${criterion} - updating quelle`);
        console.log(`    Old: ${testNeed.quelle.substring(0, 100)}...`);
        console.log(`    New: ${newQuelle.substring(0, 100)}...`);
        testNeed.quelle = newQuelle;
        changed = true;
      }
    } else if (!testNeed.quelle.includes('ungeprüft') && !testNeed.quelle.includes('http')) {
      console.log(`  ${filePath}: ${criterion} - NO GOAL FOUND IN FIXTURE, keeping as-is`);
    }
  }

  if (changed) {
    writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  return changed;
}

const files = readdirSync(FIXTURES_DIR).filter(f => f.endsWith('.expected.json'));
console.log(`Processing ${files.length} fixture files...\n`);

for (const file of files) {
  updateFixture(join(FIXTURES_DIR, file));
}

console.log('\nDone. Run verify-quotes --offline to check.');