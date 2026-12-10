# AGENTS.md — @bit-a11y/a11y-quality

> **Context**: Frontend CoP Project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)  
> **Last updated**: 2026-12-07

---

## 1. Core Principles (Non-Negotiable)
- no commit without asking
- terminology is user-friendly and self-explanatory
- no skipping tests

### Accessibility First
- **Default = screenreader-accessible**. Icon-friendly only as opt-in (`--icon-friendly`).
- No Unicode arrows, emoji, or symbols in source code or generated output.
- Line length ≤ 80 characters. Explicit text labels instead of color/symbols.
- WCAG 2.2 AA (55 criteria, `wcag22-aa` profile) is baseline — extends
  eCH-0059 V3 (WCAG 2.1 AA, 50 criteria, `ech0059-v3` profile).

### Deterministic Only
- **No LLM hallucinations**. All checks are deterministic scripts.
- Every legal statement **must** cite source, paragraph, date.
- EARL 1.0 JSON-LD = Single Source of Truth for all test results.

### Human Testing Required
- Automation **never replaces** manual testing with paid disabled experts.
- Four-Test-Type Model:
  - **Automated Test Generation**: Automated (axe/Playwright) — every commit (CI)
  - **Regression AT Tests**: Automated Screenreader (Guidepup: NVDA/VoiceOver/Orca) — nightly
  - **Manual Dev Tests**: Developers — every sprint/feature (DoD + User Journey: keyboard, zoom 200%, forms, headings, links, reduce motion, complete flow)
  - **Manual AT Tests**: Paid disabled experts — per feature/release (acceptance-critical, defined in DoD)
- Fair compensation, own devices, flexible scheduling — ethically binding.

### Fact-Check Enforcement
- `fact-check.ts` validates **every** claim against EARL data.
- Uncheckable claims are flagged (hallucination detection).

---

## 2. Project Context

| Aspect | Detail |
|--------|--------|
| **Organization** | BIT/FOITT (Swiss Federal Office of IT) |
| **Community** | Frontend CoP (Community of Practice) |
| **Jira** | FECOP-19 |
| **Legal Scope** | Federal, Canton, Municipality, Public Enterprise, Private |
| **Key Laws** | BehiG, EMBAG, DigiV (SR 172.019.1), W013 v1.0 (2026-01-01), eCH-0059 V3, cantonal laws |

---

## 3. Architecture Overview

```
packages/
├── a11y-quality/           # Main package (exports all skills)
│   ├── src/
│   │   ├── types.ts        # EARL, WCAG, Legal types
│   │   ├── wcag-criteria.ts # 57 active + 1 removed (4.1.1)
│   │   └── index.ts        # Main exports
│   ├── skills/
│   │   ├── shared/         # EARL builders, WCAG mappings, config, i18n, utils
│   │   ├── writing-a11y-tests/
│   │   ├── checking-screen-reader-support/
│   │   ├── writing-manual-sr-scripts/
│   │   ├── recording-a11y-results/
│   │   ├── explaining-a11y-results/
│   │   ├── validating-a11y-output/
│   │   ├── advising-a11y-obligations/
│   │   ├── auditing-accessibility/
│   │   ├── fetching-wcag-source/
│   │   ├── accessible-cli-output/
│   │   └── accessible-story-writer/
│   ├── scripts/            # ci/ (gate), eval/ (evals), cli/ (CLI tools), test/
│   └── references/         # Legal docs, methodology, limits, eval-baseline/ (Belege)
├── fedlex-lookup/          # Fedlex MCP Skill (SRU/REST/SPARQL, 17 tests)
└── agents/
    ├── a11y-auditor.md             # Subagent spec (pending)
    └── accessible-story-writer.md  # Subagent spec
```

### 11 MCP Skills

