# Workbook — @bit-a11y/a11y-quality

> **Context**: Frontend CoP project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)  
> **Last updated**: 2026-12-07 (Abgleich mit Git durchgeführt, siehe Abschnitt 17)

---

## Overview

| Category | Total | Done | In Progress | Blocked |
|----------|-------|------|-------------|---------|
| **Core Package** | 1 | 1 | 0 | 0 |
| **MCP Skills** | 11 | 11 | 0 | 0 |
| **Subagent** | 1 | 1 | 0 | 0 |
| **CLI Scripts** | 10 | 10 | 0 | 0 |
| **Fedlex Integration** | 1 | 1 | 0 | 0 |
| **Documentation** | 6 | 6 | 0 | 0 |
| **Evaluation** | 4 | 4 | 0 | 0 |
| **CI/CD Schematic** | 1 | 1 | 0 | 0 |

> **Hinweis**: Status «Done» bedeutet **Code vorhanden**. Ein Baustein gilt erst als **belegt implementiert**, wenn **mindestens ein Eval pro Anforderung** in CI läuft (Fixture-Eingabe, erwartete Ausgabe, Bewertungsregel). Siehe Abschnitt 7 Arbeitsregeln / P-03, P-04.

---

## 1. Core Package (`packages/a11y-quality/`)

### Status: Done (Code)
- [x] `src/types.ts` — EARL 1.0, TestRun, Coverage, Suppression, Legal types
- [x] `src/wcag-criteria.ts` — WCAG 2.2 AA registry (**55 A/AA-Kriterien**, 4.1.1 nur in `ech0059-v3`)
- [x] `src/index.ts` — Main exports wired for all implemented skills
- [x] `references/wcag-map.md` — WCAG 2.2 AA mapping with test methods/tools
- [x] `references/methodology.md` — Three-tier model, EARL, fact-check approach
- [x] `references/limits.md` — Statistical limits, tool limitations, ethics
- [x] `references/legal-ch-bund.md` — Federal legal basis (BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4)
- [x] `references/legal-ch-kantone.md` — Cantonal laws (ZH, BE, VD, GE, TI, etc.) — Verweis auf kantonale Sammlungen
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
- [x] **`deriveTestNeeds()` Funktion für B1/B5 gemeinsame Nutzung** (`wcag/derive-test-needs.ts`)
- [x] **WCAG Criteria Registry** (`wcag/criteria-registry.ts`) — Single Source of Truth

---

## 3. MCP Skills (11 Skills)

### Skill 1: `writing-a11y-tests` → B1 + B5 — Code: Done
- [x] MCP Skill class with 7 tools (inkl. `generate_tests_from_journey_file` für B6, `analyze_component` für B1)
- [x] Code-to-tests generator (component selectors to Playwright suite)
- [x] Journey-to-tests generator (natural language to VSR journey tests)
- [x] Journey-file-to-tests generator (B6: `journey.json` → Playwright + Guidepup)
- [x] **B1 `analyze_component`**: Component code → `testbedarf.json` via shared `deriveTestNeeds()` (K-04, Eval `skills/shared/test/derive-test-needs.test.ts`, 6 Tests grün)
- [x] ARIA snapshot management
- [x] Angular schematic for `.a11yrc.json` generation
- [x] Configurable VSR output (separate file + inline steps)
- [x] Selector validation (heuristics + runtime check)
- [x] Template literals with helpers
- [x] Optional `testbedarf.json` input for B5 to focus test generation

### Skill 2: `checking-screen-reader-support` → B4 — Code: Done
- [x] Guidepup fixtures integration (voiceOverTest, nvdaTest)
- [ ] **Eigene `orcaTest` Fixture** (experimentell, opt-in) — im Code nicht gefunden (Abgleich 2026-12-07)
- [x] Matrix: NVDA (Win 2022/2025), VoiceOver (macOS 14/15)
- [x] 4 gültige Kombinationen (Standard-Matrix ohne Orca)
- [x] spokenPhraseLog comparison (role/name/state, not exact phrasing)
- [x] Semantic vs formulation change classification
- [x] Baseline snapshots (`sr-protokoll.json`) mit approval gate
- [x] EARL output from SR results
- [x] APG support check framework
- [x] GitHub Actions workflow generator

