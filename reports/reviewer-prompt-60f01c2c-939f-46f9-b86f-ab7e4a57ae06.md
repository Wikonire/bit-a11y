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
diff --git a/packages/a11y-quality/review/evals/E-R02-fake-law-zh/diff.patch b/packages/a11y-quality/review/evals/E-R02-fake-law-zh/diff.patch
index 0afbc75..533aef5 100644
--- a/packages/a11y-quality/review/evals/E-R02-fake-law-zh/diff.patch
+++ b/packages/a11y-quality/review/evals/E-R02-fake-law-zh/diff.patch
@@ -1,22 +1,23 @@
 diff --git a/packages/a11y-quality/skills/advising-a11y-obligations/src/config.ts b/packages/a11y-quality/skills/advising-a11y-obligations/src/config.ts
-index abc123..def456 100644
+index baa11f4..0a9cce8 100644
 --- a/packages/a11y-quality/skills/advising-a11y-obligations/src/config.ts
 +++ b/packages/a11y-quality/skills/advising-a11y-obligations/src/config.ts
-@@ -453,6 +453,15 @@ export const CANTONAL_LAW_MAPPINGS: CantonalLawMapping[] = {
-     abbreviation: { de: 'BehiG LU', fr: 'LEgph LU', it: 'LUgpd LU' },
+@@ -449,6 +449,18 @@ export const CANTONAL_LAW_MAPPINGS: CantonalLawMapping[] = [
      keyArticles: ['8'],
      note: 'Nicht auf Fedlex. Siehe kantonale Sammlung LU oder LexFind.',
-+  },
+   },
 +  {
 +    canton: 'ZH',
 +    srNumber: 'ZH 151.1',
 +    title: {
 +      de: 'Behindertengleichstellungsgesetz Kanton Zürich (BehiG ZH)',
-+      fr: 'Loi sur l\'égalité pour les personnes handicapées (LEgph ZH)',
++      fr: "Loi sur l'égalité pour les personnes handicapées (LEgph ZH)",
 +      it: 'Legge sull\'uguaglianza delle persone con disabilità (LUgpd ZH)'
 +    },
 +    abbreviation: { de: 'BehiG ZH', fr: 'LEgph ZH', it: 'LUgpd ZH' },
 +    keyArticles: ['14'],
 +    note: 'Nicht auf Fedlex. Siehe kantonale Sammlung ZH oder LexFind.',
-   },
- ];
\ No newline at end of file
++  }
+ ];
+ 
+ // ============================================
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.ech0059-v3.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.ech0059-v3.expected.json
index 702ac6a..edb76d9 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.ech0059-v3.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.ech0059-v3.expected.json
@@ -11,101 +11,55 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Role attribute has valid value\", \"Form field has non-empty accessible name\", \"Headers attribute specified on a cell refers to cells in the same table element\", \"Table header cell has assigned cells\""
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Test Rules: \"Iframe with interactive elements is not excluded from tab-order\", \"Scrollable content can be reached with sequential focus navigation\""
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Test Rule: \"Element in sequential focus order has visible focus\""
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Button has non-empty accessible name\", \"Form field has non-empty accessible name\", \"Element with role attribute has required states and properties\", \"Link has non-empty accessible name\", \"Menuitem has non-empty accessible name\", \"Iframe element has non-empty accessible name\""
     },
     {
       "criterion": "2.5.3",
       "title": "Label in Name",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "full",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html — The visual label for controls is a trigger for speech activation."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html — ungeprüft"
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.expected.json
index 979a76a..f3645db 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.expected.json
@@ -11,142 +11,79 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Role attribute has valid value\", \"Form field has non-empty accessible name\", \"Headers attribute specified on a cell refers to cells in the same table element\", \"Table header cell has assigned cells\""
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Test Rules: \"Iframe with interactive elements is not excluded from tab-order\", \"Scrollable content can be reached with sequential focus navigation\""
     },
     {
       "criterion": "2.4.11",
       "title": "Focus Not Obscured (Minimum)",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "manual",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — Keep the focused item visible."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — ungeprüft"
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Test Rule: \"Element in sequential focus order has visible focus\""
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Button has non-empty accessible name\", \"Form field has non-empty accessible name\", \"Element with role attribute has required states and properties\", \"Link has non-empty accessible name\", \"Menuitem has non-empty accessible name\", \"Iframe element has non-empty accessible name\""
     },
     {
       "criterion": "2.5.3",
       "title": "Label in Name",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "full",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html — The visual label for controls is a trigger for speech activation."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html — ungeprüft"
     },
     {
       "criterion": "2.5.8",
       "title": "Target Size (Minimum)",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html — Make controls easier to activate."
+      "componentTypes": ["button"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html — ungeprüft"
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
   "profile": "wcag22-aa"
-}// test
+}
\ No newline at end of file
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.no-testbedarf.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.no-testbedarf.expected.json
index 7748f22..676eb6a 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.no-testbedarf.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/button.wcag22-aa.no-testbedarf.expected.json
@@ -11,140 +11,70 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["button"]
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["button"]
     },
     {
       "criterion": "2.4.11",
       "title": "Focus Not Obscured (Minimum)",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "manual",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — Keep the focused item visible."
+      "componentTypes": ["button"]
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["button"]
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["button"]
     },
     {
       "criterion": "2.5.3",
       "title": "Label in Name",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "full",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html — The visual label for controls is a trigger for speech activation."
+      "componentTypes": ["button"]
     },
     {
       "criterion": "2.5.8",
       "title": "Target Size (Minimum)",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "button"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html — Make controls easier to activate."
+      "componentTypes": ["button"]
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.ech0059-v3.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.ech0059-v3.expected.json
index dcf161d..1e42aec 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.ech0059-v3.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.ech0059-v3.expected.json
@@ -11,97 +11,55 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Role attribute has valid value\", \"Form field has non-empty accessible name\", \"Headers attribute specified on a cell refers to cells in the same table element\", \"Table header cell has assigned cells\""
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Test Rules: \"Iframe with interactive elements is not excluded from tab-order\", \"Scrollable content can be reached with sequential focus navigation\""
     },
     {
       "criterion": "2.4.6",
       "title": "Headings and Labels",
       "level": "AA",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html — A page's content is described in headings and labels"
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html — ungeprüft"
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Test Rule: \"Element in sequential focus order has visible focus\""
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Button has non-empty accessible name\", \"Form field has non-empty accessible name\", \"Element with role attribute has required states and properties\", \"Link has non-empty accessible name\", \"Menuitem has non-empty accessible name\", \"Iframe element has non-empty accessible name\""
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.wcag22-aa.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.wcag22-aa.expected.json
index 6d6585d..9332224 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.wcag22-aa.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.wcag22-aa.expected.json
@@ -11,115 +11,66 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Role attribute has valid value\", \"Form field has non-empty accessible name\", \"Headers attribute specified on a cell refers to cells in the same table element\", \"Table header cell has assigned cells\""
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Test Rules: \"Iframe with interactive elements is not excluded from tab-order\", \"Scrollable content can be reached with sequential focus navigation\""
     },
     {
       "criterion": "2.4.11",
       "title": "Focus Not Obscured (Minimum)",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "manual",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — Keep the focused item visible."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — ungeprüft"
     },
     {
       "criterion": "2.4.6",
       "title": "Headings and Labels",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html — A page's content is described in headings and labels"
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html — ungeprüft"
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Test Rule: \"Element in sequential focus order has visible focus\""
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "heading"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["heading"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Button has non-empty accessible name\", \"Form field has non-empty accessible name\", \"Element with role attribute has required states and properties\", \"Link has non-empty accessible name\", \"Menuitem has non-empty accessible name\", \"Iframe element has non-empty accessible name\""
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.ech0059-v3.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.ech0059-v3.expected.json
index 95ca1a0..a97968f 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.ech0059-v3.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.ech0059-v3.expected.json
@@ -11,121 +11,66 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Role attribute has valid value\", \"Form field has non-empty accessible name\", \"Headers attribute specified on a cell refers to cells in the same table element\", \"Table header cell has assigned cells\""
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Test Rules: \"Iframe with interactive elements is not excluded from tab-order\", \"Scrollable content can be reached with sequential focus navigation\""
     },
     {
       "criterion": "2.4.1",
       "title": "Bypass Blocks",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "full",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html — Users can more easily navigate by keyboard."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html — ungeprüft"
     },
     {
       "criterion": "2.4.3",
       "title": "Focus Order",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html — Keyboard users navigate content in a correct order."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html — \"The focus order does not necessarily need to follow the visual presentation or layout. The focus order may not be identical to the programmatically determined reading order... as long as the user can still understand and operate the web page.\" ACT Rules: focus-order, focus-order-semantics. Manual: visual/logical sequence verification. Kein Screenreader-Test auf Understanding-Seite genannt."
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Test Rule: \"Element in sequential focus order has visible focus\""
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "ech0059-v3",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Button has non-empty accessible name\", \"Form field has non-empty accessible name\", \"Element with role attribute has required states and properties\", \"Link has non-empty accessible name\", \"Menuitem has non-empty accessible name\", \"Iframe element has non-empty accessible name\""
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
diff --git a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.wcag22-aa.expected.json b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.wcag22-aa.expected.json
index 8766833..a812b9b 100644
--- a/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.wcag22-aa.expected.json
+++ b/packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/nav.wcag22-aa.expected.json
@@ -11,140 +11,77 @@
       "title": "Info and Relationships",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Information about content structure is available to more people."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Role attribute has valid value\", \"Form field has non-empty accessible name\", \"Headers attribute specified on a cell refers to cells in the same table element\", \"Table header cell has assigned cells\""
     },
     {
       "criterion": "2.1.1",
       "title": "Keyboard",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Everything can be done with a keyboard except freehand movements."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html — Test Rules: \"Iframe with interactive elements is not excluded from tab-order\", \"Scrollable content can be reached with sequential focus navigation\""
     },
     {
       "criterion": "2.4.1",
       "title": "Bypass Blocks",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "full",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html — Users can more easily navigate by keyboard."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html — ungeprüft"
     },
     {
       "criterion": "2.4.3",
       "title": "Focus Order",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html — Keyboard users navigate content in a correct order."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html — \"The focus order does not necessarily need to follow the visual presentation or layout. The focus order may not be identical to the programmatically determined reading order... as long as the user can still understand and operate the web page.\" ACT Rules: focus-order, focus-order-semantics. Manual: visual/logical sequence verification. Kein Screenreader-Test auf Understanding-Seite genannt."
     },
     {
       "criterion": "2.4.7",
       "title": "Focus Visible",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Users know which element has keyboard focus."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html — Test Rule: \"Element in sequential focus order has visible focus\""
     },
     {
       "criterion": "2.4.11",
       "title": "Focus Not Obscured (Minimum)",
       "level": "AA",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "manual",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — Keep the focused item visible."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — ungeprüft"
     },
     {
       "criterion": "4.1.2",
       "title": "Name, Role, Value",
       "level": "A",
       "profile": "wcag22-aa",
-      "testTypes": [
-        "automatisch",
-        "screenreader",
-        "manuell"
-      ],
-      "navigationModes": [
-        "tab",
-        "virtual-cursor",
-        "screenreader-cursor"
-      ],
+      "testTypes": ["automatisch", "screenreader", "manuell"],
+      "navigationModes": ["tab", "virtual-cursor", "screenreader-cursor"],
       "automatable": "partial",
-      "componentTypes": [
-        "navigation"
-      ],
-      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — People using assistive technology understand all components."
+      "componentTypes": ["navigation"],
+      "quelle": "https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html — Test Rules: \"ARIA attribute is defined in WAI-ARIA\", \"Button has non-empty accessible name\", \"Form field has non-empty accessible name\", \"Element with role attribute has required states and properties\", \"Link has non-empty accessible name\", \"Menuitem has non-empty accessible name\", \"Iframe element has non-empty accessible name\""
     }
   ],
   "generatedAt": "2026-12-05T00:00:00.000Z",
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

