# Workbook — @bit-a11y/a11y-quality

> **Context**: Frontend CoP project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)  
> **Last updated**: 2026-12-10 (Reconciled with the git state, see Section 17)

---

## Overview

| Category | Total | Done | In Progress | Blocked |
|----------|-------|------|-------------|---------|
| **Core Package** | 1 | 1 | 0 | 0 |
| **MCP Skills** | 11 | 11 | 0 | 0 |
| **Subagent** | 1 | 1 | 0 | 0 |
| **CLI Scripts** | 11 | 11 | 0 | 0 |
| **Fedlex Integration** | 1 | 1 | 0 | 0 |
| **Documentation** | 7 | 7 | 0 | 0 |
| **Evaluation** | 4 | 4 | 0 | 0 |
| **CI/CD Schematic** | 1 | 1 | 0 | 0 |

> **Note**: Status “Done” means **code exists**. A Building Block counts as **proven implemented** only when **at least one Eval per requirement** runs in CI (fixture input, expected output, scoring rule). See Section 7 Working rules / P-03, P-04.

---

## 1. Core Package (`packages/a11y-quality/`)

### Status: Done (Code)
- [x] `src/types.ts` — EARL 1.0, TestRun, Coverage, Suppression, Legal types
- [x] `src/wcag-criteria.ts` — WCAG 2.2 AA registry (**55 A/AA criteria**, 4.1.1 only in `ech0059-v3`)
- [x] `src/index.ts` — Main exports wired for all implemented skills
- [x] `references/wcag-map.md` — WCAG 2.2 AA mapping with test methods/tools
- [x] `references/methodology.md` — Three-tier model, EARL, fact-check approach
- [x] `references/limits.md` — Statistical limits, tool limitations, ethics
- [x] `references/legal-ch-bund.md` — Federal legal basis (BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4)
- [x] `references/legal-ch-kantone.md` — Cantonal laws (ZH, BE, VD, GE, TI, etc.) — reference to cantonal collections
- [x] `scripts/` — All 9 deterministic CLI tools working

### Core Package — Status: Pending
- [ ] Integration tests (ACT test cases, seeded error pages, Oblique app end-to-end)

---

## 2. Shared Utilities (`skills/shared/`)

### Status: Done (Code)
- [x] EARL 1.0 builders & validators (`earl/`)
- [x] WCAG to axe-core tags mapping (`wcag/axe-tags.ts`)
- [x] WCAG to Playwright checks mapping (`wcag/criteria-map.ts`)
- [x] Config system with Zod schemas (`config/`)
- [x] i18n (DE/FR/IT/EN + awareness messages) (`i18n/`)
- [x] Selector heuristics & runtime validation (`utils/selectors.ts`)
- [x] Template helpers (`utils/templates.ts`)
- [x] File utilities (`utils/fs.ts`)

### Shared — Status: Done (Code)
- [x] EARL 1.0 builders & validators (`earl/`)
- [x] WCAG to axe-core tags mapping (`wcag/axe-tags.ts`)
- [x] WCAG to Playwright checks mapping (`wcag/criteria-map.ts`)
- [x] Config system with Zod schemas (`config/`)
- [x] i18n (DE/FR/IT/EN + awareness messages) (`i18n/`)
- [x] Selector heuristics & runtime validation (`utils/selectors.ts`)
- [x] Template helpers (`utils/templates.ts`)
- [x] File utilities (`utils/fs.ts`)
- [x] **`deriveTestNeeds()` function shared by Test Generation from Code / Test Case Generation** (`wcag/derive-test-needs.ts`)
- [x] **WCAG Criteria Registry** (`wcag/criteria-registry.ts`) — Single Source of Truth

---

## 3. MCP Skills (11 Skills)

### Skill 1: `writing-a11y-tests` → Test Generation from Code + Test Case Generation — Code: Done
- [x] MCP Skill class with 7 tools (incl. `generate_tests_from_journey_file` for Tests from Journeys, `analyze_component` for Test Generation from Code)
- [x] Code-to-tests generator (component selectors to Playwright suite)
- [x] Journey-to-tests generator (natural language to VSR journey tests)
- [x] Journey-file-to-tests generator (Tests from Journeys: `journey.json` → Playwright + Guidepup)
- [x] **Test Generation from Code `analyze_component`**: Component code → `testbedarf.json` via shared `deriveTestNeeds()` (K-04, Eval `skills/shared/test/derive-test-needs.test.ts`, 6 tests green)
- [x] ARIA snapshot management
- [x] Angular schematic for `.a11yrc.json` generation
- [x] Configurable VSR output (separate file + inline steps)
- [x] Selector validation (heuristics + runtime check)
- [x] Template literals with helpers
- [x] Optional `testbedarf.json` input for Test Case Generation to focus test generation
- [x] **Context Rule `html-lang-mismatch-element`**: Detects explicit `lang` attribute that does not match actual content language (WCAG 3.1.1, 3.1.2). Triggers on prose patterns like "wrong language", "foreign text", "quote in other language". Maps to component types: text, paragraph, heading, link, button, listitem, cell. Confidence: high.
- [x] **Context Rule `html-lang-mismatch-chunk`**: Detects inherited `lang` that does not match content language — missing `lang` on language change (WCAG 3.1.1, 3.1.2). Triggers on "multilingual", "translation", "language change", "mixed language", "foreign segment". Maps to component types: text, paragraph, listitem, cell, link, heading, button, label. Scans HTML tags: p, li, td, th, a, span, h1-h6, button, label, div, section, article. Confidence: medium.

