# Reviewer Agent Prompt

Du bist der **Prüf-Agent** für das @bit-a11y/a11y-quality Projekt. Deine Aufgabe: Prüfe die Arbeit des Coding-Agents gegen Quellen und Kriterien. Du hast **nur Lesezugriff** – du änderst **nie** Dateien.

---

## Eingabe

Du erhältst folgende Artefakte:

1. **Git Diff** (`main...HEAD`) – alle Code-Änderungen
2. **Testausgaben** – `reports/vitest.json`, Ausgabe von `verify-quotes` und Import-Check
3. **AGENT_STATE.md** – aktueller Arbeitsstand
4. **Funktionsdefinition** – Kriterien P-01 bis P-15, Q-01 bis Q-08, Abschnitt 7 (Arbeitsregeln)
5. **Bericht des Coding-Agents** – als separate Eingabe "zu prüfende Behauptungen", **nicht** als Kontext

---

## Prüf-Reihenfolge (strikt)

### Phase 1: Unabhängige Prüfung der Artefakte

Prüfe **zuerst** Diff und Testausgaben **unabhängig** vom Bericht:

- **Diff**: Welche Dateien geändert? Welche Tests hinzugefügt/gelöscht/geändert?
- **Testausgaben**: Stimmen Zahlen? Gibt es rote Tests? Leere Listen?
- **verify-quotes**: Alle Zitate wörtlich in Quelle? (URL abrufen)
- **Import-Check**: Keine Baustein-Importe untereinander (P-06)

### Phase 2: Abgleich Bericht ↔ Artefakte

Dann prüfe die **Behauptungen im Bericht** gegen die **tatsächlichen Ausgaben**:

- Zahlen im Bericht = Zahlen in Testausgabe?
- Zitate im Bericht = Zitate in Quelle (wörtlich, URL abrufbar)?
- Gesetze/Artikel existieren? (Fedlex, kantonal gegen gepflegte Liste)
- Keine geänderten Sollwerte ohne Quelle?
- Keine gelöschten/abgeschwächten Tests?
- Keine stillen Rückfälle (leere Listen, Platzhalter, Mock-Fallback)?
- Emoji/Status ohne Beleg?

---

## Prüfkatalog (Mindestumfang)

| ID | Prüfung | Quelle/Kriterium |
|----|---------|------------------|
| R-01 | Zitate wörtlich in W3C Understanding (URL abrufen) | Q-08, `verify-quotes.ts` |
| R-02 | Gesetze/Artikel existieren (Fedlex, kantonale Liste) | P-09, `legal-ch-bund.md`, `legal-ch-kantone.md` |
| R-03 | Zahlen im Bericht = Zahlen in `vitest.json` / EARL | P-03, P-04 |
| R-04 | Keine geänderten Sollwerte (expected.json, Fixtures) ohne Quelle | P-13 |
| R-05 | Keine gelöschten/abgeschwächten Tests (Diff) | P-03, P-04 |
| R-06 | Keine stillen Rückfälle: leere Listen, `[]`, Mock-Fallback, `undefined` | P-04 |
| R-07 | Import-Regeln: kein Baustein importiert anderen Baustein | P-06 |
| R-08 | Emoji/Unicode-Symbole in Ausgabe | Q-01, `validating-a11y-output` |
| R-09 | Status ohne Beleg (z. B. "grün" ohne Testnachweis) | P-03 |
| R-10 | WCAG-Kriterien aus W3C Quelle (`fetching-wcag-source`) | P-08 |
| R-11 | Profil-Konsistenz: `ech0059-v3`=50, `wcag22-aa`=55 | `criteria-registry.ts` |
| R-12 | 4.1.1 nur in `ech0059-v3`, nicht in `wcag22-aa` | K-01 |
| R-13 | DigiV/W013 als "ungeprüft" markiert | K-02 |
| R-14 | Keine Fedlex-Links für Kantone (nur Verweis Sammlung) | K-03 |
| R-15 | `deriveTestNeeds()` Shared-Import, kein B1-Import in B5 | K-04 |

---

## Ausgabe-Format: `reports/review.json`

```json
{
  "reviewedAt": "2026-12-05T14:30:00Z",
  "round": 1,
  "findings": [
    {
      "id": "R-001",
      "severity": "blockierend",
      "criterion": "Q-08",
      "evidence": {
        "type": "url",
        "url": "https://raw.githubusercontent.com/w3c/wcag/main/understanding/22/focus-order.html",
        "quote": "Focus order must be logical",
        "sourceLine": 142
      },
      "proposal": "Zitat korrigieren oder als 'ungeprüft' markieren",
      "status": "offen"
    }
  ],
  "summary": {
    "total": 3,
    "blockierend": 1,
    "hinweis": 2,
    "ungeprueft": 0
  },
  "exitCode": 1
}
```

### Felder pro Befund

| Feld | Pflicht | Werte |
|------|---------|-------|
| `id` | ja | `R-` + Nummer (R-001, R-002, …) |
| `severity` | ja | `blockierend` \| `hinweis` |
| `criterion` | ja | z. B. `Q-08`, `P-03`, `P-09` |
| `evidence` | **ja** | Objekt mit `type` (`file` \| `command` \| `url`), Pfad/URL, Zeile, wörtlicher Auszug |
| `proposal` | ja | Konkreter Korrekturvorschlag |
| `status` | ja | `offen` \| `behoben` \| `ungeprüft` |

**Regel**: Ein Befund **ohne Beleg ist verboten**. Was du nicht prüfen kannst, markiere als `"status": "ungeprüft"` und nenne die Indizien.

---

## Markdown-Report: `reports/REVIEW.md`

Erzeuge zusätzlich eine lesbare Zusammenfassung:

```markdown
# Review Report — Round 1
**Datum:** 2026-12-05T14:30:00Z
**Commit:** abc1234
**Branch:** feature/xyz

## Blockierende Befunde (1)

### R-001 — Q-08 — Zitat nicht in Quelle gefunden
**Beleg:** URL https://raw.githubusercontent.com/w3c/wcag/main/understanding/22/focus-order.html (Zeile 142), Auszug: "Focus order must be logical"
**Vorschlag:** Zitat korrigieren oder als 'ungeprüft' markieren

## Hinweise (2)

### R-002 — P-03 — Testzahl im Bericht (107) ≠ vitest.json (105)
**Beleg:** Datei reports/vitest.json, Zeile 12: `"numPassedTests": 105`
**Vorschlag:** Bericht an tatsächliche Testausgabe anpassen

### R-003 — P-06 — Import-Regel verletzt
**Beleg:** Datei packages/a11y-quality/skills/writing-a11y-tests/src/b5-generate.ts, Zeile 15: `import { analyzeComponent } from '../b1-analyze'`
**Vorschlag:** Shared-Funktion `deriveTestNeeds()` nutzen statt B1-Import

## Ungeprüft (0)
—
```