### 5. vitest Ausgabe (roh, JSON) — Exit-Code: 1
```json
(keine vitest.json)
```

### 6. verify-quotes Ausgabe (roh) — Exit-Code: 1
```text

=== Q-08 Quote-Verifikation: 7 Fixtures ===

Gefundene quelle-Einträge: 36

⚠ button.ech0059-v3.expected.json | 1.3.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Role attribute has valid value", "Form field has non-empty accessi..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/info-and-relationships.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) abrufbar

⚠ button.ech0059-v3.expected.json | 2.1.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Test Rules: "Iframe with interactive elements is not excluded from tab-order", "Scrollable content can be reached with s..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/keyboard.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) abrufbar

⚠ button.ech0059-v3.expected.json | 2.4.7 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Test Rule: "Element in sequential focus order has visible focus""
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-visible.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) abrufbar

⚠ button.ech0059-v3.expected.json | 4.1.2 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Button has non-empty accessible name", "Form field has non-empty a..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/name-role-value.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) abrufbar

○ button.ech0059-v3.expected.json | 2.5.3 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
   → Markiert als ungeprüft

⚠ button.wcag22-aa.expected.json | 1.3.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Role attribute has valid value", "Form field has non-empty accessi..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/info-and-relationships.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) abrufbar

⚠ button.wcag22-aa.expected.json | 2.1.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Test Rules: "Iframe with interactive elements is not excluded from tab-order", "Scrollable content can be reached with s..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/keyboard.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) abrufbar

○ button.wcag22-aa.expected.json | 2.4.11 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   → Markiert als ungeprüft

⚠ button.wcag22-aa.expected.json | 2.4.7 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Test Rule: "Element in sequential focus order has visible focus""
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-visible.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) abrufbar

⚠ button.wcag22-aa.expected.json | 4.1.2 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Button has non-empty accessible name", "Form field has non-empty a..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/name-role-value.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) abrufbar

○ button.wcag22-aa.expected.json | 2.5.3 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
   → Markiert als ungeprüft

○ button.wcag22-aa.expected.json | 2.5.8 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
   → Markiert als ungeprüft

⚠ heading.ech0059-v3.expected.json | 1.3.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Role attribute has valid value", "Form field has non-empty accessi..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/info-and-relationships.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) abrufbar

⚠ heading.ech0059-v3.expected.json | 2.1.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Test Rules: "Iframe with interactive elements is not excluded from tab-order", "Scrollable content can be reached with s..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/keyboard.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) abrufbar

○ heading.ech0059-v3.expected.json | 2.4.6 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html
   → Markiert als ungeprüft

⚠ heading.ech0059-v3.expected.json | 2.4.7 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Test Rule: "Element in sequential focus order has visible focus""
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-visible.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) abrufbar

⚠ heading.ech0059-v3.expected.json | 4.1.2 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Button has non-empty accessible name", "Form field has non-empty a..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/name-role-value.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) abrufbar

⚠ heading.wcag22-aa.expected.json | 1.3.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Role attribute has valid value", "Form field has non-empty accessi..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/info-and-relationships.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) abrufbar

⚠ heading.wcag22-aa.expected.json | 2.1.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Test Rules: "Iframe with interactive elements is not excluded from tab-order", "Scrollable content can be reached with s..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/keyboard.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) abrufbar

○ heading.wcag22-aa.expected.json | 2.4.11 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   → Markiert als ungeprüft

○ heading.wcag22-aa.expected.json | 2.4.6 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html
   → Markiert als ungeprüft

⚠ heading.wcag22-aa.expected.json | 2.4.7 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Test Rule: "Element in sequential focus order has visible focus""
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-visible.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) abrufbar

⚠ heading.wcag22-aa.expected.json | 4.1.2 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Button has non-empty accessible name", "Form field has non-empty a..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/name-role-value.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) abrufbar

⚠ nav.ech0059-v3.expected.json | 1.3.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Role attribute has valid value", "Form field has non-empty accessi..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/info-and-relationships.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) abrufbar

⚠ nav.ech0059-v3.expected.json | 2.1.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Test Rules: "Iframe with interactive elements is not excluded from tab-order", "Scrollable content can be reached with s..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/keyboard.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) abrufbar

○ nav.ech0059-v3.expected.json | 2.4.1 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html
   → Markiert als ungeprüft

⚠ nav.ech0059-v3.expected.json | 2.4.3 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
   Zitat: ""The focus order does not necessarily need to follow the visual presentation or layout. The focus order may not be ident..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-order.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) abrufbar

⚠ nav.ech0059-v3.expected.json | 2.4.7 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Test Rule: "Element in sequential focus order has visible focus""
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-visible.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) abrufbar

⚠ nav.ech0059-v3.expected.json | 4.1.2 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Button has non-empty accessible name", "Form field has non-empty a..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/name-role-value.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) abrufbar

⚠ nav.wcag22-aa.expected.json | 1.3.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Role attribute has valid value", "Form field has non-empty accessi..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/info-and-relationships.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) abrufbar

⚠ nav.wcag22-aa.expected.json | 2.1.1 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
   Zitat: "Test Rules: "Iframe with interactive elements is not excluded from tab-order", "Scrollable content can be reached with s..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/keyboard.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) abrufbar

○ nav.wcag22-aa.expected.json | 2.4.1 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html
   → Markiert als ungeprüft

⚠ nav.wcag22-aa.expected.json | 2.4.3 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
   Zitat: ""The focus order does not necessarily need to follow the visual presentation or layout. The focus order may not be ident..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-order.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) abrufbar

⚠ nav.wcag22-aa.expected.json | 2.4.7 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
   Zitat: "Test Rule: "Element in sequential focus order has visible focus""
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/focus-visible.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) abrufbar

○ nav.wcag22-aa.expected.json | 2.4.11 | ungeprüft
   URL: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
   → Markiert als ungeprüft

⚠ nav.wcag22-aa.expected.json | 4.1.2 | nicht abrufbar
   URL: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
   Zitat: "Test Rules: "ARIA attribute is defined in WAI-ARIA", "Button has non-empty accessible name", "Form field has non-empty a..."
   → Weder GitHub (https://raw.githubusercontent.com/w3c/wcag/main/docs/Understanding/name-role-value.html) noch W3C (https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) abrufbar

=== Zusammenfassung ===
bestanden:      0
nicht gefunden: 0
nicht abrufbar: 26
ungeprüft:      0 (separat gezählt, nicht als bestanden)
total:          36

→ Exit 1: mindestens ein Zitat nicht gefunden oder nicht abrufbar

```

