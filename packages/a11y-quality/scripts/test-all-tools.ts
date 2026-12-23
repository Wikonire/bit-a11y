#!/usr/bin/env npx tsx
import { createTestSkill, parseSource } from './test-skill-utils.js';

async function test() {
  const skill = createTestSkill('test-all-tools');
  await skill.initialize();
  
  console.log('=== fetchCriterionTool ===');
  const single = await skill.fetchCriterionTool({ criterion: '1.4.3', version: '2.2' });
  const parsedSingle = parseSource(single);
  console.log('source:', JSON.stringify(parsedSingle.source, null, 2));
  
  console.log('\n=== fetchAllCriteriaTool ===');
  const all = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
  const parsedAll = parseSource(all);
  console.log('source:', JSON.stringify(parsedAll.source, null, 2));
  
  console.log('\n=== fetchUnderstandingTool ===');
  const understanding = await skill.fetchUnderstandingTool({ criterion: '1.4.3', version: '2.2' });
  const parsedUnderstanding = parseSource(understanding);
  console.log('source:', JSON.stringify(parsedUnderstanding.source, null, 2));
  
  console.log('\n=== fetchTechniquesTool ===');
  const techniques = await skill.fetchTechniquesTool({ criterion: '1.4.3', version: '2.2' });
  const parsedTechniques = parseSource(techniques);
  console.log('source:', JSON.stringify(parsedTechniques.source, null, 2));
  
  console.log('\n=== verifyToolkitCriteriaTool ===');
  const verify = await skill.verifyToolkitCriteriaTool({ version: '2.2', level: 'AA' });
  const parsedVerify = parseSource(verify);
  console.log('source:', JSON.stringify(parsedVerify.source, null, 2));
  
  console.log('\n=== checkUpdatesTool ===');
  const updates = await skill.checkUpdatesTool({ version: '2.2' });
  const parsedUpdates = parseSource(updates);
  console.log('source:', JSON.stringify(parsedUpdates.source, null, 2));
  
  console.log('\n=== getCacheStatusTool ===');
  const cache = await skill.getCacheStatusTool({ version: '2.2' });
  const parsedCache = parseSource(cache);
  console.log('source:', JSON.stringify(parsedCache.source, null, 2));
}

test().catch(console.error);