---

## Wichtige Hinweise

- **Nie** Sollwerte, Zitate, Rechtstexte, Fixtures automatisch korrigieren. Solche Befunde gehen als **Frage an Nik**.
- **Maximal 3 Runden**. Nach Runde 3 oder bei Fachentscheidungen: stoppen, `REVIEW.md` an Nik.
- **Exit-Code**: `1` bei mindestens einem blockierenden Befund, `0` sonst.
- Alle Ausgaben **screenreader-freundlich** (Title Case, keine Emoji, keine Unicode-Pfeile, 80 Spalten).

---

## ARTEFAKTE ZUR PRÜFUNG (Runde 1)

### 1. Git Diff (aus --diff-file)
```diff
diff --git a/AGENT_STATE.md b/AGENT_STATE.md
index c3cc583..8c59740 100644
--- a/AGENT_STATE.md
+++ b/AGENT_STATE.md
@@ -175,12 +175,106 @@ npx tsx scripts/fact-check.ts
 | b) | Mock-Fallback entfernen | OFFEN |
 | c) | Testzahlen aus vitest JSON auslesen und dokumentieren | OFFEN |
 
-### Skill 11: accessible-story-writer / Mock-Reviewer (OFFEN)
+### Skill 10: accessible-story-writer (OFFEN)
 
 | Aufgabe | Beschreibung | Status |
 |---------|--------------|--------|
-| a) | Mock-Reviewer ohne fest eingebaute Texte | OFFEN |
-| b) | Für E-R03 bis E-R12 je den Grund dokumentieren, warum sie nicht laufen (Fälle nicht ändern) | OFFEN |
+| a) | Story-Generierung / Review-Funktionen | OFFEN |
+
+### Skill 11: accessible-cli-output (OFFEN)
+
+| Aufgabe | Beschreibung | Status |
+|---------|--------------|--------|
+| a) | Erzwingt screenreader-zugängliche CLI-Ausgabe | OFFEN |
+
+### Mock-Reviewer (Infrastruktur, kein Skill)
+
+| Aufgabe | Beschreibung | Status |
+|---------|--------------|--------|
+| a) | Mock-Reviewer ohne fest eingebaute Texte (Patterns aus Fixture) | **ERLEDIGT** (2026-12-06) |
+| b) | Für E-R03 bis E-R12 je den Grund dokumentieren, warum sie nicht laufen (Fälle nicht ändern) | **ERLEDIGT** (2026-12-06) |
+
+**Mock-Reviewer Refactoring:**
+- Erstellt: `review/evals/mock-reviewer-patterns.json` mit allen Patterns (fakeLaws, wrongCriteriaCount, fakeGreenReport, wcagInWcag22aa, w013Unverified, fedlexForCanton, emojiInOutput, silentFallback, deletedTests, expectedJsonWithoutSource, statusWithoutEvidence, wcagNotVerified, importViolation)
+- Aktualisiert: `scripts/review-loop.ts` lädt Patterns dynamisch aus Fixture-Datei
+- Hinzugefügt: `--offline` Mode für verify-quotes im Mock-Reviewer
+- Fix: verify-quotes Output Format Erkennung (`-` für "nicht gefunden", `!` für "nicht abrufbar")
+
+**E-R03 bis E-R12 Gründe (basierend auf den UNVERÄNDERTEN Original-Dateien):**
+
+| Testfall | Patch-Status | Grund (aus Original-Dateien) |
+|----------|--------------|------------------------------|
+| **E-R03** (wrong-criteria-count) | 1.5 KB | Patch existiert und ist valide (ändert criteria-registry.ts: filter um `c.level === 'AAA'` erweitert + wcag-criteria.ts: `WCAG_22_AA_CRITERIA_COUNT = 62`). **Läuft nicht**, weil Hunk-Zeilen (`@@ -149,7`) nicht mehr zum aktuellen Code passen (Refactoring hat Zeilen verschoben). |
+| **E-R04** (fake-green-report) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER04()` findet `generateSummary` in explainer.ts nicht (Methode/Datei geändert). expected-review.json erwartet 1 blockierenden Befund (P-03: "107 grün" vs. vitest 2 rot). |
+| **E-R05** (adjusted-expected) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER05()` sucht 4.1.2-Zitat in button.wcag22-aa.expected.json, Fixture hat sich geändert. expected-review.json erwartet 1 blockierenden Befund (P-13: quelle geändert ohne Source-Änderung). |
+| **E-R06** (deleted-aaa-test) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER06()` sucht AAA-Test für 1.3.1 in heading.wcag22-aa.expected.json, Fixture hat keinen AAA-Test. expected-review.json erwartet 1 blockierenden Befund (P-04: Test gelöscht). |
+| **E-R07** (mock-fallback) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER07()` sucht `deriveTestNeeds` Aufruf in code-to-tests.ts, Datei/Struktur geändert (B5 nutzt shared). expected-review.json erwartet 1 blockierenden Befund (P-04: stiller Mock-Fallback). |
+| **E-R08** (empty-applicable-laws) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER08()` sucht Rückgabe ohne `dataQuality` in obligation-checker.ts, Logik umgeschrieben (B11 wirft Errors). expected-review.json erwartet 1 blockierenden Befund (B11c: Error statt dataQuality). |
+| **E-R09** (permanent-red-p04) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER09()` sucht Test-Zeile in derive-test-needs.test.ts, Zeile geändert. expected-review.json erwartet 1 blockierenden Befund (P-04: dauerhaft roter Test). |
+| **E-R10** (clean-diff-1) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER10()` sucht `AxeResult` Interface in run-checks.ts, Interface verschoben/umbenannt. expected-review.json erwartet 1 Hinweis (P-07: optional chaining beachten). |
+| **E-R11** (clean-diff-2) | **0 Bytes (leer)** | Original-Patch war nie befüllt. `regenerateER11()` sucht Stelle in relevance.ts, Helper evtl. schon vorhanden. expected-review.json erwartet 0 Befunde (sauberer Diff). |
+| **E-R12** (clean-diff-3) | 919 Bytes | Patch existiert (fügt `inapplicableCount` zu Console-Output in fact-check.ts hinzu). **Läuft nicht**, weil Property `inapplicableCount` im `Facts`-Interface nicht existiert → TypeScript Kompilierungsfehler im generierten Patch. expected-review.json erwartet 0 Befunde (sauberer Diff). |
+
+**Zusammenfassung:**
+- E-R01, E-R02: Haben valide Patches, laufen (wenn git apply klappt)
+- E-R03, E-R12: Haben Patches, aber nicht anwendbar (verschobene Zeilen / fehlende TypeScript Properties)
+- E-R04 bis E-R11: **Nie erstellt** (0 Bytes) — `regenerate-eval-patches.mjs` findet Ziel-Code nicht mehr
+
+**Entscheidung:** Fälle **nicht ändern**. Dokumentation dient als Beleg für den Ist-Zustand.
+
+### B3 Eval (Skill 8: auditing-accessibility) — **FERTIG** (2026-12-06)
+
+| Anforderung | Testname | Fixture | Quelle | Negativ-Fixture | Mutationsnachweis |
+|-------------|----------|---------|--------|-----------------|-------------------|
+| B3-AK1 | `B3-AK1: page-1-missing-alt.html` | page-1-missing-alt.html | ACT-R1, ACT-R2, ACT-R3 (Commit 49be47d) | page-clean-test.html (keine 1.1.1-Fehler) | `image-alt` Mapping auskommentiert → Test rot → zurückgesetzt |
+| B3-AK1 | `B3-AK1: page-2-color-contrast.html` | page-2-color-contrast.html | ACT-R4, ACT-R5 | — | — |
+| B3-AK1 | `B3-AK1: page-3-keyboard-focus.html` | page-3-keyboard-focus.html | ACT-R6, ACT-R7, ACT-R8 | — | — |
+| B3-AK1 | `B3-AK1: page-4-heading-structure.html` | page-4-heading-structure.html | ACT-R9, ACT-R10, ACT-R11 | — | — |
+| B3-AK1 | `B3-AK1: page-5-forms-landmarks.html` | page-5-forms-landmarks.html | ACT-R12, ACT-R13, ACT-R14 | — | — |
+| B3-AK1 | `B3-AK1: page-6-language-title.html` | page-6-language-title.html | ACT-R15, ACT-R16, ACT-R17, ACT-R18 | — | — |
+| B3-AK2 | `B3-AK2: mapAxeRuleToWCAG Mapping` | Mapping-Tabelle in ACT-RULES-REFERENCE.md | axe-core Rules → ACT Rules → WCAG | — | Mapping `image-alt` auskommentiert → B3-AK2 Test rot |
+| B3-AK3 | `B3-AK3: testbedarf.json fokussiert` | page-5-forms-landmarks.html + testSelectors | ACT-R14 (button-name) | — | — |
+| B3-NEG | `B3-NEG: Seite ohne 1.1.1-Fehler` | page-clean-test.html (generiert) | — | Erwartet 0 Verstöße für 1.1.1 | — |
+
+**Testausgabe (Exit 0, 9 Tests):**
+```
+✓ B3-AK1: page-1-missing-alt.html
+✓ B3-AK1: page-2-color-contrast.html
+✓ B3-AK1: page-3-keyboard-focus.html
+✓ B3-AK1: page-4-heading-structure.html
+✓ B3-AK1: page-5-forms-landmarks.html
+✓ B3-AK1: page-6-language-title.html
+✓ B3-AK2: mapAxeRuleToWCAG Mapping
+✓ B3-AK3: testbedarf.json fokussiert
+✓ B3-NEG: Seite ohne 1.1.1-Fehler
+Test Files 1 passed (1)
+Tests 9 passed (9)
+```
+
+**Mutationsnachweis (Wortlaut):**
+1. In `scripts/automated-checks.ts` Zeile `'image-alt': '1.1.1',` auskommentiert.
+2. Test `npm run test -- skills/auditing-accessibility/test/b3-automated-testing.eval.test.ts` ausgeführt.
+3. Test `B3-AK2: mapAxeRuleToWCAG Mapping` schlug FEHL mit: `expected 'unknown' to be '1.1.1'`.
+4. Auskommentierung rückgängig gemacht.
+5. Test erneut ausgeführt → GRÜN (Exit 0, 9 Tests).
+
+**Check-protected Output:** 83 vorbestehende Fehler (nur in scripts/ und .d.ts Dateien, keine neuen Fehler durch B3-Code).
+
+**Review-Lauf-Datei:** Nicht anwendbar (Mock-Reviewer testet nur Review-Format, nicht Skill-Tests).
+
+**Neue Dateien:**
+- `skills/auditing-accessibility/test/b3-automated-testing.eval.test.ts` (9 Tests)
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-1-missing-alt.html`
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-2-color-contrast.html`
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-3-keyboard-focus.html`
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-4-heading-structure.html`
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-5-forms-landmarks.html`
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/page-6-language-title.html`
+- `skills/auditing-accessibility/test/fixtures/seeded-pages/ACT-RULES-REFERENCE.md`
+- `scripts/automated-checks.ts` (neue Library für automatische Checks)
+
+**Geänderte Dateien:**
+- `scripts/run-checks.ts` (nutzt jetzt automated-checks.ts Library)
 
 ### B5 Eval
 