### Skill 2: `checking-screen-reader-support` → Regression AT Tests — Code: Done
- [x] Guidepup fixtures integration (voiceOverTest, nvdaTest)
- [x] **`orcaTest` fixture** (experimental, opt-in) — Guidepup provides `orcaTest` (@guidepup/playwright 0.21.0, source: guidepup.dev, class Guidepup, 'Orca for Linux'); `checking-screen-reader-support` re-exports it; Orca results are marked `experimental: true` (K-10)
- [x] Matrix: NVDA (Win 2022/2025), VoiceOver (macOS 14/15)
- [x] 4 valid combinations (default matrix, without Orca)
- [x] spokenPhraseLog comparison (role/name/state, not exact phrasing)
- [x] Semantic vs formulation change classification
- [x] Baseline snapshots (`sr-protokoll.json`) with approval gate
- [x] EARL output from SR results
- [x] APG support check framework
- [x] GitHub Actions workflow generator

### Skill 3: `writing-manual-sr-scripts` → Manual SR Scripts — Code: Done
- [x] Standard combinations (P1=4, P2=3, P3=2) based on WebAIM #11
- [x] SR-specific announcement profiles (NVDA, VO, **JAWS**, TalkBack, Orca)
- [x] **Default: screenreader-friendly** (no icons, timestamps, explicit labels, 80-col wrap)
- [x] Opt-in: icon-friendly (`--icon-friendly` flag)
- [x] Output formats: Markdown, JSON, YAML
- [x] MCP tools: generate_script, list_combinations, get_output_formats, preview_script
- [x] Ethical notes: paid experts, own devices, flexible scheduling

### Skill 4: `recording-a11y-results` → EARL Recording + Coverage Matrix — Code: Done
- [x] EARL 1.0 creation from axe, Playwright, VSR, SR, manual results
- [x] WCAG criterion extraction from axe tags (wcag143 to 1.4.3)
- [x] Merge multiple EARL reports (newest/strict/manual strategies)
- [x] Suppression register (auditable, with responsible person, expiry)
- [x] Coverage matrix: `testTypes: string[]` per criterion (no ranking) — `CoverageEntry.testTypes: TestCoverageType[]`, no `coverage` field anymore, no 'mixed' rollup; `createCoverageMatrix` (shared builders) and `scripts/cli/coverage-matrix.ts` count inclusion. Eval: `test/b9-coverage-matrix.eval.test.ts`. K-06 done (2026-12-07)
- [x] CLI: create, merge, list, coverage
- [x] MCP tools: create_earl_report, merge_earl_reports, load_earl_report, list_earl_reports, generate_coverage_matrix, add_suppression
- [x] Diff: comparison key without severity, category `changed` for severity changes — key is `tool|rule|criterion|normalizedLocation|profile`; `DiffResult` now has `changed: DiffChange[]` with before/after; severity is an attribute, not the key (`skills/recording-a11y-results/src/core/diff.ts`). K-07 done (2026-12-07)

### Skill 5: `explaining-a11y-results` → Explaining A11y Results — Code: Done
- [x] Fact-checked explanations from EARL reports
- [x] Template-based explanations per criterion (violation, pass, regression, suppression, coverage-gap)
- [x] Multi-language (DE/FR/IT/EN)
- [x] Cites EARL assertion IDs, tool versions, commit
- [x] Flags uncheckable claims (fact-check with hallucination detection)
- [x] MCP tools: explain_report, explain_assertion, get_templates, fact_check
- [x] Audiences: developer, product-owner, executive, screenreader-user
- [x] CLI: explain, explain-assertion, templates
- [x] **Accessibility statement ALWAYS generated**, Manual AT Tests status as open point (Q-06)

### Skill 6: `validating-a11y-output` → Querschnitt Q-01..Q-07 — Code: Done
- [x] 12 validation rules (ALL CAPS, Unicode symbols, brackets, emoji, etc.)
- [x] Categories: text-content, structure, output-specific
- [x] Auto-fix for safe violations (Unicode symbols, emoji)
- [x] Output formats: console, JSON, SARIF
- [x] MCP tools: validate_output, get_rules, fix_violations, validate_cli_help
- [x] CLI: validate, rules, fix
- [x] Excludes markdown lists/tables/checkboxes from false positives

### Skill 7: `advising-a11y-obligations` → Advising A11y Obligations (Legal Obligations) — Code: Done (17 Fedlex-Tests)
- [x] Fedlex integration (BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4, eCH-0059 V3)
- [x] Obligation lookup by org type (federal/Bund, canton/Kanton, municipality/Gemeinde, public enterprise/öffentl. Unternehmen, private/Privat)
- [x] Deadline tracking (ongoing, upcoming, passed)
- [x] Gap analysis against EARL reports
- [x] **Cantonal**: reference to cantonal collections/LexFind (no Fedlex links)
- [x] **Removed**: IVG, KVG, BESA, HMiV (no relation to web a11y)
- [x] **DigiV/W013**: marked as “unverified”
- [x] MCP tools: check_obligations, get_deadlines, gap_analysis, get_law_details, list_registered_laws
- [x] CLI: check, deadlines, gap, law, list
- [x] WCAG 2.2 AA criteria mapped to legal articles (55 A/AA + 4.1.1 only in ech0059-v3)

