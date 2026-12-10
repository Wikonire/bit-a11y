# Capability cards — 11 skills per concept doc Section 2 (CORRECTED)

> Every card must have **all fields** filled in. Requirements follow EARS: “When <trigger>, <Building Block> delivers <output>.”
> No words like “ideally”, “suitable”, “etc.”.
> **All review corrections applied** (WCAG 2.2 list, legal references, independence, logic errors, smaller points).

---

## Skill 1: `writing-a11y-tests` → Building Blocks B1 + B5

### B1: Component Analysis

| Feld | Inhalt |
|------|--------|
| **ID and name** | B1 `analyzing-components` |
| **Purpose** | Determines the test needs of a UI component from its code. |
| **Trigger** | A person or the pipeline provides a component path or source code. |
| **Required inputs** | `componentPath: string` — path to component file (TypeScript/TSX/Vue/Svelte) oder `sourceCode: string` — source code directly. |
| **Optional inputs** | `designSystemDoc: string` — path to design system documentation (JSON/MD) for role mapping. |
| **Output** | `testbedarf.json` (Schema v1, see Section 3). |
| **Rules** | <ul><li>Every criterion with SC number, level (A/AA/AAA), profile (`ech0059-v3` \| `wcag22-aa` \| `wcag22-aaa`).</li><li>Navigation modes per criterion: `tab`, `virtual-cursor`, `screenreader-cursor`, `touch-swipe`.</li><li>Test type: `automatic` \| `screenreader` \| `manual` \| `nicht-pruefbar`.</li><li>No conformance statement .</li><li>WCAG 2.2 new A/AA criteria correct: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8. 2.4.12 and 2.4.13 are AAA.</li></ul> |
| **Non-goals** | Does not check whether the component is conformant. Does not run tests. Reads no stories. |
| **Legal reference** | eCH-0059 V3 (WCAG 2.1 AA, profile `ech0059-v3`), WCAG 2.2 (profile `wcag22-aa`, `wcag22-aaa`). For the federal administration: BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019). |
| **Error behavior** | <ul><li>If `componentPath` does not exist: abort with “component not found: <path>”.</li><li>If source code not parseable: abort with “invalid component code: <error>”.</li><li>If output schema validation fails: abort with “testbedarf.json invalid: <field>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: `Button.tsx` → testbedarf contains 2.1.1 (tab), 2.4.7 (tab), 4.1.2 (tab+virtual), 1.3.1 (virtual), 3.2.2 (tab).</li><li>Fixture: `Heading.tsx` → testbedarf contains 1.3.1 (virtual), 2.4.6 (virtual), **no** 2.4.10 (AAA, own profile).</li><li>Fixture: `Nav.tsx` → testbedarf contains 1.3.1 (virtual), 2.4.1 (virtual), 2.1.1 (tab for links), 2.4.3 (tab).</li><li>Fixture: WCAG 2.2 mapping → 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8 as A/AA, 2.4.12/2.4.13 as AAA.</li></ul> |
| **Priority** | Must |

---

### B5: Generate Tests from Code

| Feld | Inhalt |
|------|--------|
| **ID and name** | B5 `generating-tests-from-code` |
| **Purpose** | Generates executable Playwright tests for a component based on its test needs. |
| **Trigger** | A person or the pipeline provides component code and optionally `testbedarf.json`. |
| **Required inputs** | `componentPath: string` oder `sourceCode: string`. |
| **Optional inputs** | `testbedarf: testbedarf.json` — when present, only tests for the listed criteria are generated. |
| **Output** | Playwright test file (`*.spec.ts`) with:<ul><li>One test per criterion (Name: SC number).</li><li>Selector heuristic + Runtime validation.</li><li>Tags: `wcag:<SC>`, `profile:<profile>`, `mode:<navigation>`.</li></ul> |
| **Rules** | <ul><li>Tests are deterministic — no LLM logic at runtime.</li><li>**No call to B1**. Shared library function `deriveTestNeeds(componentCode)` is imported by B1 and B5 (from `@bit-a11y/a11y-quality-shared`). B5 remains callable standalone.</li><li>Generated tests check **only** the criterion, no conformance.</li></ul> |
| **Non-goals** | Does not run tests. No story analysis. No SR tests (Guidepup). Calls no other Building Block. |
| **Legal reference** | eCH-0059 V3, WCAG 2.2 — via `testbedarf.json` profileangaben. |
| **Error behavior** | <ul><li>If component not found: abort with “component not found: <path>”.</li><li>If `testbedarf.json` schema error: abort with “testbedarf.json invalid: <field>”.</li><li>If selector heuristic finds nothing: test with `test.skip` and warning “selector not determinable: <component>”.</li></ul> |
| **Acceptance criteria** | <ul><li><strong>B5-01</strong>: fixture `Button.tsx` → generates 5 tests (2.1.1, 2.4.7, 4.1.2, 1.3.1, 3.2.2), all with correct tags (`wcag:<SC>`, `profile:<profile>`, `mode:<navigation>`).</li><li><strong>B5-02</strong>: fixture without `testbedarf.json` → identical result to the `deriveTestNeeds()` result (own fixture).</li><li><strong>B5-03</strong>: generated tests run in Playwright without errors (syntax, imports).</li><li><strong>B5-04</strong>: invalid input (missing required fields) → abort with message “CodeToTestsGenerator expects CodeInput”.</li></ul> |
| **Priority** | Must |