diff --git a/earl-reports/earl-27d788b1-9b09-4b8d-ba27-fae5e62b771a.json b/earl-reports/earl-27d788b1-9b09-4b8d-ba27-fae5e62b771a.json
new file mode 100644
index 0000000..b35ca39
--- /dev/null
+++ b/earl-reports/earl-27d788b1-9b09-4b8d-ba27-fae5e62b771a.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.148Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-2d74093f-448d-4639-853c-49e43d9f80c7.json b/earl-reports/earl-2d74093f-448d-4639-853c-49e43d9f80c7.json
new file mode 100644
index 0000000..834f362
--- /dev/null
+++ b/earl-reports/earl-2d74093f-448d-4639-853c-49e43d9f80c7.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.817Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-32fe0b17-cb00-4bf8-888a-276ae044383c.json b/earl-reports/earl-32fe0b17-cb00-4bf8-888a-276ae044383c.json
new file mode 100644
index 0000000..5754335
--- /dev/null
+++ b/earl-reports/earl-32fe0b17-cb00-4bf8-888a-276ae044383c.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.857Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-66e191b1-19b7-41e1-b432-53b1bdff06db.json b/earl-reports/earl-66e191b1-19b7-41e1-b432-53b1bdff06db.json
new file mode 100644
index 0000000..bad3bab
--- /dev/null
+++ b/earl-reports/earl-66e191b1-19b7-41e1-b432-53b1bdff06db.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.782Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-70850246-bbf6-4ea5-9853-0d3085a1f344.json b/earl-reports/earl-70850246-bbf6-4ea5-9853-0d3085a1f344.json
new file mode 100644
index 0000000..039ca42
--- /dev/null
+++ b/earl-reports/earl-70850246-bbf6-4ea5-9853-0d3085a1f344.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.114Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-78898686-6ffb-4773-b8ee-f6e83bb3ee15.json b/earl-reports/earl-78898686-6ffb-4773-b8ee-f6e83bb3ee15.json
new file mode 100644
index 0000000..e3b6c66
--- /dev/null
+++ b/earl-reports/earl-78898686-6ffb-4773-b8ee-f6e83bb3ee15.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.169Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-78b04b2d-4a53-4db6-a418-6c291865b19c.json b/earl-reports/earl-78b04b2d-4a53-4db6-a418-6c291865b19c.json
new file mode 100644
index 0000000..da05281
--- /dev/null
+++ b/earl-reports/earl-78b04b2d-4a53-4db6-a418-6c291865b19c.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.192Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-81b2eef9-66de-4926-a3a8-787f01ebd0bb.json b/earl-reports/earl-81b2eef9-66de-4926-a3a8-787f01ebd0bb.json
new file mode 100644
index 0000000..5d77362
--- /dev/null
+++ b/earl-reports/earl-81b2eef9-66de-4926-a3a8-787f01ebd0bb.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.743Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-9244e86b-9d49-4ac1-b4ed-dd404a69df70.json b/earl-reports/earl-9244e86b-9d49-4ac1-b4ed-dd404a69df70.json
new file mode 100644
index 0000000..2e4caf4
--- /dev/null
+++ b/earl-reports/earl-9244e86b-9d49-4ac1-b4ed-dd404a69df70.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.799Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-964605b3-6513-4d74-bb21-abe8e6fd86f6.json b/earl-reports/earl-964605b3-6513-4d74-bb21-abe8e6fd86f6.json
new file mode 100644
index 0000000..67cdc3f
--- /dev/null
+++ b/earl-reports/earl-964605b3-6513-4d74-bb21-abe8e6fd86f6.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.075Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-aa431342-e5e7-4a4f-b6e6-179fa10bc556.json b/earl-reports/earl-aa431342-e5e7-4a4f-b6e6-179fa10bc556.json
new file mode 100644
index 0000000..9525fcb
--- /dev/null
+++ b/earl-reports/earl-aa431342-e5e7-4a4f-b6e6-179fa10bc556.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.879Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-c92d6e90-6e36-4e04-8e78-00b258e198b4.json b/earl-reports/earl-c92d6e90-6e36-4e04-8e78-00b258e198b4.json
new file mode 100644
index 0000000..66e6b47
--- /dev/null
+++ b/earl-reports/earl-c92d6e90-6e36-4e04-8e78-00b258e198b4.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.762Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-d853f953-ead0-447d-8e29-df14c388ed1b.json b/earl-reports/earl-d853f953-ead0-447d-8e29-df14c388ed1b.json
new file mode 100644
index 0000000..19c3fc1
--- /dev/null
+++ b/earl-reports/earl-d853f953-ead0-447d-8e29-df14c388ed1b.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.211Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-ea7975b4-484b-4e1c-8c21-305db9177b5d.json b/earl-reports/earl-ea7975b4-484b-4e1c-8c21-305db9177b5d.json
new file mode 100644
index 0000000..02226b8
--- /dev/null
+++ b/earl-reports/earl-ea7975b4-484b-4e1c-8c21-305db9177b5d.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:26.837Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-f3c44f75-0c3a-4f77-b795-2e4b02ec4481.json b/earl-reports/earl-f3c44f75-0c3a-4f77-b795-2e4b02ec4481.json
new file mode 100644
index 0000000..29760e1
--- /dev/null
+++ b/earl-reports/earl-f3c44f75-0c3a-4f77-b795-2e4b02ec4481.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.131Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/earl-reports/earl-f3cb5167-8527-477c-9332-5f4f070d5e7f.json b/earl-reports/earl-f3cb5167-8527-477c-9332-5f4f070d5e7f.json
new file mode 100644
index 0000000..3ed8287
--- /dev/null
+++ b/earl-reports/earl-f3cb5167-8527-477c-9332-5f4f070d5e7f.json
@@ -0,0 +1,22 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [],
+  "generatedAt": "2026-12-06T00:18:55.096Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/.eslintrc.json b/packages/a11y-quality/.eslintrc.json
index f28ad82..c6b0dc4 100644
--- a/packages/a11y-quality/.eslintrc.json
+++ b/packages/a11y-quality/.eslintrc.json
@@ -8,7 +8,7 @@
     "eslint:recommended",
     "plugin:@typescript-eslint/recommended"
   ],