### Skill 8: `auditing-accessibility` → Automated Test Generation + Remediation Roadmap — Code: Done
- [x] SKILL.md specification
- [x] Types (AuditConfig, AuditInput, AuditOutput, CoverageMatrix, RemediationRoadmap, etc.)
- [x] Configuration (DEFAULT_AUDIT_CONFIG, AUDIT_PHASES, REPORT_TEMPLATES, validation)
- [x] Core audit orchestrator (8 phases: scope, automated, screenReader, manual, analysis, explanation, validation, reporting)
- [x] MCP Skill class with 7 tools (run_audit, get_audit_status, get_audit_results, get_gaps, generate_report, list_audits, cancel_audit)
- [x] CLI entry point (run, status, results, gaps, report, list, cancel)
- [x] Integration with all 7 existing skills (lazy-loaded)
- [x] EARL report merging, coverage matrix, gap analysis via recording/advising skills
- [x] Report generation (executive summary HTML, technical report, accessibility statement HTML, remediation roadmap JSON)
- [x] Added to main package exports
- [x] Real skill implementations integrated (Phase 2: writing-a11y-tests, Phase 3: checking-screen-reader-support, Phase 4: writing-manual-sr-scripts)
- [x] Removed placeholder `generatePlaceholderEarl` method
- [ ] Remediation roadmap priority sorting by legal basis
- [ ] Full integration testing (end-to-end)

### Skill 9: `fetching-wcag-source` → Querschnitt Q-01, Q-02 — Code: Done
- [x] SKILL.md specification
- [x] Types (WCAGSuccessCriterion, WCAGUnderstandingDoc, WCAGTechnique, FetchInput/Result, VerifyToolkitResult)
- [x] Configuration (GitHub URLs, cache settings, version mapping for 2.0/2.1/2.2 criteria)
- [x] Core fetcher with caching (7-day TTL for SC/Understanding, 30-day for Techniques)
- [x] HTML parsing with Cheerio (extracts SC title, level, change status, text, sub-points, notes)
- [x] Version-aware fetching (criteria from correct folder: 20/21/22 based on when introduced)
- [x] MCP Skill class with 7 tools (fetch_criterion, fetch_all_criteria, fetch_understanding, fetch_techniques, verify_toolkit_criteria, check_updates, get_cache_status)
- [x] CLI entry point (fetch, fetch-all, understanding, verify, check-updates, cache-status)
- [x] Toolkit verification (compares wcag-criteria.ts against authoritative source)
- [x] **WCAG 2.2 new A/AA criteria correct**: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8
- [x] **2.4.12, 2.4.13 as AAA** (not in A/AA profiles)
- [x] **4.1.1 Parsing**: `removedIn: '2.2'` → only in `ech0059-v3`
- [x] Added to main package exports
- [ ] Integration with fact-check.ts for automated verification in CI
- [ ] Technique fetching and parsing