---

## Skill 2: `checking-screen-reader-support` → Building Block B4

### B4: Screenreader-Regression

| Feld | Inhalt |
|------|--------|
| **ID and name** | B4 `screenreader-regression` |
| **Purpose** | Runs real screenreader tests via Guidepup and compares the spoken output against the baseline. |
| **Trigger** | A person or the pipeline provides a test file (Playwright + Guidepup) and a baseline protocol. |
| **Required inputs** | <ul><li>`testFile: string` — path to the test file (uses `voiceOverTest`, `nvdaTest`, `orcaTest`).</li><li>`baselineDir: string` — directory with `sr-protokoll.json` baselines (contract format, **not** `.yaml`).</li></ul> |
| **Optional inputs** | `matrix: SRMatrixConfig` — Screenreader/OS/Browser-combinations (Default: NVDA/Win/Chrome, VoiceOver/macOS/Safari). Orca: experimental, opt-in, via guidepup `orcaTest` (from `@guidepup/playwright` 0.21.0). source: guidepup.dev Guidepup class, 'Orca for Linux'. |
| **Output** | <ul><li>`befunde.earl.json` — EARL 1.0 with SC, level, profile, test type `screenreader`, SR/browser/OS/version.</li><li>`sr-protokoll.json` — new `spokenPhraseLog` per element for the next baseline (contract format).</li></ul> |
| **Rules** | <ul><li>Comparison: role, name, state — **not** exact phrasing.</li><li>Change classification: `semantic` (role/name/state changed) \| `formulation` (wording only).</li><li>Always mark Orca results as `experimental: true`.</li><li>No baseline → abort with the command to create one.</li></ul> |
| **Non-goals** | Does not create baselines (separate command). None automaticen Tests (axe/Playwright). No story analysis. |
| **Legal reference** | eCH-0059 V3 (WCAG 2.1 AA), WCAG 2.2 AA — via `befunde.earl.json` profile. For the federal administration: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4. |
| **Error behavior** | <ul><li>If `baselineDir` empty/missing: abort with “no baseline found. Create it with: <command>”.</li><li>If Guidepup fixture not available: abort with “fixture <name> not available: <OS/SR>”.</li><li>If test file schema error: abort with “test file invalid: <field>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: baseline `button.sr-protokoll.json` + test → `befunde.earl.json` with 0 deviations.</li><li>Fixture: changed role → `semantic` deviation in EARL, `experimental: false` for VoiceOver/NVDA.</li><li>Fixture: Orca chosen → results contain `experimental: true`, fixture is `@guidepup/playwright` `orcaTest`.</li><li>Matrix: 4 valid combinations (NVDA/Win/Chrome, NVDA/Win/Edge, VO/macOS/Safari, VO/macOS/Chrome).</li></ul> |
| **Priority** | Must |

---

## Skill 3: `writing-manual-sr-scripts` → Building Block B7

### B7: Manuelle Screenreader-Test scripts

| Feld | Inhalt |
|------|--------|
| **ID and name** | B7 `generating-manual-sr-scripts` |
| **Purpose** | Generates human-executable screenreader test scripts (Markdown) for Manual Dev Tests / Manual AT Tests. |
| **Trigger** | A person provides `journey.json` (from story) or `testbedarf.json` (from component) + screenreader combination. |
| **Required inputs** | <ul><li>`input: journey.json \| testbedarf.json` — at least one.</li><li>`screenreader: 'nvda' \| 'voiceover' \| 'jaws' \| 'talkback' \| 'orca'` — Target screenreader. **JAWS added** (WebAIM: most-used desktop combination).</li></ul> |
| **Optional inputs** | `outputFormat: 'markdown' \| 'json' \| 'yaml'` (Default: markdown). |
| **Output** | Test script (Markdown) with:<ul><li>Steps grouped by navigation mode: tab, virtual cursor, reading cursor, touch swipe.</li><li>Per step: keys, expected announcement, WCAG criterion, profile.</li><li>Screenreader-specific announcement profiles (NVDA, VO, **JAWS**, TalkBack, Orca).</li><li>Default: **screenreader-friendly** (no icons, timestamps, explicit labels, 80 columns).</li><li>Opt-in: `--icon-friendly` for symbol output.</li></ul> |
| **Rules** | <ul><li>No automatic execution — documentation for humans only.</li><li>Ethical note: paid experts, own devices, flexible scheduling.</li><li>If `journey.json` + `testbedarf.json` both present: union of steps, duplicates removed.</li></ul> |
| **Non-goals** | Does not run tests. No automatic checking. No story analysis. |
| **Legal reference** | eCH-0059 V3, WCAG 2.2 — criteria from input files. |
| **Error behavior** | <ul><li>If neither `journey.json` nor `testbedarf.json` is readable: abort with “input file missing or invalid: <path>”.</li><li>If screenreader unknown: abort with “unknown screenreader: <value>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: `journey.json` (checkout flow) + `voiceover` → script with 4 mode sections, 12 steps, all with SC/profile.</li><li>Fixture: `testbedarf.json` (button) + `jaws` → script with tab and virtual-cursor steps, JAWS profile.</li><li>Output validation: `accessible-cli-output validate` → 0 violations.</li></ul> |
| **Priority** | Must |

---

## Skill 4: `recording-a11y-results` → Building Blocks B8 + B9

### B8: compare runs