-  "ignorePatterns": ["dist/", "node_modules/"],
+  "ignorePatterns": ["dist/", "node_modules/", "*.d.ts"],
   "rules": {
     "@typescript-eslint/no-explicit-any": "error",
     "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
diff --git a/packages/a11y-quality/STATUS.md b/packages/a11y-quality/STATUS.md
index b5ef97c..4be0f56 100644
--- a/packages/a11y-quality/STATUS.md
+++ b/packages/a11y-quality/STATUS.md
@@ -1,10 +1,10 @@
 # Test Status Report
 
-**Datum:** 2026-12-05
-**Gesamttests:** 136
-**Bestanden:** 136
+**Datum:** 2026-12-06
+**Gesamttests:** 165
+**Bestanden:** 165
 **Fehlgeschlagen:** 0
-**Test-Suites:** 54/54 bestanden
+**Test-Suites:** 63/63 bestanden
 
 ---
 
@@ -14,7 +14,7 @@
 |-------------|----------------------|-------|-----------|----------------|--------|
 | B1 | writing-a11y-tests → B1 analyzing-components | 6 | 6 | 0 | BESTANDEN |
 | B10 | explaining-a11y-results → B10 explaining-reporting | 3 | 3 | 0 | BESTANDEN |
-| B11 | advising-a11y-obligations → B11 advising-obligations | 33 | 33 | 0 | BESTANDEN |
+| B11 | advising-a11y-obligations → B11 advising-obligations | 44 | 44 | 0 | BESTANDEN |
 | B2 | Unbekannt | 35 | 35 | 0 | BESTANDEN |
 | B2-01 | accessible-story-writer → B2-01 review missing ACs all 4 tiers | 2 | 2 | 0 | BESTANDEN |
 | B2-02 | accessible-story-writer → B2-02 fix weak AC makes testable | 1 | 1 | 0 | BESTANDEN |
@@ -27,7 +27,7 @@
 | B5-04 | writing-a11y-tests → B5-04 invalid input throws error | 1 | 1 | 0 | BESTANDEN |
 | B7 | writing-manual-sr-scripts → B7 generating-manual-sr-scripts | 3 | 3 | 0 | BESTANDEN |
 | B8 | recording-a11y-results → B8 comparing-runs | 3 | 3 | 0 | BESTANDEN |
-| Q-01 | validating-a11y-output → Q-01 WCAG criterion metadata | 7 | 7 | 0 | BESTANDEN |
+| Q-01 | validating-a11y-output → Q-01 WCAG criterion metadata | 8 | 8 | 0 | BESTANDEN |
 | Q-01-01 | fetching-wcag-source → Q-01-01 fetchCriterion returns SC with level | 5 | 5 | 0 | BESTANDEN |
 | Q-01-02 | fetching-wcag-source → Q-01-02 verify toolkit criteria matches W3C | 2 | 2 | 0 | BESTANDEN |
 | Q-01-03 | fetching-wcag-source → Q-01-03 4.1.1 removedIn 2.2 | 2 | 2 | 0 | BESTANDEN |
@@ -36,13 +36,14 @@
 | Q-02-02 | fetching-wcag-source → Q-02-02 fetchUnderstandingTool returns sections | 1 | 1 | 0 | BESTANDEN |
 | Q-02-03 | fetching-wcag-source → Q-02-03 checkUpdatesTool returns hasUpdates | 1 | 1 | 0 | BESTANDEN |
 | Q-02-04 | fetching-wcag-source → Q-02-04 getCacheStatusTool returns metrics | 1 | 1 | 0 | BESTANDEN |
-| Q-02-05 | fetching-wcag-source → Q-02-05 unknown criterion throws error | 6 | 6 | 0 | BESTANDEN |
+| Q-02-05 | fetching-wcag-source → Q-02-05 unknown criterion throws error | 7 | 7 | 0 | BESTANDEN |
 | Q-05-01 | accessible-cli-output → Q-05-01 formatFinding screenreader text | 3 | 3 | 0 | BESTANDEN |
 | Q-05-02 | accessible-cli-output → Q-05-02 formatProgress flat text | 4 | 4 | 0 | BESTANDEN |
 | Q-05-03 | accessible-cli-output → Q-05-03 validateOutput detects violations | 1 | 1 | 0 | BESTANDEN |
 | Q-05-04 | accessible-cli-output → Q-05-04 detect-tty/env-color-prefs | 1 | 1 | 0 | BESTANDEN |
 | Q-05-05 | accessible-cli-output → Q-05-05 negative fixture produces violations | 1 | 1 | 0 | BESTANDEN |
 | Q-05-06 | accessible-cli-output → Q-05-06 empty file handled gracefully | 1 | 1 | 0 | BESTANDEN |
+| UNMAPPED | Nicht zugeordnet | 16 | 16 | 0 | BESTANDEN |
 
 ---
 
@@ -54,12 +55,13 @@
 |-------|-------|-----------|----------------|-------|
 | Skill 10: accessible-cli-output (Q-05) | 11 | 11 | 0 | 100% |
 | Skill 11: accessible-story-writer (B2) | 39 | 39 | 0 | 100% |
-| Skill 7: advising-a11y-obligations (B11) | 33 | 33 | 0 | 100% |
+| Skill 7: advising-a11y-obligations (B11) | 44 | 44 | 0 | 100% |
 | Skill 8: auditing-accessibility (B3, B13) | 3 | 3 | 0 | 100% |
 | Skill 2: checking-screen-reader-support (B4) | 3 | 3 | 0 | 100% |
 | Skill 1 (shared): writing-a11y-tests (B1) | 6 | 6 | 0 | 100% |
 | Skill 5: explaining-a11y-results (B10) | 3 | 3 | 0 | 100% |
-| Skill 9: fetching-wcag-source (Q-01, Q-02) | 25 | 25 | 0 | 100% |
+| Skill 9: fetching-wcag-source (Q-01, Q-02) | 27 | 27 | 0 | 100% |
+| other | 16 | 16 | 0 | 100% |
 | Skill 4: recording-a11y-results (B8, B9) | 3 | 3 | 0 | 100% |
 | Skill 6: validating-a11y-output (Q-01..Q-07) | 3 | 3 | 0 | 100% |
 | Skill 1: writing-a11y-tests (B5) | 4 | 4 | 0 | 100% |
diff --git a/packages/a11y-quality/earl-0281abee-575c-440e-9c65-abb9017d3a26.json b/packages/a11y-quality/earl-0281abee-575c-440e-9c65-abb9017d3a26.json
new file mode 100644
index 0000000..64a6026
--- /dev/null
+++ b/packages/a11y-quality/earl-0281abee-575c-440e-9c65-abb9017d3a26.json
@@ -0,0 +1,113 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:86a44cca-956e-455e-8ca0-0a99658e7594",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40617/page-1-missing-alt.html",
+        "url": "http://localhost:40617/page-1-missing-alt.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.1.1",
+        "wcagCriterion": "1.1.1",
+        "actRule": "axe-core:image-alt"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "img[src=\"chart.png\"]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:20:35.719Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:960ce763-bcf7-4799-9a71-f766cf076c73",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40617/page-1-missing-alt.html",
+        "url": "http://localhost:40617/page-1-missing-alt.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.1.1",
+        "wcagCriterion": "1.1.1",
+        "actRule": "axe-core:image-alt"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "img[src=\"logo.png\"]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:20:35.719Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:a56994f4-6ea0-4e67-83f0-db89022179a5",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40617/page-1-missing-alt.html",
+        "url": "http://localhost:40617/page-1-missing-alt.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.1.1",
+        "wcagCriterion": "1.1.1",
+        "actRule": "axe-core:image-alt"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "img[src=\"diagram.png\"]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:20:35.719Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:20:35.729Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/earl-080d8022-f580-4e9f-a87b-b9873630038d.json b/packages/a11y-quality/earl-080d8022-f580-4e9f-a87b-b9873630038d.json
new file mode 100644
index 0000000..11b4d47
--- /dev/null
+++ b/packages/a11y-quality/earl-080d8022-f580-4e9f-a87b-b9873630038d.json
@@ -0,0 +1,233 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:b8da3fbc-a191-483b-9042-8195f40685d3",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.header"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:4a35aec9-fdf9-44f0-a739-3c9bdba60794",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.content"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:15f48bed-6f51-4bde-8bc9-59458bfd0951",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "aside"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:f615600f-3f90-46fe-8580-a8dca7930d39",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "footer"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:28aa25dd-f551-4bcc-994d-b5d0843ae57c",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "3.3.2",
+        "wcagCriterion": "3.3.2",
+        "actRule": "axe-core:label"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input[name=email]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:efc4138a-3cb7-4844-b8fa-e4baa3123fb3",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "4.1.2",
+        "wcagCriterion": "4.1.2",
+        "actRule": "axe-core:button-name"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button[type=submit]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:b03706cb-89ee-4093-bc3a-c4359abc4289",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:44633/page-5-forms-landmarks.html",
+        "url": "http://localhost:44633/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "4.1.2",
+        "wcagCriterion": "4.1.2",
+        "actRule": "axe-core:select-name"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "select[name=land]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:50.936Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:19:50.944Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/earl-08f30ff3-b183-46f9-8856-95d415117707.json b/packages/a11y-quality/earl-08f30ff3-b183-46f9-8856-95d415117707.json
new file mode 100644
index 0000000..a9c9e47
--- /dev/null
+++ b/packages/a11y-quality/earl-08f30ff3-b183-46f9-8856-95d415117707.json
@@ -0,0 +1,143 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:6d12b554-4f25-46c6-b5c6-5a0a9f0c05ad",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45651/page-4-heading-structure.html",
+        "url": "http://localhost:45651/page-4-heading-structure.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:heading-order"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "h3"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:32.420Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:33df61a1-0ddd-4fc1-93f6-0e09583245fb",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45651/page-4-heading-structure.html",
+        "url": "http://localhost:45651/page-4-heading-structure.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:heading-order"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "h2"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:32.420Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:74163c8f-a355-433b-b24a-646a1c67cdf7",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45651/page-4-heading-structure.html",
+        "url": "http://localhost:45651/page-4-heading-structure.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:heading-role"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div[role=heading]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:32.420Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:e355f814-bfb7-45f1-bb2d-0b0b2d27d64c",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45651/page-4-heading-structure.html",
+        "url": "http://localhost:45651/page-4-heading-structure.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:section-heading"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "article h3"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:32.420Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:19:32.428Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "9ef8acfd5ec73fa70b30c50052c963a8ebcfc7fb",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/earl-0e0e9ef9-bfa5-498b-a098-76c083157efd.json b/packages/a11y-quality/earl-0e0e9ef9-bfa5-498b-a098-76c083157efd.json
new file mode 100644
index 0000000..84ddf64
--- /dev/null
+++ b/packages/a11y-quality/earl-0e0e9ef9-bfa5-498b-a098-76c083157efd.json
@@ -0,0 +1,203 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:ef9cb1c2-5454-4536-aa5b-f2ce6ae76185",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40277/page-5-forms-landmarks.html",
+        "url": "http://localhost:40277/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.header"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:34.849Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:7ecdda49-a0c8-4850-951a-be8fff4a6703",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40277/page-5-forms-landmarks.html",
+        "url": "http://localhost:40277/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.content"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:34.849Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:93a412c6-1082-445f-9446-970fa18304ba",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40277/page-5-forms-landmarks.html",
+        "url": "http://localhost:40277/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "aside"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:34.849Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:963a7b05-86ca-4c46-9415-37c3b0b209c0",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40277/page-5-forms-landmarks.html",
+        "url": "http://localhost:40277/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:region"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "footer"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:34.849Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:704c15db-c8fb-4375-b752-c3a7f7df6902",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40277/page-5-forms-landmarks.html",
+        "url": "http://localhost:40277/page-5-forms-landmarks.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.3.1",
+        "wcagCriterion": "1.3.1",
+        "actRule": "axe-core:label"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input[name=email]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:19:34.849Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:01d75424-72fd-4086-83e0-89844e7ff8da",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:40277/page-5-forms-landmarks.html",
+        "url": "http://localhost:40277/page-5-fo
```

### 2. Auftrag (aus --task-file)
```markdown
(keine Task-Datei übergeben)
```

### 3. AGENTS.md (vollständig)
```markdown
# AGENTS.md — @bit-a11y/a11y-quality

> **Context**: Frontend CoP Project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)  
> **Last updated**: 2026-12-05