| # | Skill | Purpose |
|---|-------|---------|
| 1 | `writing-a11y-tests` | Generate tests from components/journeys |
| 2 | `checking-screen-reader-support` | Real SR regression (NVDA/VO/Orca via Guidepup) |
| 3 | `writing-manual-sr-scripts` | Human-executable SR test scripts |
| 4 | `recording-a11y-results` | EARL creation, merge, coverage, suppressions |
| 5 | `explaining-a11y-results` | Fact-checked explanations from EARL |
| 6 | `validating-a11y-output` | 12 validation rules (ALL CAPS, brackets, emoji, etc.) |
| 7 | `advising-a11y-obligations` | Legal obligations via Fedlex (BehiG, W013, cantonal) |
| 8 | `auditing-accessibility` | Orchestrates full audits (8 phases) |
| 9 | `fetching-wcag-source` | Fetches/verifies WCAG source from w3c/wcag |
| 10 | `accessible-cli-output` | Enforces screenreader-accessible CLI output |
| 11 | `accessible-story-writer` | Story analysis -> journey.json (B2, three-tier DoD) |

---

## 4. Development Rules

### Code & Comments
- **Language**: English (code, comments, docs). German legal refs must be cited.
- **Types**: Strict TypeScript, `verbatimModuleSyntax`, no `any`.
- **Exports**: Barrel files via `index.ts`, explicit re-exports.
- **Dependencies**: Workspace protocols (`file:../shared`), no floating versions.

### Legal References
```
✅ BehiG Art. 8 (SR 151.3) — Reasonable accommodations
✅ W013 2.3.1.1 (2026-01-01) — WCAG 2.1 AA for websites
❌ "The law requires..." without citation
```

### Accessibility of Output
```bash
# Default (screenreader-friendly)
Check page 3 of 12: /contact
Error: Rule color-contrast, WCAG 1.4.3 AA, Element #submit
Result: 12 violations, 3 critical. Report: report.html

# Opt-in (icon-friendly)
npx tsx script.ts --icon-friendly
```

**Note**: Use Title Case (`Error:`, `Warning:`, `Okay:`) — not ALL CAPS. All-caps words are often spelled out character-by-character by screen readers (treated as acronyms).

### Testing Commands
```bash
npm run build           # TypeScript compile
npm run test            # Vitest
npm run lint            # ESLint
npm run eval:act        # ACT test cases
npm run eval:seeded     # Seeded error pages
npm run fact-check      # Validate explanations against EARL
```

### Accessible CLI Output Commands (Skill 10)
```bash
# Validate output
npx accessible-cli-output validate --file output.log

# Format findings
npx accessible-cli-output format-finding --rule color-contrast --wcag 1.4.3 --level AA --element "#submit" --url "https://example.ch" --severity critical

# Format progress
npx accessible-cli-output format-progress --current 3 --total 12 --url "https://example.ch/kontakt"

# Format summary
npx accessible-cli-output format-summary --total 12 --critical 3 --high 4 --medium 3 --low 2 --report report.html

# Generate reports
npx accessible-cli-output json --input findings.json --output report.json
npx accessible-cli-output html --input findings.json --output report.html

# Output schema documentation (Recommendation 3: Document output structure)
npx accessible-cli-output output-schema --list
npx accessible-cli-output output-schema --schema finding
npx accessible-cli-output output-schema --schema jsonReport

# Environment
npx accessible-cli-output detect-tty
npx accessible-cli-output env-color-prefs
```

---

## 5. Key Files to Know

| File | Purpose |
|------|---------|
| `src/wcag-criteria.ts` | Re-exports `@bit-a11y/a11y-quality-shared` (single source of truth); WCAG 2.2 AA baseline = 55 criteria |
| `skills/shared/src/wcag/axe-tags.ts` | WCAG → axe-core tag mapping |
| `skills/shared/src/earl/builders.ts` | EARL 1.0 JSON-LD builders |
| `scripts/cli/fact-check.ts` | Validates all claims against EARL |
| `references/legal-ch-bund.md` | Federal law mappings with citations |
| `WORKBOOK.md` | Project status, priorities, decisions |