| Feld | Inhalt |
|------|--------|
| **ID and name** | B8 `comparing-runs` |
| **Purpose** | Compares two EARL reports and lists new, fixed, unchanged, changed findings. |
| **Trigger** | A person or the pipeline provides two `befunde.earl.json` files. |
| **Required inputs** | <ul><li>`current: befunde.earl.json` — current run.</li><li>`baseline: befunde.earl.json` — baseline (e.g. main branch).</li></ul> |
| **Optional inputs** | None. |
| **Output** | JSON list:<ul><li>`new: Finding[]` — in current, not in baseline.</li><li>`fixed: Finding[]` — in baseline, not in current.</li><li>`unchanged: Finding[]` — identical in both (rule, SC, normalized location, profile).</li><li>`changed: Finding[]` — same location, but different severity or other attribute (with `before`/`after`).</li></ul> |
| **Rules** | <ul><li>**Comparison key**: `ruleId` + `wcagCriterion` + `normalizedLocation` + `profile` — **severity NOT in the key** (otherwise the same finding appears as new + fixed).</li><li>profile (`ech0059-v3` / `wcag22-aa`) is compared — different profile = new finding.</li><li>Category `changed` for severity changes or other attribute changes.</li><li>No scoring — just a diff list.</li></ul> |
| **Non-goals** | No conformance statement. No remediation. |
| **Legal reference** | eCH-0059 V3, WCAG 2.2 — via profile in EARL. |
| **Error behavior** | <ul><li>If a file is missing/schema error: abort with “EARL file invalid: <path> <field>”.</li><li>If profiles incompatible: warning “profiles differ: baseline=<X>, current=<Y>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: baseline 5 findings, current 7 (2 new, 1 fixed, 1 severity changed) → output: new=2, fixed=1, unchanged=3, changed=1.</li><li>Fixture: identical files → new=0, fixed=0, changed=0, unchanged=all.</li><li>Fixture: severity High → Medium at the same location → `changed` with `before: High, after: Medium`, NOT new+fixed.</li></ul> |
| **Priority** | Must |

---

### B9: Abdeckung zeigen

| Feld | Inhalt |
|------|--------|
| **ID and name** | B9 `showing-coverage` |
| **Purpose** | Generates a coverage matrix per WCAG criterion: which test types were performed. |
| **Trigger** | A person or the pipeline provides one or more `befunde.earl.json` + profile. |
| **Required inputs** | <ul><li>`earlFiles: string[]` — one or more EARL files.</li><li>`profile: 'ech0059-v3' \| 'wcag22-aa' \| 'wcag22-aaa'` — target profile.</li></ul> |
| **Optional inputs** | None. |
| **Output** | Matrix (JSON + Markdown) with one line per SC of the profile:<ul><li>`criterion: "1.4.3"`</li><li>`level: "AA"`</li><li>`testTypes: string[]` — **all** test types per criterion, project-wide in English enum (`automatic`, `screenreader`, `manual`, `untested` = untestable); no ranking, no rollup to `mixed`.</li><li>`tools: string[]` — which tools (axe, playwright, guidepup, manual).</li><li>`evidence: string[]` — EARL assertion IDs.</li></ul> |
| **Rules** | <ul><li>Only criteria **of the chosen profile** are listed.</li><li>**No ranking** of test types — all found `testTypes` are listed.</li><li>No conformance statement — coverage type only.</li></ul> |
| **Non-goals** | Runs no checks. Does not score. |
| **Legal reference** | eCH-0059 V3 (profile `ech0059-v3`), WCAG 2.2 (profile `wcag22-aa`, `wcag22-aaa`). |
| **Error behavior** | <ul><li>If EARL file schema error: abort with “EARL file invalid: <path> <field>”.</li><li>If profile unknown: abort with “unknown profile: <value>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: 3 EARL files (axe, guidepup, manual) + `ech0059-v3` → matrix with 50 lines, each with a `testTypes` array.</li><li>Fixture: criterion found only in axe → `testTypes=["automatic"]`, `tools=["axe"]`.</li><li>Fixture: criterion in guidepup + manual → `testTypes=["screenreader","manual"]`, `tools=["guidepup","manual"]`.</li></ul> |
| **Priority** | Must |

---

## Skill 5: `explaining-a11y-results` → Building Block B10

### B10: explain and report

