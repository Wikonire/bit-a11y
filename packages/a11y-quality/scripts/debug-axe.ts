import { chromium } from 'playwright';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const htmlFile = join('/home/nicolewidmer/IdeaProjects/bit-a11y/evals/seeded-pages', 'govuk-contact-form.html');
  const html = readFileSync(htmlFile, 'utf-8');
  const dataUrl = 'data:text/html,' + encodeURIComponent(html);
  await page.goto(dataUrl, { waitUntil: 'networkidle' });

  // Inject axe-core directly
  await page.addScriptTag({
    content: readFileSync(join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf-8')
  });

  const results = await page.evaluate(() => {
    // @ts-ignore
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa', 'wcag2aaa', 'best-practice'] } });
  });

  console.log('Violations found:', results.violations.length);
  for (const v of results.violations) {
    console.log('  ', v.id, '|', v.description, '|', v.nodes[0]?.target, '| tags:', v.tags);
  }

  await browser.close();
}

main().catch(console.error);