---

## 6. Common Pitfalls to Avoid

| ❌ Don't | ✅ Do |
|----------|-------|
| `npm install` | `npm ci` (exact lockfile, native bindings) |
| Unicode arrows (→, ←, ⚠) | Text labels (`Error:`, `Warning:`, `Okay:`) — Title Case, not ALL CAPS |
| Emoji in output | `--icon-friendly` flag for opt-in |
| Spinner/Animation | Static progress lines |
| Tables in terminal | `Label: Value` per line |
| Legal statements without citation | Cite source, paragraph, date |
| `4.1.1` in AA baseline | Respect `removedIn: '2.2'` |

---

## 7. Contribution Workflow

1. **Issue first** — Clarify scope before implementation
2. **Smallest change** — Correctness over minimalism
3. **Reuse existing** — Shared utilities, patterns, types
4. **Test** — `npm run build && npm run test && npm run lint`
5. **Legal review** — For new laws/articles: Fedlex check
6. **Accessibility review** — Output tested with screenreader

### Code of Conduct
- **Contributor Covenant 2.1** + Mozilla Enforcement Ladder
- Pronouns: dey/dem (DE), they/them (EN) for Nik
- No gendered nouns for persons

---

## 8. Environment & Build

```bash
# Node >= 20
# npm ci installs exactly from package-lock.json
# Note: this repo has no post-checkout hook; run npm ci manually
# after clone/branch switch.

# If build fails (native bindings):
npm ci
# Then analyze error
```

---

## 9. Quick Reference: WCAG Baselines

```
wcag22-aa (55 criteria, BIT/FOITT baseline)
Perceivable (20):  1.1.1, 1.2.1–1.2.5, 1.3.1–1.3.5, 1.4.1–1.4.5,
                   1.4.10–1.4.13
Operable (20):     2.1.1, 2.1.2, 2.1.4, 2.2.1, 2.2.2, 2.3.1,
                   2.4.1–2.4.7, 2.4.11, 2.5.1–2.5.4, 2.5.7, 2.5.8
Understandable (13): 3.1.1, 3.1.2, 3.2.1–3.2.4, 3.2.6,
                   3.3.1–3.3.4, 3.3.7, 3.3.8
Robust (2):        4.1.2, 4.1.3
Removed:           4.1.1 Parsing (obsolete in 2.2)

ech0059-v3 (50 criteria, WCAG 2.1 AA, includes 4.1.1)
Perceivable (20), Operable (17), Understandable (10), Robust (3)
```

---

## 10. Current Priorities (from WORKBOOK.md)

1. **Skill 8**: Integration testing with real skill implementations
2. **Skill 10**: Integrate with `validating-a11y-output` + apply to all CLI scripts
3. **Subagent `a11y-auditor`**: End-to-end automation
4. **Integration Tests**: ACT test cases + seeded error pages
5. **CI/CD Pipeline**: Three-tier automation (GitHub Actions)
6. **CONTRIBUTING.md**: Contribution guidelines with CoC 2.1

---

## 11. Agent Behavior Expectations

When working in this repo:
- **Verify facts** before stating — check `src/`, `references/`, `WORKBOOK.md`
- **No assumptions** about legal scope — ask if unclear
- **Accessibility by default** — every output change must pass `accessible-cli-output` validation
- **Deterministic scripts** — no LLM-generated test logic
- **Legal precision** — "Art. 8 BehiG (SR 151.3)" not "the disability equality act"
- **German pronouns** for Nik: dey/dem/deren
- **English** for code/commits/docs
- **Chat output** can be German or English as requested
- **No hardcoded paths** — use relative paths from project root (`import.meta.url`, `__dirname`, `process.cwd()`) or workspace-relative imports; never absolute paths like `/home/...`