| Feld | Inhalt |
|------|--------|
| **ID and name** | B10 `explaining-reporting` |
| **Purpose** | Generates understandable reports and a draft accessibility statement from EARL. |
| **Trigger** | A person provides `befunde.earl.json` (and optionally `coverage-matrix.json` from B9). |
| **Required inputs** | `earlFile: befunde.earl.json` |
| **Optional inputs** | <ul><li>`coverageMatrix: coverage.json` — from B9 for gap hints.</li><li>`audience: 'developer' \| 'product-owner' \| 'executive' \| 'screenreader-user'` — Default: enveloper.</li><li>`language: 'en' | 'fr' | 'it' | 'de'\|language: 'en' | 'fr' | 'it' | 'de'\|language: 'en' | 'fr' | 'it' | 'de'\|language: 'en' | 'fr' | 'it' | 'de'` — Default: en.</li></ul> |
| **Output** | <ul><li>Report (Markdown/HTML) with: summary, findings by severity, gaps (from coverage), remediation recommendations.</li><li>**Draft accessibility statement (HTML) — ALWAYS**. If Manual AT Tests is missing, it contains as an open point: “No evaluation by paid disabled experts (Manual AT Tests) is present.” (Q-06).</li></ul> |
| **Rules** | <ul><li>**Fact-checked**: every statement cites the EARL assertion ID, tool, version, commit.</li><li>Unverifiable statements → “Assumption: <text>” (Q-07).</li><li>No conformance statement — evidence only.</li><li>The statement is **always** generated. Its Manual AT Tests status is documented in it (Q-06).</li></ul> |
| **Non-goals** | Runs no checks. Does not replace human evaluation. |
| **Legal reference** | eCH-0059 V3, BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019), W013 v1.0 (date **unverified**, Federal Chancellery slides: 11.12.2025), UN CRPD Art. 9 — for the statement text. DigiV SR 172.019.1, W013 2.3.1.1: **unverified, mark as assumption**. |
| **Error behavior** | <ul><li>If `earlFile` schema error: abort with “EARL file invalid: <path> <field>”.</li><li>If `coverageMatrix` schema error: warning “coverage matrix ignored: <error>”, continues.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: EARL with 3 findings (critical, high, medium) + coverage → report contains all 3, gaps listed, assumptions marked.</li><li>Fixture: **no** Manual AT Tests findings → statement text is generated AND contains the Q-06 note as an open point.</li><li>Output validation: `accessible-cli-output validate` → 0 violations.</li></ul> |
| **Priority** | Must |

---

## Skill 6: `validating-a11y-output` → Querschnitt (Q-01 bis Q-07)

> **Not its own Building Block.** Validiert **Outputs of all Building Blocks** gegen cross-cutting requirements.

| Feld | Inhalt |
|------|--------|
| **ID and name** | `validating-a11y-output` (Cross-cutting Validator) |
| **Purpose** | Checks all toolkit output for compliance with the cross-cutting requirements Q-01 to Q-07. |
| **Trigger** | A person or a CI pipeline provides any output file (EARL, report, script, CLI output). |
| **Required inputs** | `file: string` — path to the file to check. |
| **Optional inputs** | `schema: string` — expected contract schema (`earl`, `testbedarf`, `journey`, `sr-protokoll`, `coverage`, `report`). |
| **Output** | `ValidationResult` (JSON):<ul><li>`valid: boolean`</li><li>`violations: { rule: Q-01..Q-07, location: string, message: string }[]`</li><li>`autoFixable: boolean` — for safe rules (emoji, spinner, ALL CAPS).</li></ul> |
| **Rules** (12 Validation rules, subset of Q-01..Q-07):<ul><li>**Q-01**: every WCAG criterion → SC number, level, profile.</li><li>**Q-02**: every legal statement → Fedlex article/norm with version (federal: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4).</li><li>**Q-03**: automatically not found ≠ conformant (label “automatically not found”).</li><li>**Q-04**: required input missing → abort with file+field.</li><li>**Q-05**: CLI output: text labels, no emoji/spinner, summary at the end.</li><li>**Q-06**: report → statement always generated, Manual AT Tests status documented.</li><li>**Q-07**: unverified statement → “Assumption: ...”.</li><li>Extra: no Unicode arrows, no tables in the terminal, line length ≤ 80.</li></ul> |
| **Non-goals** | Does not fix automatically (except `autoFixable`). Runs no checks. |
| **Legal reference** | eCH-0059 V3, WCAG 2.2, ISO/IEC/IEEE 29148:2018 (requirements quality). |
| **Error behavior** | If file not readable: abort with “file not readable: <path>”. |
| **Acceptance criteria** | <ul><li>Fixture: EARL without profile → violation Q-01.</li><li>Fixture: report without Manual AT Tests note in statement → violation Q-06.</li><li>Fixture: CLI output with emoji → violation Q-05 (autoFixable).</li><li>Fixture: statement “button is accessible” without evidence → violation Q-03 + Q-07.</li></ul> |
| **Priority** | Must |

---

## Skill 7: `advising-a11y-obligations` → Building Block B11

### B11: Recht, Ethik, Grenzen beraten

