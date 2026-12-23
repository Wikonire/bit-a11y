#!/usr/bin/env npx tsx
import { createTestSkill, parseSource } from './test-skill-utils.js';

async function test() {
  const skill = createTestSkill('test-source-metadata');
  await skill.initialize();
  
  const result = await skill.fetchAllCriteriaTool({ version: '2.2', level: 'AA' });
  const parsed = parseSource(result);
  console.log('Source metadata (fetchAllCriteriaTool):');
  console.log(JSON.stringify(parsed.source, null, 2));
  
  const single = await skill.fetchCriterionTool({ criterion: '1.4.3', version: '2.2' });
  const parsedSingle = parseSource(single);
  console.log('\nSource metadata (fetchCriterionTool):');
  console.log(JSON.stringify(parsedSingle.source, null, 2));
}

test().catch(console.error);