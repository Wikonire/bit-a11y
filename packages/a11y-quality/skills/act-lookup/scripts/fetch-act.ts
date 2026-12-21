/**
 * @bit-a11y/act-lookup — Fetch ACT Data
 * Downloads ACT considerations from GitHub for local development
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ACT_GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/microsoft/Microsoft-Accessibility/main/Accessibility-Considerations-Toolkit';
const ACT_GITHUB_API_BASE = 'https://api.github.com/repos/microsoft/Microsoft-Accessibility/contents/Accessibility-Considerations-Toolkit';

const LOCAL_BASE = path.join(__dirname, '..', '..', '..', '..', '..', 'act-data');

async function fetchWithCache(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return await response.text();
}

interface GitHubContentEntry {
  type?: unknown;
  name?: unknown;
}

function isMarkdownFile(entry: GitHubContentEntry): entry is { type: string; name: string } {
  return entry.type === 'file'
    && typeof entry.name === 'string'
    && entry.name.endsWith('.md');
}

async function getConsiderationFiles(): Promise<string[]> {
  const apiUrl = `${ACT_GITHUB_API_BASE}/considerations?ref=main`;
  const response = await fetchWithCache(apiUrl);
  const files = JSON.parse(response) as GitHubContentEntry[];
  return files
    .filter(isMarkdownFile)
    .map(entry => entry.name);
}

async function downloadConsiderations(): Promise<void> {
  const considerationsDir = path.join(LOCAL_BASE, 'considerations');
  fs.mkdirSync(considerationsDir, { recursive: true });

  // Download shared considerations
  console.log('Downloading _shared-considerations.md...');
  const sharedUrl = `${ACT_GITHUB_RAW_BASE}/considerations/_shared-considerations.md`;
  const sharedContent = await fetchWithCache(sharedUrl);
  fs.writeFileSync(path.join(considerationsDir, '_shared-considerations.md'), sharedContent);
  console.log('✅ _shared-considerations.md');

  // Get list of files
  const files = await getConsiderationFiles();
  console.log(`Found ${files.length} consideration files`);

  // Download each consideration
  for (const file of files) {
    if (file === '_shared-considerations.md') continue;
    console.log(`Downloading ${file}...`);
    const url = `${ACT_GITHUB_RAW_BASE}/considerations/${file}`;
    const content = await fetchWithCache(url);
    fs.writeFileSync(path.join(considerationsDir, file), content);
    console.log(`✅ ${file}`);
  }

  // Download heuristics
  const heuristicsDir = path.join(LOCAL_BASE, 'heuristics');
  fs.mkdirSync(heuristicsDir, { recursive: true });

  console.log('Downloading heuristics...');
  const indexUrl = `${ACT_GITHUB_RAW_BASE}/heuristics/index.md`;
  const indexContent = await fetchWithCache(indexUrl);
  fs.writeFileSync(path.join(heuristicsDir, 'index.md'), indexContent);
  console.log('✅ heuristics/index.md');

  for (let i = 1; i <= 10; i++) {
    const names: Record<number, string> = {
      1: 'visibility',
      2: 'match',
      3: 'control',
      4: 'consistency',
      5: 'error-prevention',
      6: 'recognition',
      7: 'flexibility',
      8: 'minimalist',
      9: 'errors',
      10: 'help'
    };
    const name = names[i];
    const url = `${ACT_GITHUB_RAW_BASE}/heuristics/h${i}-${name}.md`;
    try {
      const content = await fetchWithCache(url);
      fs.writeFileSync(path.join(heuristicsDir, `h${i}-${name}.md`), content);
      console.log(`✅ heuristics/h${i}-${name}.md`);
    } catch {
      console.log(`⚠️  heuristics/h${i}-${name}.md not found`);
    }
  }

  // Download methodology
  const methodologyDir = path.join(LOCAL_BASE, 'methodology');
  fs.mkdirSync(methodologyDir, { recursive: true });

  const methodFiles = ['licensing.md', 'responsible-consideration-use.md', 'consideration-interpretation.md'];
  for (const file of methodFiles) {
    const url = `${ACT_GITHUB_RAW_BASE}/methodology/${file}`;
    try {
      const content = await fetchWithCache(url);
      fs.writeFileSync(path.join(methodologyDir, file), content);
      console.log(`✅ methodology/${file}`);
    } catch {
      console.log(`⚠️  methodology/${file} not found`);
    }
  }

  // Download schemas
  const schemasDir = path.join(LOCAL_BASE, 'schemas');
  fs.mkdirSync(schemasDir, { recursive: true });

  const schemaFiles = ['consideration.schema.json', 'consideration-stub.schema.json'];
  for (const file of schemaFiles) {
    const url = `${ACT_GITHUB_RAW_BASE}/schemas/${file}`;
    try {
      const content = await fetchWithCache(url);
      fs.writeFileSync(path.join(schemasDir, file), content);
      console.log(`✅ schemas/${file}`);
    } catch {
      console.log(`⚠️  schemas/${file} not found`);
    }
  }

  // Download standards
  const standardsDir = path.join(LOCAL_BASE, 'standards');
  fs.mkdirSync(standardsDir, { recursive: true });

  const standardFiles = ['wcag-requirements.md', 'sources.md'];
  for (const file of standardFiles) {
    const url = `${ACT_GITHUB_RAW_BASE}/standards/${file}`;
    try {
      const content = await fetchWithCache(url);
      fs.writeFileSync(path.join(standardsDir, file), content);
      console.log(`✅ standards/${file}`);
    } catch {
      console.log(`⚠️  standards/${file} not found`);
    }
  }

  // Download provenance
  const provenanceUrl = `${ACT_GITHUB_RAW_BASE}/provenance.json`;
  try {
    const content = await fetchWithCache(provenanceUrl);
    fs.writeFileSync(path.join(LOCAL_BASE, 'provenance.json'), content);
    console.log('✅ provenance.json');
  } catch {
    console.log('⚠️  provenance.json not found');
  }

  console.log(`\n🎉 ACT data downloaded to: ${LOCAL_BASE}`);
  console.log(`   Considerations: ${files.length - 1} files`);
  console.log(`   Heuristics: 10 files`);
  console.log(`   Methodology: ${methodFiles.length} files`);
  console.log(`   Schemas: ${schemaFiles.length} files`);
  console.log(`   Standards: ${standardFiles.length} files`);
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  downloadConsiderations().catch(console.error);
}