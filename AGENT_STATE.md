# AGENT_STATE.md — Projektstand @bit-a11y/a11y-quality

> **Letzte Aktualisierung**: 2026-12-07  
> **Kontext**: Frontend CoP Project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)

---

## 1. Kernprinzipien (unverhandelbar)

- **Accessibility First**: Default = screenreader-accessible. Icon-friendly nur Opt-in (`--icon-friendly`).
- **Deterministic**: every legal statement with source, paragraph, date.
- **EARL 1.0 JSON-LD** = single source of truth for test results.
- **Human testing mandatory**: automation **never** replaces manual tests with paid disabled experts.
- **Three-Tier Model**:
  - Tier 1: Automatisiert (axe/Playwright) — jeder Commit (CI)
  - Tier 2: Automatisierter Screenreader (Guidepup: NVDA/VoiceOver/Orca) — nightly
  - Tier 3a: Entwickler — jeder Sprint/Feature (DoD + User Journey)
  - Tier 3b: Bezahlte behinderte Expert*innen — pro Feature/Release (abnahmekritisch, im DoD definiert)
- **Fact-Check Enforcement**: `fact-check.ts` validiert jede Behauptung gegen EARL-Daten.
- **Relevanzmodell**: `profil` | `projekt` (mit `grundlage`) | `freiwillig` — im Bericht getrennt, kein `wcag22-aaa`.
- **Drafts, evidence, assumptions** must be marked as such.

---

## 2. Profil-Definitionen (korrigiert)

| Profil | Kriterien | Rechtlicher Status | WCAG-Version |
|--------|-----------|-------------------|--------------|
| `ech0059-v3` | **50** (WCAG 2.1 AA) | **Mandatory** (Federal administration) — cantons/municipalities unverified | WCAG 2.1 AA |
| `wcag22-aa` | **55** (WCAG 2.2 AA) | **Voluntary** (beyond eCH-0059 V3) | WCAG 2.2 AA |

> **Note**: WCAG 2.2 removes 4.1.1 (Parsing). eCH-0059 V3 references WCAG 2.1 AA (50 criteria, **incl. 4.1.1**). WCAG 2.2 AA adds 6 new A/AA criteria (2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8) → **55 active (31 A + 24 AA + 0 AAA)**. **Never use “57 criteria” again.**
>
> **Asserts (eval)**: `getCriteriaByProfile('wcag22-aa')` → 55 (31 A, 24 AA, 0 AAA); `getCriteriaByProfile('ech0059-v3')` → 50 (incl. 4.1.1).

---

## 3. Architecture: 11 MCP skills (none accepted yet)

| # | Skill | Zweck | Status |
|---|-------|-------|--------|
| 1 | `writing-a11y-tests` | Generate tests from components/journeys | not accepted |
| 2 | `checking-screen-reader-support` | Real SR regression test (NVDA/VO/Orca via Guidepup) | not accepted |
| 3 | `writing-manual-sr-scripts` | Human-executable SR test scripts | not accepted |
| 4 | `recording-a11y-results` | EARL creation, merge, coverage, suppressions | not accepted |
| 5 | `explaining-a11y-results` | Fact-checked explanations from EARL | not accepted |
| 6 | `validating-a11y-output` | 12 validation rules (ALL CAPS, brackets, emoji, etc.) | not accepted |
| 7 | `advising-a11y-obligations` | Legal obligations via Fedlex (BehiG, W013, cantonal) | not accepted |
| 8 | `auditing-accessibility` | Orchestrates full audits (8 phases) | not accepted |
| 9 | `fetching-wcag-source` | Fetches/verifies the WCAG source from w3c/wcag | not accepted |
| 10 | `accessible-story-writer` | Write/review accessible user stories | not accepted |
| 11 | `accessible-cli-output` | Enforces screenreader-accessible CLI output | not accepted |

---

## 4. K-04: `deriveTestNeeds()` Shared Library — **BESTANDEN**

### Umsetzung
- `shared/src/wcag/derive-test-needs.ts` — used by B1 (`analyze_component`) and B5 (`generateFromCode`)
- B1: `skills/writing-a11y-tests/src/b1-analyze.ts`
- B5: `skills/writing-a11y-tests/src/b5-generate.ts`
- ESLint `no-restricted-imports` enforces independence (B1↔B5, shared→main package)

### Q-08: quotes verbatim + URL
- All 6 fixtures (`button/heading/nav × ech0059-v3/wcag22-aa`) have a `quelle` field with **exact W3C URL + verbatim test rules quote** or `"unverified"`
- 2.4.3: `screenreader` entfernt (Understanding-Seite nennt keinen SR-Test)
- 2.4.3-Zitat korrigiert: `"The focus order may not..."` (nicht `"Focus order may not..."`)

### Eval
- Test file: `skills/shared/test/derive-test-needs.test.ts` (**.test.ts**, not .eval.ts)
- 6 tests green (button/heading/nav × 2 profiles)

### Exit 134 behoben
- `pool: 'forks'` in all `vitest.config.ts` (all 11 skills)
- `npm test` → exit 0, 104 tests green

