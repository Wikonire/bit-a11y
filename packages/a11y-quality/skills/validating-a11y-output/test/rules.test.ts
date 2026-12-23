import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { ALL_RULES } from '../src/rules/index.js';
import { validateOutput } from '../src/core/validator.js';
import type { CheckContext, Rule, RuleConfig } from '../src/types.js';

function getRule(id: string): Rule {
  const rule = ALL_RULES.find(candidate => candidate.id === id);
  if (!rule) throw new Error(`Unknown rule: ${id}`);
  return rule;
}

function checkRule(id: string, content: string) {
  const context: CheckContext = {
    filePath: 'output.txt',
    content,
    lines: content.split('\n'),
    config: { paths: ['output.txt'] },
  };
  return getRule(id).check(context);
}

describe('validating-a11y-output rules', () => {
  describe('text-content rules', () => {
    it('flags ALL CAPS words but allows common abbreviations', () => {
      expect(checkRule('no-all-caps-words', 'THIS IS BAD')).toHaveLength(2);
      expect(checkRule('no-all-caps-words', 'WCAG 2.2 AA is okay')).toHaveLength(0);
    });

    it('ignores ALL CAPS words inside fenced code blocks', () => {
      expect(checkRule('no-all-caps-words', '```\nTHIS IS CODE\n```')).toHaveLength(0);
      expect(checkRule('no-all-caps-words', '```\nTHIS IS CODE\n```\nBROKEN')).toHaveLength(1);
    });

    it('flags unicode symbols', () => {
      expect(checkRule('no-unicode-symbols', 'Next → step')).toHaveLength(1);
    });

    it('flags square brackets', () => {
      expect(checkRule('no-brackets-announced', 'Status [Done]')).toHaveLength(1);
      expect(checkRule('no-brackets-announced', 'Status: Done')).toHaveLength(0);
    });

    it('ignores markdown task list checkboxes', () => {
      expect(checkRule('no-brackets-announced', '- [x] Done')).toHaveLength(0);
      expect(checkRule('no-brackets-announced', '1. [ ] Open')).toHaveLength(0);
    });

    it('flags emoji', () => {
      expect(checkRule('no-emoji', 'Done 😀')).toHaveLength(1);
      expect(checkRule('no-emoji', 'Done')).toHaveLength(0);
    });

    it('flags parentheses only inside headings', () => {
      expect(checkRule('no-parentheses-announced', '## Title (draft)')).toHaveLength(1);
      expect(checkRule('no-parentheses-announced', 'Body text (draft)')).toHaveLength(0);
    });
  });

  describe('structure rules', () => {
    it('flags skipped heading levels', () => {
      expect(checkRule('heading-hierarchy', '# Title\n### Skipped')).toHaveLength(1);
      expect(checkRule('heading-hierarchy', '# Title\n## Next')).toHaveLength(0);
    });

    it('flags generic headings', () => {
      expect(checkRule('heading-descriptive', '## Overview')).toHaveLength(1);
      expect(checkRule('heading-descriptive', '## Checkout steps')).toHaveLength(0);
    });

    it('flags lines longer than 80 characters but ignores URLs', () => {
      expect(checkRule('line-length-80', 'x'.repeat(81))).toHaveLength(1);
      expect(checkRule('line-length-80', `https://example.ch/${'x'.repeat(90)}`)).toHaveLength(0);
    });

    it('flags bullet-only lines without labels', () => {
      expect(checkRule('explicit-labels', '  •  ')).toHaveLength(1);
      expect(checkRule('explicit-labels', '• Item')).toHaveLength(0);
    });
  });

  describe('output-specific rules', () => {
    it('flags CLI spinner characters', () => {
      expect(checkRule('cli-no-progress-spinner', '⠋ Working')).toHaveLength(1);
      expect(checkRule('cli-no-progress-spinner', 'Error: broken link')).toHaveLength(0);
    });

    it('flags icon-only status messages', () => {
      expect(checkRule('cli-explicit-status', '✅')).toHaveLength(1);
      expect(checkRule('cli-explicit-status', '🐛')).toHaveLength(1);
      expect(checkRule('cli-explicit-status', '✅ Done')).toHaveLength(0);
      expect(checkRule('cli-explicit-status', 'B')).toHaveLength(0);
    });

    it('flags raw HTML in markdown but not in code blocks', () => {
      expect(checkRule('markdown-no-html', '<div>text</div>').length).toBeGreaterThan(0);
      expect(checkRule('markdown-no-html', '```\n<div>text</div>\n```')).toHaveLength(0);
    });

    it('flags ASCII tables and box drawing', () => {
      expect(checkRule('no-tables-ascii', '│ A │ B │')).toHaveLength(1);
      expect(checkRule('no-tables-ascii', '| A | B |')).toHaveLength(1);
      expect(checkRule('no-tables-ascii', 'Label: value')).toHaveLength(0);
    });

    it('flags color-only meaning without text labels', () => {
      expect(checkRule('no-color-only-meaning', '\u001b[31mFailed\u001b[0m').length).toBeGreaterThan(0);
      expect(checkRule('no-color-only-meaning', 'Error: failed')).toHaveLength(0);
    });

    it('flags long output without progress', () => {
      const longOutput = Array.from({ length: 12 }, (_, index) => `Line ${index + 1}`).join('\n');
      expect(checkRule('progress-reported', longOutput)).toHaveLength(1);
      expect(checkRule('progress-reported', `${longOutput}\nStep 1 of 2\nResult: ok`)).toHaveLength(0);
    });

    it('flags output without a summary line at the end', () => {
      const longOutput = Array.from({ length: 12 }, (_, index) => `Line ${index + 1}`).join('\n');
      expect(checkRule('important-at-end', longOutput)).toHaveLength(1);
      expect(checkRule('important-at-end', `${longOutput}\nResult: ok`)).toHaveLength(0);
      expect(checkRule('important-at-end', 'Line 1\nLine 2')).toHaveLength(0);
    });

    it('flags long output without export option', () => {
      const longOutput = Array.from({ length: 51 }, (_, index) => `Line ${index + 1}`).join('\n');
      expect(checkRule('long-output-export', longOutput)).toHaveLength(1);
      expect(checkRule('long-output-export', `${longOutput}\nReport: report.html`)).toHaveLength(0);
    });

    it('flags jargon in error messages', () => {
      expect(checkRule('plain-error-messages', 'ERROR: Regex failed')).toHaveLength(1);
      expect(checkRule('plain-error-messages', 'ERROR: Link not found')).toHaveLength(0);
    });

    it('flags terminal redraw sequences', () => {
      expect(checkRule('numbered-menus', '\u001b[2Jmenu')).toHaveLength(1);
    });
  });

  describe('validateOutput integration', () => {
    async function validateContent(name: string, content: string, rules?: RuleConfig[]) {
      const dir = mkdtempSync(join(__dirname, '.tmp-rules-'));
      const file = join(dir, name);
      writeFileSync(file, content, 'utf-8');
      try {
        return await validateOutput({ paths: [file], rules });
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }

    it('reports violations with their default severities', async () => {
      const result = await validateContent('output.txt', 'THIS IS BAD\nStatus [Done]\n');
      expect(result.summary.filesChecked).toBe(1);

      const caps = result.violations.filter(violation => violation.ruleId === 'no-all-caps-words');
      const brackets = result.violations.filter(violation => violation.ruleId === 'no-brackets-announced');
      expect(caps.length).toBeGreaterThan(0);
      expect(caps.every(violation => violation.severity === 'error')).toBe(true);
      expect(brackets.length).toBeGreaterThan(0);
      expect(brackets.every(violation => violation.severity === 'warning')).toBe(true);
    });

    it('relabels violations to overridden severities instead of dropping them', async () => {
      const result = await validateContent('output.txt', 'THIS IS BAD\nStatus [Done]\n', [
        { id: 'no-all-caps-words', severity: 'warning' },
        { id: 'no-brackets-announced', severity: 'off' },
      ]);

      const caps = result.violations.filter(violation => violation.ruleId === 'no-all-caps-words');
      expect(caps.length).toBeGreaterThan(0);
      expect(caps.every(violation => violation.severity === 'warning')).toBe(true);
      expect(result.violations.some(violation => violation.ruleId === 'no-brackets-announced')).toBe(false);
      expect(result.summary.errors).toBe(0);
      expect(result.summary.warnings).toBeGreaterThan(0);
    });

    it('accepts info severity overrides', async () => {
      const result = await validateContent('output.txt', 'THIS IS BAD\n', [
        { id: 'no-all-caps-words', severity: 'info' },
      ]);
      expect(result.violations.length).toBeGreaterThan(0);
      expect(result.violations.every(violation => violation.severity === 'info')).toBe(true);
      expect(result.summary.errors).toBe(0);
      expect(result.summary.warnings).toBe(0);
    });

    it('runs the shared rules through the validation engine', async () => {
      const boxResult = await validateContent('box.txt', '│ A │ B │\n');
      expect(boxResult.violations.some(violation => violation.ruleId === 'no-tables-ascii')).toBe(true);

      const ansiResult = await validateContent('ansi.txt', '\u001b[31mFailed\u001b[0m\n');
      expect(ansiResult.violations.some(violation => violation.ruleId === 'no-color-only-meaning')).toBe(true);

      const labelledResult = await validateContent('labelled.txt', 'Error: failed\n');
      expect(labelledResult.violations.filter(violation => violation.ruleId === 'no-color-only-meaning')).toHaveLength(0);
    });
  });
});
