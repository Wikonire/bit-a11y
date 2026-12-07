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
index 8c59740..f5252b0 100644
--- a/AGENT_STATE.md
+++ b/AGENT_STATE.md
@@ -276,6 +276,62 @@ Tests 9 passed (9)
 **Geänderte Dateien:**
 - `scripts/run-checks.ts` (nutzt jetzt automated-checks.ts Library)
 
+### B10 Eval (Skill 5: explaining-a11y-results) — **FERTIG** (2026-12-06)
+
+| Anforderung | Testname | Fixture | Quelle | Negativ-Fixture | Mutationsnachweis |
+|-------------|----------|---------|--------|-----------------|-------------------|
+| B10-AK1 | `developer: generiert technische Erklärung` | sample-report.json (5 failed) | EARL Assertions + CRITERION_DESCRIPTIONS + FIX_HINTS | empty-report.json | CRITERION_DESCRIPTIONS['1.1.1'] auskommentiert → Test rot → zurückgesetzt |
+| B10-AK1 | `product-owner: generiert Business-Erklärung` | sample-report.json | EARL + CRITERION_SEVERITY + userImpact | — | — |
+| B10-AK1 | `screenreader-user: screenreader-freundlich` | sample-report.json | EARL (keine Emoji, explizite Labels) | — | — |
+| B10-AK2 | `DE/FR/IT/EN: generiert in korrekter Sprache` | sample-report.json | 4 Sprachen in CRITERION_DESCRIPTIONS/FIX_HINTS | — | — |
+| B10-AK3 | `includePasses=true: fügt Passed-Erklärungen hinzu` | sample-report.json (2 passed) | EARL passed assertions | — | — |
+| B10-AK4 | `includeSuppressed=true: fügt Suppression-Erklärung hinzu` | sample-report.json (1 suppressed) | EARL [SUPPRESSED] assertions | — | — |
+| B10-AK5 | `factCheck: alle Erklärungen verifiziert` | sample-report.json (9 assertions) | factCheckExplanations() vs. EARL | fake assertions | — |
+| B10-AK6 | `DEFAULT_TEMPLATES: 4 Typen für DE/EN` | DEFAULT_TEMPLATES in types.ts | violation, regression, suppression, coverage-gap | — | — |
+| B10-AK7 | `explainAssertion: einzelne Assertion erklären` | sample-report.json (9 IDs) | EARL load + type-spezifisch | nicht existierende ID → null | — |
+| B10-AK8 | `scope: filtert criteria/modes/outcomes` | sample-report.json | EARL filterAssertions() | — | — |
+| B10-AK9 | `Summary: zählt Assertions korrekt` | sample-report.json | 9 total, 5 failed, 2 passed, 1 cantTell, 1 inapplicable, 1 suppressed | — | — |
+| B10-AK10 | `Hilfsdaten: Descriptions/Severity/FixHints` | CRITERION_DESCRIPTIONS, CRITERION_SEVERITY, FIX_HINTS | types.ts Konstanten | — | CRITERION_DESCRIPTIONS['1.1.1'] auskommentiert |
+| B10-NEG | `leere EARL-Report: 0 Erklärungen` | empty-report.json (generiert) | — | Erwartet 0 Erklärungen | — |
+| B10-REGRESSION | `Regression-Template verfügbar` | DEFAULT_TEMPLATES | regression-developer-de/en | — | — |
+| B10-COVERAGE | `Coverage-Gap-Template verfügbar` | DEFAULT_TEMPLATES | coverage-gap-developer-de/en | — | — |
+
+**Testausgabe (Exit 0, 34 Tests):**
+```
+✓ B10-AK1: Violation-Erklärungen für alle Zielgruppen (DE) (4 tests)
+✓ B10-AK2: Violation-Erklärungen in allen Sprachen (DE, FR, IT, EN) (4 tests)
+✓ B10-AK3: Pass-Erklärungen (includePasses) (2 tests)
+✓ B10-AK4: Suppression-Erklärungen (includeSuppressed) (2 tests)
+✓ B10-AK5: Fact-Check validiert gegen EARL-Assertions (4 tests)
+✓ B10-AK6: Template-System (DEFAULT_TEMPLATES) (2 tests)
+✓ B10-AK7: explainAssertion — Einzelne Assertion erklären (5 tests)
+✓ B10-AK8: Scope-Filterung (3 tests)
+✓ B10-AK9: Summary-Zusammenfassung (1 test)
+✓ B10-AK10: Hilfsdaten (Descriptions, Severity, Fix-Hints) (3 tests)
+✓ B10-NEG: Negative Fixtures (1 test)
+✓ B10-REGRESSION: Regression-Template verfügbar (1 test)
+✓ B10-COVERAGE: Coverage-Gap-Template (1 test)
+Test Files 1 passed (1)
+Tests 34 passed (34)
+```
+
+**Mutationsnachweis (Wortlaut):**
+1. In `skills/explaining-a11y-results/src/types.ts` Zeile `'1.1.1': { de: 'Nicht-Text-Inhalte haben Textalternativen', ... },` auskommentiert.
+2. Test `npm run test -- skills/explaining-a11y-results/test/b10-explanation-generation.eval.test.ts` ausgeführt.
+3. Test `B10-AK10: CRITERION_DESCRIPTIONS für alle Fixture-Kriterien vorhanden` schlug FEHL mit: `expected undefined not to be undefined`.
+4. Auskommentierung rückgängig gemacht.
+5. Test erneut ausgeführt → GRÜN (Exit 0, 34 Tests).
+
+**Check-protected Output:** Keine neuen Fehler (nur vorbestehende in scripts/ und .d.ts).
+
+**Neue Dateien:**
+- `skills/explaining-a11y-results/test/b10-explanation-generation.eval.test.ts` (34 Tests)
+- `skills/explaining-a11y-results/test/fixtures/earl-reports/sample-report.json` (9 Assertions)
+- `skills/explaining-a11y-results/test/fixtures/earl-reports/sample-report-previous.json` (4 Assertions)
+
+**Geänderte Dateien:**
+- `skills/explaining-a11y-results/src/types.ts` (CRITERION_DESCRIPTIONS + 1.2.2, CRITERION_SEVERITY + 1.2.2, FIX_HINTS + heading-order, region, video-caption, select-name)
+
 ### B5 Eval
 
 | Aufgabe | Beschreibung | Status |