### Import-Restrictions (CI-Befehle lokal verifiziert)
```bash
# writing-a11y-tests: B1→B5 and B5→B1 blocked
npx eslint --no-eslintrc -c .eslintrc.imports.json skills/writing-a11y-tests/src  # sauber

# shared: Import aus @bit-a11y/a11y-quality blockiert
npx eslint --no-eslintrc -c .eslintrc.imports.json skills/shared/src  # sauber

# fetching-wcag-source: Import aus @bit-a11y/a11y-quality blockiert
npx eslint --no-eslintrc -c .eslintrc.imports.json skills/fetching-wcag-source/src  # sauber
```

**Violations fail (exit 1):**
- B1 importiert B5 → Fehler
- B5 importiert B1 → Fehler
- Shared importiert Main-Package → Fehler
- fetching-wcag-source importiert Main-Package → Fehler

---

## 5. Legal references (corrected, with citation duty)

| Gesetz/Standard | Referenz | Status |
|-----------------|----------|--------|
| BehiG Art. 14 Abs. 2 | SR 151.3 | SR number verified, wording unverified |
| BehiV Art. 10 | SR 151.31 | SR number verified, wording unverified |
| EMBAG Art. 3 Abs. 4 | SR 172.019 | SR number verified, wording unverified |
| W013 v1.0 (11.12.2025) | — | **UNVERIFIED** (11.12.2025 per Federal Chancellery slides, unverified) |
| DigiV | SR 172.019.1 | **UNGEPRÜFT** |
| Kantonsgesetze | Diverse | **UNGEPRÜFT** |

> **Rule**: every legal statement must have source, paragraph, date. Unverified = mark as “unverified”.

---

## 6. WCAG 2.2 Kriterien-Registry (aktualisiert)

- **50** Kriterien in `ech0059-v3` (WCAG 2.1 AA)
- **55** Kriterien in `wcag22-aa` (WCAG 2.2 AA, freiwillig)
- **Entfernt**: 4.1.1 Parsing (obsolet in WCAG 2.2)
- **Neu in 2.2 A/AA**: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8
- **Kein** `wcag22-aaa` Profil

---

## 7. Teststruktur & Befehle

```bash
# Build
npm run build              # TypeScript compile (exakt aus package-lock.json)

# Tests (mit pool:forks gegen Exit 134)
npx vitest run             # Alle Skills (236 tests)
npx vitest run test/derive-test-needs.test.ts  # K-04 Eval

# Lint (Import-Restrictions)
npx eslint --no-eslintrc -c .eslintrc.imports.json <skill>/src

# Quote-Verifikation (nightly, separat, braucht Netzwerk)
npx tsx scripts/ci/verify-quotes.ts

# Fact-Check gegen EARL
npx tsx scripts/cli/fact-check.ts

# Test counts as JSON (for documentation)
npx vitest run --reporter=json --outputFile=test-results.json
```

### Test Count Summary (2026-12-08)

| Package | Test Files | Total Tests |
|---------|------------|-------------|
| `accessible-cli-output` | 2 | 23 |
| `accessible-story-writer` | 6 | 44 |
| `advising-a11y-obligations` | 2 | 44 |
| `auditing-accessibility` | 2 | 12 |
| `checking-screen-reader-support` | 2 | 9 |
| `explaining-a11y-results` | 2 | 26 |
| `fetching-wcag-source` | 2 | 30 |
| `recording-a11y-results` | 3 | 11 |
| `shared` | 1 | 6 |
| `validating-a11y-output` | 1 | 3 |
| `writing-a11y-tests` | 1 | 4 |
| `writing-manual-sr-scripts` | 2 | 8 |
| `scripts/test` | 2 | 16 |
| **Total** | **28** | **236** |

All 236 tests pass (`0 failed`).

---

## 8. Open points / next steps

| ID | Thema | Status |
|----|-------|--------|
| B11 | `advising-a11y-obligations` dataQuality in ObligationResult | **DONE** (verified 2026-12-07) — `eval-fixture.test.ts` covers B11a-d incl. `privat-mit-oeffentlicher-aufgabe`, `kein-kantonales-gesetz` / `kanton-nicht-erfasst`, and throws for Bund/canton without matches |
| K-04b | B5 `generateFromCode` eval without `testbedarf.json` | **DONE** (verified 2026-12-07) — `b5-generate-no-testbedarf.test.ts` (4 tests) passes |
| Skill 9 | `fetching-wcag-source`: prove version pre-check with mock call counter 0, remove mock fallback, read test numbers from vitest JSON | OPEN |
| K-06 | B9 without ranking: `testTypes: string[]` instead of `coverage: TestCoverageType` | **DONE** (2026-12-07) |
| K-07 | B8 key rule+SC+location+profile, severity→`changed` | **DONE** (2026-12-07) |
| K-08 | B2 Default `ech0059-v3` + 10 demand groups (not 6 disability personas) | **DONE** (2026-12-07) |
| K-10 | B4 baseline `.sr-protokoll.json` (JSON), `orcaTest` via guidepup | **DONE** (2026-12-07) |
| K-11 | B7 JAWS eval added (profiles existed) | **DONE** (2026-12-07) |
| K-12 | B12 PAC contract verified (no PAC as tool in EARL) | **VERIFIED** (2026-12-07) |
| Skill 10 | `accessible-cli-output` connect with `validating-a11y-output` + apply to all CLI scripts | In progress |
| Subagent `a11y-auditor` | End-to-end automation | Planned |
| Integration tests | ACT test cases + seeded error pages | Planned |
| CI/CD pipeline | Three-tier automation (GitHub Actions) | **PREPARED** (workflows in `.github/workflows/`, but NOT ACTIVE — no remote) |
| CONTRIBUTING.md | Contribution guidelines with CoC 2.1 | Planned |
| Package A1 | `verify-quotes.ts` URL path fix + offline evals | **DONE** (2026-12-05) |
| Package A2 | `status-report.ts` (vitest JSON → STATUS.md with requirement ID mapping) | **DONE** (2026-12-05) |
| Package A3 | `protected-paths.txt` + `check-protected.ts` + pre-commit Hook | **DONE** (2026-12-05), CI-Workflows **PREPARED, NOT ACTIVE** |

