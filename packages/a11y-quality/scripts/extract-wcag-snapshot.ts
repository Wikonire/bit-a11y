#!/usr/bin/env npx tsx
/**
 * Extract WCAG Understanding docs from local w3c/wcag repo
 * Saves as JSON snapshot with provenance metadata
 * 
 * Source: local clone of https://github.com/w3c/wcag (set WCAG_REPO_PATH env var)
 * Date: 2026-12-11
 */

import { readFile, writeFile, readdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';
import { handleToCriterionNumber, type WCAGSnapshotCriterion } from '../skills/fetching-wcag-source/src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// Configurable via env vars (required)
const LOCAL_WCAG_PATH = process.env['WCAG_REPO_PATH'] || (() => { throw new Error('Set WCAG_REPO_PATH env var to local w3c/wcag repo path'); })();
const OUTPUT_PATH = process.env['WCAG_SNAPSHOT_OUTPUT'] || join(__dirname, '..', 'references', 'wcag-snapshot-2026-12-11.json');
const TODAY = '2026-12-11';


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
  const dom = new JSDOM(html);
  const document = dom.window.document;

  const titleElement = document.querySelector('h1');
  if (!titleElement) {
    return null;
  }
  let titleText = (titleElement.textContent ?? '').trim();
  
  // Remove "Understanding " prefix
  titleText = titleText.replace(/^Understanding\s+/i, '');
  
  // Remove trailing "Understanding SC X.Y.Z" or similar artifacts
  titleText = titleText.replace(/\s+Understanding\s+SC\s+[\d.]+.*$/i, '');
  titleText = titleText.replace(/Understanding\s+SC\s+[\d.]+/i, '');
  titleText = titleText.replace(/\s*\(Level\s+(AAA|AA|A)\).*$/i, '');
  
  // Clean up whitespace/newlines
  const title = titleText.replace(/\s+/g, ' ').trim();

  const level = CRITERION_LEVEL[number] || 'A';

  let mainText = '';
  const intentSection = document.querySelector('#intent');
  if (intentSection) {
    for (const paragraph of Array.from(intentSection.querySelectorAll('p'))) {
      if (!paragraph.classList.contains('note')) {
        mainText = (paragraph.textContent ?? '').trim();
        break;
      }
    }
  }

  // Clean up mainText whitespace
  mainText = mainText.replace(/\s+/g, ' ').trim();

  const subPoints: Array<{ handle: string; text: string }> = [];
  const briefSection = document.querySelector('#brief');
  if (briefSection) {
    for (const term of Array.from(briefSection.querySelectorAll('dl > dt'))) {
      const definition = term.nextElementSibling;
      if (!definition || definition.tagName !== 'DD') continue;
      const handleText = (term.textContent ?? '').trim().replace(/\s+/g, ' ');
      const textText = (definition.textContent ?? '').trim().replace(/\s+/g, ' ');
      subPoints.push({
        handle: handleText,
        text: textText,
      });
    }
  }

  const notes: string[] = [];
  if (intentSection) {
    for (const paragraph of Array.from(intentSection.querySelectorAll('p.note'))) {
      notes.push((paragraph.textContent ?? '').trim().replace(/\s+/g, ' '));
    }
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
        const criterionNumber = handleToCriterionNumber(handle) ?? '';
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
        console.log(`  ✗ Error reading ${file}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  } catch (err) {
    console.log(`Error reading folder ${folderPath}: ${err instanceof Error ? err.message : String(err)}`);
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