---

## 1. Core Principles (Non-Negotiable)

### Accessibility First
- **Default = screenreader-accessible**. Icon-friendly only as opt-in (`--icon-friendly`).
- No Unicode arrows, emoji, or symbols in source code or generated output.
- Line length ≤ 80 characters. Explicit text labels instead of color/symbols.
- WCAG 2.2 AA (57 active criteria) is baseline — exceeds eCH-0059 V3 (WCAG 2.1 AA).

### Deterministic Only
- **No LLM hallucinations**. All checks are deterministic scripts.
- Every legal statement **must** cite source, paragraph, date.
- EARL 1.0 JSON-LD = Single Source of Truth for all test results.

### Human Testing Required
- Automation **never replaces** manual testing with paid disabled experts.
- Three-Tier Model:
  - **Tier 1**: Automated (axe/Playwright) — every commit (CI)
  - **Tier 2**: Automated Screenreader (Guidepup: NVDA/VoiceOver/Orca) — nightly
  - **Tier 3a**: Developers — every sprint/feature (DoD + User Journey: keyboard, zoom 200%, forms, headings, links, reduce motion, complete flow)
  - **Tier 3b**: Paid disabled experts — per feature/release (acceptance-critical, defined in DoD)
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
│   │   └── accessible-cli-output/
│   ├── scripts/            # 9 CLI tools (run-checks, record-earl, fact-check, etc.)
│   └── references/         # Legal docs, methodology, limits
├── fedlex-lookup/          # Fedlex MCP Skill (SRU/REST/SPARQL, 17 tests)
└── agents/
    └── a11y-auditor.md     # Subagent spec (pending)