| Feld | Inhalt |
|------|--------|
| **ID and name** | B11 `advising-obligations` |
| **Purpose** | Answers questions about legal obligations, deadlines, gap analysis with Fedlex evidence. |
| **Trigger** | A person asks a question (organisation type, technology, scope). |
| **Required inputs** | `question: QuestionInput` — structured:<ul><li>`orgType: 'bund' \| 'kanton' \| 'gemeinde' \| 'public-enterprise' \| 'private'`</li><li>`scope: 'website' \| 'webapp' \| 'mobile-app' \| 'document' \| 'kiosk'`</li><li>`currentState?: 'new' \| 'existing' \| 'major-update'`</li></ul> |
| **Optional inputs** | `earlFile: befunde.earl.json` — for gap analysis (B9 matrix as basis). |
| **Output** | `AdviceResult` (JSON):<ul><li>`obligations: { law: string, article: string, version: string, deadline: string, status: 'ongoing' \| 'upcoming' \| 'passed' }[]`</li><li>`gapAnalysis?: { criterion: string, required: boolean, tested: boolean, evidence: string }[]` — nur if `earlFile` gegeben.</li><li>`citations: { source: 'fedlex', uri: string, retrieved: string }[]` — every statement evidenced.</li></ul> |
| **Rules** | <ul><li>**Every** statement with Fedlex URI (SR number, art., version) and retrieval date.</li><li>profiles: `ech0059-v3` (legally authoritative, federal) vs. `wcag22-aa` (voluntary).</li><li>**Federal**: BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019). BehiG Art. 8 = legal claim, not an obligation.</li><li>**Cantons**: ZH, BE, VD, GE, TI, BS, SG, AG, LU — **not on Fedlex**, reference to cantonal collections/LexFind.</li><li>IVG, KVG, BESA, HMiV **removed** (no relation to web accessibility). BESA is not a law.</li><li>DigiV SR 172.019.1, W013 2.3.1.1, W013 v1.0 (2026-01-01): **unverified, mark as assumption** until full-text verification.</li><li>No legal advice — deliver evidence only.</li></ul> |
| **Non-goals** | Does not replace legal advice. Runs no checks. |
| **Legal reference** | BehiG (SR 151.3) Art. 14 Abs. 2, BehiV Art. 10, EMBAG (SR 172.019) Art. 3 Abs. 4, eCH-0059 V3. Cantonal laws: reference to cantonal collections. DigiV, W013: **unverified**. |
| **Error behavior** | <ul><li>If `orgType` invalid: abort with “unknown organisation type: <value>”.</li><li>If Fedlex not reachable: abort with “Fedlex not reachable: <error>” (cache 7 days).</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: `orgType=bund, scope=website` → obligations: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4, eCH-0059 V3, all with Fedlex URI + date.</li><li>Fixture: with `earlFile` → gap analysis lists 50 criteria (ech0059-v3) with tested/required.</li><li>Fixture: canton ZH → note “cantonal law not on Fedlex, see cantonal collection/LexFind”.</li></ul> |
| **Priority** | Must |

---

## Skill 8: `auditing-accessibility` → Building Blocks B3 + B13

### B3: automatic evaluation

| Feld | Inhalt |
|------|--------|
| **ID and name** | B3 `automated-testing` |
| **Purpose** | Runs automatic checks (axe-core, Playwright, emulation) and delivers EARL. |
| **Trigger** | A person or the pipeline provides URL(s) or a build artifact. |
| **Required inputs** | `urls: string[]` — URLs to check (at least 1). |
| **Optional inputs** | <ul><li>`testbedarf: testbedarf.json` — focuses the check on the listed criteria/selectors.</li><li>`config: AutomatedConfig` — browser, tags (wcag2aa, wcag21aa, best-practice), fail level.</li></ul> |
| **Output** | `befunde.earl.json` with:<ul><li>Test type: `automatic` for all findings.</li><li>Tool: `axe-core:<version>`, `playwright:<version>`.</li><li>profile per finding: `ech0059-v3` \| `wcag22-aa` (mapped from axe tags).</li><li>No conformance statement — label “automatically not found” for passes (Q-03).</li></ul> |
| **Rules** | <ul><li>axe-core tags → WCAG SC + profile mapping (shared/wcag/axe-tags.ts).</li><li>Playwright checks for criteria axe does not cover (e.g. 2.4.7 focus-visible).</li><li>Emulation: reduced-motion, high-contrast, zoom 200% for 1.4.10/1.4.4.</li><li>If `testbedarf.json` given: only check these selectors/criteria.</li></ul> |
| **Non-goals** | No screenreader evaluation (Guidepup → B4). No manual evaluation. No story analysis. |
| **Legal reference** | eCH-0059 V3, WCAG 2.2 — via profile in EARL. For the federal administration: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4. |
| **Error behavior** | <ul><li>If URL not reachable: abort with “URL not reachable: <URL> <HTTP status>”.</li><li>If `testbedarf.json` schema error: abort with “testbedarf.json invalid: <field>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: 3 seeded pages with 1-2 **deliberately seeded errors** per criterion → for each error: check whether axe can find it per ACT rule, targeted assertion per error.</li><li>Fixture: ACT test cases (9 suites) → precision/recall documented per rule.</li><li>Fixture: with `testbedarf.json` (button selector only) → only button-related findings.</li></ul> |
| **Priority** | Must |

---

### B13: combine story and component (optional)

| Feld | Inhalt |
|------|--------|
| **ID and name** | B13 `merging-story-component` |
| **Purpose** | Generates a combined test plan from story journeys and component test needs. |
| **Trigger** | A person or the pipeline provides `journey.json` + `testbedarf.json`. |
| **Required inputs** | <ul><li>`journey: journey.json` — from B2 (Story-Analyse).</li><li>`testbedarf: testbedarf.json` — from B1 (Component Analysis).</li></ul> |
| **Optional inputs** | None. |
| **Output** | `testplan.json` (Schema v1):<ul><li>`journeys: JourneyStep[]` — from `journey.json` enriched with `testbedarf` per component.</li><li>`components: ComponentTestPlan[]` — per component: selector, criteria, navigation modes, tier assignment.</li><li>`gaps: { journey: string, missingTestbedarf: string[] }[]` — journeys without component test needs.</li></ul> |
| **Rules** | <ul><li>**Optional** — Building Blocks B1..B12 work without B13.</li><li>Matching: journey step names the component (e.g. “click on the submit button”) → looks up `testbedarf` for `button[type=submit]`.</li><li>No execution — plan only.</li></ul> |
| **Non-goals** | Does not run tests. Does not replace human planning. |
| **Legal reference** | eCH-0059 V3, WCAG 2.2 — via profile in Eingaben. |
| **Error behavior** | <ul><li>If a file has a schema error: abort with “input invalid: <file> <field>”.</li><li>If a journey component has no `testbedarf`: entry in `gaps`, no abort.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: `journey.json` (3 steps: fill form, submit, confirmation) + `testbedarf.json` (form, button, toast) → `testplan.json` with 3 journeys, 3 components, 0 gaps.</li><li>Fixture: journey names “modal dialog” but `testbedarf` is missing → gap listed, plan still complete.</li></ul> |
| **Priority** | Kann |

