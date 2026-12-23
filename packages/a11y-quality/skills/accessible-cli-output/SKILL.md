---
name: accessible-cli-output
description: Formats and validates screenreader-accessible CLI output with linear flat text, Title Case labels, and optional icon mode, avoiding emoji, tables, spinners, and color-only meaning.
---
# Skill: accessible-cli-output

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/accessible-cli-output

---

## Purpose

Enforces **screenreader-accessible CLI output** across all BIT/FOITT accessibility tooling. Based on empirical research (Sampath et al., CHI 2021, 12 participants) and industry practice (GitHub CLI, Google gdcloud, Claude Code).

**Core Principle**: Linear, flat text stream — no redraws, no ASCII art, no meaning conveyed only through color/symbols.

---

## Research Basis

| Source | Type | Key Finding |
|--------|------|-------------|
| [1] Sampath et al., CHI 2021 | Empirical study (n=12) | Silent commands cause confusion; users duplicate resources; tables not recognized; copy output to editors |
| [2] GitHub Blog 2025 | Vendor documentation | Replaced spinners with static text "Working…"; `GH_SPINNER_DISABLED` env var |
| [3] clig.dev | Guidelines (disputed) | Recommends emoji/ASCII art — **contradicts accessibility** |
| [4] no-color.org | Standard | `NO_COLOR`, `CLICOLOR=0`, `TERM=dumb` |
| [5] Google gdcloud | Vendor documentation | Line-per-finding format: `Label: Wert` |
| [6] WCAG2ICT 2025 | W3C Group Note | SC 1.4.1 applies to non-web software |
| [7] Claude Code Accessibility | Vendor documentation | Line-per-result, no redraws, numbered menus |
| [8] Pope Tech 2026 | Article | Emoji read as Unicode names, verbose |
| [9] Blinux 2018 | Community report | Users copy long output to editors |
| [10] xogium / Windows Terminal #13666 | Blog + Issue | TUIs redraw → screenreader announces "blank" or wrong changes |
| [11] clig.dev Issue #103 | Open issue | Emoji/ASCII art dispute, privacy concerns for `USING_SCREENREADER` |

---

## Enforcement Rules (Design Guidance)

| # | Rule | Rationale | Implementation |
|---|------|-----------|----------------|
| **1** | **No spinners/animations/in-place updates** | Spinner read as garbage chars [1][2] | `isTTY()` check → static lines only |
| **2** | **Progress always reported, even on success** | Silence = uncertainty [1] | Every step: `Check page 3 of 12: /contact` |
| **3** | **No framed tables / no ASCII art** | Screenreaders don't recognize terminal tables [1] | Flat lines: `Label: Value` |
| **4** | **No meaning via color/emoji only** | Emoji = verbose Unicode names [8]; SC 1.4.1 [6] | Prefix: `Error:`, `Warning:`, `Okay:` |
| **5** | **Most important info at end** | Cursor position = fastest SR access [3] | `Result: 12 violations, 3 critical. Report: report.html` |
| **6** | **Long output → file export (JSON/HTML)** | Users copy to editors [1][9]; study recommends HTML/CSV | `--json`, `--html`, EARL output |
| **7** | **Errors: plain language + next step** | No jargon [1][3] | `Error: Selector #submit not found. Check the HTML.` |
| **8** | **Color opt-out via env vars** | `NO_COLOR`, `TERM=dumb`, `--no-color`, `CLICOLOR=0` [2][4] | 16 ANSI colors only, user-configurable |
| **9** | **Interactive menus = numbered list + digit input** | Arrow-key menus redraw → SR confusion [10][7] | `1) Option A\n2) Option B\nChoose (1-2):` |

---

## Contradictions & Decisions

| Conflict | Decision |
|----------|----------|
| clig.dev recommends emoji/ASCII art [3] | **Default = text-only**; emoji only as opt-in decoration |
| Global `USING_SCREENREADER` env var [11] | **Privacy risk** — use tool-specific flag `--screen-reader` + `BIT_A11Y_SR_MODE` |

---

## Output Format Specification

### Standard Mode (Default = Accessible)

```
Check page 3 of 12: /contact
Check page 4 of 12: /imprint
Error: Rule color-contrast, WCAG 1.4.3 AA, Element #submit, Page /contact
Warning: Rule heading-order, WCAG 1.3.1 A, Element h2, Page /imprint
Okay: Rule image-alt, WCAG 1.1.1 A, Page /contact
Result: 12 violations, 3 critical. Report: report.html
```

### JSON Export (`--json`)

```json
{
  "summary": { "total": 12, "critical": 3, "high": 4, "medium": 3, "low": 2 },
  "results": [
    { "rule": "color-contrast", "wcag": "1.4.3", "level": "AA", "element": "#submit", "url": "/kontakt", "severity": "critical" }
  ]
}
```

### HTML Export (`--html`)