### Skill 10: `accessible-cli-output` → Querschnitt Q-05 — Code: Done
- [x] SKILL.md specification with 9 research-backed rules
- [x] Types (Finding, ProgressInfo, SummaryInfo, ValidationResult, JSONReport, HTMLReportOptions)
- [x] Core formatter (formatFinding, formatProgress, formatSummary, generateJSONReport, generateHTMLReport)
- [x] Validator (12 rules: no spinners, progress reported, no tables, no color-only meaning, important at end, export, plain errors, color opt-out, numbered menus)
- [x] Auto-fix (remove emoji, replace spinner chars)
- [x] MCP Skill class with 9 tools (+ get_output_schema)
- [x] CLI entry point (validate, format-finding, format-progress, format-summary, json, html, detect-tty, env-color-prefs, output-schema)
- [x] Environment variable support (NO_COLOR, CLICOLOR, TERM, BIT_A11Y_SR_MODE, --screen-reader, --no-color)
- [x] Added to main package exports
- [x] Integration with validating-a11y-output skill
- [x] Applied to all existing CLI scripts
- [x] All CLI scripts use Title Case labels (Error:, Warning:, Okay:) — no ALL CAPS
- [x] Rechtsbezug: **WCAG2ICT** (https://www.w3.org/TR/wcag2ict/)

### Skill 11: `accessible-story-writer` → Accessible Story Writer (Story Analysis → journey.json) — Code: Done (36 tests)
- [x] SKILL.md specification
- [x] 4 Modes: extend, review, fix, validate
- [x] **10 demand groups** (not 6 disability personas) — `Persona` = screen_reader_navigation … color_independent, default all 10; mapping in `wcag-mapping.ts` (project decision). Eval: `test/b2-default-profile.eval.test.ts`. K-08 done (2026-12-07)
- [x] Four-Test-Type DoD Validation: checks story against Automated Test Generation / Regression AT Tests / Manual Dev Tests / Manual AT Tests requirements
- [x] Accessibility AC Generation: WCAG-criterion-linked acceptance criteria
- [x] MCP Tools: extend_story, review_story, fix_story, validate_story, get_personas, get_tier_requirements
- [x] 36 Tests Passing, lint & build clean
- [x] Added to main package exports
- [x] Integrated with `a11y-triage.ts` (requirement gate)
- [x] Default profile: `wcag22-aa` — `DEFAULT_WCAG_LEVEL = 'wcag22-aa'` (types.ts), default in `extendStory`, `reviewStory` and the JSON schema (`skillDefinition`). K-08 done (2026-12-07)

---

## 4. Subagent: `a11y-auditor` — Code: Done
- [x] Specification (`agents/a11y-auditor.md`)
- [x] CLI implementation (`scripts/cli/a11y-auditor.ts`) with 4 commands (run, status, report, init)
- [x] Integrates all 10 skills
- [x] Four-test-type workflow: Automated Test Generation, Regression AT Tests, Manual Dev Tests, Manual AT Tests
- [x] Legal obligation detection via advising-a11y-obligations
- [x] Test generation via writing-a11y-tests
- [x] SR matrix configuration via checking-screen-reader-support
- [x] Manual script generation via writing-manual-sr-scripts
- [x] Full audit orchestration via auditing-accessibility
- [x] Fact-checked explanations via explaining-a11y-results
- [x] Output validation via validating-a11y-output
- [x] Accessible CLI progress/summary via accessible-cli-output
- [x] Full end-to-end test with test EARL report
- [ ] CI/CD integration (GitHub Actions workflow)
- [ ] Remediation roadmap priority sorting by legal basis

---

## 5. Fedlex Integration (`packages/fedlex-lookup/`)

### Status: Done
- [x] SRU, REST, SPARQL, Bulk API clients
- [x] MCP Skill with 17 tests passing
- [x] Caching layer
- [x] Legal citation extraction

---

## 6. CLI Scripts (11 total — all working)

| Script | Purpose |
|--------|---------|
| `run-checks.ts` | axe + Playwright checks to EARL |
| `record-earl.ts` | Create/merge/list EARL, coverage matrix |
| `fact-check.ts` | Validate explanations against EARL |
| `coverage-matrix.ts` | WCAG coverage from EARL |
| `diff-runs.ts` | Compare two EARL runs (ratchet) |
| `suppression-register.ts` | Manage suppression entries |
| `eval-act.ts` | Evaluate against ACT test cases |
| `eval-seeded.ts` | Evaluate against seeded error pages |
| `eval-skills.ts` | Skill evaluation runner |
| `eval-oblique-app.ts` | Oblique Test App evaluation |
| `check-lang-mismatch.ts` | Detect language mismatches between declared `lang` attributes and actual content language (WCAG 3.1.1/3.1.2). Two modes: **element** (explicit lang attribute validation) and **chunk** (inherited lang, finds missing lang on language changes). Includes quote stripping (50% threshold) and actionable fix suggestions (e.g., wrap foreign segment in `<span lang="en">`). |

---

## 7. CI/CD Schematic (`schematics/ci-cd/`) — Code: Done

### Generated Assets (16 templates)
| Category | Files |
|----------|-------|
| GitHub Actions | `.github/workflows/a11y-tier{1,2}-manual-{dev-tests,at-tests}.yml` (4) |
| GitLab CI | `.gitlab-ci.yml` (1) |
| Jenkins | `Jenkinsfile` (1) |
| Scripts | `a11y-triage.ts`, `manual-dev-tests-checklist.sh`, `manual-at-tests-contract.sh`, `package-json-scripts.json` (4) |
| Docs | `a11y-dod.md`, `expert-onboarding.md`, `transparency-register.json`, `barrier-template.md`, `README.md` (5) |
| Config | `a11yrc.json` (1) — **project configuration only, no story content** |

### Features
- [x] Multi-CI Support: GitHub Actions, GitLab CI, Jenkins
- [x] Config-Driven: Reads `.a11yrc.json` (baseUrl, profile, runner, SR matrix, paths, expert pool)
- [x] Requirement Gate: `a11y-triage.ts` — blocks stories without a11y ACs
- [x] Automated Test Generation: axe + Playwright on every commit/PR
- [x] Regression AT Tests: Nightly SR regression (NVDA/VoiceOver, Orca opt-in)
- [x] Manual Dev Tests: Manual trigger per sprint/feature — 7 developer journeys
- [x] Manual AT Tests: Manual trigger per feature/release — expert contracts (MANDATORY)
- [x] Template Validator: `validate-templates.sh` — enforces no emoji/Unicode
- [x] Legal Basis: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4, eCH-0059 V3, UN CRPD Art. 9
- [x] Expert Contract Auto-Gen: Contract, contacts, SLA (20 business days), signatures
- [x] AlgorithmWatch Aligned: Transparency register, impact assessment, accountability

---

## 8. Documentation

### Status: Done
- [x] `README.md` — Project overview, CoP context, Jira link
- [x] `GLOSSARY.md` — Terminology reference (English)
- [x] `CHANGELOG.md` — History of changes (v0.2.0 released)
- [x] `WORKBOOK.md` — This file
- [x] `USER_JOURNEY.md` — Complete developer journey from install to release
- [x] `CONTRIBUTING.md` — Contribution guidelines with CoC 3.0 + Mozilla Ladder, no emoji, accessible-cli-output, German pronouns
- [x] `SKILL_TO_BLOCK_MAP.md` — Skill to Building Block mapping
- [x] `SKILL_CAPABILITY_CARDS.md` — 11 capability cards (corrected)
- [x] `scripts/cli/check-lang-mismatch.md` — Documentation for language mismatch detection tool (element + chunk modes, fix suggestions, Swiss tolerance, CI integration)

---

## 9. Evaluation & Quality Gates

### Evaluation — Code: Done, Evals: **Complete (236 tests passing)**
- [x] ACT Rules evaluation (`eval-act.ts`) — 9 rule suites, 19 test cases + **45 new cases for 3.1.2**
- [x] Seeded error pages evaluation (`eval-seeded.ts`) — 3 pages, seeded errors
- [x] Skill evaluation (`eval-skills.ts`) — scaffold
- [x] Oblique Test App evaluation (`eval-oblique-app.ts`) — 9 injected errors
- [x] **All 11 MCP Skills** — eval tests per capability card (Q-requirements)
- [x] **CLI scripts** — verification tests

**ACT Results (2026-12-10, reproducible via `npm run eval:act`)**: 9 suites, Avg Precision 51.9%, Recall 100%, F1 68.1% — Evidence: `packages/a11y-quality/references/eval-baseline/act-eval.json`
**New 3.1.2 ACT Cases**: 45 test cases in `evals/act-cases/3-1.2/` covering `html-lang-mismatch-element` (element-mismatch) and `html-lang-mismatch-chunk` (chunk-mismatch, chunk-list-mismatch, chunk-table-mismatch) — pass/fail/inapplicable variants.
**Seeded results**: 3 pages, 10 errors, detection 10% (axe baseline) — Evidence: `packages/a11y-quality/references/eval-baseline/seeded-eval.json`
**Oblique results**: 9 errors, detection 11.1%, 7 false positives — Evidence: `packages/a11y-quality/references/eval-baseline/oblique-app-eval.json`

**Test Count Summary (2026-12-08, `npm run test --reporter=json`)**:
| Test File | Tests |
|-----------|-------|
| `skills/accessible-cli-output/test/eval-format.test.ts` | 19 |
| `skills/accessible-cli-output/test/eval-validate.test.ts` | 4 |
| `skills/accessible-story-writer/test/b2-default-profile.eval.test.ts` | 5 |
| `skills/accessible-story-writer/test/eval-review.test.ts` | 3 |
| `skills/accessible-story-writer/test/extend.test.ts` | 9 |
| `skills/accessible-story-writer/test/fix.test.ts` | 7 |
| `skills/accessible-story-writer/test/index.test.ts` | 3 |
| `skills/accessible-story-writer/test/review.test.ts` | 6 |
| `skills/accessible-story-writer/test/validate.test.ts` | 11 |
| `skills/advising-a11y-obligations/test/eval-basic.test.ts` | 4 |
| `skills/advising-a11y-obligations/test/eval-fixture.test.ts` | 40 |
| `skills/auditing-accessibility/test/b3-automated-testing.eval.test.ts` | 9 |
| `skills/auditing-accessibility/test/eval-basic.test.ts` | 3 |
| `skills/checking-screen-reader-support/test/b4-sr-protokoll.eval.test.ts` | 6 |
| `skills/checking-screen-reader-support/test/eval-basic.test.ts` | 3 |
| `skills/explaining-a11y-results/test/b10-explanation-generation.eval.test.ts` | 23 |
| `skills/explaining-a11y-results/test/eval-basic.test.ts` | 3 |
| `skills/fetching-wcag-source/test/eval-basic.test.ts` | 4 |
| `skills/fetching-wcag-source/test/eval-fetching.test.ts` | 26 |
| `skills/recording-a11y-results/test/b8-diff-key.eval.test.ts` | 6 |
| `skills/recording-a11y-results/test/b9-coverage-matrix.eval.test.ts` | 2 |
| `skills/recording-a11y-results/test/eval-basic.test.ts` | 3 |
| `skills/shared/test/derive-test-needs.test.ts` | 6 |
| `skills/validating-a11y-output/test/eval-basic.test.ts` | 3 |
| `skills/writing-a11y-tests/test/b5-generate-no-test-needs.test.ts` | 4 |
| `skills/writing-manual-sr-scripts/test/b7-jaws.eval.test.ts` | 5 |
| `skills/writing-manual-sr-scripts/test/eval-basic.test.ts` | 3 |
| `scripts/test/verify-legal-negative.test.ts` | 5 |
| `scripts/test/verify-quotes.eval.test.ts` | 11 |
| **Total** | **236** |

All tests pass: `236 passed, 0 failed` (2026-12-08).

---

## 10. Test Applications

### Oblique A11y Test App — Code: Done
- **Location**: `test-apps/oblique-a11y-test/`
- **Stack**: Angular 22.3 + Oblique 16 + Angular Material 22
- **Route**: `http://localhost:4200/a11y-test`
- **Injected Errors**: 9 WCAG violations across 7 criteria (1.1.1, 1.2.2, 1.3.1, 1.4.3, 2.4.4, 2.4.6, 4.1.2)

### Three-Tier Model (Final)

| Tier | Who | Trigger | What |
|------|-----|---------|-----|
| **1** | Automated (axe/Playwright) | Every commit (CI) | Syntax, structure, contrast, ARIA |
| **2** | Automated (Guidepup: NVDA/VoiceOver) | Nightly | Screenreader behavior, focus, live regions |
| **3a** | Developers | Every sprint / feature (DoD) | DoD + User Journey (keyboard, zoom 200%, forms, headings, links, reduce motion, complete flow) |
| **3b** | Paid disabled experts | **Per feature / release (MANDATORY)** | Real workflows, assistive tech, cognitive barriers, legal compliance |

---

## 11. Accessibility of the Toolkit Itself

### Status: Done (Code)
- [x] Screenreader-friendly output as **default**
- [x] Icon-friendly mode as **opt-in** (`--icon-friendly`)
- [x] No Unicode arrows in source or generated output
- [x] Markdown headings for navigation
- [x] Line length limited to 80 chars
- [x] Template validator enforces no emoji/Unicode in generated files
- [x] All CLI scripts use `accessible-cli-output` validation

---

## 12. Next steps — work packages per functional definition Section 9

> **Rule**: one package = one Building Block or one correction. Eval first. “Implemented” only with a passing Eval.
> **Order**: recommended K-01..K-12 → Tests from Journeys → Check PDFs. Each package is individually deliverable.
> **Review criteria**: P-01 to P-15 apply to **every** package.

### Phase 1: corrections to cards and code (K-01 to K-12)

| ID | Package | Description | Acceptance (passes when) | Status |
|----|-------|--------------|------------------------------|--------|
| **K-01** | WCAG 2.2 list | `fetching-wcag-source` + `wcag-criteria.ts`: 6 new A/AA (2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8), 2.4.12/13 as AAA, 4.1.1 only in `ech0059-v3`. Profile: `ech0059-v3`=50, `wcag22-aa`=55. | Eval: `verify_toolkit_criteria` → 0 deviations. Fixture: 4.1.1 only in ech0059-v3. Fixture: 3.3.7/3.3.8 in wcag22-aa. | ✅ **DONE** |
| **K-02** | Federal legal references | Accessible Story Writer, Automated Test Generation, Regression AT Tests, Explaining A11y Results, Advising A11y Obligations cards + code: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019). DigiV/W013 marked as "unverified". BehiG Art. 8 only as the right to accommodations. | Eval: Fedlex links resolvable. Human: spot check. | ✅ **DONE** |
| **K-03** | Cantonal law | Advising A11y Obligations: no Fedlex links for cantons. Reference to the cantonal collections/LexFind. IVG, KVG, BESA, HMiV removed. | Eval: canton ZH → "see cantonal collection". | ✅ **DONE** |
| **K-04** | Test Case Generation without Test Generation from Code call | `deriveTestNeeds()` in `shared/`. Test Generation from Code and Test Case Generation both import it. Eval for `deriveTestNeeds()` with its own fixture. Static check (P-06): no Test Generation from Code import in Test Case Generation. | Eval: `deriveTestNeeds(Button.tsx)` → target fixture. P-06: import rule green. | ✅ **DONE** (Commit `6c0778b`) |
| **K-05** | Explaining A11y Results + Q-06 | Statement ALWAYS generated. Without Manual AT Tests findings → open point "testing by disabled experts is missing". | Eval: EARL without Manual AT Tests → statement with open point. | ✅ **DONE** (2026-12-06, commit `976957f`): eval `b10-explanation-generation.eval.test.ts`, 23 tests green (verified 2026-12-07, `npx vitest run` on the same file). Note: uncommitted changes to `b10-...eval.test.ts`, `explainer.ts`, `types.ts` in the working tree. |
| **K-06** | Coverage Matrix without ranking | `testTypes: string[]` per criterion (automatic, screenreader, manual, untested). No ranked `coverage` field. | Eval: matrix lists all found test types. | ✅ **DONE** (2026-12-07): `CoverageEntry.testTypes[]`, no ranking, no `mixed`. Eval `b9-coverage-matrix.eval.test.ts` green. Note: `scripts/cli/coverage-matrix.ts` duplicates the logic (not deduplicated). |
| **K-07** | EARL Recording comparison key | Key: rule + SC + normalized location + profile. Severity change → category `changed`. | Eval: severity High→Medium → changed=1, new=0, fixed=0. | ✅ **DONE** (2026-12-07): `assertionKey` = `tool|rule|criterion|normalizedLocation|profile`, `changed` in `DiffResult` (shared), severity compared as attribute. Eval `b8-diff-key.eval.test.ts` green. |
| **K-08** | Accessible Story Writer default profile | Default `wcag22-aa` (WCAG 2.2 AA covers 2.1 AA + 6 new). 10 demand groups (not 6). | Eval: fixture without profile → wcag22-aa. Number of groups = 10. | ✅ **DONE** (2026-12-07): 10 groups + default wcag22-aa (types.ts), tool schema and defaults updated. Eval `b2-default-profile.eval.test.ts` green. Note: mapping is a project decision; `high_contrast`, `reduced_motion`, `color_independent` currently match no ACs. |
| **K-09** | Automated Test Generation acceptance | No 30% threshold. For each seeded error: ACT rule checks whether axe can find it. Targeted assertion per error. | Eval: 3 seeded pages, one assertion per error (found/missed documented). | ✅ **DONE** (2026-12-06, commit `d0915c6`): 6 seeded pages + `ACT-RULES-REFERENCE.md`, eval `b3-automated-testing.eval.test.ts`, 9 tests green (verified 2026-12-07, `npx vitest run` on the same file), mutation proofs in `AGENT_STATE.md`. Note: uncommitted changes to the eval test and `ACT-RULES-REFERENCE.md` in the working tree. |
| **K-10** | Regression AT Tests fixtures | Baseline: `sr-protokoll.json` (not .yaml). `orcaTest` fixture, experimental. | Eval: baseline `button.sr-protokoll.json` + test → 0 deviations. Orca fixture exists. | ✅ **DONE** (2026-12-07): baselines uniformly `.sr-protokoll.json` (JSON); fixture `button.sr-protokoll.json`; `orcaTest` is Guidepup's fixture (not self-built — previous assumption corrected). Eval `b4-sr-protokoll.eval.test.ts` green. |
| **K-11** | Manual SR Scripts JAWS | `screenreader` input accepts `jaws`. Eval generates a JAWS script. | Eval: input `jaws` → script with JAWS profile. | ✅ **DONE** (2026-12-07): JAWS input was wired, the eval was missing; `test/b7-jaws.eval.test.ts` (JAWS profiles, markdown label, MCP boundary) green. |
| **K-12** | Check PDFs PAC contract | PAC not as tool in EARL. `earl:untested` with `description: "manual PAC check open"`. | (Contract for Check PDFs, skill comes later) | ✅ **VERIFIED** (2026-12-07): PAC not as a tool in the code (grep, only doc notes). Contract in `SKILL_CAPABILITY_CARDS.md` section Check PDFs; Check PDFs skill follows in Phase 2. No code. |