### Skill 3: `writing-manual-sr-scripts` → B7 — Code: Done
- [x] Standard combinations (P1=4, P2=3, P3=2) based on WebAIM #11
- [x] SR-specific announcement profiles (NVDA, VO, **JAWS**, TalkBack, Orca)
- [x] **Default: screenreader-friendly** (no icons, timestamps, explicit labels, 80-col wrap)
- [x] Opt-in: icon-friendly (`--icon-friendly` flag)
- [x] Output formats: Markdown, JSON, YAML
- [x] MCP tools: generate_script, list_combinations, get_output_formats, preview_script
- [x] Ethical notes: paid experts, own devices, flexible scheduling

### Skill 4: `recording-a11y-results` → B8 + B9 — Code: Done
- [x] EARL 1.0 creation from axe, Playwright, VSR, SR, manual results
- [x] WCAG criterion extraction from axe tags (wcag143 to 1.4.3)
- [x] Merge multiple EARL reports (newest/strict/manual strategies)
- [x] Suppression register (auditable, with responsible person, expiry)
- [ ] Coverage matrix: `testTypes: string[]` pro Kriterium (keine Rangfolge) — implementiert ist `coverage: TestCoverageType` mit Rangfolge (`getHighestCoverageType`, `scripts/coverage-matrix.ts`, `CoverageEntry` in `skills/shared/src/earl/types.ts`). K-06 offen.
- [x] CLI: create, merge, list, coverage
- [x] MCP tools: create_earl_report, merge_earl_reports, load_earl_report, list_earl_reports, generate_coverage_matrix, add_suppression
- [ ] Diff: Vergleichsschlüssel ohne Severity, Kategorie `changed` für Severity-Wechsel — Schlüssel ist `tool|criterion|selector` (ohne Severity), aber `DiffResult` kennt keine `changed`-Kategorie (`src/types.ts`, `scripts/diff-runs.ts`). K-07 offen.

### Skill 5: `explaining-a11y-results` → B10 — Code: Done
- [x] Fact-checked explanations from EARL reports
- [x] Template-based explanations per criterion (violation, pass, regression, suppression, coverage-gap)
- [x] Multi-language (DE/FR/IT/EN)
- [x] Cites EARL assertion IDs, tool versions, commit
- [x] Flags uncheckable claims (fact-check with hallucination detection)
- [x] MCP tools: explain_report, explain_assertion, get_templates, fact_check
- [x] Audiences: developer, product-owner, executive, screenreader-user
- [x] CLI: explain, explain-assertion, templates
- [x] **Barrierefreiheitserklärung IMMER erzeugt**, Tier-3b-Status als offener Punkt (Q-06)

### Skill 6: `validating-a11y-output` → Querschnitt Q-01..Q-07 — Code: Done
- [x] 12 validation rules (ALL CAPS, Unicode symbols, brackets, emoji, etc.)
- [x] Categories: text-content, structure, output-specific
- [x] Auto-fix for safe violations (Unicode symbols, emoji)
- [x] Output formats: console, JSON, SARIF
- [x] MCP tools: validate_output, get_rules, fix_violations, validate_cli_help
- [x] CLI: validate, rules, fix
- [x] Excludes markdown lists/tables/checkboxes from false positives