---

## Skill 9: `fetching-wcag-source` → Querschnitt (Q-01, Q-02)

> **Not its own Building Block.** Provides **authoritative SC data** for all Building Blocks.

| Feld | Inhalt |
|------|--------|
| **ID and name** | `fetching-wcag-source` (WCAG Source Provider) |
| **Purpose** | Fetches and verifies WCAG success criteria, understanding docs, techniques from W3C (GitHub). |
| **Trigger** | A Building Block or a person requests SC data (criterion, version, profile). |
| **Required inputs** | `request: FetchRequest` — one of:<ul><li>`criterion: string` — e.g. `1.4.3`</li><li>`version: '2.0' \| '2.1' \| '2.2'`</li><li>`all: true` — all criteria of a profile</li></ul> |
| **Optional inputs** | `includeTechniques: boolean` (Default: false). |
| **Output** | <ul><li>`WCAGSuccessCriterion`: id, title, level, version, profile, text, subPoints, notes, understandingURL, techniquesURL.</li><li>`VerifyToolkitResult`: Abgleich `wcag-criteria.ts` vs. W3C-source (added/removed/changed).</li></ul> |
| **Rules** | <ul><li>Caching: 7 days (SC/understanding), 30 days (techniques).</li><li>version-aware: criterion from the correct folder (20/21/22 depending on introduction).</li><li>**4.1.1 Parsing**: `removedIn: '2.2'` → not in the `wcag22-aa` profile.</li><li>**6 new criteria in 2.2 (A/AA)**: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8 — **correctly versioned**. 2.4.12 and 2.4.13 are **AAA**.</li></ul> |
| **Non-goals** | Runs no checks. Generates no reports. |
| **Legal reference** | WCAG 2.0/2.1/2.2 (W3C), eCH-0059 V3 (references WCAG 2.1), W013 v1.0 (references WCAG 2.1 AA) — **date unverified**. |
| **Error behavior** | <ul><li>If GitHub API limit: abort with “GitHub API limit reached, use the cache”.</li><li>If criterion does not exist: abort with “criterion <id> not in version <version>”.</li></ul> |
| **Acceptance criteria** | <ul><li><strong>Q-01-01</strong>: fixture `fetch_criterion 1.4.3` → delivers SC with level=AA, version=2.0, profile=both.</li><li><strong>Q-01-02</strong>: fixture `verify_toolkit_criteria` → 0 deviations (wcag-criteria.ts ≡ W3C source).</li><li><strong>Q-01-03</strong>: fixture 4.1.1 → `removedIn: '2.2'`, not listed in the `wcag22-aa` profile.</li><li><strong>Q-01-04</strong>: fixture 2.4.12, 2.4.13 → level=AAA, not in A/AA profiles.</li><li><strong>Q-01-05</strong>: fixture 3.3.7, 3.3.8 → level=A/AA, in the `wcag22-aa` profile.</li><li><strong>Q-02-01</strong>: fixture `fetch_all_criteria AA` → 55 criteria, cached, no errors.</li><li><strong>Q-02-02</strong>: fixture `fetch_understanding 1.4.3` → understanding doc with sections.</li><li><strong>Q-02-03</strong>: fixture `check_updates` → `hasUpdates: boolean`, `updatedCriteria: string[]`.</li><li><strong>Q-02-04</strong>: fixture `get_cache_status` → criteriaCount, understandingCount, cacheSizeBytes.</li><li><strong>Q-02-05</strong>: invalid input (criterion `9.9.9` does not exist) → abort with message “criterion 9.9.9 not in version 2.2”.</li></ul> |
| **Priority** | Must |

---

## Skill 10: `accessible-cli-output` → Querschnitt (Q-05)

> **Not its own Building Block.** Enforces **screenreader-friendly CLI output** for all skills.

