import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER:', msg.type(), msg.text().substring(0, 200)));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message.substring(0, 200)));
  
  await page.goto('http://localhost:4200/a11y-test', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(10000);
  
  // Check for specific test elements
  const content = await page.content();
  
  // Check for test elements
  const checks = [
    'app-a11y-test',
    'skip-link',
    'img[src*="logo"]',
    'input[name="email"]',
    'table[mat-table]',
    'input[name="taxYear"]',
    'button[mat-icon-button]',
    'video',
    'mat-card-title:contains("Section")',
    'a:contains("Read more")'
  ];
  
  for (const check of checks) {
    try {
      const count = await page.locator(check).count();
      console.log(`${check}: ${count} found`);
    } catch (e) {
      console.log(`${check}: selector error`);
    }
  }
  
  await browser.close();
}

main().catch(console.error);