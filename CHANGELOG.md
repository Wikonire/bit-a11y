# Changelog — @bit-a11y/a11y-quality

> **Context**: Frontend CoP project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)  
> **Format**: Based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)  
> **Dates**: ISO 8601 (YYYY-MM-DD)

---

## [Unreleased]

### Added
- **check-lang-mismatch.ts** — Language mismatch detection for WCAG 3.1.1/3.1.2 with two modes:
  - **Element mode**: Validates explicit `lang` attributes against detected language
  - **Chunk mode**: Validates all text chunks using inherited `lang`; finds missing `lang` on language changes
  - Quote stripping (50% threshold) for reliable foreign text detection
  - Swiss language tolerance (de≡gsw, fr, it, rm, en) enabled by default
  - Actionable fix suggestions (wrap foreign segment in `<span lang="xx">` or `<q lang="xx">`)
- **Context Rules** for language detection (Skill 1):
  - `html-lang-mismatch-element`: Explicit lang attribute mismatch (high confidence)
  - `html-lang-mismatch-chunk`: Inherited lang mismatch / missing lang on language change (medium confidence)
- **45 ACT test cases** for WCAG 3.1.2 in `evals/act-cases/3-1.2/` covering element-mismatch, chunk-mismatch, chunk-list-mismatch, chunk-table-mismatch (pass/fail/inapplicable variants)
- **Documentation**: `scripts/cli/check-lang-mismatch.md` — complete usage guide with examples, modes, fix suggestions, Swiss tolerance, CI integration

### Changed
- Replaced all `import.meta.url` usages with `process.argv[1]`/`process.cwd()` based path resolution so ESLint, TypeScript, and the IDE no longer depend on import-meta module semantics.
- **Breaking**: Auditing rejects non-HTTP(S) URLs, URL credentials and non-allowlisted local or private hosts. Validating tools are read-only except `fix_violations`, CLI `--fix` is removed, write operations emit structured `stderr` audit logs, and Story, Act Lookup and Explaining validate MCP inputs with Zod.
- **Breaking**: Shared path boundary (`resolveSafePath`, `assertSafeGlobPattern`) restricts tool, CLI, resource, and config-loader file paths to the workspace root via `realpath()`. `loadConfig` is now async. Applied to validation file discovery, EARL report creation/merge/load/list, suppression reports, manual script output, writing-a11y-tests output, guidepup input/output paths, auditing storage, act-lookup local paths, accessible CLI output files, and the aggregator EARL report resource. Tests using temporary roots outside the workspace must pass an explicit root.
- **Breaking**: `guidepup_*` MCP tools are unregistered until the guidepup-mcp child process has source code and a reproducible build in this repository. `serverArgs` is removed from `GuidepupConfig`, `guidepup_config`, and the aggregator; the client uses fixed server arguments.
- MCP client configuration (`opencode.json`): pinned `@angular/cli` to 22.3.2 and `@playwright/mcp` to 0.0.88; configured Oblique MCP as remote endpoint instead of unpublished npm package.
- Skill documentation (`SKILL.md`) now removes unimplemented claims instead of presenting them as available: snapshot-only WCAG reads, unregistered tools, placeholder reports, template-based manual scripts, missing golden files, and unimplemented PDF/EARL/ratchet features are marked accordingly. Broken `../references` links were fixed to `../../references`; W013 remains unverified, and placeholder Fedlex URLs were removed without inventing URLs.
- **Breaking**: Approval records use neutral role IDs and are verified by PR review on a protected branch plus SHA-256 of the approved file (`approval` module, `a11y-approval-verify` workflow). Local tools never grant approval: `save_baseline` writes only a marked `.pending.json` candidate with state `needs_human_review`, and ARIA snapshot approval records also remain pending. `createApprovalRecord` now returns a pending candidate result instead of writing an approval.
- **Breaking**: Audit output now carries `overallState`, `missingMandatoryChecks`, and `incompleteChecks`. Audit phases that only generate configuration or scripts report `not_run` or `needs_human_review`, not `completed`. `overallState` is `passed` only when all mandatory tiers and every applicable criterion in the shared WCAG registry have a result. Disabling tiers in input cannot make an audit pass. Reports list all incomplete checks at the top. The accessibility statement claims conformance only when `overallState` is `passed`, uses Swiss spelling (ss) and gender-inclusive German.
- **Breaking**: Suppression evaluation uses `applied`, `expired`, and `invalid` (not the shared `CheckState`). Suppressions store `originalOutcome` and restore it on expiry; missing or invalid `expiresAt` is `invalid`. Existing suppressed assertions without a stored original outcome are reported as invalid with `originalOutcomeUnknown` and are not guessed. `add_suppression` returns the evaluated state.
- **Breaking**: Unimplemented MCP tools `run_sr_checks`, `validate_cli_help`, and `check_updates` are unregistered from skills, standalone MCP servers, and the aggregator. Direct calls return `state: "not_run"` with `isError: true`; the SR CLI and `fetching-wcag-source check-updates` exit non-zero instead of reporting success. `validateCliHelp` and `CheckUpdatesResult` return the `not_run` shape.
- **Breaking**: `accessible-story-writer` validation uses the shared `CheckState` model (`passed`, `failed`, `not_run`, `needs_human_review`, `not_applicable`) for AC statuses, DoD verdicts, and `overallState`. Missing evidence is `not_run`; disabled mandatory tiers are listed and never pass. `overallPass` is true only when `overallState` is `passed`.
- CLI Scripts: 10 → 11 (added check-lang-mismatch.ts)
- Context Rules: +2 for Language of Parts (WCAG 3.1.2)
- WCAG 2.2 AA criteria count corrected: 55 (not 58) — 4.1.1 removed in 2.2
- Legal references: W013/DigiV marked as "unverified"