### Skill 7: `advising-a11y-obligations` → B11 — Code: Done (17 Fedlex-Tests)
- [x] Fedlex integration (BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4, eCH-0059 V3)
- [x] Obligation lookup by org type (Bund, Kanton, Gemeinde, öffentl. Unternehmen, Privat)
- [x] Deadline tracking (ongoing, upcoming, passed)
- [x] Gap analysis against EARL reports
- [x] **Kantonal**: Verweis auf kantonale Sammlungen/LexFind (keine Fedlex-Links)
- [x] **Gestrichen**: IVG, KVG, BESA, HMiV (kein Bezug zu Web-A11y)
- [x] **DigiV/W013**: Als «ungeprüft» markiert
- [x] MCP tools: check_obligations, get_deadlines, gap_analysis, get_law_details, list_registered_laws
- [x] CLI: check, deadlines, gap, law, list
- [x] WCAG 2.2 AA criteria mapped to legal articles (55 A/AA + 4.1.1 nur in ech0059-v3)

### Skill 8: `auditing-accessibility` → B3 + B13 — Code: Done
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
- [x] **WCAG 2.2 neue A/AA korrekt**: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8
- [x] **2.4.12, 2.4.13 als AAA** (nicht in A/AA Profilen)
- [x] **4.1.1 Parsing**: `removedIn: '2.2'` → nur in `ech0059-v3`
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

### Skill 11: `accessible-story-writer` → B2 — Code: Done (36 Tests)
- [x] SKILL.md specification
- [x] 4 Modes: extend, review, fix, validate
- [ ] **10 Bedarfsgruppen** (nicht 6 disability personas) — Code hat 6 disability-Personas (`skills/accessible-story-writer/src/types.ts`), keine Bedarfsgruppen (Abgleich 2026-12-07). K-08 offen.
- [x] Three-Tier DoD Validation: checks story against Tier 1/2/3a/3b requirements
- [x] Accessibility AC Generation: WCAG-criterion-linked acceptance criteria
- [x] MCP Tools: extend_story, review_story, fix_story, validate_story, get_personas, get_tier_requirements
- [x] 36 Tests Passing, lint & build clean
- [x] Added to main package exports
- [x] Integrated with `a11y-triage.ts` (requirement gate)
- [ ] Default-Profil: `ech0059-v3` — Code-Default ist `wcagLevel = '2.2 AA'` in `extend.ts`, kein `ech0059-v3`-Default (Abgleich 2026-12-07). K-08 offen.

---

## 4. Subagent: `a11y-auditor` — Code: Done
- [x] Specification (`agents/a11y-auditor.md`)
- [x] CLI implementation (`scripts/a11y-auditor.ts`) with 4 commands (run, status, report, init)
- [x] Integrates all 10 skills
- [x] Three-tier workflow: Automated (Tier 1), Screen Reader (Tier 2), Manual (Tier 3)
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

## 6. CLI Scripts (10 total — all working)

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

---

## 7. CI/CD Schematic (`schematics/ci-cd/`) — Code: Done

### Generated Assets (16 templates)
| Category | Files |
|----------|-------|
| GitHub Actions | `.github/workflows/a11y-tier{1,2,3a,3b}.yml` (4) |
| GitLab CI | `.gitlab-ci.yml` (1) |
| Jenkins | `Jenkinsfile` (1) |
| Scripts | `a11y-triage.ts`, `tier3a-checklist.sh`, `tier3b-contract.sh`, `package-json-scripts.json` (4) |
| Docs | `a11y-dod.md`, `expert-onboarding.md`, `transparency-register.json`, `barrier-template.md`, `README.md` (5) |
| Config | `a11yrc.json` (1) — **nur Projektkonfiguration, keine Story-Inhalte** |