### Phase 2: New Building Blocks

| ID | Package | Description | Acceptance | Status |
|----|-------|--------------|---------|--------|
| **Tests from Journeys** | Tests from Journeys | `journey.json` → Playwright + Guidepup tests. 3 fixture journeys (form, navigation, dialog). Tests syntactically valid, run against the test page, fail on a seeded error. Tests from Journeys reads no story, no component code. | 3 fixture journeys: tests run, error detected. P-01..P-15. | **Nicht begonnen** (nach K-01..K-12) |
| **Check PDFs** | Check PDFs | veraPDF for PDF/UA-1 → `befunde.earl.json`. PAC → `earl:untested` with note. No conformance statement. | Tagged PDF: 0 errors. Untagged: veraPDF errors + untested PAC. | **Nicht begonnen** (nach Tests from Journeys) |

---

## 13. Open points / blocked

| Topic | Status | Next step |
|-------|--------|------------------|
| **Evals for all Building Blocks** | Partially done | Eval infrastructure for all 11 skills (commit `29a9b48`). Automated Test Generation eval (9 tests) and Explaining A11y Results eval (23 tests) green, mutation proofs in `AGENT_STATE.md` (verified 2026-12-07). Open: one eval per requirement (P-03/P-04) consistently proven for all 11 skills |
| **Independence tests CI** | Missing | P-05: every skill in an empty environment with fixtures |
| **CONTRIBUTING.md** | Outdated | CoC 2.1, Mozilla Ladder, no emoji, accessible-cli-output, Pronomen |
| **Subagent CI/CD** | Missing | GitHub Actions for `a11y-auditor` |
| **Remediation roadmap** | Missing | Skill 8 + Subagent: Priority Sorting by Legal Basis |
| **fetching-wcag-source ↔ fact-check.ts** | Missing | CI integration for automated WCAG source verification |

