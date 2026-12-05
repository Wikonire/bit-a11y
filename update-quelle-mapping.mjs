#!/usr/bin/env node
/**
 * Update QUELLE_BY_CRITERION in deriveTestNeeds.ts with exact Goal texts from Understanding fixtures
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DERIVE_TEST_NEEDS_PATH = join(__dirname, 'packages/a11y-quality/skills/shared/src/wcag/derive-test-needs.ts');
const UNDERSTANDING_FIXTURES_DIR = join(__dirname, 'packages/a11y-quality/scripts/test/fixtures/understanding');

// Criterion to fixture file mapping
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

function w3cUnderstandingUrl(criterion) {
  const version = getCriterionSourceVersion(criterion);
  const handle = CRITERION_TO_HANDLE[criterion];
  if (version === 'removed') {
    return `https://www.w3.org/WAI/WCAG22/Understanding/${handle}.html`;
  }
  return `https://www.w3.org/WAI/WCAG22/Understanding/${handle}.html`;
}

function extractGoalFromHtml(html) {
  const briefMatch = html.match(/<section id="brief"[^>]*>[\s\S]*?<dt>Goal<\/dt><dd>([^<]+)<\/dd>/);
  if (briefMatch) {
    return briefMatch[1].trim();
  }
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

// Build the new QUELLE_BY_CRITERION object
const criteria = Object.keys(CRITERION_TO_HANDLE);
const newQuelleEntries = [];

for (const criterion of criteria) {
  const goal = getGoalFromFixture(criterion);
  const url = w3cUnderstandingUrl(criterion);
  
  if (goal) {
    // Escape single quotes in goal text
    const escapedGoal = goal.replace(/'/g, "\\'");
    newQuelleEntries.push(`  '${criterion}': '${url} — ${escapedGoal}',`);
  } else {
    newQuelleEntries.push(`  '${criterion}': '${url} — ungeprüft',`);
  }
}

const newQuelleMapping = `const QUELLE_BY_CRITERION: Record<string, string> = {\n${newQuelleEntries.join('\n')}\n};`;

console.log('Generated QUELLE_BY_CRITERION:');
console.log(newQuelleMapping);

// Now update the deriveTestNeeds.ts file
const content = readFileSync(DERIVE_TEST_NEEDS_PATH, 'utf-8');

// Find and replace the QUELLE_BY_CRITERION block
const startMarker = 'const QUELLE_BY_CRITERION: Record<string, string> = {';
const endMarker = '};';

const startIdx = content.indexOf(startMarker);
if (startIdx === -1) {
  console.error('Could not find start marker');
  process.exit(1);
}

const endIdx = content.indexOf(endMarker, startIdx);
if (endIdx === -1) {
  console.error('Could not find end marker');
  process.exit(1);
}

const newContent = content.substring(0, startIdx) + newQuelleMapping + content.substring(endIdx + endMarker.length);

writeFileSync(DERIVE_TEST_NEEDS_PATH, newContent, 'utf-8');
console.log('\nUpdated deriveTestNeeds.ts');