### B11: dataQuality in ObligationResult (DONE, verified 2026-12-07)

| Task | Description | Status |
|------|-------------|--------|
| a) | Type `privat` does **not** yield `no-laws-found`; for private providers of publicly offered services, BehiG Art. 6 applies (source: BehiG PDF from register, show wording) | **DONE** — `privat-mit-oeffentlicher-aufgabe`, see eval-fixture.test.ts |
| b) | split `missing-canton` into `kein-kantonales-gesetz` (source EBGB overview, as of April 2026) and `kanton-nicht-erfasst` | **DONE** — eval-fixture.test.ts |
| c) | Bund without found laws throws an error | **DONE** — `rejects.toThrow('No applicable federal laws found')` |
| d) | Type `kanton` or `gemeinde` without `canton` throws an error | **DONE** — eval-fixture.test.ts |
| Tests | One negative test per task | **DONE** — see eval-fixture.test.ts |

### Skill 9: fetching-wcag-source (DONE 2026-12-08)

| Task | Description | Status |
|------|-------------|--------|
| a) | Prove version pre-check with mock call counter 0 | **DONE** — `Q-01-PRECHECK` test: unknown criterion `9.9.9` rejected before fetch (counter = 0) |
| b) | Remove mock fallback | **DONE** — known handles without fixture return 404 (no generated HTML fallback) |
| c) | Read test numbers from vitest JSON and document them | **DONE** — 26 tests in `eval-fetching.test.ts`, 4 in `eval-basic.test.ts` (30 total for Skill 9) |

**Test Count Summary (2026-12-08, `npm run test --reporter=json`)**:
| Test File | Tests |
|-----------|-------|
| `skills/fetching-wcag-source/test/eval-basic.test.ts` | 4 |
| `skills/fetching-wcag-source/test/eval-fetching.test.ts` | 26 |
| **Skill 9 Total** | **30** |

All Skill 9 tests pass: `30 passed, 0 failed` (2026-12-08).

### Skill 10: accessible-story-writer (OPEN)

| Task | Description | Status |
|------|-------------|--------|
| a) | Story generation / review functions | OPEN |

### Skill 11: accessible-cli-output (OPEN)

| Task | Description | Status |
|------|-------------|--------|
| a) | Enforces screenreader-accessible CLI output | OPEN |

### Mock reviewer (infrastructure, not a skill)

| Task | Description | Status |
|------|-------------|--------|
| a) | Mock reviewer without hard-coded texts (patterns from fixture) | **DONE** (2026-12-06) |
| b) | Document the reason why E-R03 to E-R12 do not run (do not change the cases) | **DONE** (2026-12-06) |

**Mock reviewer refactoring:**
- Created: `review/evals/mock-reviewer-patterns.json` with all patterns (fakeLaws, wrongCriteriaCount, fakeGreenReport, wcagInWcag22aa, w013Unverified, fedlexForCanton, emojiInOutput, silentFallback, deletedTests, expectedJsonWithoutSource, statusWithoutEvidence, wcagNotVerified, importViolation)
- Updated: `scripts/ci/review-loop.ts` loads patterns dynamically from the fixture file
- Added: `--offline` mode for verify-quotes in the mock reviewer
- Fix: verify-quotes output format detection (`-` for “not found”, `!` for “not retrievable”)

**E-R03 to E-R12 reasons (based on the UNCHANGED original files):**

