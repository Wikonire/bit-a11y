/**
 * @bit-a11y/a11y-quality – axe-runner.ts
 * Real axe-core runner using Playwright for offline testing
 * Runs axe-core against HTML fixtures without mocks
 */

import { chromium } from 'playwright';
import { injectAxe, getAxeResults } from 'axe-playwright';
import { readFileSync } from 'fs';
import type { AxeResult } from './automated-checks.js';
import { DEFAULT_WCAG22_AA_TAGS, ENABLED_AXE_RULES } from '../../skills/shared/src/wcag/axe-tags.js';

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

function toAxeResult(
  results: Awaited<ReturnType<typeof getAxeResults>>,
  url: string,
  tags: string[]
): AxeResult {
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
      tags: violation.tags,
    })),
    passes: results.passes?.map(pass => ({ id: pass.id, tags: pass.tags })) || [],
    incomplete: results.incomplete?.map(incompleteResult => ({ id: incompleteResult.id, tags: incompleteResult.tags })) || [],
    inapplicable: results.inapplicable?.map(inapplicableResult => ({ id: inapplicableResult.id, tags: inapplicableResult.tags })) || [],
    timestamp: new Date().toISOString(),
    url,
    toolOptions: { tags },
  };
}

export async function runAxeCore({ html, url, tags = DEFAULT_WCAG22_AA_TAGS }: AxeRunnerOptions): Promise<AxeResult> {
  const activeBrowser = await getBrowser();
  const page = await activeBrowser.newPage();

  try {
    await page.setContent(html);
    await injectAxe(page);

    const results = await getAxeResults(page, undefined, {
      runOnly: { type: 'tag', values: tags },
      rules: ENABLED_AXE_RULES,
    });

    return toAxeResult(results, url, tags);
  } finally {
    await page.close();
  }
}

export async function runAxeOnUrl(
  url: string,
  tags: string[] = DEFAULT_WCAG22_AA_TAGS,
  viewport: { width: number; height: number } = { width: 1280, height: 720 }
): Promise<AxeResult> {
  const activeBrowser = await chromium.launch();
  const context = await activeBrowser.newContext({ viewport });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => undefined);
    await injectAxe(page);

    const results = await getAxeResults(page, undefined, {
      runOnly: { type: 'tag', values: tags },
      rules: ENABLED_AXE_RULES,
    });

    return toAxeResult(results, url, tags);
  } finally {
    await context.close();
    await activeBrowser.close();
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
  const tags = tagArgs.length > 0 ? tagArgs : DEFAULT_WCAG22_AA_TAGS;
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