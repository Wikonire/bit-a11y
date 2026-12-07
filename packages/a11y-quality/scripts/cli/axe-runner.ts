/**
 * @bit-a11y/a11y-quality – axe-runner.ts
 * Real axe-core runner using Playwright for offline testing
 * Runs axe-core against HTML fixtures without mocks
 */

import { chromium } from 'playwright';
import { injectAxe, getAxeResults, getViolations } from 'axe-playwright';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import type { AxeResult } from './automated-checks.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');

interface AxeRunnerOptions {
  html: string;
  url: string;
  tags?: string[];
}

let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;

async function getBrowser() {
  if (!browser) {
    browser = await chromium.launch();
  }
  return browser;
}

export async function runAxeCore({ html, url, tags = ['wcag2a', 'wcag2aa'] }: AxeRunnerOptions): Promise<AxeResult> {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html);
    await injectAxe(page);

    const results = await getAxeResults(page, null, {
      runOnly: { type: 'tag', values: tags },
    });

    return {
      violations: results.violations.map(v => ({
        id: v.id,
        impact: v.impact || 'moderate',
        nodes: v.nodes.map(n => ({
          target: n.target,
          html: n.html,
          failureSummary: n.failureSummary || '',
        })),
        description: v.description,
        help: v.help,
        helpUrl: v.helpUrl,
      })),
      passes: results.passes?.map(p => ({ id: p.id })) || [],
      incomplete: results.incomplete?.map(i => ({ id: i.id })) || [],
      inapplicable: results.inapplicable?.map(i => ({ id: i.id })) || [],
      timestamp: new Date().toISOString(),
      url,
      toolOptions: { tags },
    };
  } finally {
    await page.close();
  }
}

export async function runAxeOnFixture(fixturePath: string, url: string, tags?: string[]): Promise<AxeResult> {
  const html = readFileSync(fixturePath, 'utf-8');
  return runAxeCore({ html, url, tags });
}

export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

// CLI entry point
async function main() {
  const [,, fixturePath, url, ...tagArgs] = process.argv;
  if (!fixturePath || !url) {
    console.error('Usage: tsx scripts/cli/axe-runner.ts <fixture-path> <url> [tags...]');
    process.exit(1);
  }
  const tags = tagArgs.length > 0 ? tagArgs : ['wcag2a', 'wcag2aa'];
  try {
    const result = await runAxeOnFixture(fixturePath, url, tags);
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await closeBrowser();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}