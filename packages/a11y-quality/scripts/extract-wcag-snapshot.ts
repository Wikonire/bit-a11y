#!/usr/bin/env npx tsx
/**
 * Extract WCAG Understanding docs from local w3c/wcag repo
 * Saves as JSON snapshot with provenance metadata
 * 
 * Source: local clone of https://github.com/w3c/wcag (set WCAG_REPO_PATH env var)
 * Date: 2026-12-11
 */

import { readFile, writeFile, readdir } from 'fs/promises';
import { join } from 'path';
import * as cheerio from 'cheerio';

const LOCAL_WCAG_PATH = '/home/nicolewidmer/IdeaProjects/wcag';
const OUTPUT_PATH = '/home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/references/wcag-snapshot-2026-12-11.json';
const TODAY = '2026-12-11';

interface WCAGSnapshotCriterion {
  number: string;
  handle: string;
  title: string;
  level: 'A' | 'AA' | 'AAA';
  text: string;
  subPoints: Array<{ handle: string; text: string }>;
  notes: string[];
  sourceFile: string;
  sourceVersion: '20' | '21' | '22';
}

interface WCAGSnapshot {
  metadata: {
    source: string;
    sourceUrl: string;
    extractedAt: string;
    wcagVersion: string;
    totalCriteria: number;
    versionsScanned: string[];
  };
  criteria: WCAGSnapshotCriterion[];
}

const CRITERION_LEVEL: Record<string, 'A' | 'AA' | 'AAA'> = {
  '1.1.1': 'A', '1.2.1': 'A', '1.2.2': 'A', '1.2.3': 'A', '1.3.1': 'A', '1.3.2': 'A', '1.3.3': 'A', '1.4.1': 'A', '1.4.2': 'A',
  '2.1.1': 'A', '2.1.2': 'A', '2.2.1': 'A', '2.2.2': 'A', '2.3.1': 'A', '2.4.1': 'A', '2.4.2': 'A', '2.4.3': 'A', '2.4.4': 'A', '2.5.1': 'A', '2.5.2': 'A', '2.5.3': 'A', '2.5.4': 'A',
  '3.1.1': 'A', '3.2.1': 'A', '3.2.2': 'A', '3.3.1': 'A', '3.3.2': 'A', '4.1.2': 'A', '4.1.3': 'A',
  '1.2.4': 'AA', '1.2.5': 'AA', '1.3.4': 'AA', '1.3.5': 'AA', '1.4.3': 'AA', '1.4.4': 'AA', '1.4.5': 'AA', '1.4.10': 'AA', '1.4.11': 'AA', '1.4.12': 'AA', '1.4.13': 'AA',
  '2.4.5': 'AA', '2.4.6': 'AA', '2.4.7': 'AA', '2.4.11': 'AA', '2.5.7': 'AA', '2.5.8': 'AA',
  '3.1.2': 'AA', '3.2.3': 'AA', '3.2.4': 'AA', '3.3.3': 'AA', '3.3.4': 'AA',
  '1.2.6': 'AAA', '1.2.7': 'AAA', '1.2.8': 'AAA', '1.2.9': 'AAA',
  '1.3.6': 'AAA', '1.4.6': 'AAA', '1.4.7': 'AAA', '1.4.8': 'AAA', '1.4.9': 'AAA',
  '2.1.3': 'AAA', '2.2.3': 'AAA', '2.2.4': 'AAA', '2.2.5': 'AAA', '2.2.6': 'AAA', '2.3.2': 'AAA', '2.3.3': 'AAA',
  '2.4.8': 'AAA', '2.4.9': 'AAA', '2.4.10': 'AAA', '2.4.12': 'AAA', '2.4.13': 'AAA',
  '2.5.5': 'AAA', '2.5.6': 'AAA', '3.1.3': 'AAA', '3.1.4': 'AAA', '3.1.5': 'AAA',
  '3.2.5': 'AAA', '3.3.5': 'AAA', '3.3.6': 'AAA', '3.3.7': 'AAA', '3.3.8': 'AAA', '3.3.9': 'AAA',
  '4.1.1': 'A',
};