### Features
- [x] Multi-CI Support: GitHub Actions, GitLab CI, Jenkins
- [x] Config-Driven: Reads `.a11yrc.json` (baseUrl, Profile, Runner, SR-Matrix, Pfade, Expert*innen-Pool)
- [x] Requirement Gate: `a11y-triage.ts` — blocks stories without a11y ACs
- [x] Tier 1: axe + Playwright on every commit/PR
- [x] Tier 2: Nightly SR regression (NVDA/VoiceOver, Orca opt-in)
- [x] Tier 3a: Manual trigger per sprint/feature — 7 developer journeys
- [x] Tier 3b: Manual trigger per feature/release — expert contracts (MANDATORY)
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
- [x] `CONTRIBUTING.md` — **Exists but needs update** (CoC 2.1 + Mozilla Ladder, no emoji, accessible-cli-output, German pronouns)
- [x] `SKILL_TO_BLOCK_MAP.md` — Skill → Baustein Mapping
- [x] `SKILL_CAPABILITY_CARDS.md` — 11 Fähigkeitskarten (korrigiert)

---

## 9. Evaluation & Quality Gates

### Evaluation — Code: Done, Evals: **Fehlen für P-03/P-04**
- [x] ACT Rules evaluation (`eval-act.ts`) — 9 rule suites, 19 test cases
- [x] Seeded error pages evaluation (`eval-seeded.ts`) — 3 Seiten, gezielt eingebaute Fehler
- [x] Skill evaluation (`eval-skills.ts`) — scaffold
- [x] Oblique Test App evaluation (`eval-oblique-app.ts`) — 9 injected errors

**ACT Results (2026-12-05)**: 9 suites, Avg Precision 51.9%, Recall 100%, F1 68.1%
**Seeded Results**: 3 Seiten, 10 Fehler, Detection 10% (axe-baseline)
**Oblique Results**: 9 Fehler, Detection 11.1%, 7 false positives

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

## 12. Nächste Schritte — Arbeitspakete nach Funktionsdefinition Abschnitt 9

> **Regel**: Ein Paket = ein Baustein oder eine Korrektur. Eval zuerst. «Implementiert» nur mit bestandenem Eval.
> **Reihenfolge**: Empfehlung K-01..K-12 → B6 → B12. Jedes Paket einzeln abnehmbar.
> **Prüfkriterien**: P-01 bis P-15 gelten für **jedes** Paket.

### Phase 1: Korrekturen an Karten und Code (K-01 bis K-12)