### Fixed
- Resolved pre-existing lint and build errors in shared XSS protection, fetching snapshot parser cleanup, recording EARL normalization, auditing orchestration types and test-case generator identifiers.
- Test generator: increased maxTests default handling for APG tests
- Test case tier filtering: use `_internal.tier` property correctly

---

## [0.2.0] — 2026-12-05

### Added — CI/CD Schematic (`schematics/ci-cd/`)
- **Four-Test-Type Pipeline Generator** with **mandatory Manual AT Tests (paid disabled experts)**
- **Multi-CI Support**: GitHub Actions, GitLab CI, Jenkins (or all)
- **Interactive Prompts**: CI system, project name, repo URL, test URL, browsers, test types, expert pool, compensation
- **Generated Workflows**:
  - Automated Test Generation: axe + Playwright on every commit/PR
  - Regression AT Tests: Nightly SR regression (NVDA/VoiceOver/Orca via Guidepup)
  - Manual Dev Tests: Manual trigger per sprint/feature — 7 developer journeys
  - Manual AT Tests: Manual trigger per feature/release — expert contracts, scheduling, sign-off
- **Requirement Gate**: `a11y-triage.ts` — blocks stories without a11y ACs (pre-commit/PR)
- **Developer Scripts**: `manual-dev-tests-checklist.sh` (7 journeys), `manual-at-tests-contract.sh` (expert contracts)
- **Documentation Package**: DoD, expert onboarding, transparency register (AlgorithmWatch), barrier template
- **Template Validator**: `validate-templates.sh` — enforces no emoji/Unicode in generated output (screenreader-accessible default)
- **Legal Basis Hardcoded**: BehiG Art. 8, W013 2.3.1.1, DigiV Art. 40, eCH-0059 V3, UN CRPD Art. 9, cantonal laws