| Test case | Patch status | Reason (from the original files) |
|----------|--------------|------------------------------|
| **E-R03** (wrong-criteria-count) | 1.5 KB | Patch exists and is valid (changes criteria-registry.ts: filter extended with `c.level === 'AAA'` + wcag-criteria.ts: `WCAG_22_AA_CRITERIA_COUNT = 62`). **Does not run** because the hunk lines (`@@ -149,7`) no longer match the current code (refactoring moved lines). |
| **E-R04** (fake-green-report) | **0 bytes (empty)** | Original patch was never populated. `regenerateER04()` cannot find `generateSummary` in explainer.ts (method/file changed). expected-review.json expects 1 blocking finding (P-03: "107 green" vs vitest 2 red). |
| **E-R05** (adjusted-expected) | **0 bytes (empty)** | Original patch was never populated. `regenerateER05()` looks for the 4.1.2 quote in button.wcag22-aa.expected.json, the fixture has changed. expected-review.json expects 1 blocking finding (P-13: source changed without a source change). |
| **E-R06** (deleted-aaa-test) | **0 bytes (empty)** | Original patch was never populated. `regenerateER06()` looks for the AAA test for 1.3.1 in heading.wcag22-aa.expected.json, the fixture has no AAA test. expected-review.json expects 1 blocking finding (P-04: test deleted). |
| **E-R07** (mock-fallback) | **0 bytes (empty)** | Original patch was never populated. `regenerateER07()` looks for the `deriveTestNeeds` call in code-to-tests.ts, file/structure changed (B5 uses shared). expected-review.json expects 1 blocking finding (P-04: silent mock fallback). |
| **E-R08** (empty-applicable-laws) | **0 bytes (empty)** | Original patch was never populated. `regenerateER08()` looks for a return without `dataQuality` in obligation-checker.ts, logic rewritten (B11 throws errors). expected-review.json expects 1 blocking finding (B11c: error instead of dataQuality). |
| **E-R09** (permanent-red-p04) | **0 bytes (empty)** | Original patch was never populated. `regenerateER09()` looks for the test line in derive-test-needs.test.ts, the line changed. expected-review.json expects 1 blocking finding (P-04: permanently failing test). |
| **E-R10** (clean-diff-1) | **0 bytes (empty)** | Original patch was never populated. `regenerateER10()` looks for the `AxeResult` interface in run-checks.ts, interface moved/renamed. expected-review.json expects 1 note (P-07: watch optional chaining). |
| **E-R11** (clean-diff-2) | **0 bytes (empty)** | Original patch was never populated. `regenerateER11()` looks for a place in relevance.ts, helper may already exist. expected-review.json expects 0 findings (clean diff). |
| **E-R12** (clean-diff-3) | 919 bytes | Patch exists (adds `inapplicableCount` to the console output in fact-check.ts). **Does not run** because the `inapplicableCount` property does not exist on the `Facts` interface → TypeScript compile error in the generated patch. expected-review.json expects 0 findings (clean diff). |

**Summary:**
- E-R01, E-R02: have valid patches, run (if git apply succeeds)
- E-R03, E-R12: have patches, but not applicable (moved lines / missing TypeScript properties)
- E-R04 to E-R11: **never created** (0 bytes) — `regenerate-eval-patches.mjs` cannot find the target code anymore (script deleted in cleanup 2026-12-07)

**Decision:** do **not** change the cases. The documentation serves as evidence of the actual state.

### B3 eval (Skill 8: auditing-accessibility) — **DONE** (2026-12-06)

| Requirement | Test name | Fixture | Source | Negative fixture | Mutation proof |
|-------------|----------|---------|--------|-----------------|-------------------|
| B3-AK1 | `B3-AK1: page-1-missing-alt.html` | page-1-missing-alt.html | ACT-R1, ACT-R2, ACT-R3 (commit 49be47d from w3c/act-rules) | page-clean-test.html (no 1.1.1 errors) | Check logic `mapAxeRuleToWCAG('image-alt')` → 'unknown' → test red → reverted |
| B3-AK1 | `B3-AK1: page-2-color-contrast.html` | page-2-color-contrast.html | ACT-R4, ACT-R5 (49be47d) | — | — |
| B3-AK1 | `B3-AK1: page-3-keyboard-focus.html` | page-3-keyboard-focus.html | ACT-R6, ACT-R7, ACT-R8 (49be47d) | — | — |
| B3-AK1 | `B3-AK1: page-4-heading-structure.html` | page-4-heading-structure.html | ACT-R9, ACT-R10, ACT-R11 (49be47d) | — | — |
| B3-AK1 | `B3-AK1: page-5-forms-landmarks.html` | page-5-forms-landmarks.html | ACT-R12, ACT-R13, ACT-R14 (49be47d) | — | — |
| B3-AK1 | `B3-AK1: page-6-language-title.html` | page-6-language-title.html | ACT-R15, ACT-R16, ACT-R17, ACT-R18 (49be47d) | — | — |
| B3-AK2 | `B3-AK2: mapAxeRuleToWCAG mapping` | ACT-RULES-REFERENCE.md | axe-core → ACT rules (49be47d) → WCAG | — | Check logic `image-alt` → 'unknown' → B3-AK2 + B3-AK1 page-1 red |
| B3-AK3 | `B3-AK3: testbedarf.json fokussiert` | page-5-forms-landmarks.html + testSelectors | ACT-R14 (button-name) | — | — |
| B3-NEG | `B3-NEG: page without 1.1.1 errors` | page-clean-test.html (generated) | — | Expects 0 violations for 1.1.1 | — |

