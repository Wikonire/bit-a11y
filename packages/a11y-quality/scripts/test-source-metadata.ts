#!/usr/bin/env npx tsx
import { createFetchingWCAGSourceSkill } from '../skills/fetching-wcag-source/src/index.js';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..', '..');
const TEST_SNAPSHOT = join(__dirname, 'references/wcag-snapshot-2026-12-11.json');
const TEST_CACHE_DIR = join(tmpdir(), `test-source-metadata-${Date.now()}`);

async function test() {
  const skill = createFetchingWCAGSourceSkill({ snapshotPath: TEST_SNAPSHOT, cacheDir: TEST_CACHE_DIR });
  await skill.initialize();
  
  const result = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
  const parsed = JSON.parse(result.content[0].text);
  console.log('Source metadata (fetchAllCriteriaTool):');
  console.log(JSON.stringify(parsed.source, null, 2));
  
  const single = await skill.fetchCriterionTool({ criterion: '1.4.3', version: '2.2' });
  const parsedSingle = JSON.parse(single.content[0].text);
  console.log('\nSource metadata (fetchCriterionTool):');
  console.log(JSON.stringify(parsedSingle.source, null, 2));
}

test().catch(console.error);