### Added — Skill 6: `advising-a11y-obligations` (`skills/advising-a11y-obligations/`)
- **Fedlex Integration**: Legal obligations lookup via Fedlex MCP (BehiG, W013, DigiV, eCH-0059, cantonal)
- **Scope Detection**: Federal, canton, municipality, public enterprise, private
- **Gap Analysis**: WCAG 2.2 AA criteria → legal requirement mapping
- **Compliance Report**: EARL-linked legal compliance evidence
- **MCP Tools**: check_obligations, get_applicable_laws, generate_compliance_report

### Added — Skill 7: `auditing-accessibility` (`skills/auditing-accessibility/`)
- **8-Phase Audit Orchestration**: scope → automated → SR → manual → expert → legal → remediation → report
- **Four-Test-Type Execution**: Coordinates Skills 1, 2, 3, 8 (Manual AT Tests via expert scripts)
- **Remediation Roadmap**: Prioritization by legal basis (BehiG > W013 > cantonal > best-practice)
- **Audit Report**: EARL-merged, fact-checked, transparency-register-ready
- **MCP Tools**: run_audit, get_audit_status, generate_audit_report

### Added — Skill 8: `fetching-wcag-source` (`skills/fetching-wcag-source/`)
- **Source Verification**: Fetches WCAG criteria from w3c/wcag (GitHub raw)
- **SHA-256 Integrity**: Verifies source hasn't changed
- **Cache with TTL**: Avoids rate limits, respects GitHub API
- **Current Status Check**: Detects removed criteria (e.g., 4.1.1 removed in 2.2)
- **MCP Tools**: fetch_criterion, fetch_all_criteria, verify_source, check_updates

### Added — Skill 9: `accessible-cli-output` (`skills/accessible-cli-output/`)
- **Screenreader-Friendly Default**: Title Case labels (Pass:, Fail:, Warning:, Ok:, Info:, Step:)
- **No Emoji/Unicode**: Default output contains zero symbols
- **Opt-in Icon Mode**: `--icon-friendly` flag for text icons ([Pass], [Fail], etc.)
- **Validation Rules** (12): all-caps check, brackets, emoji, unicode symbols, spinners, tables, progress format, color-only, heading structure, line length, TTY detection, color preferences
- **Output Schemas**: JSON, HTML report generators with documented structure
- **MCP Tools**: validate_output, format_finding, format_progress, format_summary, generate_report, detect_tty, get_color_prefs, get_output_schema

### Added — Skill 10: `accessible-story-writer` (`skills/accessible-story-writer/`)
- **4 Modes**: extend, review, fix, validate
- **10 Need-Based Personas**: screen_reader_navigation, keyboard_navigation, zoom_reflow, high_contrast, reduced_motion, voice_control, switch_control, cognitive_load, captions_transcripts, color_independent
- **Four-Test-Type DoD Validation**: Checks story against Automated Test Generation / Regression AT Tests / Manual Dev Tests / Manual AT Tests requirements
- **Accessibility AC Generation**: WCAG-criterion-linked acceptance criteria
- **MCP Tools**: extend_story, review_story, fix_story, validate_story, get_personas, get_tier_requirements
- **36 Tests Passing**, lint & build clean

### Added — Subagent: `a11y-auditor` (`agents/a11y-auditor.md` + CLI)
- **End-to-End Audit Automation**: Runs full 8-phase audit via CLI
- **Agent Specification**: Role, tools, workflow, outputs, escalation
- **CLI Entry Point**: `npx tsx agents/a11y-auditor/cli.ts --url <url> --scope <scope>`

### Added — Evaluation Infrastructure
- **ACT Test Cases**: 9 suites (WCAG 2.1 AA rules via axe-core)
- **Seeded Error Pages**: 3 GOV.UK-based pages with 10 known errors each
- **Oblique Test App**: Angular + Oblique Design System with 9 injected errors
- **Evaluation Scripts**: `eval-act.ts`, `eval-seeded.ts`, `eval-oblique-app.ts`

### Added — Documentation
- `USER_JOURNEY.md` — Complete developer journey from install to release
- `CONTRIBUTING.md` — Contribution guidelines with CoC 2.1