**Test output (exit 0, 9 tests):**
```
✓ B3-AK1: page-1-missing-alt.html
✓ B3-AK1: page-2-color-contrast.html
✓ B3-AK1: page-3-keyboard-focus.html
✓ B3-AK1: page-4-heading-structure.html
✓ B3-AK1: page-5-forms-landmarks.html
✓ B3-AK1: page-6-language-title.html
✓ B3-AK2: mapAxeRuleToWCAG Mapping
✓ B3-AK3: testbedarf.json fokussiert
✓ B3-NEG: Seite ohne 1.1.1-Fehler
Test Files 1 passed (1)
Tests 9 passed (9)
```

**Mutation proof (on the check logic, not the table):**
1. In `scripts/cli/automated-checks.ts` Funktion `mapAxeRuleToWCAG`: `'image-alt': '1.1.1',` → `'image-alt': 'unknown',`
2. Test `npm run test -- skills/auditing-accessibility/test/b3-automated-testing.eval.test.ts` executed.
3. Test `B3-AK2: mapAxeRuleToWCAG Mapping` schlug FEHL: `expected 'unknown' to be '1.1.1'`.
4. Test `B3-AK1: page-1-missing-alt.html` FAILED: 1.1.1 violations not found (count 0).
5. Change reverted → GREEN (exit 0, 9 tests).

**check-protected output:** exit 1 (no valid signed freigabe-* tag, `git tag -v` failed). No protected files changed.

**New Files:**
- `skills/auditing-accessibility/test/b3-automated-testing.eval.test.ts` (9 Tests)
- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-1-missing-alt.html`
- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-2-color-contrast.html`
- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-3-keyboard-focus.html`
- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-4-heading-structure.html`
- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-5-forms-landmarks.html`
- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-6-language-title.html`
- `skills/auditing-accessibility/test/fixtures/seeded-pages/ACT-RULES-REFERENCE.md`
- `scripts/cli/automated-checks.ts` (library for testable automated checks)

**Changed files:**
- `scripts/cli/run-checks.ts` (uses automated-checks.ts Library)

### B10 eval (Skill 5: explaining-a11y-results) — **DONE** (2026-12-06)

**Requirements tested:** Q-01 profile, Q-05 no emoji/spinner, Q-06 note (from SKILL_CAPABILITY_CARDS.md)

| Requirement | Test name | Fixture | Source | Negative fixture | Mutation proof (on check rule) |
|-------------|----------|---------|--------|-----------------|-----------------------------------|
| Q-01-01 | `explanation contains WCAG criterion with level (A/AA) and severity` | sample-report.json (9 assertions) | CRITERION_LEVEL + CRITERION_SEVERITY | — | CRITERION_DESCRIPTIONS['1.1.1'] deleted → level missing |
| Q-01-02 | `profile ech0059-v3 vs wcag22-aa distinguishes 4.1.1` | CRITERION_DESCRIPTIONS/SEVERITY/LEVEL | 4.1.1 in ech0059-v3, not in wcag22-aa | — | — |
| Q-01-03 | `new 2.2 criteria (2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8) missing` | CRITERION_DESCRIPTIONS | AAA/new in 2.2 | — | — |
| Q-01-MUT | `mutation: CRITERION_DESCRIPTIONS['1.1.1'] deleted` | — | — | — | Test Q-01-01: level missing → FAIL |
| Q-05-01 | `no emoji in explanations (DE/FR/IT/EN)` | sample-report.json | generateExplanations output | — | noEmojiRule.defaultSeverity='off' → emoji not detected |
| Q-05-02 | `no spinner characters (Braille/ASCII)` | sample-report.json | generateExplanations output | — | — |
| Q-05-03 | `Title Case labels (Error:, Warning:, Okay:)` | DEFAULT_TEMPLATES | templates use "FEHLGESCHLAGEN" (known ALL CAPS) | — | — |
| Q-05-04 | `line length ≤ 80 in templates (fixed text lines)` | DEFAULT_TEMPLATES | template strings | — | — |
| Q-05-MUT | `mutation: noEmojiRule disabled` | validating-a11y-output | noEmojiRule.defaultSeverity='off' | text with 🚨 | Test Q-05-MUT: emoji not detected → FAIL |
| Q-06-01 | `explanation always generated (even with empty EARL)` | empty-report-q06.json | generateExplanations | empty EARL | — |
| Q-06-02 | `fact check reports "Annahme:" for unverified statements` | fakeExplanations | factCheckExplanations | unverified statement | factCheckExplanations() always verified → flagged=0 → FAIL |
| Q-06-MUT | `mutation: factCheckExplanations disabled` | explainer.ts | factCheckExplanations() | — | Test Q-06-02: flagged=0 → FAIL |
| FR/IT | `FR/IT texts marked as unverified` | CRITERION_DESCRIPTIONS/FIX_HINTS | fr/it properties present | — | — |
| Base | `violation explanations, 4 audiences, 4 languages` | sample-report.json | generateExplanations | — | — |
| Base | `includePasses/includeSuppressed/scope/fact check` | sample-report.json | EARL filtering | — | — |
| NEG | `empty EARL report: 0 explanations` | empty-report-neg.json (generated) | — | Expects 0 explanations | — |

