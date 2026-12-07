import { chromium } from 'playwright';
import { injectAxe, getAxeResults } from 'axe-playwright';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');

const browser = await chromium.launch();
const page = await browser.newPage();

const html = readFileSync(join(__dirname, 'skills/auditing-accessibility/test/fixtures/seeded-pages/page-1-missing-alt.html'), 'utf-8');

await page.setContent(html);
await injectAxe(page);

// Run with all tags
const results = await getAxeResults(page, null, {});
console.log('=== All violations ===');
console.log(JSON.stringify(results.violations, null, 2));

await browser.close();