| Feld | Inhalt |
|------|--------|
| **ID and name** | `accessible-cli-output` (CLI Output Enforcer) |
| **Purpose** | Provides formatting functions and validation for Q-05-conformant CLI output. |
| **Trigger** | A Building Block or script wants to write progress, finding, summary to the console. |
| **Required inputs** | Je nach Funktion:<ul><li>`formatFinding`: rule, wcag, level, element, url, severity.</li><li>`formatProgress`: current, total, url.</li><li>`formatSummary`: total, critical, high, medium, low, reportPath.</li><li>`validate`: filePath.</li></ul> |
| **Optional inputs** | `--icon-friendly` — opt-in for emoji/symbols. `--screen-reader` — forces SR mode. `--no-color` — disables color. |
| **Output** | <ul><li>Formatted strings (Title Case labels: `Error:`, `Warning:`, `Okay:`, `Info:`, `Step:`).</li><li>JSON/HTML reports with schema documentation (`output-schema`).</li><li>Validation result (12 rules, subset of Q-05).</li></ul> |
| **Rules** | <ul><li>**Default = screenreader-friendly**: no emoji, no spinners, no tables, text labels, 80 columns, summary at the end.</li><li>**Opt-in = icon-friendly**: `--icon-friendly` flag.</li><li>Environment variables: `NO_COLOR`, `CLICOLOR`, `TERM`, `BIT_A11Y_SR_MODE`.</li><li>**No ALL CAPS words** (screenreaders spell them out) — **evidence: WCAG2ICT / good practice**, not directly eCH-0059/WCAG.</li></ul> |
| **Non-goals** | No content checking. No test execution. |
| **Legal reference** | WCAG2ICT (Anwendung von WCAG auf Nicht-Web-Software), WCAG 2.1 AA (1.4.1, 1.4.3, 2.4.6) — angewendet auf Tool-Output. eCH-0059 V3 nur indirekt. |
| **Error behavior** | <ul><li>If validation fails: exit code 1, list of violations.</li><li>If `--icon-friendly` without TTY: warning “icon mode only makes sense in an interactive terminal”.</li></ul> |
| **Acceptance criteria** | <ul><li><strong>Q-05-01</strong>: fixture `formatFinding` → “Error: Rule color-contrast, WCAG 1.4.3 AA, Element #submit, URL https://example.ch”.</li><li><strong>Q-05-02</strong>: fixture `formatProgress` 3/12 → “Progress: Check page 3 of 12: /contact”.</li><li><strong>Q-05-03</strong>: fixture `validate` with emoji/spinner → 2 violations, autoFixable=true.</li><li><strong>Q-05-04</strong>: fixture `detect-tty` → true/false correct, `env-color-prefs` → NO_COLOR/CLICOLOR detected.</li><li><strong>Q-05-05</strong>: negative fixture: CLI output with emoji/spinner/ALL CAPS → `passed=false`, `errors>0`, concrete rule IDs.</li><li><strong>Q-05-06</strong>: empty file → graceful handling: `passed=true`, `errors=0`.</li></ul> |
| **Priority** | Must |

---

## Skill 11: `accessible-story-writer` → Building Block B2

### B2: Story-Analyse

| Feld | Inhalt |
|------|--------|
| **ID and name** | B2 `analyzing-story` |
| **Purpose** | Checks a user story for completeness of the acceptance criteria for all 4 tiers and generates `journey.json`. |
| **Trigger** | A person provides a story file (Markdown) for review or extension. |
| **Required inputs** | `story: string` — story text (Markdown) with ACs. |
| **Optional inputs** | <ul><li>`personas: string[]` — demand groups to check (default: **10**: `screen_reader_navigation`, `keyboard_navigation`, `zoom_reflow`, `high_contrast`, `reduced_motion`, `voice_control`, `switch_control`, `cognitive_load`, `captions_transcripts`, `color_independent`).</li><li>`wcagLevel: 'ech0059-v3' \| 'wcag22-aa'` — default: **`ech0059-v3`** (legally authoritative for the federal administration).</li><li>`projectContext: string` — e.g. “Oblique Components, Angular”.</li></ul> |
| **Output** | Four modes (one invocation each):<ul><li>`extend`: story + added ACs (Markdown).</li><li>`review`: ReviewResult — `missing: Gap[]`, `weak: WeakAC[]`, `covered: AC[]`, `threeTierGap: TierGap[]`.</li><li>`fix`: story with corrected ACs (Markdown).</li><li>`validate`: `DoDCheckResult` — `automatedTestGeneration: boolean`, `regressionATTests: boolean`, `manualDevTests: boolean`, `manualATTests: boolean`, `details: string[]`.</li></ul>Additionally: `journey.json` (for B6, B7, B13) with:<ul><li>`journeys: { name: string, steps: Step[], manualDevTests: boolean, manualATTests: boolean }[]`</li><li>`criticalFlows: string[]` — for the Manual AT Tests contract.</li></ul> |
| **Rules** | <ul><li>**No disability personas** — demand-oriented (navigation, perception, interaction).</li><li>ACs must be **testable**: WCAG SC number, expected behavior, measurable.</li><li>Manual AT Tests (paid experts) is **mandatory** for frontend features — `validate` fails if there are no Manual AT Tests ACs.</li><li>No component analysis — story text only.</li><li>Default profile `ech0059-v3` for federal projects.</li></ul> |
| **Non-goals** | No component analysis. No test execution. No legal advice. |
| **Legal reference** | eCH-0059 V3 (profile `ech0059-v3`), WCAG 2.2 AA (profile `wcag22-aa`), BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4 — for the Manual AT Tests obligation. |
| **Error behavior** | <ul><li>If story file not readable: abort with “story not readable: <path>”.</li><li>If `personas` unknown: abort with “unknown persona: <value> — allowed: <list>”.</li></ul> |
| **Acceptance criteria** | <ul><li><strong>B2-01</strong>: fixture story without ACs → `review.missing.length > 0`, `validate.manualATTests = false`.</li><li><strong>B2-02</strong>: fixture story with weak AC “accessible button” → `weak` detected, `fix` makes it testable (SC 4.1.2, 2.1.1, 2.4.7).</li><li><strong>B2-03</strong>: fixture story with ACs for all 4 test types → `validate` all true, `journey.json` with 2 journeys, 1 criticalFlow.</li><li><strong>B2-04</strong>: Output validation: `accessible-cli-output validate` → 0 violations.</li><li><strong>B2-05</strong>: invalid input (empty story) → abort with message “story not readable: ...” or “invalid story file”.</li></ul> |
| **Priority** | Must |

