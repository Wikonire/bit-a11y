/**
 * Text Content Validation Rules
 * Rules that check text content for screenreader accessibility issues
 */

import type { Rule, CheckContext, Violation } from '../types.js';
import { PATTERNS, REPLACEMENTS } from '../types.js';

/**
 * Helper: Get line number from character index
 */
function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

/**
 * Helper: Check if word is common abbreviation
 */
function isCommonAbbreviation(word: string): boolean {
  const abbreviations = new Set([
    'API', 'URL', 'HTML', 'CSS', 'JS', 'TS', 'JSON', 'YAML', 'XML', 'HTTP', 'HTTPS',
    'WCAG', 'EARL', 'ACT', 'SRU', 'REST', 'SPARQL', 'CLI', 'GUI', 'IDE', 'CI', 'CD',
    'NVDA', 'JAWS', 'VO', 'ORCA', 'VSR', 'AT', 'CRPD', 'UN', 'GA', 'CH', 'EU', 'UK',
    'USA', 'ISO', 'IEC', 'W3C', 'WAI', 'ARIA', 'DOM', 'SSR', 'CSR', 'SSG', 'SPA',
    'PWA', 'SEO', 'A11Y', 'I18N', 'L10N', 'G11N', 'BIT', 'FOITT', 'FECOP',
    'MCP', 'EMBAG', 'APG', 'GOV', 'ELG', 'README', 'GLOSSARY', 'CHANGELOG', 'WORKBOOK',
    'CONTRIBUTING', 'LLM', 'VSR', 'SR', 'TTS', 'STT', 'UI', 'UX', 'OS', 'CPU', 'GPU',
    'RAM', 'SSD', 'HDD', 'IP', 'TCP', 'UDP', 'DNS', 'SSL', 'TLS', 'SSH', 'VPN', 'LAN',
    'WAN', 'NAT', 'DHCP', 'HTML', 'CSS', 'JS', 'TS', 'SQL', 'NOSQL', 'ORM', 'MVC',
    'MVP', 'CRUD', 'REST', 'GRAPHQL', 'GRPC', 'WEBSOCKET', 'WEBRTC', 'PWA', 'SPA',
    'SSR', 'CSR', 'SSG', 'ISR', 'JAMSTACK', 'CI', 'CD', 'CT', 'DEVOPS', 'SRE',
    'K8S', 'DOCKER', 'HELM', 'TERRAFORM', 'ANSIBLE', 'PROMETHEUS', 'GRAFANA',
    'ALL', 'CAPS', 'SARIF', 'JSON', 'YAML', 'TOML', 'INI', 'ENV', 'PATH', 'HOME',
    'TMP', 'TMPDIR', 'USER', 'SHELL', 'TERM', 'LANG', 'LC_ALL', 'EDITOR', 'VISUAL',
    'PWD', 'OLDPWD', 'SHLVL', 'UID', 'GID', 'PS1', 'PS2', 'PS3', 'PS4',
    'ERROR', 'WARNING', 'OKAY', 'INFO', 'RESULT', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW',
    'OK',
  ]);
  return abbreviations.has(word.toUpperCase());
}

/**
 * Helper: Get text replacement for Unicode symbol
 */
function getSymbolReplacement(symbol: string): string {
  return REPLACEMENTS[symbol] ?? ' [symbol] ';
}

/**
 * Helper: Get text replacement for emoji
 */
function getEmojiReplacement(emoji: string): string {
  return REPLACEMENTS[emoji] ?? ' [emoji] ';
}

/**
 * Rule: no-all-caps-words
 * Flags words in ALL CAPS (3+ chars) that screen readers spell out letter-by-letter
 */
export const noAllCapsWordsRule: Rule = {
  id: 'no-all-caps-words',
  name: 'No ALL CAPS Words',
  description: 'Screen readers often spell out ALL CAPS words letter-by-letter. Use title case instead.',
  category: 'text-content',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.allCapsWords.exec(content)) !== null) {
      const word = match[0];
      if (isCommonAbbreviation(word)) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-all-caps-words',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `ALL CAPS word "${word}" will be spelled out by screen readers`,
        suggestion: word.charAt(0) + word.slice(1).toLowerCase(),
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
  fix: (context: CheckContext, violation: Violation): string => {
    return violation.suggestion ?? violation.context;
  },
};

