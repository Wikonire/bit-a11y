import { chromium } from 'playwright';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('http://localhost:4200/a11y-test', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(10000);
  
  // Inject axe-core
  await page.addScriptTag({
    content: readFileSync(join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf-8')
  });
  
  // Run axe with all rules
  const results = await page.evaluate(() => {
    // @ts-ignore
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa', 'wcag2aaa', 'best-practice'] } });
  });
  
  console.log(`Total violations: ${results.violations.length}`);
  console.log(`Total passes: ${results.passes.length}`);
  console.log(`Total incomplete: ${results.incomplete.length}`);
  console.log(`Total inapplicable: ${results.inapplicable.length}`);
  
  console.log('\n=== VIOLATIONS ===');
  for (const v of results.violations) {
    console.log(`\n${v.id}: ${v.description}`);
    console.log(`  Impact: ${v.impact}`);
    console.log(`  Tags: ${v.tags.join(', ')}`);
    console.log(`  Nodes: ${v.nodes.length}`);
    for (const node of v.nodes.slice(0, 3)) {
      console.log(`    Target: ${node.target.join(' > ')}`);
      console.log(`    HTML: ${node.html?.substring(0, 200)}`);
    }
  }
  
  console.log('\n=== INCOMPLETE (needs manual review) ===');
  for (const v of results.incomplete) {
    console.log(`\n${v.id}: ${v.description}`);
    console.log(`  Impact: ${v.impact}`);
    console.log(`  Nodes: ${v.nodes.length}`);
  }
  
  await browser.close();
}

main().catch(console.error);