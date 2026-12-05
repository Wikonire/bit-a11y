import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER:', msg.type(), msg.text().substring(0, 200)));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message.substring(0, 200)));
  
  await page.goto('http://localhost:4200/a11y-test', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(10000);
  
  // Get the component HTML
  const componentHtml = await page.locator('app-a11y-test').innerHTML();
  console.log('=== COMPONENT HTML ===');
  console.log(componentHtml.substring(0, 10000));
  
  await browser.close();
}

main().catch(console.error);