| ID | Paket | Beschreibung | Akzeptanz (Bestanden, wenn) | Status |
|----|-------|--------------|------------------------------|--------|
| **K-01** | WCAG 2.2 Liste | `fetching-wcag-source` + `wcag-criteria.ts`: 6 neue A/AA (2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8), 2.4.12/13 als AAA, 4.1.1 nur in `ech0059-v3`. Profile: `ech0059-v3`=50, `wcag22-aa`=55. | Eval: `verify_toolkit_criteria` → 0 Abweichungen. Fixture: 4.1.1 nur in ech0059-v3. Fixture: 3.3.7/3.3.8 in wcag22-aa. | ✅ **ERLEDIGT** |
| **K-02** | Rechtsbezüge Bund | B2, B3, B4, B10, B11 Karten + Code: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019). DigiV/W013 als «ungeprüft» markiert. BehiG Art. 8 nur als Rechtsanspruch. | Eval: Fedlex-Links prüfbar. Mensch: Stichprobe. | ✅ **ERLEDIGT** |
| **K-03** | Kantonales Recht | B11: Keine Fedlex-Links für Kantone. Verweis auf kantonale Sammlung/LexFind. IVG, KVG, BESA, HMiV gestrichen. | Eval: Kanton ZH → «siehe kantonale Sammlung». | ✅ **ERLEDIGT** |
| **K-04** | B5 ohne B1-Aufruf | `deriveTestNeeds()` in `shared/`. B1 und B5 importieren beide. Eval für `deriveTestNeeds()` mit eigener Fixture. Statische Prüfung (P-06): kein Import B1 in B5. | Eval: `deriveTestNeeds(Button.tsx)` → Soll-Fixture. P-06: Importregel grün. | ✅ **ERLEDIGT** (Commit `6c0778b`) |
| **K-05** | B10 + Q-06 | Erklärung IMMER erzeugt. Ohne Tier-3b-Befunde → offener Punkt «Prüfung durch Expert*innen mit Behinderung fehlt». | Eval: EARL ohne Tier-3b → Erklärung mit offenem Punkt. | ✅ **ERLEDIGT** (2026-12-06, Commit `976957f`): Eval `b10-explanation-generation.eval.test.ts`, 23 Tests grün (verifiziert 2026-12-07, `npx vitest run` im selben File). Hinweis: uncommittete Änderungen an `b10-...eval.test.ts`, `explainer.ts`, `types.ts` im Working Tree. |
| **K-06** | B9 ohne Rangfolge | `testTypes: string[]` pro Kriterium (automatisch, screenreader, manuell, nicht-prüfbar). Kein `coverage` Feld mit Rangfolge. | Eval: Matrix listet alle gefundenen testTypes. | Offen — implementiert ist `coverage: TestCoverageType` mit Rangfolge (`getHighestCoverageType`); `testTypes[]` fehlt. |
| **K-07** | B8 Vergleichsschlüssel | Schlüssel: Regel + SC + normalisierter Fundort + Profil. Severity-Wechsel → Kategorie `changed`. | Eval: Severity High→Medium → changed=1, new=0, fixed=0. | Offen — `assertionKey` ist `tool|criterion|selector` ohne Profil; `DiffResult` kennt keine `changed`-Kategorie (`scripts/diff-runs.ts`, `src/types.ts`). |
| **K-08** | B2 Standardprofil | Default `ech0059-v3`. 10 Bedarfsgruppen (nicht 6). | Eval: Fixture ohne Profil → ech0059-v3. Anzahl Gruppen = 10. | Offen — Code hat 6 disability-Personas, Default `wcagLevel = '2.2 AA'` (`skills/accessible-story-writer/`). |
| **K-09** | B3 Abnahme | Keine 30%-Schwelle. Pro eingebautem Fehler: ACT-Regel prüft, ob axe ihn finden kann. Gezieltes Assertion pro Fehler. | Eval: 3 Seeded Pages, je Fehler Assertion (found/missed dokumentiert). | ✅ **ERLEDIGT** (2026-12-06, Commit `d0915c6`): 6 Seeded Pages + `ACT-RULES-REFERENCE.md`, Eval `b3-automated-testing.eval.test.ts`, 9 Tests grün (verifiziert 2026-12-07, `npx vitest run` im selben File), Mutationsnachweise in `AGENT_STATE.md`. Hinweis: uncommittete Änderungen am Eval-Test und an `ACT-RULES-REFERENCE.md` im Working Tree. |
| **K-10** | B4 Fixtures | Baseline: `sr-protokoll.json` (nicht .yaml). Eigene `orcaTest` Fixture im Repo, experimentell. | Eval: Baseline `button.sr-protokoll.json` + Test → 0 Abweichungen. Orca Fixture existiert. | Offen — `sr-protokoll.json` und `orcaTest` Fixture nicht im Repo gefunden (Abgleich 2026-12-07). |
| **K-11** | B7 JAWS | `screenreader` Input akzeptiert `jaws`. Eval erzeugt JAWS-Skript. | Eval: Input `jaws` → Skript mit JAWS-Profil. | Offen — JAWS-Profile vorhanden in `writing-manual-sr-scripts/src/core/generator.ts`, aber kein JAWS-Eval-Test im Repo (Abgleich 2026-12-07). |
| **K-12** | B12 PAC-Vertrag | PAC nicht als Tool in EARL. `earl:untested` mit `description: "manuelle PAC-Prüfung offen"`. | (Vertrag für B12, Skill kommt später) | Offen — Vertrag in `SKILL_CAPABILITY_CARDS.md` (B12) dokumentiert, keine Implementierung (Skill folgt, Abgleich 2026-12-07). |

### Phase 2: Neue Bausteine