/**
 * Rule: no-unicode-symbols
 * Flags Unicode arrows, box-drawing, and other symbols screen readers skip
 */
export const noUnicodeSymbolsRule: Rule = {
  id: 'no-unicode-symbols',
  name: 'No Unicode Symbols',
  description: 'Unicode arrows (→←↑↓) and symbols are often skipped or misannounced by screen readers. Use text alternatives.',
  category: 'text-content',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.unicodeSymbols.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-unicode-symbols',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `Unicode symbol "${match[0]}" may not be announced by screen readers`,
        suggestion: getSymbolReplacement(match[0]),
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
  fix: (context: CheckContext, violation: Violation): string => {
    return violation.suggestion ?? '';
  },
};

/**
 * Rule: no-brackets-announced
 * Flags square brackets that screen readers announce as "left bracket / right bracket"
 */
export const noBracketsAnnouncedRule: Rule = {
  id: 'no-brackets-announced',
  name: 'No Announced Brackets',
  description: 'Square brackets [] are announced as "left bracket / right bracket" by screen readers. Use "Status: Done" format instead.',
  category: 'text-content',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.squareBrackets.exec(content)) !== null) {
      const before = content.slice(Math.max(0, match.index - 1), match.index);
      const after = content.slice(match.index + match[0].length, match.index + match[0].length + 1);
      if (before === ']' && after === '(') continue;
      if (before === '`' || after === '`') continue;

      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const linePrefix = content.slice(lineStart, match.index).trim();
      if (linePrefix === '' && (match[0] === '[x]' || match[0] === '[X]' || match[0] === '[ ]')) continue;
      if (match[0].startsWith('[^')) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-brackets-announced',
        severity: 'warning',
        file: filePath,
        line: lineNum,
        column,
        message: `Square brackets "${match[0]}" will be announced as "left bracket / right bracket"`,
        suggestion: 'Use "Status: Done" format instead of "[Done]"',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};

/**
 * Rule: no-emoji
 * Flags emoji characters
 */
export const noEmojiRule: Rule = {
  id: 'no-emoji',
  name: 'No Emoji',
  description: 'Emoji are inconsistently announced by screen readers. Use text labels instead.',
  category: 'text-content',
  defaultSeverity: 'error',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.emoji.exec(content)) !== null) {
      const lineNum = getLineNumber(content, match.index);
      const column = match.index - content.lastIndexOf('\n', match.index);

      violations.push({
        ruleId: 'no-emoji',
        severity: 'error',
        file: filePath,
        line: lineNum,
        column,
        message: `Emoji "${match[0]}" may not be announced correctly by screen readers`,
        suggestion: getEmojiReplacement(match[0]),
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
  fix: (context: CheckContext, violation: Violation): string => {
    return violation.suggestion ?? '';
  },
};

/**
 * Rule: no-parentheses-announced
 * Flags parentheses in headings/labels
 */
export const noParenthesesAnnouncedRule: Rule = {
  id: 'no-parentheses-announced',
  name: 'No Announced Parentheses in Headings',
  description: 'Parentheses in headings are announced and can be confusing. Use dash or colon instead.',
  category: 'text-content',
  defaultSeverity: 'warning',
  check: (context: CheckContext): Violation[] => {
    const violations: Violation[] = [];
    const { content, lines, filePath } = context;

    let match;
    while ((match = PATTERNS.parentheses.exec(content)) !== null) {
      const lineStart = content.lastIndexOf('\n', match.index) + 1;
      const line = content.slice(lineStart, content.indexOf('\n', match.index));
      if (!line.trimStart().startsWith('#')) continue;

      const lineNum = getLineNumber(content, match.index);
      const column = match.index - lineStart;

      violations.push({
        ruleId: 'no-parentheses-announced',
        severity: 'warning',
        file: filePath,
        line: lineNum,
        column,
        message: `Parentheses "${match[0]}" in heading will be announced by screen readers`,
        suggestion: 'Use dash (—) or colon (:) instead',
        context: lines[lineNum - 1]?.trim() ?? '',
      });
    }

    return violations;
  },
};