diff --git a/packages/a11y-quality/earl-0863210e-f805-4e0c-9a9c-d067375e12e6.json b/packages/a11y-quality/earl-0863210e-f805-4e0c-9a9c-d067375e12e6.json
new file mode 100644
index 0000000..3920c30
--- /dev/null
+++ b/packages/a11y-quality/earl-0863210e-f805-4e0c-9a9c-d067375e12e6.json
@@ -0,0 +1,323 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:93d5bfd3-8ab8-4d75-a46b-0fac4cba9407",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "a.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:826cb1cc-7316-4f26-ba41-0bcbbf4250ee",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:baccc6df-993f-4c62-a4ca-4611da3dbca2",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.no-focus[tabindex]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:d6085049-8904-4207-bf81-b9555ec05c8d",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:673c6745-ec42-4f63-9ed0-b69254310c57",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus[type=submit]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:c7e83664-b444-4ca2-9ca2-56c6db056a38",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "a.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:2dbf9416-70bb-4ec2-a0d6-8d17295f4cbe",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:8082c451-ad93-477b-b8f0-63f198a7411f",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.no-focus[tabindex]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:7bb34abf-88d6-4e6d-ae34-6d15fa543c61",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:37fecac7-cf8f-4db3-b90e-54e5ff5d811f",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-3-keyboard-focus.html",
+        "url": "http://localhost:45567/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus[type=submit]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.748Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:22:43.762Z",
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
diff --git a/packages/a11y-quality/earl-09badc98-7aec-4128-b812-ae0d459ddce3.json b/packages/a11y-quality/earl-09badc98-7aec-4128-b812-ae0d459ddce3.json
new file mode 100644
index 0000000..a14e97a
--- /dev/null
+++ b/packages/a11y-quality/earl-09badc98-7aec-4128-b812-ae0d459ddce3.json
@@ -0,0 +1,143 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:90d66c94-9fb3-4b48-bb6c-5f1a5101fef3",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-2-color-contrast.html",
+        "url": "http://localhost:33461/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": ".low-contrast"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:35.825Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:a835f6b5-6b06-4592-9598-5b3075723a47",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-2-color-contrast.html",
+        "url": "http://localhost:33461/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": ".low-contrast-link"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:35.825Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:7dfca70e-b933-4c3e-8c0b-e08a58dfc9b6",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-2-color-contrast.html",
+        "url": "http://localhost:33461/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": ".button-low"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:35.825Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:3f332283-b7a1-4c11-b174-53d559af3617",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-2-color-contrast.html",
+        "url": "http://localhost:33461/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input[placeholder]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:35.825Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:22:35.842Z",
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
diff --git a/packages/a11y-quality/earl-151aea10-1042-4ca6-8d68-882808219d6e.json b/packages/a11y-quality/earl-151aea10-1042-4ca6-8d68-882808219d6e.json
new file mode 100644
index 0000000..8e01985
--- /dev/null
+++ b/packages/a11y-quality/earl-151aea10-1042-4ca6-8d68-882808219d6e.json
@@ -0,0 +1,233 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:21cae475-38bd-4407-a6d7-184273889ae4",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:ace2444b-4835-48b2-b868-f309034c49a0",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:5a637872-ecb3-41f3-bdcb-70b746c6d180",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:0d1a1bc1-751e-47e0-8b04-02d7e4ffed30",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:655f6b31-d542-4c67-a9d5-910aa7c01905",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:d79ae047-dc45-4844-90e7-49808bd4e6c9",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:ec46cca2-6173-4de7-803f-055a63186733",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33461/page-5-forms-landmarks.html",
+        "url": "http://localhost:33461/page-5-forms-landmarks.html",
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
+      "date": "2026-12-06T00:22:35.917Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:22:35.928Z",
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
diff --git a/packages/a11y-quality/earl-158e411d-b12a-497b-a36c-e26468696bf5.json b/packages/a11y-quality/earl-158e411d-b12a-497b-a36c-e26468696bf5.json
new file mode 100644
index 0000000..56d0495
--- /dev/null
+++ b/packages/a11y-quality/earl-158e411d-b12a-497b-a36c-e26468696bf5.json
@@ -0,0 +1,143 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:921ec444-8509-458f-b2d7-65aebf65e304",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33055/page-4-heading-structure.html",
+        "url": "http://localhost:33055/page-4-heading-structure.html",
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
+      "date": "2026-12-06T00:24:57.628Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:ded8aeed-de99-4fa8-aa4a-3c9e6e31cef6",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33055/page-4-heading-structure.html",
+        "url": "http://localhost:33055/page-4-heading-structure.html",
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
+      "date": "2026-12-06T00:24:57.628Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:d0a4c1c6-3809-457f-be10-c437b97e31aa",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33055/page-4-heading-structure.html",
+        "url": "http://localhost:33055/page-4-heading-structure.html",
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
+      "date": "2026-12-06T00:24:57.628Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:2bb0856a-399a-4548-9eee-fdf6e361dd88",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:33055/page-4-heading-structure.html",
+        "url": "http://localhost:33055/page-4-heading-structure.html",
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
+      "date": "2026-12-06T00:24:57.628Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:24:57.643Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "d0915c6a1081d1a569feadfda3fd5353a24bc65d",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "d0915c6a1081d1a569feadfda3fd5353a24bc65d",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/earl-1765415b-3a07-4737-9ca6-2ff133fef52e.json b/packages/a11y-quality/earl-1765415b-3a07-4737-9ca6-2ff133fef52e.json
new file mode 100644
index 0000000..ad880e5
--- /dev/null
+++ b/packages/a11y-quality/earl-1765415b-3a07-4737-9ca6-2ff133fef52e.json
@@ -0,0 +1,323 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:54342424-9b6a-44a6-a5dc-d63c53c2362d",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "a.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:9cb2774c-1fdc-4d0f-94b4-9cc7756e8ff6",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:383836d9-5b7d-404d-8804-fea38f49c7b6",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.no-focus[tabindex]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:a01c524b-9ba9-462a-9372-9c601c5a8fdd",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:42d36c5a-1c0e-4cac-8c74-d02381258d16",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.4.7",
+        "wcagCriterion": "2.4.7",
+        "actRule": "axe-core:focus-visible"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus[type=submit]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:37026372-6ada-4a91-b67f-b323f64a5f33",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "a.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:fa2037ca-504a-460b-b4e3-8ace24ad1cc4",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:b201e647-ff96-402b-9907-e6c081ec7c4a",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "div.no-focus[tabindex]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:d5fe9014-7418-4119-bf8f-91e806aeb1a3",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input.no-focus"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:fab39e4c-8e15-400d-b967-b247753ad0c0",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:37265/page-3-keyboard-focus.html",
+        "url": "http://localhost:37265/page-3-keyboard-focus.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "2.1.1",
+        "wcagCriterion": "2.1.1",
+        "actRule": "axe-core:keyboard"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "button.no-focus[type=submit]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:25:15.343Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:25:15.360Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": "Software",
+    "version": "0.1.0",
+    "homepage": "https://github.com/bit-a11y/a11y-quality"
+  },
+  "toolVersions": {
+    "gitCommit": "d0915c6a1081d1a569feadfda3fd5353a24bc65d",
+    "gitBranch": "k04-derive-test-needs-independence",
+    "browser": "chromium",
+    "os": "linux",
+    "node": "v24.18.0"
+  },
+  "commit": "d0915c6a1081d1a569feadfda3fd5353a24bc65d",
+  "branch": "k04-derive-test-needs-independence"
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/earl-18d8ab68-bd5c-40ca-a104-69aaf2752216.json b/packages/a11y-quality/earl-18d8ab68-bd5c-40ca-a104-69aaf2752216.json
new file mode 100644
index 0000000..ff8c202
--- /dev/null
+++ b/packages/a11y-quality/earl-18d8ab68-bd5c-40ca-a104-69aaf2752216.json
@@ -0,0 +1,143 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:21961ccc-b3c5-4807-81b7-18538b4b3eef",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-2-color-contrast.html",
+        "url": "http://localhost:45567/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": ".low-contrast"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.717Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:1fb513e4-a7f0-4d92-9d4b-07c57260b534",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-2-color-contrast.html",
+        "url": "http://localhost:45567/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": ".low-contrast-link"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.717Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:8e12e15b-e325-4608-b67c-97a5c65036a2",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-2-color-contrast.html",
+        "url": "http://localhost:45567/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": ".button-low"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.717Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:af3d4964-facb-4ece-bb45-e108303abfad",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-2-color-contrast.html",
+        "url": "http://localhost:45567/page-2-color-contrast.html",
+        "snippet": "Viewport: 1280x720"
+      },
+      "test": {
+        "@type": "TestCriterion",
+        "title": "1.4.3",
+        "wcagCriterion": "1.4.3",
+        "actRule": "axe-core:color-contrast"
+      },
+      "result": {
+        "@type": "Result",
+        "outcome": "failed",
+        "pointer": "input[placeholder]"
+      },
+      "mode": "automatic",
+      "testedBy": {
+        "@type": "Agent",
+        "name": "axe-core",
+        "type": "Software",
+        "version": "unknown"
+      },
+      "date": "2026-12-06T00:22:43.717Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:22:43.733Z",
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
diff --git a/packages/a11y-quality/earl-2211f020-e994-4908-959d-7a1b1300e9ee.json b/packages/a11y-quality/earl-2211f020-e994-4908-959d-7a1b1300e9ee.json
new file mode 100644
index 0000000..1ed3abc
--- /dev/null
+++ b/packages/a11y-quality/earl-2211f020-e994-4908-959d-7a1b1300e9ee.json
@@ -0,0 +1,113 @@
+{
+  "@context": "http://www.w3.org/ns/earl#",
+  "@type": "Report",
+  "assertions": [
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:ab12a55c-1f57-4bd4-94bf-2d0f69920397",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-1-missing-alt.html",
+        "url": "http://localhost:45567/page-1-missing-alt.html",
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
+      "date": "2026-12-06T00:22:43.679Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:5eafb06e-c2e7-422f-a621-5a731293aa21",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-1-missing-alt.html",
+        "url": "http://localhost:45567/page-1-missing-alt.html",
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
+      "date": "2026-12-06T00:22:43.679Z"
+    },
+    {
+      "@context": "http://www.w3.org/ns/earl#",
+      "@type": "Assertion",
+      "assertionId": "urn:uuid:174976fd-b70e-4d4a-8615-ae7a835dc2aa",
+      "subject": {
+        "@type": "TestSubject",
+        "title": "Page: http://localhost:45567/page-1-missing-alt.html",
+        "url": "http://localhost:45567/page-1-missing-alt.html",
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
+      "date": "2026-12-06T00:22:43.679Z"
+    }
+  ],
+  "generatedAt": "2026-12-06T00:22:43.693Z",
+  "generatedBy": {
+    "@type": "Agent",
+    "name": "@bit-a11y/a11y-quality",
+    "type": 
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