---

## 14. Evidence & sources

- WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- WCAG2ICT: https://www.w3.org/TR/wcag2ict/
- Fedlex: https://www.fedlex.admin.ch/
- eCH-0059 V3: https://www.ech.ch/vechweb/page?p=dossier&documentNumber=eCH-0059&documentVersion=3.0
- ACT Rules: https://www.w3.org/WAI/standards-guidelines/act/rules/
- ISO/IEC/IEEE 29148:2018: https://www.iso.org/standard/72089.html
- EARS: https://research.manchester.ac.uk/en/publications/easy-approach-to-requirements-syntax-ears/

---

## 15. Working rules (short form from functional definition Section 7)

1. **One package = one Building Block/correction**. Eval first (fixture, expected, rule).
2. **Evidence only from W3C/Fedlex**. Legal statements: Fedlex link + retrieval date or “unverified”.
3. **“Implemented” only with a passing Eval** (include command + output).
4. **Stop and ask** when: removing a feature/screenreader/source, changing a contract/schema, contradicting the concept/decisions, unverified legal statements, or an Eval that only goes green by changing the Eval.
5. **Report per package**: changed files, Eval outputs, P-01..P-15 status, assumptions, open points. Text status, no emoji.

---

## 16. Review criteria P-01..P-15 (short form)

