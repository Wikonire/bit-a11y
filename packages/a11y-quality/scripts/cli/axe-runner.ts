/**
 * @bit-a11y/a11y-quality – axe-runner.ts
 * Real axe-core runner using Playwright for offline testing
 * Runs axe-core against HTML fixtures without mocks
 */

import { chromium } from 'playwright';
import { injectAxe, getAxeResults } from 'axe-playwright';
import { readFileSync } from 'fs';
import type { AxeResult } from './automated-checks.js';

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
  const activeBrowser = await getBrowser();
  const page = await activeBrowser.newPage();

  try {
    await page.setContent(html);
    await injectAxe(page);

    const results = await getAxeResults(page, undefined, {
      runOnly: { type: 'tag', values: tags },
    });

    return {
      violations: results.violations.map(violation => ({
        id: violation.id,
        impact: violation.impact || 'moderate',
        nodes: violation.nodes.map(node => ({
          target: node.target.map(selector => typeof selector === 'string' ? selector : JSON.stringify(selector)),
          html: node.html,
          failureSummary: node.failureSummary || '',
        })),
        description: violation.description,
        help: violation.help,
        helpUrl: violation.helpUrl,
      })),
      passes: results.passes?.map(pass => ({ id: pass.id })) || [],
      incomplete: results.incomplete?.map(incompleteResult => ({ id: incompleteResult.id })) || [],
      inapplicable: results.inapplicable?.map(inapplicableResult => ({ id: inapplicableResult.id })) || [],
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

if (process.argv[1]?.endsWith('/axe-runner.ts') === true) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}