| ID | Paket | Beschreibung | Abnahme | Status |
|----|-------|--------------|---------|--------|
| **B6** | Tests aus Journeys | `journey.json` → Playwright + Guidepup Tests. 3 Fixture-Journeys (Formular, Navigation, Dialog). Tests syntaktisch gültig, laufen gegen Testseite, schlagen bei eingebautem Fehler an. B6 liest keine Story, keinen Komponentencode. | 3 Fixture-Journeys: Tests laufen, Fehler erkannt. P-01..P-15. | **Nach K-01..K-12** |
| **B12** | PDF prüfen | veraPDF für PDF/UA-1 → `befunde.earl.json`. PAC → `earl:untested` mit Hinweis. Keine Konformitätsaussage. | Getaggte PDF: 0 Fehler. Untagged: veraPDF Fehler + untested PAC. | **Nach B6** |

---

## 13. Offene Punkte / Blockiert

| Thema | Status | Nächster Schritt |
|-------|--------|------------------|
| **Evals für alle Bausteine** | Teilweise erledigt | Eval-Infrastruktur für alle 11 Skills (Commit `29a9b48`). B3-Eval (9 Tests) und B10-Eval (23 Tests) grün, Mutationsnachweise in `AGENT_STATE.md` (verifiziert 2026-12-07). Offen: je Anforderung ein Eval (P-03/P-04) für sämtliche 11 Skills durchgehend belegt |
| **Unabhängigkeitstests CI** | Fehlen | P-05: Jeder Skill in leerer Umgebung mit Fixtures |
| **CONTRIBUTING.md** | Veraltet | CoC 2.1, Mozilla Ladder, no emoji, accessible-cli-output, Pronomen |
| **Subagent CI/CD** | Fehlt | GitHub Actions für `a11y-auditor` |
| **Remediation Roadmap** | Fehlt | Skill 8 + Subagent: Priority Sorting by Legal Basis |
| **fetching-wcag-source ↔ fact-check.ts** | Fehlt | CI-Integration für automatisierte WCAG-Quellen-Verifikation |

---

## 14. Belege & Quellen

- WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- WCAG2ICT: https://www.w3.org/TR/wcag2ict/
- Fedlex: https://www.fedlex.admin.ch/
- eCH-0059 V3: https://www.ech.ch/vechweb/page?p=dossier&documentNumber=eCH-0059&documentVersion=3.0
- ACT Rules: https://www.w3.org/WAI/standards-guidelines/act/rules/
- ISO/IEC/IEEE 29148:2018: https://www.iso.org/standard/72089.html
- EARS: https://research.manchester.ac.uk/en/publications/easy-approach-to-requirements-syntax-ears/

---

## 15. Arbeitsregeln (Kurzform aus Funktionsdefinition Abschnitt 7)

1. **Ein Paket = ein Baustein/Korrektur**. Eval zuerst (Fixture, Expected, Rule).
2. **Belege nur W3C/Fedlex**. Rechtsangaben: Fedlex-Link + Abrufdatum oder «ungeprüft».
3. **«Implementiert» nur mit bestandenem Eval** (Befehl + Ausgabe mitliefern).
4. **Stopp & nachfragen** bei: Funktion/Screenreader/Quelle entfernen, Vertrag/Schema ändern, Widerspruch zu Konzept/Entscheidungen, Rechtsangabe unbelegt, Eval nur durch Eval-Änderung grün.
5. **Bericht nach Paket**: Geänderte Dateien, Eval-Ausgaben, P-01..P-15 Status, Annahmen, offene Punkte. Text-Status, keine Emoji.

---

## 16. Prüfkriterien P-01..P-15 (Kurzform)