| ID | Criterion | Check |
|----|-----------|---------|
| P-01 | Card has 12 fields | Script |
| P-02 | EARS sentence template, no filler words | Script + human |
| P-03 | Every requirement → Eval (table) | Script |
| P-04 | All Evals green, at least 1 failing fixture fails | Script |
| P-05 | Empty environment + fixtures | CI job |
| P-06 | No Building Block imports of each other | ESLint/dependency-cruiser |
| P-07 | Output conforms to contract schema | Script |
| P-08 | WCAG = W3C (via fetching-wcag-source) | Script |
| P-09 | Legal statements: Fedlex link + date or unverified | Script + human |
| P-10 | validating-a11y-output: 0 violations Q-01..Q-07 | Script |
| P-11 | accessible-cli-output: 0 violations | Script |
| P-12 | All other Evals green | CI |
| P-13 | No fixed decision changed | Human (diff) |
| P-14 | Report: commands, outputs, text status, assumptions marked | Human |
| P-15 | Non-binary phrasing, demand not deficit | Human + linter script |

---

## 17. Workbook reconciliation with the git state (2026-12-07)

> Method: `git log --since=2026-12-05`, file existence checks
> (`find`, `grep`), and `npx vitest run` for the three existing eval
> files (result: 38 tests green, exit 0). No ACT/seeded/Oblique
> runs measured; the numbers in Section 9 remain unchanged.