Real headings (`<h1>`–`<h3>`), proper table markup (`<table>`/`<th>`/`<td>`), navigable by screenreader.

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `validate_output` | Check text/stdout against the shared validation rules implemented in the tool |
| `format_finding` | Format single finding as accessible line |
| `format_progress` | Format progress line (step/total) |
| `format_summary` | Format final summary line |
| `detect_tty` | Check if stdout is TTY (for animation decisions) |
| `get_env_color_prefs` | Read `NO_COLOR`, `CLICOLOR`, `TERM`, `BIT_A11Y_SR_MODE` |
| `generate_json_report` | Convert findings to JSON |
| `generate_html_report` | Convert findings to accessible HTML |
| `get_output_schema` | Get JSON Schema for output structures (Recommendation 3) |
| `validate_cli_output` | Legacy alias exposed by the server; prefer `validate_output` |

---

## CLI Usage

```bash
# Validate CLI output
npx tsx accessible-cli-output validate --file output.log

# Format a finding
npx tsx accessible-cli-output format-finding \
  --rule color-contrast --wcag 1.4.3 --level AA \
  --element "#submit" --url "/kontakt" --severity critical

# Format progress
npx tsx accessible-cli-output format-progress --current 3 --total 12 --url "/kontakt"

# Format summary
npx tsx accessible-cli-output format-summary \
  --total 12 --critical 3 --high 4 --medium 3 --low 2 \
  --report report.html

# Opt-in icon-friendly output (text icons like [Pass], [Fail])
npx tsx accessible-cli-output format-summary --total 0 --critical 0 \
  --high 0 --medium 0 --low 0 --icon-friendly

# Screenreader-friendly output (same as BIT_A11Y_SR_MODE=1)
npx tsx accessible-cli-output format-summary --total 0 --critical 0 \
  --high 0 --medium 0 --low 0 --screen-reader

# No color output (same as NO_COLOR=1)
npx tsx accessible-cli-output format-summary --total 0 --critical 0 \
  --high 0 --medium 0 --low 0 --no-color

# Generate JSON report
npx tsx accessible-cli-output json --input findings.json --output report.json

# Generate HTML report
npx tsx accessible-cli-output html --input findings.json --output report.html

# Output schema documentation (Recommendation 3: Document output structure)
npx tsx accessible-cli-output output-schema --list
npx tsx accessible-cli-output output-schema --schema finding
npx tsx accessible-cli-output output-schema --schema jsonReport
```

---

## Integration Points

| Consumer | Purpose |
|----------|---------|
| `validating-a11y-output` | Shares validation engine rules |
| All CLI scripts (`run-checks.ts`, `record-earl.ts`, etc.) | Use `format_finding`, `format_progress`, `format_summary` |
| `fact-check.ts` | Exports JSON/HTML per Rule 6 |
| CI/CD | Enforces accessible output in pipeline logs |

---

## Configuration

```typescript
interface AccessibleCLIConfig {
  // Default: true (accessible by default)
  screenReaderMode: boolean;
  // Force text-only even if TTY
  forceTextOnly: boolean;
  // Opt-in for deterministic text icons like [Pass], [Fail] (default: 'none')
  iconMode: 'none' | 'text';
  // Prefix labels (can be localized) — Title Case, not ALL CAPS (prevents SR spelling)
  labels: {
    error: 'Error:';
    warning: 'Warning:';
    ok: 'Okay:';
    info: 'Info:';
  };
  // Progress template
  progressTemplate: 'Check page {current} of {total}: {url}';
  // Summary template
  summaryTemplate: 'Result: {total} violations, {critical} critical. Report: {reportPath}';
}
```

---

## Environment Variables

| Variable | Effect |
|----------|--------|
| `NO_COLOR` | Disable all color (per no-color.org) |
| `CLICOLOR=0` | Disable color (per clig.dev) |
| `TERM=dumb` | Disable color/animation (signals basic terminal → tools disable color/animations) |
| `BIT_A11Y_SR_MODE=1` | Force screenreader mode for this toolkit |
| `--screen-reader` | CLI flag, same effect as `BIT_A11Y_SR_MODE=1` (text-only, no color) |
| `--no-color` | CLI flag, same effect as `NO_COLOR=1` (disables color output) |

---

## Testing

| Test | Description |
|------|-------------|
| Unit: `formatFinding()` | Returns line with prefix, rule, WCAG, element, URL |
| Unit: `validateOutput()` | Catches spinner, emoji-only, table markup |
| E2E: `run-checks.ts` output | Full pipeline output passes the shared validation rules |
| E2E: `--json` export | Valid JSON with required fields |
| E2E: `--html` export | Valid HTML with headings, proper tables |
| Manual: Screenreader test | NVDA/VO/Orca read output linearly without confusion |

---

## References

- [1] Sampath, Merrick, Macvean: *Accessibility of Command Line Interfaces*, CHI 2021
- [2] GitHub Blog: *Building a more accessible GitHub CLI* (2025)
- [3] clig.dev: *Command Line Interface Guidelines*
- [4] no-color.org
- [5] Google gdcloud: *Accessibility features*
- [6] W3C: *WCAG2ICT* (2025)
- [7] Claude Code: *Use with a screen reader*
- [8] Pope Tech: *Emojis and screen readers* (2026)
- [9] Blinux-Mailingliste: *Screen reader advice for a Linux sysadmin* (2018)
- [10] xogium: *The text mode lie* + Windows Terminal #13666
- [11] clig.dev Issue #103