| ID | Kriterium | Prüfung |
|----|-----------|---------|
| P-01 | Karte 12 Felder | Skript |
| P-02 | EARS-Satzschablone, keine Füllwörter | Skript + Mensch |
| P-03 | Jede Anforderung → Eval (Tabelle) | Skript |
| P-04 | Alle Evals grün, mindestens 1 Fehler-Fixture schlägt an | Skript |
| P-05 | Leere Umgebung + Fixtures | CI-Job |
| P-06 | Kein Baustein-Import untereinander | ESLint/dependency-cruiser |
| P-07 | Ausgabe gegen Vertragsschema | Skript |
| P-08 | WCAG = W3C (via fetching-wcag-source) | Skript |
| P-09 | Rechtsangaben: Fedlex-Link + Datum oder ungeprüft | Skript + Mensch |
| P-10 | validating-a11y-output: 0 Verstösse Q-01..Q-07 | Skript |
| P-11 | accessible-cli-output: 0 Verstösse | Skript |
| P-12 | Alle anderen Evals grün | CI |
| P-13 | Keine feste Entscheidung geändert | Mensch (Diff) |
| P-14 | Bericht: Befehle, Ausgaben, Text-Status, Annahmen markiert | Mensch |
| P-15 | Nicht-binäre Schreibweise, Bedarf nicht Defizit | Mensch + Hinweis-Skript |

---

## 17. Abgleich Workbook mit Git-Stand (2026-12-07)

> Methode: `git log --since=2026-12-05`, Datei-Existenzprüfungen
> (`find`, `grep`), und `npx vitest run` für die drei vorhandenen Eval-
> Dateien (Ergebnis: 38 Tests grün, Exit 0). Keine ACT-/Seeded-/
> Oblique-Läufe gemessen; die Zahlen in Abschnitt 9 bleiben unverändert.

**Befund:** WORKBOOK war gegenüber dem Git-Stand vom 2026-12-06
veraltet. Gegenüber `AGENT_STATE.md` (ebenfalls gründlich, aber
aktueller) zusätzlich mehrfach zu optimistisch (Haken ohne Beleg).

**Korrekturen in diesem Abgleich:**
- Orca-Fixture (Skill 2): Haken entfernt, im Repo nicht gefunden.
- K-06/K-07: Checkboxen/Haken korrigiert, Implementierung weicht ab.
- Skill 11: 10 Bedarfsgruppen und Default-Profil-Haken entfernt/korrigiert.
- K-05 und K-09: als erledigt belegt (Commits, Eval-Ausgaben oben).
- `Last updated` auf 2026-12-07 gesetzt.

**Offene Diskrepanzen (nicht durch diesen Abgleich behoben):**
- Working Tree hat uncommittete Änderungen an B3-/B10-Evals,
  `explainer.ts`, `types.ts`, `check-protected.ts`, `package.json`,
  `.gitignore` u. a. — Status dieser Änderungen nicht geprüft.
- Section 3 Skill-Checkboxen im Übrigen nicht einzeln re-verifiziert.
- `AGENT_STATE.md` listet B11 `dataQuality` als OFFEN, obwohl Commits
  `ceca947`/`9ef8acf` das Feld und erweiterte Tests brachten. Nicht
  aufgelöst, siehe AGENT_STATE für Details.
- 136 getrackte `earl-*.json`-Dateien im Working Tree gelöscht
  (unstaged), 56 untracked gelöscht. `.gitignore` um
  `packages/a11y-quality/earl-*.json` ergänzt.
- 192 untracked/getrackte Reports-Artefakte (`earl-*.json`) und der
  Stand von `test-data/` sind nicht Teil dieses Abgleichs.

---

**Aktueller Fokus**: B3- und B10-Evals **FERTIG** (2026-12-06, Commits `d0915c6`, `976957f`, je 9 bzw. 23 Tests grün). Es stehen aus: B11 `dataQuality` vervollständigen (a-d laut `AGENT_STATE.md`), K-04b (B5 `generateFromCode` Eval ohne `testbedarf.json`), danach K-06 bis K-08 und K-10 bis K-12.