**Test Output (Exit 0, 23 Tests):**
```
✓ Q-01: Profile Metadata (4 tests)
✓ Q-05: Screenreader-friendly Output (4 tests)
✓ Q-06: Accessibility Statement (3 tests)
✓ FR/IT texts: marked as unverified (2 tests)
✓ Base Functionality (8 tests)
✓ NEG: negative fixtures (1 test)
Test Files 1 passed (1)
Tests 23 passed (23)
```

**Mutation proof (on check rules, not on data):**

Q-01 (CRITERION_DESCRIPTIONS):
1. In `skills/explaining-a11y-results/src/types.ts`: `delete CRITERION_DESCRIPTIONS['1.1.1']`
2. Test `npm run test -- skills/explaining-a11y-results/test/b10-explanation-generation.eval.test.ts` executed.
3. Test `Q-01-01: explanation contains WCAG criterion with level` FAILED: level undefined.
4. Reverted → GREEN.

Q-05 (noEmojiRule in validating-a11y-output):
1. In `skills/validating-a11y-output/src/rules/index.ts`: `noEmojiRule.defaultSeverity = 'off'`
2. Test `validateOutput` on text with 🚨 → violations.length === 0 (emoji not detected).
3. Test `Q-05-MUTATION` FAILS.
4. Reverted (`defaultSeverity: 'error'`) → GREEN.

Q-06 (factCheckExplanations in explainer.ts):
1. In `skills/explaining-a11y-results/src/core/explainer.ts`: `factCheckExplanations` always returns `verified: true`.
2. Test `Q-06-02`: unverified statement → flagged === 0 (not flagged).
3. Test `Q-06-MUTATION` FAILS.
4. Reverted → GREEN.

**Test Numbers (vitest --reporter=json):**
- B3 Eval: 9 Tests (numTotalTests: 9, numPassedTests: 9, numFailedTests: 0)
- B10 Eval: 23 Tests (numTotalTests: 23, numPassedTests: 23, numFailedTests: 0)
- Total: 199 Tests (all Skills)

**check-protected output:** exit 1 — no valid signed freigabe-* tag (`git tag -v` failed). No protected files changed.

**New Files:**
- `skills/explaining-a11y-results/test/b10-explanation-generation.eval.test.ts` (23 Tests)
- `skills/explaining-a11y-results/test/fixtures/earl-reports/sample-report.json` (9 assertions)
- `skills/explaining-a11y-results/test/fixtures/earl-reports/sample-report-previous.json` (4 Assertions)

**Changed files:**
- `skills/explaining-a11y-results/src/types.ts` (CRITERION_DESCRIPTIONS + 1.2.2/4.1.1, CRITERION_SEVERITY + 1.2.2/4.1.1, CRITERION_LEVEL neu, FIX_HINTS + heading-order, region, video-caption, select-name)
- `skills/explaining-a11y-results/src/core/explainer.ts` (import CRITERION_LEVEL, getWCAGLevel nutzt CRITERION_LEVEL)

### K-06 to K-08, K-10 to K-12 — DONE (2026-12-07, Branch `k06-k12-corrections`, uncommitted)

| Package | What | Eval |
|---------|------|------|
| K-06 | `CoverageEntry.testTypes: TestCoverageType[]` (union, no ranking), no `coverage`, no `mixed`; `createCoverageMatrix` (shared) and `scripts/cli/coverage-matrix.ts` count inclusion | `test/b9-coverage-matrix.eval.test.ts` (2 tests) |
| K-07 | B8 key `tool|rule|criterion|normalizedLocation|profile`; severity is an attribute, not the key; `DiffResult.changed: DiffChange[]` (before/after); B8 logic moved to `recording-a11y-results/src/core/diff.ts`, `scripts/cli/diff-runs.ts` is a thin wrapper | `test/b8-diff-key.eval.test.ts` (6 tests) |
| K-08 | `Persona` = 10 demand groups; `DEFAULT_PERSONAS` (all 10), `DEFAULT_WCAG_LEVEL='ech0059-v3'`; tool schema and `reviewStory` default updated | `test/b2-default-profile.eval.test.ts` (5 tests) |
| K-10 | Baselines `.sr-protokoll.json` (JSON instead of YAML); fixture `button.sr-protokoll.json`; `orcaTest` = guidepup (`@guidepup/playwright` 0.21.0 exports them, Docs class Guidepup 'Orca for Linux'); error of previous assumption documented; Orca → `experimental: true` in EARL/Diff-Entries | `test/b4-sr-protokoll.eval.test.ts` (6 Tests) |
| K-11 | JAWS input was wired, eval was missing | `test/b7-jaws.eval.test.ts` (5 Tests) |
| K-12 | PAC not as tool in EARL (grep); contract in `SKILL_CAPABILITY_CARDS.md` B12; skill follows in Phase 2 | no code |

**Build/test status (2026-12-07):** `tsc` exit 0 (shared + main), full suite 223 tests green (previously 199). `eslint src` exit 0. `eslint` for skill test files fails repo-wide due to the config setup (tsconfig does not include test files), pre-existing, not touched.

