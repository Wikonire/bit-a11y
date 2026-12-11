#!/usr/bin/env npx tsx
import { createFetchingWCAGSourceSkill } from '../skills/fetching-wcag-source/src/index.js';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..', '..');
const TEST_SNAPSHOT = join(__dirname, 'references/wcag-snapshot-2026-12-11.json');
const TEST_CACHE_DIR = join(tmpdir(), `test-all-tools-${Date.now()}`);

async function test() {
  const skill = createFetchingWCAGSourceSkill({ snapshotPath: TEST_SNAPSHOT, cacheDir: TEST_CACHE_DIR });
  await skill.initialize();
  
  console.log('=== fetchCriterionTool ===');
  const single = await skill.fetchCriterionTool({ criterion: '1.4.3', version: '2.2' });
  const parsedSingle = JSON.parse(single.content[0].text);
  console.log('source:', JSON.stringify(parsedSingle.source, null, 2));
  
  console.log('\n=== fetchAllCriteriaTool ===');
  const all = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
  const parsedAll = JSON.parse(all.content[0].text);
  console.log('source:', JSON.stringify(parsedAll.source, null, 2));
  
  console.log('\n=== fetchUnderstandingTool ===');
  const understanding = await skill.fetchUnderstandingTool({ criterion: '1.4.3', version: '2.2' });
  const parsedUnderstanding = JSON.parse(understanding.content[0].text);
  console.log('source:', JSON.stringify(parsedUnderstanding.source, null, 2));
  
  console.log('\n=== fetchTechniquesTool ===');
  const techniques = await skill.fetchTechniquesTool({ criterion: '1.4.3', version: '2.2' });
  const parsedTechniques = JSON.parse(techniques.content[0].text);
  console.log('source:', JSON.stringify(parsedTechniques.source, null, 2));
  
  console.log('\n=== verifyToolkitCriteriaTool ===');
  const verify = await skill.verifyToolkitCriteriaTool({ version: '2.2', level: 'AA' });
  const parsedVerify = JSON.parse(verify.content[0].text);
  console.log('source:', JSON.stringify(parsedVerify.source, null, 2));
  
  console.log('\n=== checkUpdatesTool ===');
  const updates = await skill.checkUpdatesTool({ version: '2.2' });
  const parsedUpdates = JSON.parse(updates.content[0].text);
  console.log('source:', JSON.stringify(parsedUpdates.source, null, 2));
  
  console.log('\n=== getCacheStatusTool ===');
  const cache = await skill.getCacheStatusTool({ version: '2.2' });
  const parsedCache = JSON.parse(cache.content[0].text);
  console.log('source:', JSON.stringify(parsedCache.source, null, 2));
}

test().catch(console.error);