### Changed — Four-Test-Type Model Finalized
- **Automated Test Generation**: axe + Playwright — every commit (CI)
- **Regression AT Tests**: Automated SR (Guidepup: NVDA/VoiceOver/Orca) — nightly
- **Manual Dev Tests**: Developers — every sprint/feature (DoD + 7 User Journeys)
- **Manual AT Tests**: Paid disabled experts — per feature/release (DoD, MANDATORY, cannot be waived)
- **Fair compensation, own devices, flexible scheduling** — ethically binding

### Changed — Accessible Output Enforcement
- All CLI scripts use `accessible-cli-output` validation
- Template validator prevents emoji/Unicode in generated files
- Title Case labels only: Pass:, Fail:, Warning:, Ok:, Info:, Step:

### Fixed
- Template emoji/Unicode cleanup across all CI/CD templates (15 files)
- Schematic TypeScript compilation with dedicated tsconfig
- Template validator rewritten in Bash (no OOM issues)

---

## [0.1.0] — 2026-12-05

### Added — Core Package
- **WCAG 2.2 AA Registry** (`src/wcag-criteria.ts`): 58 criteria (50 from 2.1 AA + 8 new in 2.2 AA)
- **EARL 1.0 Types** (`src/types.ts`): Assertion, Report, TestSubject, TestCriterion, Result, Agent, Coverage, Suppression, Legal
- **Main Exports** (`src/index.ts`): Wired shared utilities + Skills 1–4
- **Reference Documentation**:
  - `references/wcag-map.md` — WCAG 2.2 AA mapping with test methods/tools
  - `references/methodology.md` — Three-tier model, EARL as single source of truth, fact-check enforcement
  - `references/limits.md` — Statistical limits, tool limitations, ethical boundaries
  - `references/legal-ch-bund.md` — Federal basis (BehiG, EMBAG, W013, eCH-0059 V3)
  - `references/legal-ch-kantone.md` — Cantonal laws (ZH, BE, VD, GE, TI, etc.)

### Added — Shared Utilities (`skills/shared/`)
- **EARL Builders & Validators** (`earl/builders.ts`, `earl/validators.ts`)
- **WCAG ↔ axe-core Tags Mapping** (`wcag/axe-tags.ts`): 58 criteria → axe tags
- **WCAG → Playwright Checks Mapping** (`wcag/criteria-map.ts`): criterion → axe rule, Playwright code, VSR step, manual procedure
- **Config System** (`config/`): Zod schemas, hierarchical loading (`.a11yrc.json` > `package.json` > defaults)
- **i18n** (`i18n/messages.ts`): DE/FR/IT/EN + awareness messages
- **Selector Heuristics & Runtime Validation** (`utils/selectors.ts`): 9-level priority, Playwright check
- **Template Helpers** (`utils/templates.ts`): Common imports, assertions, test templates
- **File Utilities** (`utils/fs.ts`): ensureDir, writeFile, findProjectRoot

### Added — Skill 1: `writing-a11y-tests` (`skills/writing-a11y-tests/`)
- **MCP Skill Class** with 5 tools:
  - `generate_tests` — From code or journey input
  - `validate_selectors` — Heuristics + runtime check
  - `parse_journey` — Natural language → structured steps
  - `generate_config` — Creates `.a11yrc.json`
  - `get_config_schema` — JSON schema for config
