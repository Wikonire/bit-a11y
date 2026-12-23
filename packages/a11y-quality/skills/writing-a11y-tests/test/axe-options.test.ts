import { describe, it, expect } from 'vitest';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { DEFAULT_WCAG22_AA_TAGS, ENABLED_AXE_RULES } from '@bit-a11y/a11y-quality-shared';

describe('generated axe options', () => {
  it('keeps the tag filter and does not report best-practice findings', async () => {
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.setContent(`<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><title>Options test</title></head>
<body>
  <div>Inhalt ausserhalb von Landmarks</div>
  <img src="bild.png">
</body>
</html>`);

      const results = await new AxeBuilder({ page })
        .options({
          runOnly: { type: 'tag', values: DEFAULT_WCAG22_AA_TAGS },
          rules: ENABLED_AXE_RULES,
        })
        .analyze();

      const ruleIds = results.violations.map(violation => violation.id);
      expect(ruleIds).toContain('image-alt');
      expect(ruleIds).not.toContain('region');
      await context.close();
    } finally {
      await browser.close();
    }
  });
});