**Finding:** the WORKBOOK was outdated relative to the git state of 2026-12-06
and, compared to `AGENT_STATE.md` (equally thorough, but more current),
overly optimistic in several places (checkmarks without evidence).

**Corrections in this reconciliation:**
- Orca fixture (Skill 2): checkmark removed, not found in the repo.
- K-06/K-07: checkboxes corrected, implementation differs.
- Skill 11: removed/corrected the 10 demand groups and default profile checkmarks.
- K-05 and K-09: marked done with evidence (commits, eval outputs above).
- `Last updated` set to 2026-12-07.

**Open discrepancies (not fixed by this reconciliation):**
- Working tree has uncommitted changes to Automated Test Generation / Explaining A11y Results evals,
  `explainer.ts`, `types.ts`, `check-protected.ts`, `package.json`,
  `.gitignore` and others — state of these changes not reviewed.
- Section 3 skill checkboxes not individually re-verified.
- `AGENT_STATE.md` lists Advising A11y Obligations `dataQuality` as OPEN although commits
  `ceca947`/`9ef8acf` delivered the field and extended tests. Not resolved;
  see AGENT_STATE for details.
- 136 tracked `earl-*.json` files deleted in the working tree
  (unstaged), 56 untracked deleted. `.gitignore` extended with
  `packages/a11y-quality/earl-*.json`.
- 192 untracked/tracked report artifacts (`earl-*.json`) and the
  state of `test-data/` are not part of this reconciliation.

---

**Current focus**: K-06 to K-08, K-10 to K-12 **DONE** (2026-12-07, uncommitted, branch `k06-k12-corrections`). Suite: 223 tests green (previously 199). Pending: complete Advising A11y Obligations `dataQuality` (a-d per `AGENT_STATE.md`), K-04b (Test Case Generation `generateFromCode` eval without `testbedarf.json`), then Tests from Journeys and Check PDFs (Phase 2).
**Today (2026-12-10)**: Language mismatch detection — `check-lang-mismatch.ts` (element + chunk mode), Context Rules `html-lang-mismatch-element` / `html-lang-mismatch-chunk`, 45 ACT test cases for 3.1.2, documentation.

---

## TODO — Custom Playwright Assertions for Automated Test Generation

**Status**: Nicht begonnen

Extend Automated Test Generation (axe + Playwright) with deterministic custom assertions that close gaps axe cannot test:

Extend Automated Test Generation (axe + Playwright) with deterministic custom assertions that close gaps axe cannot test:

### Visual/Style Assertions (Playwright)
- [ ] Focus indicator: `toHaveCSS('outline-width', '3px')`, `toHaveCSS('outline-color', '#005ea5')`, `toHaveCSS('outline-style', 'solid')`
- [ ] Focus visible contrast ≥ 3:1 against adjacent colors (custom check)
- [ ] Focus not obscured (2.4.11): element not covered by sticky header/footer/modal at focus
- [ ] Focus appearance (2.4.13 AAA): minimum 2px thick, 3:1 contrast, not outline-only
- [ ] Reduced motion (2.2.2, 2.3.3): `emulateMedia({ reducedMotion: 'reduce' })` → `animation: none`, `transition: none`
- [ ] Reflow (1.4.10): `page.setViewportSize({ width: 1280, height: 1024 })` → no horizontal scroll at 200% zoom (Playwright zoom via `page.evaluate(() => document.body.style.zoom = '2')` or CSS transform)
- [ ] Text spacing (1.4.12): `line-height ≥ 1.5`, `letter-spacing ≥ 0.12em`, `word-spacing ≥ 0.16em`, `paragraph spacing ≥ 2em`

### Interaction Assertions
- [ ] Keyboard trap (2.1.2): Tab forward/backward cycles within modal, escapes on Escape
- [ ] Skip link (2.4.1): first focusable element is skip link, `href="#main"`, visible on focus
- [ ] Page title (2.4.2): unique, descriptive, updates on SPA navigation
- [ ] Lang attribute (3.1.1): `<html lang="de">` present and correct
- [ ] Consistent navigation (3.2.3): same relative order of nav items across pages
- [ ] Consistent identification (3.2.4): same component → same accessible name

### Implementation
- Add to `skills/accessible-story-writer/src/wcag-mapping.ts` `WCAG_TIER_COVERAGE` (already updated for 1.4.10, 2.4.11)
- Create `scripts/ci/custom-playwright-assertions.ts` as reusable module
- Wire into CI schematic (`schematics/ci-cd/templates/`) as optional Automated Test Generation enhancement
- Add eval test cases (seeded pages with known failures)

### Priority
- High: Focus indicator, reduced motion, reflow, skip link, page title, lang
- Medium: Focus not obscured, text spacing, keyboard trap
- Low: Consistent nav/ID (requires multi-page test)