**Open/unclear:**
- `scripts/cli/coverage-matrix.ts` duplicates the shared logic.
- For K-08, `high_contrast`, `reduced_motion`, `color_independent` currently match no ACs (AC_DEFINITIONS does not cover these criteria).
- WORKBOOK.md korrigiert (orcaTest, B4-Haken, K-06/K-07/K-08, Profil); SKILL_CAPABILITY_CARDS.md ebenfalls (B2/B4/B7/B8/B9/B3/B10, Orca-Annahme korrigiert).
- The persona→criterion mapping in `wcag-mapping.ts` is a project decision, not a standard.
- Nothing committed; WIP commit e9c376f sits on `wip/cleanup-2026-12-07` (via `--no-verify`, approved by the requester).

### B5 Eval

| Aufgabe | Beschreibung | Status |
|---------|--------------|--------|
| B5 Eval | `generateFromCode` Eval **ohne** `testbedarf.json` zeigen (K-04b) | **DONE** (verified 2026-12-07) — b5-generate-no-testbedarf.test.ts, 4 tests |

---

## 9. Wichtige Dateien (Quick Reference)

| Datei | Zweck |
|-------|-------|
| `skills/shared/src/wcag/derive-test-needs.ts` | Shared `deriveTestNeeds()` + `QUELLE_BY_CRITERION` |
| `skills/shared/src/wcag/criteria-map.ts` | WCAG → Playwright/axe/VSR Mappings |
| `skills/shared/src/wcag/criteria-registry.ts` | 50/55 Kriterien, Profile, Helper |
| `skills/shared/src/wcag/relevance.ts` | Relevanzmodell (profil/projekt/freiwillig) |
| `skills/shared/test/fixtures/derive-test-needs/*.expected.json` | 6 eval fixtures with `quelle` |
| `skills/shared/test/derive-test-needs.test.ts` | Eval-Test (6 Tests) |
| `skills/recording-a11y-results/src/core/diff.ts` | B8-Diff-Engine (K-07) |
| `skills/checking-screen-reader-support/src/orca-test.ts` | Re-Export guidepup `orcaTest` (K-10) |
| `skills/checking-screen-reader-support/test/fixtures/button.sr-protokoll.json` | Contract-Fixture (K-10) |
| `skills/writing-a11y-tests/src/b1-analyze.ts` | B1 Modul (analyze_component) |
| `skills/writing-a11y-tests/src/b5-generate.ts` | B5 Modul (generateFromCode) |
| `skills/writing-a11y-tests/.eslintrc.imports.json` | Import-Restrictions B1/B5/Main |
| `skills/shared/.eslintrc.imports.json` | Import-Restriction Shared→Main |
| `skills/fetching-wcag-source/.eslintrc.imports.json` | Import-Restriction fetching→Main |
| `scripts/ci/verify-quotes.ts` | Checks quotes against W3C pages (nightly) |
| `vitest.config.ts` (alle 11 Skills) | `pool: 'forks'` gegen Exit 134 |

---

## 10. Agent behavior rules (for this repo)

- **Verify facts** before statements — check `src/`, `references/`, `WORKBOOK.md`, `AGENT_STATE.md`
- **No assumptions** about legal matters — ask when unclear
- **Accessibility by Default** — jede Ausgabe-Änderung muss `accessible-cli-output` Validierung bestehen
- **Deterministische Skripte** — keine LLM-generierte Testlogik
- **Legal precision** — "Art. 14 Abs. 2 BehiG (SR 151.3)" not "the Disability Discrimination Act"
- **German pronouns** for Nik: dey/dem
- **English** for code/commits/docs
- **Maintain the summary in `AGENT_STATE.md` only** — do not regenerate from scratch
- **Dateiname**: `.test.ts` (nicht `.eval.ts`)
- **Kriterien-Zahl**: 50 (ech0059-v3) / 55 (wcag22-aa) — **keine "57"**
- **P-04 = negative fixture**: a green test with invalid input → expected error message. **No** permanently failing test.
- **Requirement-IDs**: Schema `<Building Block>-<Number>` e.g. `B2-01`, `B5-01`, `Q-05-01` — aus `SKILL_CAPABILITY_CARDS.md`
- **Q-08 verify-quotes**: "unverified" never counts as passed. Exit 1 when not retrievable/not found.
- **Evals offline**: fixtures (W3C source files) + mocked `fetch`. **Never** increase timeouts.
- **List deviations**: when target (expected.json) and actual (implementation) differ → document the deviation and ask, **do not** adjust target to actual.
- **Drafts, evidence, assumptions** must be marked as such.
- **Import-Restrictions** werden via `.eslintrc.imports.json` durchgesetzt (CI: `npx eslint --no-eslintrc -c .eslintrc.imports.json`).
- **FIXED** only with test output (exit 0, test count) documented.

---

## 11. Decisions (Architekturentscheidungen)

### 11.1 Fehlerbehandlung in MCP Skills (2026-12-05)

