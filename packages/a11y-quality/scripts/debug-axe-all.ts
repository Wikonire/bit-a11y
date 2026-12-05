import { chromium } from 'playwright';
import { readFileSync } from 'fs';
import { join } from 'path';

async function testPage(pageName: string, htmlFile: string) {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const html = readFileSync(htmlFile, 'utf-8');
  const dataUrl = 'data:text/html,' + encodeURIComponent(html);
  await page.goto(dataUrl, { waitUntil: 'networkidle' });

  await page.addScriptTag({
    content: readFileSync(join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf-8')
  });

  const results = await page.evaluate(() => {
    // @ts-ignore
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa', 'wcag2aaa', 'best-practice'] } });
  });

  console.log(`\n=== ${pageName} ===`);
  console.log('Violations found:', results.violations.length);
  for (const v of results.violations) {
    console.log('  ', v.id, '|', v.description, '| target:', v.nodes[0]?.target, '| tags:', v.tags);
  }

  await browser.close();
}

async function main() {
  const seededDir = '/home/nicolewidmer/IdeaProjects/bit-a11y/evals/seeded-pages';

  await testPage('Contact Form', join(seededDir, 'govuk-contact-form.html'));
  await testPage('Navigation', join(seededDir, 'govuk-navigation.html'));
  await testPage('Content Table', join(seededDir, 'govuk-content-table.html'));
}

main().catch(console.error);