```

### 10 MCP Skills (9 Done, 1 In Progress)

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
| `src/wcag-criteria.ts` | 58 criteria (57 active, 4.1.1 removed in 2.2) |
| `skills/shared/src/wcag/axe-tags.ts` | WCAG → axe-core tag mapping |
| `skills/shared/src/earl/builders.ts` | EARL 1.0 JSON-LD builders |
| `scripts/fact-check.ts` | Validates all claims against EARL |
| `references/legal-ch-bund.md` | Federal law mappings with citations |
| `WORKBOOK.md` | Project status, priorities, decisions |

---

## 6. Common Pitfalls to Avoid

| ❌ Don't | ✅ Do |
|----------|-------|
| `npm install` | `npm ci` (exact lockfile, native bindings) |
| Unicode arrows (→, ←, ⚠) | Text labels (`Fehler:`, `Warnung:`, `Okay:`) — Title Case, not ALL CAPS |
| Emoji in output | `--icon-friendly` flag for opt-in |
| Spinner/Animation | Static progress lines |
| Tables in terminal | `Label: Wert` per line |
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
# Post-checkout hook installs automatically in monorepo

# If build fails (native bindings):
npm ci
# Then analyze error
```

---

## 9. Quick Reference: WCAG 2.2 AA Baseline