function parseUnderstandingDoc(html: string, handle: string, number: string): WCAGSnapshotCriterion | null {
  const $doc = cheerio.load(html);

  const titleElement = $doc('h1').first();
  if (!titleElement.length) {
    return null;
  }
  let titleText = titleElement.text().trim();
  
  // Remove "Understanding " prefix
  titleText = titleText.replace(/^Understanding\s+/i, '');
  
  // Remove trailing "Understanding SC X.Y.Z" or similar artifacts
  titleText = titleText.replace(/\s+Understanding\s+SC\s+[\d.]+.*$/i, '');
  titleText = titleText.replace(/Understanding\s+SC\s+[\d.]+/i, '');
  titleText = titleText.replace(/\s*\(Level\s+(AAA|AA|A)\).*$/i, '');
  
  // Clean up whitespace/newlines
  const title = titleText.replace(/\s+/g, ' ').trim();

  const level = (CRITERION_LEVEL[number] || 'A') as 'A' | 'AA' | 'AAA';

  let mainText = '';
  const intentSection = $doc('#intent').first();
  if (intentSection.length) {
    intentSection.find('p').each((_, el) => {
      const $el = $doc(el);
      if (!$el.hasClass('note') && !mainText) {
        mainText = $el.text().trim();
      }
    });
  }

  // Clean up mainText whitespace
  mainText = mainText.replace(/\s+/g, ' ').trim();

  const subPoints: Array<{ handle: string; text: string }> = [];
  const briefSection = $doc('#brief').first();
  if (briefSection.length) {
    briefSection.find('dl > dt').each((_idx, dt) => {
      const $dt = $doc(dt);
      const $dd = $dt.next('dd');
      const handleText = $dt.text().trim().replace(/\s+/g, ' ');
      const textText = $dd.text().trim().replace(/\s+/g, ' ');
      subPoints.push({
        handle: handleText,
        text: textText,
      });
    });
  }

  const notes: string[] = [];
  if (intentSection.length) {
    intentSection.find('p.note').each((_, el) => {
      notes.push($doc(el).text().trim().replace(/\s+/g, ' '));
    });
  }

  return {
    number,
    handle,
    title,
    level,
    text: mainText,
    subPoints,
    notes,
    sourceFile: '',
    sourceVersion: '20',
  };
}

async function extractFromFolder(folderPath: string, version: '20' | '21' | '22'): Promise<WCAGSnapshotCriterion[]> {
  const results: WCAGSnapshotCriterion[] = [];
  
  try {
    const files = await readdir(folderPath);
    const htmlFiles = files.filter(file => file.endsWith('.html'));
    
    for (const file of htmlFiles) {
      const handle = file.replace('.html', '');
      const filePath = join(folderPath, file);
      
      try {
        const html = await readFile(filePath, 'utf-8');
        // Use reverse map from handle to number
        const reverseMap: Record<string, string> = {};
        for (const [num, hdl] of Object.entries({
          '1.1.1': 'non-text-content',
          '1.2.1': 'audio-only-and-video-only-prerecorded',
          '1.2.2': 'captions-prerecorded',
          '1.2.3': 'audio-description-or-media-alternative-prerecorded',
          '1.2.4': 'captions-live',
          '1.2.5': 'audio-description-prerecorded',
          '1.2.6': 'sign-language-prerecorded',
          '1.2.7': 'extended-audio-description-prerecorded',
          '1.2.8': 'media-alternative-prerecorded',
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
          '2.2.3': 'no-timing',
          '2.2.4': 'interruptions',
          '2.2.5': 're-authenticating',
          '2.2.6': 'timeouts',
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
          '3.1.3': 'unusual-words',
          '3.1.4': 'abbreviations',
          '3.1.5': 'reading-level',
          '3.1.6': 'pronunciation',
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
          '3.3.7': 'accessible-authentication-minimum',
          '3.3.8': 'accessible-authentication-enhanced',
          '4.1.1': 'parsing',
          '4.1.2': 'name-role-value',
          '4.1.3': 'status-messages',
        })) {
          reverseMap[hdl] = num;
        }

        const criterionNumber:string = reverseMap[handle] || '';
        
        if (!criterionNumber) {
          console.log(`  Skipping unknown handle: ${handle}`);
          continue;
        }
        
        const parsed = parseUnderstandingDoc(html, handle, criterionNumber);
        if (parsed) {
          // Use repo-relative path (not absolute local path)
          parsed.sourceFile = `understanding/${version}/${file}`;
          parsed.sourceVersion = version;
          results.push(parsed);
          console.log(`  ✓ ${criterionNumber} ${parsed.title} [${parsed.level}]`);
        } else {
          console.log(`  ✗ Failed to parse: ${handle}`);
        }
      } catch (err) {
        console.log(`  ✗ Error reading ${file}: ${err}`);
      }
    }
  } catch (err) {
    console.log(`Error reading folder ${folderPath}: ${err}`);
  }
  
  return results;
}

