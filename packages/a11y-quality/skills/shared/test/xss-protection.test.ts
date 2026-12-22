import { describe, it, expect } from 'vitest';
import { escapeHtml, escapeXml, isSafeHref } from '../src/utils/xss-protection.js';

describe('escapeHtml', () => {
  it('escapes script payloads and attribute quotes', () => {
    expect(escapeHtml('<script>alert("x\'&")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&#39;&amp;&quot;)&lt;/script&gt;'
    );
  });

  it('stringifies numbers and handles nullish values', () => {
    expect(escapeHtml(12)).toBe('12');
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});

describe('escapeXml', () => {
  it('escapes XML special characters including apostrophes', () => {
    expect(escapeXml('<script>alert("x\'&")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&apos;&amp;&quot;)&lt;/script&gt;'
    );
  });

  it('removes characters that are invalid in XML 1.0', () => {
    const invalidControls =
      '\u0000\u0001\u0008\u000B\u000C\u000E\u001F\uFFFE\uFFFF';
    expect(escapeXml(`a${invalidControls}b`)).toBe('ab');
    expect(escapeXml('a\uD800b')).toBe('ab');
    expect(escapeXml('a\uDFFFb')).toBe('ab');
    expect(escapeXml('keep\tnewline\nreturn\r')).toBe('keep\tnewline\nreturn\r');
    expect(escapeXml('emoji \u{1F600}')).toBe('emoji \u{1F600}');
  });
});

describe('isSafeHref', () => {
  it('rejects script-capable schemes including obfuscated forms', () => {
    expect(isSafeHref('javascript:alert(1)')).toBe(false);
    expect(isSafeHref(' JaVaScRiPt:alert(1)')).toBe(false);
    expect(isSafeHref('java\tscript:alert(1)')).toBe(false);
    expect(isSafeHref('data:text/html,<script>')).toBe(false);
    expect(isSafeHref('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeHref('blob:https://example.ch/id')).toBe(false);
    expect(isSafeHref('file:///etc/passwd')).toBe(false);
  });

  it('allows relative paths and http(s) URLs', () => {
    expect(isSafeHref('report.html')).toBe(true);
    expect(isSafeHref('https://example.ch/report.html')).toBe(true);
  });
});