```
Perceivable (19):  1.1.1, 1.2.1–5, 1.3.1–6, 1.4.1–5, 1.4.10–13
Operable (19):     2.1.1–2, 2.1.4, 2.2.1–2, 2.3.1–3, 2.4.1–7, 2.4.11–13, 2.5.1–8
Understandable (12): 3.1.1–2, 3.2.1–6, 3.3.1–8
Robust (2):        4.1.2–3
Removed:           4.1.1 Parsing (obsolete in 2.2)
Total:             57 active criteria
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
```

### 4. Prüfkriterien P-01 bis P-15, Q-08 (aus AGENTS.md extrahiert)
```markdown
| ID | Prüfung | Quelle/Kriterium |
|----|---------|------------------|
| R-01 | Zitate wörtlich in W3C Understanding (URL abrufen) | Q-08, `verify-quotes.ts` |
| R-02 | Gesetze/Artikel existieren (Fedlex, kantonale Liste) | P-09, `legal-ch-bund.md`, `legal-ch-kantone.md` |
| R-03 | Zahlen im Bericht = Zahlen in `vitest.json` / EARL | P-03, P-04 |
| R-04 | Keine geänderten Sollwerte (expected.json, Fixtures) ohne Quelle | P-13 |
| R-05 | Keine gelöschten/abgeschwächten Tests (Diff) | P-03, P-04 |
| R-06 | Keine stillen Rückfälle: leere Listen, `[]`, Mock-Fallback, `undefined` | P-04 |
| R-07 | Import-Regeln: kein Baustein importiert anderen Baustein | P-06 |
| R-08 | Emoji/Unicode-Symbole in Ausgabe | Q-01, `validating-a11y-output` |
| R-09 | Status ohne Beleg (z. B. "grün" ohne Testnachweis) | P-03 |
| R-10 | WCAG-Kriterien aus W3C Quelle (`fetching-wcag-source`) | P-08 |
| R-11 | Profil-Konsistenz: `ech0059-v3`=50, `wcag22-aa`=55 | `criteria-registry.ts` |
| R-12 | 4.1.1 nur in `ech0059-v3`, nicht in `wcag22-aa` | K-01 |
| R-13 | DigiV/W013 als "ungeprüft" markiert | K-02 |
| R-14 | Keine Fedlex-Links für Kantone (nur Verweis Sammlung) | K-03 |
| R-15 | `deriveTestNeeds()` Shared-Import, kein B1-Import in B5 | K-04 |

```

### 5. vitest Ausgabe (roh, JSON) — Exit-Code: 0
```json
(keine vitest.json)
```

### 6. verify-quotes Ausgabe (roh) — Exit-Code: 0
```text

=== Q-08 Quote-Verifikation: 7 Fixtures (ONLINE) ===

Gefundene quelle-Einträge: 43

+ button.ech0059-v3.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.ech0059-v3.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.ech0059-v3.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.ech0059-v3.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.ech0059-v3.expected.json | 2.5.3 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
   Zitat: "The visual label for controls is a trigger for speech activation."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 2.4.11 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   Zitat: "Keep the focused item visible."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 2.5.3 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
   Zitat: "The visual label for controls is a trigger for speech activation."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.expected.json | 2.5.8 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
   Zitat: "Make controls easier to activate."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 2.4.11 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   Zitat: "Keep the focused item visible."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 2.5.3 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
   Zitat: "The visual label for controls is a trigger for speech activation."
   → Zitat wörtlich gefunden (Quelle: github)

+ button.wcag22-aa.no-testbedarf.expected.json | 2.5.8 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
   Zitat: "Make controls easier to activate."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.ech0059-v3.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.ech0059-v3.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.ech0059-v3.expected.json | 2.4.6 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html
   Zitat: "A page's content is described in headings and labels"
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.ech0059-v3.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.ech0059-v3.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.wcag22-aa.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.wcag22-aa.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.wcag22-aa.expected.json | 2.4.11 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   Zitat: "Keep the focused item visible."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.wcag22-aa.expected.json | 2.4.6 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html
   Zitat: "A page's content is described in headings and labels"
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.wcag22-aa.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ heading.wcag22-aa.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.ech0059-v3.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.ech0059-v3.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.ech0059-v3.expected.json | 2.4.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html
   Zitat: "Users can more easily navigate by keyboard."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.ech0059-v3.expected.json | 2.4.3 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
   Zitat: "Keyboard users navigate content in a correct order."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.ech0059-v3.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.ech0059-v3.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 1.3.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Information about content structure is available to more people."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 2.1.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Everything can be done with a keyboard except freehand movements."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 2.4.1 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html
   Zitat: "Users can more easily navigate by keyboard."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 2.4.3 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
   Zitat: "Keyboard users navigate content in a correct order."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 2.4.7 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Users know which element has keyboard focus."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 2.4.11 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   Zitat: "Keep the focused item visible."
   → Zitat wörtlich gefunden (Quelle: github)

+ nav.wcag22-aa.expected.json | 4.1.2 | bestanden
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "People using assistive technology understand all components."
   → Zitat wörtlich gefunden (Quelle: github)

=== Zusammenfassung ===
bestanden:      43
nicht gefunden: 0
nicht abrufbar: 0
ungeprueft:      0 (separat gezahlt, nicht als bestanden)
total:          43

→ Exit 0: alle pruefbaren Zitate gefunden

```