---

## Missing Building Block: B12 check PDF

### B12: check PDF

| Feld | Inhalt |
|------|--------|
| **ID and name** | B12 `checking-pdf-accessibility` |
| **Purpose** | Checks PDF files for accessibility (veraPDF + PAC note). |
| **Trigger** | A person or the pipeline provides a PDF file. |
| **Required inputs** | `pdfFile: string` — path to the PDF file. |
| **Optional inputs** | `profile: 'PDF/UA-1' \| 'WCAG2AA' \| 'Matterhorn'` (default: `PDF/UA-1`). |
| **Output** | `befunde.earl.json` with:<ul><li>Test type: `automatic` (veraPDF) for machine-checkable criteria.</li><li>**PAC not as tool in EARL** — entry for manual checking: `earl:untested` with `description: "manual PAC check open"` and `tool: "PAC"` (note only).</li><li>profile: `PDF/UA-1` (or mapping to WCAG).</li></ul> |
| **Rules** | <ul><li>veraPDF for machine-checkable criteria (tags, structure, metadata).</li><li>**Note**: PAC check required manually — the toolkit cannot automate everything. Result as `untested` with tool note.</li><li>No conformance statement.</li></ul> |
| **Non-goals** | Does not replace the manual PAC check. No HTML checking. |
| **Legal reference** | eCH-0059 V3 (Dokumente), PDF/UA-1 (ISO 14289-1), WCAG 2.1 AA (Mapping). |
| **Error behavior** | <ul><li>If PDF not readable: abort with “PDF not readable: <path>”.</li><li>If veraPDF not installed: abort with “veraPDF not found: <installation note>”.</li></ul> |
| **Acceptance criteria** | <ul><li>Fixture: tagged PDF → veraPDF 0 errors, EARL valid.</li><li>Fixture: untagged PDF → veraPDF structure errors, EARL with `automatic` findings + `untested` entry for PAC.</li></ul> |
| **Priority** | Soll |

---

## Summary: coverage

| Building Block | Skill | status |
|----------|-------|--------|
| B1 Component Analysis | `writing-a11y-tests` | 🔄 Code present, **Evals missing** |
| B2 Story-Analyse | `accessible-story-writer` | ✅ Code + Eval (b2-default-profile.eval.test.ts, 5 Tests; 10 Bedarfsgruppen, Default ech0059-v3) |
| B3 automatic evaluation | `auditing-accessibility` | ✅ Code + Eval (b3-automated-testing.eval.test.ts, 9 Tests) |
| B4 SR-Regression | `checking-screen-reader-support` | ✅ Code + Eval (b4-sr-protokoll.eval.test.ts, 6 Tests) |
| B5 Tests aus Code | `writing-a11y-tests` | 🔄 Code present, **Evals missing** |
| B6 Tests from Journeys | `writing-a11y-tests` | 🔄 Newly implemented, **Evals missing** |
| B7 Manuelle SR-Skripts | `writing-manual-sr-scripts` | ✅ Code + Eval (b7-jaws.eval.test.ts, 5 Tests) |
| B8 compare runs | `recording-a11y-results` | ✅ Code + Eval (b8-diff-key.eval.test.ts, 6 Tests) |
| B9 Abdeckung zeigen | `recording-a11y-results` | ✅ Code + Eval (b9-coverage-matrix.eval.test.ts, 2 Tests) |
| B10 explain/report | `explaining-a11y-results` | ✅ Code + Eval (b10-explanation-generation.eval.test.ts, 23 Tests) |
| B11 Recht/Ethik | `advising-a11y-obligations` | 🔄 Code da (17 Fedlex-Tests), **Evals fehlen** |
| B12 check PDF | — | ❌ **Missing** (new skill needed) |
| B13 story+component | `auditing-accessibility` | 🔄 Optional, fundamentally there |

| Querschnitt | Skill | status |
|-------------|-------|--------|
| Q-01..Q-07 Validierung | `validating-a11y-output` | 🔄 Code present, **Evals missing** |
| WCAG Source Provider | `fetching-wcag-source` | 🔄 Code present, **Evals missing** |
| CLI Output Enforcer | `accessible-cli-output` | 🔄 Code present, **Evals missing** |

> **Note**: the “✅ implemented” status was removed. A Building Block counts as **proven implemented** only when **at least one Eval per requirement** runs in CI (fixture input, expected output, scoring rule).

---

## DWP Accessibility Manual

**Stays in the concept doc** (not removed). Used as reference for manual check processes and Manual AT Tests methodology.

---

## Next steps (priority per review)

1. **Write evals** — for **every requirement** in all 13 Building Blocks + 3 cross-cutting sections (fixtures + expected output + scoring rule). Without evals nothing is “proven”.
2. **Independence tests in CI** — every skill starts in an empty environment with only its fixtures.
3. **B12** als neuen Skill `checking-pdf-accessibility` implementieren (veraPDF + PAC-note als `untested`).
4. **B6** evals to complete (journey file → Playwright + Guidepup tests).
5. **WCAG 2.2 mapping** in `fetching-wcag-source` and `wcag-criteria.ts` verify against the W3C source (6 new A/AA: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8).
6. **Legal references** in B11, B2, B10, B3 correct to BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4; DigiV/W013 marked as unverified.