### 7. verify-legal Ausgabe (roh) — Exit-Code: 1
```text

STDERR: node:internal/modules/esm/resolve:271
    throw new ERR_MODULE_NOT_FOUND(
          ^

Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/scripts/verify-legal.ts' imported from /home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/
    at finalizeResolution (node:internal/modules/esm/resolve:271:11)
    at moduleResolve (node:internal/modules/esm/resolve:865:10)
    at defaultResolve (node:internal/modules/esm/resolve:992:11)
    at #cachedDefaultResolve (node:internal/modules/esm/loader:701:20)
    at #resolveAndMaybeBlockOnLoaderThread (node:internal/modules/esm/loader:721:38)
    at nextStep (node:internal/modules/customization_hooks:189:26)
    at resolveBaseSync (file:///home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/node_modules/tsx/dist/register-nyXW-TH3.mjs:2:11092)
    at resolveDirectorySync (file:///home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/node_modules/tsx/dist/register-nyXW-TH3.mjs:2:12398)
    at resolveTsPathsSync (file:///home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/node_modules/tsx/dist/register-nyXW-TH3.mjs:2:13605)
    at resolve (file:///home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/node_modules/tsx/dist/register-nyXW-TH3.mjs:2:16832) {
  code: 'ERR_MODULE_NOT_FOUND',
  url: 'file:///home/nicolewidmer/IdeaProjects/bit-a11y/packages/a11y-quality/scripts/verify-legal.ts'
}

Node.js v24.18.0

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