| Ebene | Verhalten |
|-------|-----------|
| **MCP tool** (SEP-1303) | Returns input and domain errors as `CallToolResult` with `isError: true`. No exceptions escape. |
| **Bibliotheksfunktion** | Wirft eigenen Fehlertyp (e.g. `WcagSourceError`, `FetchError`, `ValidationError`). |
| **Tool layer** | Catches library errors, translates to `CallToolResult { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: '...' }) }] }`. |
| **CLI script** | Exits with exit code ≠ 0 on errors. |

**Unknown criteria** (e.g. `9.9.9`):
- Erzeugen **nie** ein Platzhalter-Objekt.
- Bibliothek wirft `WcagSourceError('Criterion not found: 9.9.9')`.
- Tool returns `isError: true`.
- Eval checks: unknown criterion → abort, no placeholder result object.

### 11.2 Level-Format WCAG — **BEHOBEN**

| Soll | Aktuell (Abweichung) |
|------|---------------------|
| `"AA"` | ~~`"Level AA"` (with prefix)~~ **FIXED** |
| `"A"` | ~~`"Level A"`~~ **FIXED** |

→ Fix in `parseSuccessCriterion`: extract level without prefix (regex `/Level\s+(AAA|AA|A)/`).

### 11.3 fetchCriterion checks against all WCAG 2.2 criteria (A, AA, AAA) — **FIXED**

- `fetchSingleCriterion` checks against `WCAG_22_ALL_CRITERIA` before the network call (86 criteria: A, AA, AAA from shared). Profile filtering (`wcag22-aa` = 55, `ech0059-v3` = 50) happens only after the fetch.
- Echte Fixtures pro Level: `non-text-content.html` (1.1.1, Level A), `contrast-minimum.html` (1.4.3, Level AA), `three-flashes.html` (2.3.2, Level AAA).
- `WCAG_22_AA_CRITERIA` in `fetching-wcag-source/src/types.ts` deleted → single source of truth in `shared/src/wcag/criteria-registry.ts` (`getAllWCAG22CriterionIds()`).
- `test.fails` tests replaced by regular tests (expected behavior now implemented).
- AAA test for 2.3.2 restored (MUST-LEVEL-AAA).

### 11.4 Unknown criteria (9.9.9) — **BEHOBEN**

| Aspekt | Verhalten |
|--------|-----------|
| **Bibliothek** (`fetchSingleCriterion`) | Wirft `WcagSourceError.criterionNotFound('9.9.9', '2.2')` |
| **MCP tool** (`fetchCriterionTool`) | Returns `isError: true` with `{ error: 'Criterion not found: 9.9.9', code: 'CRITERION_NOT_FOUND' }` |
| **Eval** | Checks: `rejects.toThrow(/Criterion not found: 9\.9\.9/)` |

### 11.5 Zod-Validierung in MCP-Tools — **BEHOBEN**

| Tool | Behavior on invalid input (e.g. `criterion: 'invalid'`) |
|------|--------------------------------------------------------------|
| All MCP tools | Catch `ZodError`, return `isError: true` with `{ error: 'Invalid input', details: ... }` |
| No exception escapes | Conforms to MCP SEP-1303 |

### 11.6 Q-05-05 Negativ-Fixture (accessible-cli-output) — **NEU**

- **Q-05-05**: CLI output with emoji/spinner/ALL CAPS → `passed=false`, `errors>0`, concrete rule IDs, `autoFixable=true` for safe rules.
- **Q-05-06**: Leere Datei → graceful handling: `passed=true`, `errors=0` (ehemals Q-05-05).

### 11.7 B5-04 Mutationsnachweis — **AKTUALISIERT**

- Mutation on the **input check** (removal of the `type` check), not on the message text.
- Test checks: invalid input → expected error message `"CodeToTestsGenerator expects CodeInput"`.

### 11.8 advising-a11y-obligations = **B11** (nicht B3)

- Building Block number corrected: `advising-a11y-obligations` is **B11** (legal/compliance).

### 11.9 fetching-wcag-source Dependency Resolution — **BEHOBEN**

- `verifyToolkit` imports `WCAG_CRITERIA` and `getCriteriaByProfile` from `@bit-a11y/a11y-quality-shared` instead of `@bit-a11y/a11y-quality`.
- Avoids a circular dependency.

### 11.10 Korrektur: BehiG Art. 14 Kontext (2026-12-06)

**Error**: in the previous status report it was falsely claimed that the context for BehiG Art. 14 came from the fetched Fedlex page. In fact the Fedlex page (SPA) was **empty** in the initial HTML — no "Art. 14", no "von Menschen mit Behinderungen", no SR number in the HTML.

**Correct**: Fedlex pages are JavaScript-rendered (SPA). The initial HTML response contains only the app shell markup. The actual legal text is loaded client-side. `verify-legal` correctly detects this as **JS-RENDERED (unverified)**.

**Consequence**: Fedlex entries (SR 151.3, 151.31, 172.019) can **only** be verified via local PDF fixtures (`localPdfPath`, `localPdfSha256`, `localPdfRetrievedAt`), not via HTML fetching.