- **Code-to-Tests Generator**: Component selectors → Playwright suite (axe, focus-order, reflow, focus-visible, ARIA snapshot)
- **Journey-to-Tests Generator**: Natural language → VSR journey tests
- **ARIA Snapshot Management**: Baseline storage, regression detection
- **Angular Schematic**: `ng generate @bit-a11y/a11y-quality:config` → `.a11yrc.json`
- **Configurable VSR Output**: Separate file + inline steps
- **Selector Validation**: Heuristics (data-testid > role > aria-label > #id > .class > tag) + runtime check

### Added — Skill 2: `checking-screen-reader-support` (`skills/checking-screen-reader-support/`)
- **Guidepup Fixtures Integration**: `voiceOverTest` (macOS), `nvdaTest` (Windows), `orcaTest` (Linux)
- **Test Matrix**: 14 valid combinations
  - NVDA + Chrome/Edge/Firefox on Windows 2022/2025
  - VoiceOver + Chrome/Safari on macOS 14/15
  - Orca + Chrome/Firefox on Ubuntu 22.04/24.04
- **spokenPhraseLog Comparison**: Role/name/state matching (not exact phrasing)
- **Change Classification**: Semantic (role/name/state) vs formulation-only
- **Baseline Snapshots**: YAML per element/SR/version, approval-gated updates
- **EARL Output**: From SR test results
- **APG Support Check**: Framework for W3C APG support tables
- **GitHub Actions Workflow Generator**: Nightly matrix (macOS 14/15, Windows 2022/2025, Ubuntu 22.04/24.04)
- **MCP Tools**: run_sr_checks, get_matrix_combinations, load_baseline, save_baseline, generate_ci_config

### Added — Skill 3: `writing-manual-sr-scripts` (`skills/writing-manual-sr-scripts/`)
- **Standard Combinations** (WebAIM #11 & GOV.UK):
  - P1: NVDA/Chrome, VO/Safari, NVDA/Firefox, VO/Chrome
  - P2: NVDA/Edge, JAWS/Chrome, JAWS/Edge
  - P3: TalkBack/Chrome (Android), VO/Safari (iOS)
- **SR Announcement Profiles**: Per-SR role/state mappings (NVDA: "Bearbeitungsfeld", VO: "Textfeld", JAWS: "Edit", etc.)
- **Default Output = Screenreader-Friendly**:
  - No icons (`iconMode: 'none'`)
  - Timestamps enabled
  - Explicit labels ("Step 1: Title", "Action:", "Expected Announcement:")
  - 80-char line wrapping
  - Markdown headings for navigation
- **Opt-in Icon-Friendly Mode**: `--icon-friendly` flag (text icons like `[Action]`, `[P1]`)
- **Output Formats**: Markdown, JSON, YAML
- **MCP Tools**: generate_script, list_combinations, get_output_formats, preview_script
- **Ethical Notes**: Paid experts, own devices, flexible scheduling

### Added — Skill 4: `recording-a11y-results` (`skills/recording-a11y-results/`)
- **EARL 1.0 Creation** from axe, Playwright, VSR, SR (NVDA/VO/Orca), manual
- **WCAG Criterion Extraction** from axe tags: `wcag143` → `1.4.3`, `wcag211` → `2.1.1`, etc.
- **Merge EARL Reports**: Deduplication strategies (newest/strict/manual)
- **Suppression Register**: Auditable entries (ID, rule, tool, selector, justification, responsible, expiry, status)
- **Coverage Matrix**: automatic | manual | screenreader | mixed | untested
- **CLI Commands**:
  - `record-earl create` — Create EARL from raw results
  - `record-earl merge` — Merge multiple EARL reports
  - `record-earl list` — List available reports
  - `record-earl coverage` — Generate coverage matrix
- **MCP Tools**: create_earl_report, merge_earl_reports, load_earl_report, list_earl_reports, generate_coverage_matrix, add_suppression

### Added — Skill 5: `explaining-a11y-results` (`skills/explaining-a11y-results/`)
- **Fact-Checked Explanations** from EARL reports — every claim traced to assertion ID
- **Template-Based** explanations for violations, passes, regressions, suppressions, coverage gaps
- **Multi-Language** support: German, French, Italian, English
- **Four Audiences**: developer (technical), product-owner (business impact), executive (summary), screenreader-user (accessible)
- **Fact-Check Engine** validates every explanation against EARL data, flags hallucinations
- **MCP Tools**: explain_report, explain_assertion, get_templates, fact_check
- **CLI Commands**: `explain-a11y explain`, `explain-a11y explain-assertion`, `explain-a11y templates`

### Added — Fedlex Integration (`packages/fedlex-lookup/`)
- **MCP Skill** with SRU, REST, SPARQL, Bulk API clients
- **Caching Layer** with TTL
- **17 Tests Passing**
- Legal citation extraction (article, paragraph, date)

### Added — CLI Scripts (9 total)
| Script | Purpose |
|--------|---------|
| `run-checks.ts` | axe + Playwright checks → EARL |
| `record-earl.ts` | Create/merge/list EARL, coverage matrix |
| `fact-check.ts` | Validate explanations against EARL data |
| `coverage-matrix.ts` | WCAG coverage from EARL |
| `diff-runs.ts` | Compare two EARL runs (ratchet mode) |
| `suppression-register.ts` | Manage suppression entries |
| `eval-act.ts` | Evaluate against ACT test cases |
| `eval-seeded.ts` | Evaluate against seeded error pages |
| `eval-skills.ts` | Skill evaluation runner |

### Added — Documentation
- `README.md` — Project overview, CoP context, Jira link (FECOP-19)
- `GLOSSARY.md` — Terminology reference (English, A–Z + abbreviations)
- `WORKBOOK.md` — Task tracking (this file's counterpart)
- `CHANGELOG.md` — This file

### Changed — Accessibility Defaults
- **Skill 3 Default Output**: Screenreader-friendly (no icons, timestamps, explicit labels)
- **Icon-Friendly Mode**: Opt-in via `--icon-friendly` flag
- **Removed All Unicode Arrows**: →, ←, ↑, ↓, ⇒, ⇐ from source code, SKILL.md, references, scripts
- **CLI Progress Messages**: Screenreader-friendly by default

### Fixed
- **Shared Package Build**: TS5055 overwrite errors resolved (clean dist before build)
- **TypeScript Config**: Added `"lib": ["ES2022", "DOM"]` for Guidepup types
- **Commander Options**: Fixed index signature access (`options['key']`)

---

## [0.0.1] — 2026-12-05 (Initial Scaffold)

### Added
- Repository structure with monorepo layout
- `packages/a11y-quality/` core package scaffold
- `packages/fedlex-lookup/` Fedlex MCP Skill
- `skills/shared/` shared utilities scaffold
- `skills/writing-a11y-tests/` Skill 1 scaffold
- `skills/checking-screen-reader-support/` Skill 2 scaffold
- `skills/writing-manual-sr-scripts/` Skill 3 scaffold
- `skills/recording-a11y-results/` Skill 4 scaffold
- `skills/explaining-a11y-results/` Skill 5 scaffold (SKILL.md only, now implemented)
- `skills/advising-a11y-obligations/` Skill 6 scaffold (SKILL.md only)
- `skills/auditing-accessibility/` Skill 7 scaffold (SKILL.md only)
- `agents/a11y-auditor.md` — Subagent specification
- `CODE_OF_CONDUCT.md` — Contributor Covenant 3.0 + Mozilla enforcement ladder
- `CONTRIBUTING.md` — Placeholder

### Decisions Documented
- **Code of Conduct**: Contributor Covenant 3.0 + Mozilla enforcement ladder
- **Architecture**: 7 MCP Skills + 1 Subagent + Shared utilities + EARL data format
- **Fedlex**: Implemented as `@bit-a11y/fedlex-lookup` MCP Skill
- **Testing**: Three-tier (VSR @ commit, axe/Playwright @ commit, NVDA/VO @ nightly, Manual @ release)
- **Legal References**: Every statement must cite source, paragraph, date
- **Skill 1 Design**: MCP SDK Skill class, Template Literals + helpers, configurable VSR output, heuristics + runtime selector check, Angular schematic
- **Shared Utilities**: Common EARL, WCAG, Config, i18n, utils for all skills
