# Test Status Report

**Datum:** 2026-12-06
**Gesamttests:** 165
**Bestanden:** 165
**Fehlgeschlagen:** 0
**Test-Suites:** 63/63 bestanden

---

## Anforderungen

| Anforderung | Skill / Beschreibung | Tests | Bestanden | Fehlgeschlagen | Status |
|-------------|----------------------|-------|-----------|----------------|--------|
| B1 | writing-a11y-tests → B1 analyzing-components | 6 | 6 | 0 | BESTANDEN |
| B10 | explaining-a11y-results → B10 explaining-reporting | 3 | 3 | 0 | BESTANDEN |
| B11 | advising-a11y-obligations → B11 advising-obligations | 44 | 44 | 0 | BESTANDEN |
| B2 | Unbekannt | 35 | 35 | 0 | BESTANDEN |
| B2-01 | accessible-story-writer → B2-01 review missing ACs all 4 tiers | 2 | 2 | 0 | BESTANDEN |
| B2-02 | accessible-story-writer → B2-02 fix weak AC makes testable | 1 | 1 | 0 | BESTANDEN |
| B2-05 | accessible-story-writer → B2-05 invalid input throws error | 1 | 1 | 0 | BESTANDEN |
| B3 | auditing-accessibility → B3 automated-testing | 3 | 3 | 0 | BESTANDEN |
| B4 | checking-screen-reader-support → B4 screenreader-regression | 3 | 3 | 0 | BESTANDEN |
| B5-01 | writing-a11y-tests → B5-01 generates tests for criteria | 1 | 1 | 0 | BESTANDEN |
| B5-02 | writing-a11y-tests → B5-02 without testbedarf.json uses wcagCriteria | 1 | 1 | 0 | BESTANDEN |
| B5-03 | writing-a11y-tests → B5-03 generated tests valid syntax | 1 | 1 | 0 | BESTANDEN |
| B5-04 | writing-a11y-tests → B5-04 invalid input throws error | 1 | 1 | 0 | BESTANDEN |
| B7 | writing-manual-sr-scripts → B7 generating-manual-sr-scripts | 3 | 3 | 0 | BESTANDEN |
| B8 | recording-a11y-results → B8 comparing-runs | 3 | 3 | 0 | BESTANDEN |
| Q-01 | validating-a11y-output → Q-01 WCAG criterion metadata | 8 | 8 | 0 | BESTANDEN |
| Q-01-01 | fetching-wcag-source → Q-01-01 fetchCriterion returns SC with level | 5 | 5 | 0 | BESTANDEN |
| Q-01-02 | fetching-wcag-source → Q-01-02 verify toolkit criteria matches W3C | 2 | 2 | 0 | BESTANDEN |
| Q-01-03 | fetching-wcag-source → Q-01-03 4.1.1 removedIn 2.2 | 2 | 2 | 0 | BESTANDEN |
| Q-01-05 | fetching-wcag-source → Q-01-05 3.3.7/3.3.8 in wcag22-aa | 1 | 1 | 0 | BESTANDEN |
| Q-02-01 | fetching-wcag-source → Q-02-01 fetchAllCriteriaTool returns 55 criteria | 2 | 2 | 0 | BESTANDEN |
| Q-02-02 | fetching-wcag-source → Q-02-02 fetchUnderstandingTool returns sections | 1 | 1 | 0 | BESTANDEN |
| Q-02-03 | fetching-wcag-source → Q-02-03 checkUpdatesTool returns hasUpdates | 1 | 1 | 0 | BESTANDEN |
| Q-02-04 | fetching-wcag-source → Q-02-04 getCacheStatusTool returns metrics | 1 | 1 | 0 | BESTANDEN |
| Q-02-05 | fetching-wcag-source → Q-02-05 unknown criterion throws error | 7 | 7 | 0 | BESTANDEN |
| Q-05-01 | accessible-cli-output → Q-05-01 formatFinding screenreader text | 3 | 3 | 0 | BESTANDEN |
| Q-05-02 | accessible-cli-output → Q-05-02 formatProgress flat text | 4 | 4 | 0 | BESTANDEN |
| Q-05-03 | accessible-cli-output → Q-05-03 validateOutput detects violations | 1 | 1 | 0 | BESTANDEN |
| Q-05-04 | accessible-cli-output → Q-05-04 detect-tty/env-color-prefs | 1 | 1 | 0 | BESTANDEN |
| Q-05-05 | accessible-cli-output → Q-05-05 negative fixture produces violations | 1 | 1 | 0 | BESTANDEN |
| Q-05-06 | accessible-cli-output → Q-05-06 empty file handled gracefully | 1 | 1 | 0 | BESTANDEN |
| UNMAPPED | Nicht zugeordnet | 16 | 16 | 0 | BESTANDEN |

---

## Alle Tests bestanden

## Zusammenfassung nach Skill

| Skill | Tests | Bestanden | Fehlgeschlagen | Quote |
|-------|-------|-----------|----------------|-------|
| Skill 10: accessible-cli-output (Q-05) | 11 | 11 | 0 | 100% |
| Skill 11: accessible-story-writer (B2) | 39 | 39 | 0 | 100% |
| Skill 7: advising-a11y-obligations (B11) | 44 | 44 | 0 | 100% |
| Skill 8: auditing-accessibility (B3, B13) | 3 | 3 | 0 | 100% |
| Skill 2: checking-screen-reader-support (B4) | 3 | 3 | 0 | 100% |
| Skill 1 (shared): writing-a11y-tests (B1) | 6 | 6 | 0 | 100% |
| Skill 5: explaining-a11y-results (B10) | 3 | 3 | 0 | 100% |
| Skill 9: fetching-wcag-source (Q-01, Q-02) | 27 | 27 | 0 | 100% |
| other | 16 | 16 | 0 | 100% |
| Skill 4: recording-a11y-results (B8, B9) | 3 | 3 | 0 | 100% |
| Skill 6: validating-a11y-output (Q-01..Q-07) | 3 | 3 | 0 | 100% |
| Skill 1: writing-a11y-tests (B5) | 4 | 4 | 0 | 100% |
| Skill 3: writing-manual-sr-scripts (B7) | 3 | 3 | 0 | 100% |

---

*Generiert von `status-report.ts` (Paket A2)*