async function main() {
  console.log('=== WCAG Understanding Docs Snapshot Extraction ===');
  console.log(`Source: ${LOCAL_WCAG_PATH}`);
  console.log(`Date: ${TODAY}`);
  console.log('');

  const allCriteria: WCAGSnapshotCriterion[] = [];
  const versionsScanned: string[] = [];

  // Scan understanding/20 (has ALL criteria)
  console.log('Scanning understanding/20...');
  const v20 = await extractFromFolder(join(LOCAL_WCAG_PATH, 'understanding', '20'), '20');
  allCriteria.push(...v20);
  versionsScanned.push('20');

  // Scan understanding/21 (new in 2.1)
  console.log('Scanning understanding/21...');
  const v21 = await extractFromFolder(join(LOCAL_WCAG_PATH, 'understanding', '21'), '21');
  allCriteria.push(...v21);
  versionsScanned.push('21');

  // Scan understanding/22 (new in 2.2)
  console.log('Scanning understanding/22...');
  const v22 = await extractFromFolder(join(LOCAL_WCAG_PATH, 'understanding', '22'), '22');
  allCriteria.push(...v22);
  versionsScanned.push('22');

  // Deduplicate by criterion number (prefer 22 > 21 > 20)
  const uniqueCriteria = new Map<string, WCAGSnapshotCriterion>();
  for (const criterion of allCriteria) {
    const existing = uniqueCriteria.get(criterion.number);
    if (!existing || 
        (criterion.sourceVersion === '22' && existing.sourceVersion !== '22') ||
        (criterion.sourceVersion === '21' && existing.sourceVersion === '20')) {
      uniqueCriteria.set(criterion.number, criterion);
    }
  }

  const finalCriteria = Array.from(uniqueCriteria.values()).sort((first, second) => {
    const aNum = first.number.split('.').map(Number);
    const bNum = second.number.split('.').map(Number);
    for (let numIndex = 0; numIndex < Math.max(aNum.length, bNum.length); numIndex++) {
      const av = aNum[numIndex] || 0;
      const bv = bNum[numIndex] || 0;
      if (av !== bv) return av - bv;
    }
    return 0;
  });

  const snapshot: WCAGSnapshot = {
    metadata: {
      source: 'W3C WCAG Repository (local clone)',
      sourceUrl: 'https://github.com/w3c/wcag',
      extractedAt: new Date().toISOString(),
      wcagVersion: '2.2',
      totalCriteria: finalCriteria.length,
      versionsScanned,
    },
    criteria: finalCriteria,
  };

  await writeFile(OUTPUT_PATH, JSON.stringify(snapshot, null, 2));
  
  console.log('');
  console.log('=== Summary ===');
  console.log(`Total criteria extracted: ${finalCriteria.length}`);
  console.log(`Saved to: ${OUTPUT_PATH}`);
  
  // Count by level
  const levelCountsA = finalCriteria.filter(criterion => criterion.level === 'A').length;
  const levelCountsAA = finalCriteria.filter(criterion => criterion.level === 'AA').length;
  const levelCountsAAA = finalCriteria.filter(criterion => criterion.level === 'AAA').length;
  console.log(`Level A: ${levelCountsA}, AA: ${levelCountsAA}, AAA: ${levelCountsAAA}`);
}

main().catch(console.error);