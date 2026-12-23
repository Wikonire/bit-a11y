---
name: validating-a11y-output
description: Validates code, documentation, CLI output, and generated artifacts against configurable plain-language and screenreader-friendly rules, with safe auto-fix and console, JSON, or SARIF output.
---
# Skill: validating-a11y-output

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/validating-a11y-output

---

## Purpose

Validates that **code, documentation, CLI output, and generated artifacts** follow accessibility best practices for screen reader users.

This skill enforces the same rules we apply to our own toolkit output:
- No ALL CAPS words (screen readers spell them out)
- No brackets/parentheses that get announced
- No Unicode symbols/emoji that screen readers skip or misannounce
- Line length limits for readable wrapping
- Explicit text labels instead of icons/symbols
- Heading structure for navigation

---

## Triggers

| Trigger | Context |
|---------|---------|
| **Pre-commit** | Validate changed files before commit |
| **CI Pipeline** | Check all docs, scripts, generated output |
| **Release** | Validate CHANGELOG, README, generated reports |
| **Skill Output** | Validate other skills' generated artifacts |

---

## Capabilities

### 1. File Validation
- Markdown (`.md`) — docs, CHANGELOG, README, SKILL.md
- TypeScript/JS (`.ts`, `.js`) — comments, console.log strings
- JSON/YAML — CLI output, config, EARL reports
- CLI help text — `--help` output from all skills

### 2. Rule Categories (core rules; implementation defines 18 rules)

#### A. Text Content Rules
| Rule ID | Description | Severity |
|---------|-------------|----------|
| `no-all-caps-words` | Words in ALL CAPS (3+ chars) that screen readers spell out | error |
| `no-unicode-symbols` | Arrows (→←↑↓), emoji, box-drawing chars | error |
| `no-brackets-announced` | Square brackets `[]` that SRs announce as "left/right bracket" | warning |
| `no-emoji` | Emoji characters | error |
| `no-parentheses-announced` | Parentheses `()` in headings/labels | warning |

#### B. Structure Rules
| Rule ID | Description | Severity |
|---------|-------------|----------|
| `heading-hierarchy` | Headings must not skip levels (h1 → h3) | error |
| `heading-descriptive` | Headings must be descriptive, not generic | warning |
| `line-length-80` | Lines > 80 chars (harder for SR review cursor) | warning |
| `explicit-labels` | Icons/symbols must have text label alternative | error |

#### C. Output-Specific Rules
| Rule ID | Description | Severity |
|---------|-------------|----------|
| `cli-no-progress-spinner` | Spinners/animations not announced by SR | error |
| `cli-explicit-status` | Status messages must use explicit text (not icons) | error |
| `markdown-no-html` | Raw HTML bypasses Markdown semantics | warning |

### 3. Auto-Fix (where safe)
- Replace common Unicode arrows with text (`→` → `to`, `←` → `from`)
- Replace ALL CAPS with title case (`DONE` → `Done`)
- Remove emoji and Unicode symbols
- Heading-level and line-wrapping auto-fix are not implemented

### 4. Output Formats
- **Console** — Human-readable summary with file:line references
- **JSON** — Machine-readable for CI integration
- **SARIF** — IDE integration (VS Code, GitHub Actions)

---

## Inputs

```typescript
interface ValidateInput {
  paths: string[];                    // Files or glob patterns (directories are not expanded automatically)
  rules?: RuleConfig[];               // Override rule severity
  fix?: boolean;                      // Auto-fix safe violations
  format?: 'console' | 'json' | 'sarif';
  ignorePatterns?: string[];          // Glob patterns to ignore
}

interface RuleConfig {
  id: string;
  severity: 'error' | 'warning' | 'off';
}

interface ValidateOutput {
  summary: {
    filesChecked: number;
    errors: number;
    warnings: number;
    fixed: number;
  };
  violations: Violation[];
}

interface Violation {
  ruleId: string;
  severity: 'error' | 'warning';
  file: string;
  line: number;
  column: number;
  message: string;
  suggestion?: string;                // Auto-fix suggestion
  context: string;                    // Code snippet
}
```

---

## Default Rule Set

```json
{
  "rules": {
    "no-all-caps-words": "error",
    "no-unicode-symbols": "error",
    "no-brackets-announced": "warning",
    "no-emoji": "error",
    "no-parentheses-announced": "warning",
    "heading-hierarchy": "error",
    "heading-descriptive": "warning",
    "line-length-80": "warning",
    "explicit-labels": "error",
    "cli-no-progress-spinner": "error",
    "cli-explicit-status": "error",
    "markdown-no-html": "warning"
  }
}
```

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `validate_content` / `validate_output` | Validates files against accessibility rules |
| `get_rules` | Returns all available rules with descriptions |
| `fix_violations` | Applies safe auto-fixes to files |
| `validate_cli_help` | Not implemented and unregistered; direct calls report `not_run` |

---

## Example Usage

```bash
# Validate all docs
npx tsx validate-a11y-output validate --paths docs/ README.md CHANGELOG.md

# Validate with auto-fix
npx tsx validate-a11y-output validate --paths . --fix

# Get SARIF for GitHub Actions
npx tsx validate-a11y-output validate --paths . --format sarif > results.sarif
```

---

## Integration Points

| Integration | Purpose |
|-------------|---------|
| **Pre-commit hook** | Catch violations before commit |
| **CI Pipeline** | Fail build on errors |
| **Skill Development** | Validate generated output from other skills |
| **Release Process** | Validate CHANGELOG, README before publish |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@bit-a11y/a11y-quality-shared` | File utilities, config system |
| `markdownlint` | Markdown parsing (or custom) |
| `typescript` | TS/JSDoc parsing for comments |

---

## References

- [NVDA Review Cursor Guide](https://www.nvaccess.org/files/nvda/documentation/userGuide.html#ReviewingText)
- [JAWS Virtual Cursor](https://www.freedomscientific.com/training/jaws/)
- [WCAG 2.2 Understanding Docs](https://www.w3.org/WAI/WCAG22/Understanding/)
- [BIT/FOITT Internal: Screenreader Output Guidelines](#)