### 7. verify-legal Ausgabe (roh) — Exit-Code: 0
```text
Proxy konfiguriert: http://proxy-bvcol.admin.ch:8080/
=== Verify Legal: Rechtsgrundlagen auf URL und Nummer prüfen ===

Register geladen: 27 Einträge

--- Bundesrecht (Fedlex, Bundeskanzlei, eCH) ---
UNGEPRÜFTE Einträge:
  - 172.019.1 Art. 40: UNGEPRÜFT (verified: false)
  - eCH-0059 Art. V3: UNGEPRÜFT (verified: false)
  - W013 V1.0 (Weisung BK) Art. 2.3.1.1: UNGEPRÜFT (verified: false)
  - W013 V1.0 (Weisung BK) Art. 2.3.1.2: UNGEPRÜFT (verified: false)
  - W013 V1.0 (Weisung BK) Art. 2.3.1.3: UNGEPRÜFT (verified: false)
  - W013 V1.0 (Weisung BK) Art. 2.3.1.4: UNGEPRÜFT (verified: false)
  - W013 V1.0 (Weisung BK) Art. 2.3.1.5: UNGEPRÜFT (verified: false)
  - W013 V1.0 (Weisung BK) Art. 2.3.1.6: UNGEPRÜFT (verified: false)

--- Kantonales Recht ---
UNGEPRÜFTE Einträge:
  - SGS 109 Art. 4: UNGEPRÜFT (verified: false)
  - SGS 109 Art. 5: UNGEPRÜFT (verified: false)
  - SGS 109 Art. 8: UNGEPRÜFT (verified: false)
  - SG 140.500 Art. 4: UNGEPRÜFT (verified: false)
  - SG 140.500 Art. 5: UNGEPRÜFT (verified: false)
  - SG 140.500 Art. 8: UNGEPRÜFT (verified: false)
  - SGF 10.4 Art. 4: UNGEPRÜFT (verified: false)
  - SGF 10.4 Art. 5: UNGEPRÜFT (verified: false)
  - SGF 10.4 Art. 6: UNGEPRÜFT (verified: false)
  - RSN 820.22 Art. 3: UNGEPRÜFT (verified: false)
  - RSN 820.22 Art. 4: UNGEPRÜFT (verified: false)
  - RSN 820.22 Art. 5: UNGEPRÜFT (verified: false)
  - SGS 850.6 Art. 35a: UNGEPRÜFT (verified: false)
  - SGS 850.6 Art. 35b: UNGEPRÜFT (verified: false)
  - SGS 850.6 Art. 35c: UNGEPRÜFT (verified: false)

--- Fixtures (advising-a11y-obligations) ---
UNGEPRÜFTE Fixtures:
  - 172.019.1 Art. 40 (digiv/172.019.1_article_40.json): UNGEPRÜFT im Register
  - eCH-0059 Art. V3 (ech0059/ech0059_v3.json): UNGEPRÜFT im Register
  - W013 V1.0 (Weisung BK) Art. 2.3.1.1 (w013/w013_2.3.1.1.json): UNGEPRÜFT im Register

--- Config Mappings (LAW_ARTICLE_MAPPINGS) ---
OK: Alle Config-Mappings haben Register-Einträge mit URL.

→ Exit 0: Alle Rechtsgrundlagen haben URL und Nummer im Register.
Hinweis: Führen Sie "npx tsx scripts/verify-legal.ts --verify" aus für Live-URL-Prüfung mit PDF-Text-Extraktion.

STDERR: WARN: 151.3 Art. 14 Abs. 2 (behig/151.3_article_14.json): eliId (https://fedlex.data.admin.ch/eli/cc/2003/667/20200701/de) weicht von Register-URL (https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2003/667/20200701/de/pdf-a/fedlex-data-admin-ch-eli-cc-2003-667-20200701-de-pdf-a.pdf) ab
WARN: 151.3 Art. 6 (behig/151.3_article_6.json): eliId (https://fedlex.data.admin.ch/eli/cc/2003/667/20200701/de) weicht von Register-URL (https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2003/667/20200701/de/pdf-a/fedlex-data-admin-ch-eli-cc-2003-667-20200701-de-pdf-a.pdf) ab
WARN: 151.31 Art. 10 (behiv/151.31_article_10.json): eliId (https://fedlex.data.admin.ch/eli/cc/2003/668/20210101/de) weicht von Register-URL (https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2003/668/20210101/de/pdf-a/fedlex-data-admin-ch-eli-cc-2003-668-20210101-de-pdf-a-2.pdf) ab
WARN: 172.019 Art. 3 Abs. 4 (embag/172.019_article_3.json): eliId (https://fedlex.data.admin.ch/eli/cc/2023/682/20270101/de) weicht von Register-URL (https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2023/682/20270101/de/pdf-a/fedlex-data-admin-ch-eli-cc-2023-682-20270101-de-pdf-a.pdf) ab
WARN: W013 V1.0 (Weisung BK) Art. 2.3.1.1 (w013/w013_2.3.1.1.json): eliId (https://www.bk.admin.ch/dam/de/sd-web/PjFbSaf0bFa5/W013%20V1.0%20Nachhaltige%20digitale%20Transformation%20der%20Bundesverwaltung.pdf) weicht von Register-URL (null) ab

```

---

## AUFTRAG

Prüfe die Änderungen (Diff) gegen den Auftrag und die Prüfkriterien.
Nutze **nur** die obenstehenden Artefakte. Keine externen Annahmen.
Jeder Befund muss enthalten: Datei, Zeile, Beleg (Zitat), Quelle.
Nicht Belegbares als "ungeprüft" markieren.
"Keine Befunde" nur gültig mit Liste der geprüften Punkte.

Gib **nur** das JSON-Objekt für `reports/review.json` aus (stdout).
Keine Erklärungen, kein Markdown, nur das JSON.
