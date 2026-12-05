# Fähigkeitskarten — 11 Skills nach Konzept-Doc Abschnitt 2 (KORRIGIERT)

> Jede Karte muss **alle Felder** ausgefüllt haben. Anforderungen folgen EARS: «Wenn <Auslöser>, liefert <Baustein> <Ausgabe>.»
> Keine Wörter wie «möglichst», «geeignet», «usw.».
> **Alle Korrekturen aus Review eingearbeitet** (WCAG 2.2 Liste, Rechtsbezüge, Unabhängigkeit, Logikfehler, Kleinere Punkte).

---

## Skill 1: `writing-a11y-tests` → Bausteine B1 + B5

### B1: Komponentenanalyse

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B1 `analyzing-components` |
| **Zweck** | Ermittelt den Testbedarf einer UI-Komponente aus ihrem Code. |
| **Auslöser** | Eine Person oder die Pipeline übergibt einen Komponentenpfad oder Quellcode. |
| **Pflichteingaben** | `componentPath: string` — Pfad zur Komponentendatei (TypeScript/TSX/Vue/Svelte) oder `sourceCode: string` — Quellcode direkt. |
| **Optionale Eingaben** | `designSystemDoc: string` — Pfad zu Design-System-Dokumentation (JSON/MD) für Rollen-Mapping. |
| **Ausgabe** | `testbedarf.json` (Schema v1, siehe Abschnitt 3). |
| **Regeln** | <ul><li>Jedes Kriterium mit SC-Nummer, Stufe (A/AA/AAA), Profil (`ech0059-v3` \| `wcag22-aa` \| `wcag22-aaa`).</li><li>Navigationsmodi pro Kriterium: `tab`, `virtual-cursor`, `screenreader-cursor`, `touch-swipe`.</li><li>Prüfart: `automatisch` \| `screenreader` \| `manuell` \| `nicht-pruefbar`.</li><li>Keine Konformitätsaussage — nur Testbedarf.</li><li>WCAG 2.2 neue A/AA-Kriterien korrekt: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8. 2.4.12 und 2.4.13 sind AAA.</li></ul> |
| **Nicht-Ziele** | Prüft nicht, ob die Komponente konform ist. Führt keine Tests aus. Liest keine Stories. |
| **Rechtsbezug** | eCH-0059 V3 (WCAG 2.1 AA, Profil `ech0059-v3`), WCAG 2.2 (Profile `wcag22-aa`, `wcag22-aaa`). Für Bund: BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019). |
| **Fehlerverhalten** | <ul><li>Wenn `componentPath` nicht existiert: Abbruch «Komponente nicht gefunden: <Pfad>».</li><li>Wenn Quellcode nicht parsbar: Abbruch «Ungültiger Komponentencode: <Fehler>».</li><li>Wenn Schema-Validierung der Ausgabe fehlschlägt: Abbruch «testbedarf.json ungültig: <Feld>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: `Button.tsx` → testbedarf enthält 2.1.1 (tab), 2.4.7 (tab), 4.1.2 (tab+virtual), 1.3.1 (virtual), 3.2.2 (tab).</li><li>Fixture: `Heading.tsx` → testbedarf enthält 1.3.1 (virtual), 2.4.6 (virtual), **kein** 2.4.10 (AAA, eigenes Profil).</li><li>Fixture: `Nav.tsx` → testbedarf enthält 1.3.1 (virtual), 2.4.1 (virtual), 2.1.1 (tab für Links), 2.4.3 (tab).</li><li>Fixture: WCAG 2.2 Mapping → 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8 als A/AA, 2.4.12/2.4.13 als AAA.</li></ul> |
| **Priorität** | Muss |

---

### B5: Tests aus Code erzeugen

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B5 `generating-tests-from-code` |
| **Zweck** | Erzeugt ausführbare Playwright-Tests für eine Komponente basierend auf ihrem Testbedarf. |
| **Auslöser** | Eine Person oder die Pipeline übergibt Komponentencode und optional `testbedarf.json`. |
| **Pflichteingaben** | `componentPath: string` oder `sourceCode: string`. |
| **Optionale Eingaben** | `testbedarf: testbedarf.json` — falls vorhanden, werden nur Tests für gelistete Kriterien erzeugt. |
| **Ausgabe** | Playwright-Testdatei (`*.spec.ts`) mit:<ul><li>Ein Test pro Kriterium (Name: SC-Nummer).</li><li>Selektor-Heuristik + Runtime-Validierung.</li><li>Tags: `wcag:<SC>`, `profile:<profil>`, `mode:<navigation>`.</li></ul> |
| **Regeln** | <ul><li>Tests sind deterministisch — keine LLM-Logik zur Laufzeit.</li><li>**Kein Aufruf von B1**. Gemeinsame Bibliotheksfunktion `deriveTestNeeds(componentCode)` wird von B1 und B5 importiert (aus `@bit-a11y/a11y-quality-shared`). B5 bleibt eigenständig aufrufbar.</li><li>Generierte Tests prüfen **nur** das Kriterium, keine Konformität.</li></ul> |
| **Nicht-Ziele** | Führt Tests nicht aus. Keine Story-Analyse. Keine SR-Tests (Guidepup). Ruft keinen anderen Baustein auf. |
| **Rechtsbezug** | eCH-0059 V3, WCAG 2.2 — via `testbedarf.json` Profilangaben. |
| **Fehlerverhalten** | <ul><li>Wenn Komponente nicht gefunden: Abbruch «Komponente nicht gefunden: <Pfad>».</li><li>Wenn `testbedarf.json` Schema-Fehler: Abbruch «testbedarf.json ungültig: <Feld>».</li><li>Wenn Selektor-Heuristik nichts findet: Test mit `test.skip` und Warnung «Selektor nicht ermittelbar: <Komponente>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li><strong>B5-01</strong>: Fixture `Button.tsx` → generiert 5 Tests (2.1.1, 2.4.7, 4.1.2, 1.3.1, 3.2.2), alle mit korrekten Tags (`wcag:<SC>`, `profile:<profil>`, `mode:<navigation>`).</li><li><strong>B5-02</strong>: Fixture ohne `testbedarf.json` → identisches Ergebnis wie `deriveTestNeeds()`-Ergebnis (eigene Fixture).</li><li><strong>B5-03</strong>: Generierte Tests laufen in Playwright ohne Fehler (Syntax, Imports).</li><li><strong>B5-04</strong>: Ungültige Eingabe (fehlende Pflichtfelder) → Abbruch mit Meldung «CodeToTestsGenerator expects CodeInput».</li></ul> |
| **Priorität** | Muss |

---

## Skill 2: `checking-screen-reader-support` → Baustein B4

### B4: Screenreader-Regression

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B4 `screenreader-regression` |
| **Zweck** | Führt echte Screenreader-Tests via Guidepup aus und vergleicht gesprochene Ausgabe mit Baseline. |
| **Auslöser** | Eine Person oder die Pipeline übergibt Testdatei (Playwright + Guidepup) und Baseline-Protokoll. |
| **Pflichteingaben** | <ul><li>`testFile: string` — Pfad zur Testdatei (nutzt `voiceOverTest`, `nvdaTest`, `orcaTest`).</li><li>`baselineDir: string` — Verzeichnis mit `sr-protokoll.json` Baselines (Vertragsformat, **nicht** `.yaml`).</li></ul> |
| **Optionale Eingaben** | `matrix: SRMatrixConfig` — Screenreader/OS/Browser-Kombinationen (Default: NVDA/Win/Chrome, VoiceOver/macOS/Safari). Orca: experimentell, opt-in, **eigene Fixture `orcaTest` muss selbst gebaut werden** (nicht in `@guidepup/playwright`). |
| **Ausgabe** | <ul><li>`befunde.earl.json` — EARL 1.0 mit SC, Stufe, Profil, Prüfart `screenreader`, SR/Browser/OS/Version.</li><li>`sr-protokoll.json` — neues `spokenPhraseLog` pro Element für nächste Baseline (Vertragsformat).</li></ul> |
| **Regeln** | <ul><li>Vergleich: Rolle, Name, State — **nicht** exakte Formulierung.</li><li>Änderungsklassifikation: `semantic` (Rolle/Name/State geändert) \| `formulation` (nur Wording).</li><li>Orca-Ergebnisse immer als `experimental: true` kennzeichnen.</li><li>Keine Baseline → Abbruch mit Befehl zum Baseline-Erstellen.</li></ul> |
| **Nicht-Ziele** | Erzeugt keine Baselines (separater Befehl). Keine automatischen Tests (axe/Playwright). Keine Story-Analyse. |
| **Rechtsbezug** | eCH-0059 V3 (WCAG 2.1 AA), WCAG 2.2 AA — via `befunde.earl.json` Profile. Für Bund: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4. |
| **Fehlerverhalten** | <ul><li>Wenn `baselineDir` leer/fehlt: Abbruch «Keine Baseline gefunden. Erstellen mit: <Befehl>».</li><li>Wenn Guidepup-Fixture nicht verfügbar: Abbruch «Fixture <name> nicht verfügbar: <OS/SR>».</li><li>Wenn Testdatei Schema-Fehler: Abbruch «Testdatei ungültig: <Feld>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: Baseline `button.sr-protokoll.json` + Test → `befunde.earl.json` mit 0 Abweichungen.</li><li>Fixture: Geänderte Rolle → `semantic` Abweichung in EARL, `experimental: false` für VoiceOver/NVDA.</li><li>Fixture: Orca gewählt → Ergebnisse enthalten `experimental: true`, Fixture selbst gebaut.</li><li>Matrix: 4 gültige Kombinationen (NVDA/Win/Chrome, NVDA/Win/Edge, VO/macOS/Safari, VO/macOS/Chrome).</li></ul> |
| **Priorität** | Muss |

---

## Skill 3: `writing-manual-sr-scripts` → Baustein B7

### B7: Manuelle Screenreader-Testskripts

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B7 `generating-manual-sr-scripts` |
| **Zweck** | Erzeugt menschenausführbare Screenreader-Testskripts (Markdown) für Tier 3a/3b. |
| **Auslöser** | Eine Person übergibt `journey.json` (aus Story) oder `testbedarf.json` (aus Komponente) + Screenreader-Kombination. |
| **Pflichteingaben** | <ul><li>`input: journey.json \| testbedarf.json` — mindestens eines.</li><li>`screenreader: 'nvda' \| 'voiceover' \| 'jaws' \| 'talkback' \| 'orca'` — Ziel-Screenreader. **JAWS hinzugefügt** (WebAIM: meistgenutzte Desktop-Kombination).</li></ul> |
| **Optionale Eingaben** | `outputFormat: 'markdown' \| 'json' \| 'yaml'` (Default: markdown). |
| **Ausgabe** | Testskript (Markdown) mit:<ul><li>Schritte nach Navigationsmodus gruppiert: Tab, Virtueller Cursor, Lesecursor, Touch-Swipe.</li><li>Pro Schritt: Tasten, erwartete Ansage, WCAG-Kriterium, Profil.</li><li>Screenreader-spezifische Ansage-Profile (NVDA, VO, **JAWS**, TalkBack, Orca).</li><li>Default: **screenreader-freundlich** (keine Icons, Timestamps, explizite Labels, 80 Spalten).</li><li>Opt-in: `--icon-friendly` für Symbol-Ausgabe.</li></ul> |
| **Regeln** | <ul><li>Keine automatische Ausführung — nur Dokumentation für Menschen.</li><li>Ethischer Hinweis: Bezahlte Expert*innen, eigene Geräte, flexible Termine.</li><li>Wenn `journey.json` + `testbedarf.json` beide da: Union der Schritte, Duplikate entfernt.</li></ul> |
| **Nicht-Ziele** | Führt Tests nicht aus. Keine automatische Prüfung. Keine Story-Analyse. |
| **Rechtsbezug** | eCH-0059 V3, WCAG 2.2 — Kriterien aus Eingabe-Dateien. |
| **Fehlerverhalten** | <ul><li>Wenn weder `journey.json` noch `testbedarf.json` lesbar: Abbruch «Eingabedatei fehlt oder ungültig: <Pfad>».</li><li>Wenn Screenreader unbekannt: Abbruch «Unbekannter Screenreader: <Wert>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: `journey.json` (Checkout-Flow) + `voiceover` → Skript mit 4 Modus-Abschnitten, 12 Schritten, alle mit SC/Profil.</li><li>Fixture: `testbedarf.json` (Button) + `jaws` → Skript mit Tab- und Virtual-Cursor-Schritten, JAWS-Profil.</li><li>Output-Validierung: `accessible-cli-output validate` → 0 Verstösse.</li></ul> |
| **Priorität** | Muss |

---

## Skill 4: `recording-a11y-results` → Bausteine B8 + B9

### B8: Läufe vergleichen

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B8 `comparing-runs` |
| **Zweck** | Vergleicht zwei EARL-Berichte und listet neue, behobene, unveränderte, geänderte Befunde. |
| **Auslöser** | Eine Person oder die Pipeline übergibt zwei `befunde.earl.json` Dateien. |
| **Pflichteingaben** | <ul><li>`current: befunde.earl.json` — aktueller Lauf.</li><li>`baseline: befunde.earl.json` — Vergleichsbasis (z. B. main-Branch).</li></ul> |
| **Optionale Eingaben** | Keine. |
| **Ausgabe** | JSON-Liste:<ul><li>`new: Befund[]` — im current, nicht in baseline.</li><li>`fixed: Befund[]` — in baseline, nicht im current.</li><li>`unchanged: Befund[]` — in beiden identisch (Regel, SC, normalisierter Fundort, Profil).</li><li>`changed: Befund[]` — gleicher Fundort, aber andere Severity oder andere Eigenschaft (mit `before`/`after`).</li></ul> |
| **Regeln** | <ul><li>**Vergleichsschlüssel**: `ruleId` + `wcagCriterion` + `normalizedLocation` + `profile` — **Severity NICHT im Schlüssel** (sonst erscheint derselbe Befund als neu + behoben).</li><li>Profil (`ech0059-v3` / `wcag22-aa`) wird mitverglichen — anderer Profil = neuer Befund.</li><li>Kategorie `changed` für Severity-Wechsel oder andere Attribut-Änderungen.</li><li>Keine Bewertung — nur Differenzliste.</li></ul> |
| **Nicht-Ziele** | Keine Konformitätsaussage. Keine Remediation. |
| **Rechtsbezug** | eCH-0059 V3, WCAG 2.2 — via Profile in EARL. |
| **Fehlerverhalten** | <ul><li>Wenn eine Datei fehlt/Schema-Fehler: Abbruch «EARL-Datei ungültig: <Pfad> <Feld>».</li><li>Wenn Profile inkompatibel: Warnung «Profile unterscheiden sich: baseline=<X>, current=<Y>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: baseline 5 Befunde, current 7 (2 neu, 1 behoben, 1 Severity geändert) → Output: new=2, fixed=1, unchanged=3, changed=1.</li><li>Fixture: identische Dateien → new=0, fixed=0, changed=0, unchanged=alle.</li><li>Fixture: Severity High → Medium bei gleichem Fundort → `changed` mit `before: High, after: Medium`, NICHT new+fixed.</li></ul> |
| **Priorität** | Muss |

---

### B9: Abdeckung zeigen

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B9 `showing-coverage` |
| **Zweck** | Erzeugt Abdeckungsmatrix je WCAG-Kriterium: welche Prüfarten durchgeführt wurden. |
| **Auslöser** | Eine Person oder die Pipeline übergibt eine oder mehrere `befunde.earl.json` + Profil. |
| **Pflichteingaben** | <ul><li>`earlFiles: string[]` — eine oder mehrere EARL-Dateien.</li><li>`profile: 'ech0059-v3' \| 'wcag22-aa' \| 'wcag22-aaa'` — Zielprofil.</li></ul> |
| **Optionale Eingaben** | Keine. |
| **Ausgabe** | Matrix (JSON + Markdown) mit Zeilen pro SC des Profils:<ul><li>`criterion: "1.4.3"`</li><li>`level: "AA"`</li><li>`testTypes: string[]` — **alle** Prüfarten pro Kriterium: `automatisch`, `screenreader`, `manuell`, `nicht-pruefbar` (keine Rangfolge, keine Verdichtung zu `gemischt`).</li><li>`tools: string[]` — welche Werkzeuge (axe, playwright, guidepup, manual).</li><li>`evidence: string[]` — EARL assertion IDs.</li></ul> |
| **Regeln** | <ul><li>Nur Kriterien **des gewählten Profils** werden gelistet.</li><li>**Keine Rangfolge** der Prüfarten — alle gefundenen `testTypes` werden gelistet.</li><li>Keine Konformitätsaussage — nur Abdeckungsart.</li></ul> |
| **Nicht-Ziele** | Führt keine Prüfungen durch. Bewertet nicht. |
| **Rechtsbezug** | eCH-0059 V3 (Profil `ech0059-v3`), WCAG 2.2 (Profile `wcag22-aa`, `wcag22-aaa`). |
| **Fehlerverhalten** | <ul><li>Wenn EARL-Datei Schema-Fehler: Abbruch «EARL-Datei ungültig: <Pfad> <Feld>».</li><li>Wenn Profil unbekannt: Abbruch «Unbekanntes Profil: <Wert>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: 3 EARL-Dateien (axe, guidepup, manual) + `ech0059-v3` → Matrix 50 Zeilen, jede mit `testTypes` Array.</li><li>Fixture: Kriterium nur in axe gefunden → `testTypes=["automatisch"]`, `tools=["axe"]`.</li><li>Fixture: Kriterium in guidepup + manual → `testTypes=["screenreader","manuell"]`, `tools=["guidepup","manual"]`.</li></ul> |
| **Priorität** | Muss |

---

## Skill 5: `explaining-a11y-results` → Baustein B10

### B10: Erklären und berichten

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B10 `explaining-reporting` |
| **Zweck** | Erzeugt verständliche Berichte und Entwurf der Barrierefreiheitserklärung aus EARL. |
| **Auslöser** | Eine Person übergibt `befunde.earl.json` (und optional `coverage-matrix.json` aus B9). |
| **Pflichteingaben** | `earlFile: befunde.earl.json` |
| **Optionale Eingaben** | <ul><li>`coverageMatrix: coverage.json` — aus B9 für Lücken-Hinweise.</li><li>`audience: 'developer' \| 'product-owner' \| 'executive' \| 'screenreader-user'` — Default: developer.</li><li>`language: 'de' \| 'fr' \| 'it' \| 'en'` — Default: de.</li></ul> |
| **Ausgabe** | <ul><li>Bericht (Markdown/HTML) mit: Zusammenfassung, Befunde nach Schwere, Lücken (aus Coverage), Remediation-Empfehlungen.</li><li>**Entwurf Barrierefreiheitserklärung (HTML) — IMMER**. Fehlt Tier 3b, steht darin als offener Punkt: «Keine Prüfung durch bezahlte Expert*innen mit Behinderung (Tier 3b) vorliegen.» (Q-06).</li></ul> |
| **Regeln** | <ul><li>**Fact-checked**: Jede Aussage zitiert EARL assertion ID, Werkzeug, Version, Commit.</li><li>Unprüfbare Aussagen → «Annahme: <Text>» (Q-07).</li><li>Keine Konformitätsbescheinigung — nur Belege.</li><li>Erklärung wird **immer** erzeugt. Tier-3b-Status wird darin dokumentiert (Q-06).</li></ul> |
| **Nicht-Ziele** | Führt keine Prüfungen durch. Ersetzt keine menschliche Prüfung. |
| **Rechtsbezug** | eCH-0059 V3, BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019), W013 v1.0 (Datum **ungeprüft**, Bundeskanzlei-Folien: 11.12.2025), UN-BRK Art. 9 — für Erklärungstext. DigiV SR 172.019.1, W013 2.3.1.1: **ungeprüft, als Annahme kennzeichnen**. |
| **Fehlerverhalten** | <ul><li>Wenn `earlFile` Schema-Fehler: Abbruch «EARL-Datei ungültig: <Pfad> <Feld>».</li><li>Wenn `coverageMatrix` Schema-Fehler: Warnung «Coverage-Matrix ignoriert: <Fehler>», fährt fort.</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: EARL mit 3 Befunden (critical, high, medium) + Coverage → Bericht enthält alle 3, Lücken gelistet, Annahmen markiert.</li><li>Fixture: **Keine** Tier 3b-Befunde → Erklärungstext wird erzeugt UND enthält Q-06-Hinweis als offenen Punkt.</li><li>Output-Validierung: `accessible-cli-output validate` → 0 Verstösse.</li></ul> |
| **Priorität** | Muss |

---

## Skill 6: `validating-a11y-output` → Querschnitt (Q-01 bis Q-07)

> **Kein eigener Baustein.** Validiert **Ausgaben aller Bausteine** gegen Querschnitts-Anforderungen.

| Feld | Inhalt |
|------|--------|
| **ID und Name** | `validating-a11y-output` (Cross-cutting Validator) |
| **Zweck** | Prüft alle Toolkit-Ausgaben auf Einhaltung der Querschnitts-Anforderungen Q-01 bis Q-07. |
| **Auslöser** | Eine Person oder CI-Pipeline übergibt beliebige Ausgabedatei (EARL, Report, Skript, CLI-Output). |
| **Pflichteingaben** | `file: string` — Pfad zur zu prüfenden Datei. |
| **Optionale Eingaben** | `schema: string` — erwartetes Vertrags-Schema (`earl`, `testbedarf`, `journey`, `sr-protokoll`, `coverage`, `report`). |
| **Ausgabe** | `ValidationResult` (JSON):<ul><li>`valid: boolean`</li><li>`violations: { rule: Q-01..Q-07, location: string, message: string }[]`</li><li>`autoFixable: boolean` — für sichere Regeln (Emoji, Spinner, ALL CAPS).</li></ul> |
| **Regeln** (12 Validierungsregeln, subset von Q-01..Q-07):<ul><li>**Q-01**: Jedes WCAG-Kriterium → SC-Nummer, Stufe, Profil.</li><li>**Q-02**: Jede Rechtsaussage → Fedlex-Artikel/Norm mit Fassung (Bund: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4).</li><li>**Q-03**: Automatisch nicht gefunden ≠ konform (Label «automatisch nicht gefunden»).</li><li>**Q-04**: Pflichteingabe fehlt → Abbruch mit Datei+Feld.</li><li>**Q-05**: CLI-Output: Textlabels, keine Emoji/Spinner, Summary am Ende.</li><li>**Q-06**: Bericht → Erklärung immer erzeugt, Tier-3b-Status dokumentiert.</li><li>**Q-07**: Unbelegte Aussage → «Annahme: ...».</li><li>Zusatz: Keine Unicode-Pfeile, keine Tabellen im Terminal, Zeilenlänge ≤ 80.</li></ul> |
| **Nicht-Ziele** | Korrigiert nicht automatisch (ausser `autoFixable`). Führt keine Prüfungen durch. |
| **Rechtsbezug** | eCH-0059 V3, WCAG 2.2, ISO/IEC/IEEE 29148:2018 (Anforderungsqualität). |
| **Fehlerverhalten** | Wenn Datei nicht lesbar: Abbruch «Datei nicht lesbar: <Pfad>». |
| **Akzeptanzkriterien** | <ul><li>Fixture: EARL ohne Profil → Verletzung Q-01.</li><li>Fixture: Report ohne Tier 3b-Hinweis in Erklärung → Verletzung Q-06.</li><li>Fixture: CLI-Output mit Emoji → Verletzung Q-05 (autoFixable).</li><li>Fixture: Aussage «Button ist zugänglich» ohne Beleg → Verletzung Q-03 + Q-07.</li></ul> |
| **Priorität** | Muss |

---

## Skill 7: `advising-a11y-obligations` → Baustein B11

### B11: Recht, Ethik, Grenzen beraten

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B11 `advising-obligations` |
| **Zweck** | Beantwortet Fragen zu rechtlichen Pflichten, Fristen, Lückenanalyse mit Fedlex-Beleg. |
| **Auslöser** | Eine Person stellt eine Frage (Organisationstyp, Technologie, Umfang). |
| **Pflichteingaben** | `question: QuestionInput` — strukturiert:<ul><li>`orgType: 'bund' \| 'kanton' \| 'gemeinde' \| 'public-enterprise' \| 'private'`</li><li>`scope: 'website' \| 'webapp' \| 'mobile-app' \| 'document' \| 'kiosk'`</li><li>`currentState?: 'new' \| 'existing' \| 'major-update'`</li></ul> |
| **Optionale Eingaben** | `earlFile: befunde.earl.json` — für Gap-Analyse (B9 Matrix als Basis). |
| **Ausgabe** | `AdviceResult` (JSON):<ul><li>`obligations: { law: string, article: string, version: string, deadline: string, status: 'ongoing' \| 'upcoming' \| 'passed' }[]`</li><li>`gapAnalysis?: { criterion: string, required: boolean, tested: boolean, evidence: string }[]` — nur wenn `earlFile` gegeben.</li><li>`citations: { source: 'fedlex', uri: string, retrieved: string }[]` — jede Aussage belegt.</li></ul> |
| **Regeln** | <ul><li>**Jede** Aussage mit Fedlex-URI (SR-Nummer, Art., Fassung) und Abrufdatum.</li><li>Profile: `ech0059-v3` (rechtlich massgebend Bund) vs. `wcag22-aa` (freiwillig).</li><li>**Bund**: BehiG Art. 14 Abs. 2 (SR 151.3), BehiV Art. 10, EMBAG Art. 3 Abs. 4 (SR 172.019). BehiG Art. 8 = Rechtsanspruch, keine Pflicht.</li><li>**Kantone**: ZH, BE, VD, GE, TI, BS, SG, AG, LU — **nicht auf Fedlex**, Verweis auf kantonale Sammlungen/LexFind.</li><li>IVG, KVG, BESA, HMiV **gestrichen** (kein Bezug zu Web-Barrierefreiheit). BESA ist kein Gesetz.</li><li>DigiV SR 172.019.1, W013 2.3.1.1, W013 v1.0 (2026-01-01): **ungeprüft, als Annahme kennzeichnen** bis Volltext-Prüfung.</li><li>Keine Rechtsberatung — nur Belege liefern.</li></ul> |
| **Nicht-Ziele** | Ersetzt keine Rechtsberatung. Führt keine Prüfungen durch. |
| **Rechtsbezug** | BehiG (SR 151.3) Art. 14 Abs. 2, BehiV Art. 10, EMBAG (SR 172.019) Art. 3 Abs. 4, eCH-0059 V3. Kantonale Gesetze: Verweis auf kantonale Sammlungen. DigiV, W013: **ungeprüft**. |
| **Fehlerverhalten** | <ul><li>Wenn `orgType` ungültig: Abbruch «Unbekannter Organisationstyp: <Wert>».</li><li>Wenn Fedlex nicht erreichbar: Abbruch «Fedlex nicht erreichbar: <Fehler>» (Cache 7 Tage).</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: `orgType=bund, scope=website` → Pflichten: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4, eCH-0059 V3, alle mit Fedlex-URI + Datum.</li><li>Fixture: mit `earlFile` → Gap-Analyse listet 50 Kriterien (ech0059-v3) mit tested/required.</li><li>Fixture: Kanton ZH → Hinweis «Kantonales Recht nicht auf Fedlex, siehe kantonale Sammlung/LexFind».</li></ul> |
| **Priorität** | Muss |

---

## Skill 8: `auditing-accessibility` → Bausteine B3 + B13

### B3: Automatische Prüfung

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B3 `automated-testing` |
| **Zweck** | Führt automatische Prüfungen aus (axe-core, Playwright, Emulation) und liefert EARL. |
| **Auslöser** | Eine Person oder die Pipeline übergibt URL(s) oder Build-Artefakt. |
| **Pflichteingaben** | `urls: string[]` — zu prüfende URLs (mindestens 1). |
| **Optionale Eingaben** | <ul><li>`testbedarf: testbedarf.json` — fokussiert Prüfung auf gelistete Kriterien/Selektoren.</li><li>`config: AutomatedConfig` — Browser, Tags (wcag2aa, wcag21aa, best-practice), Fail-Level.</li></ul> |
| **Ausgabe** | `befunde.earl.json` mit:<ul><li>Prüfart: `automatisch` für alle Befunde.</li><li>Werkzeug: `axe-core:<version>`, `playwright:<version>`.</li><li>Profil pro Befund: `ech0059-v3` \| `wcag22-aa` (aus axe-Tags gemappt).</li><li>Keine Konformitätsaussage — Label «automatisch nicht gefunden» für Passes (Q-03).</li></ul> |
| **Regeln** | <ul><li>axe-core Tags → WCAG SC + Profil Mapping (shared/wcag/axe-tags.ts).</li><li>Playwright-Checks für Kriterien, die axe nicht abdeckt (z. B. 2.4.7 focus-visible).</li><li>Emulation: reduced-motion, high-contrast, zoom 200% für 1.4.10/1.4.4.</li><li>Wenn `testbedarf.json` gegeben: nur diese Selektoren/Kriterien prüfen.</li></ul> |
| **Nicht-Ziele** | Keine Screenreader-Prüfung (Guidepup → B4). Keine manuelle Prüfung. Keine Story-Analyse. |
| **Rechtsbezug** | eCH-0059 V3, WCAG 2.2 — via Profile in EARL. Für Bund: BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4. |
| **Fehlerverhalten** | <ul><li>Wenn URL nicht erreichbar: Abbruch «URL nicht erreichbar: <URL> <HTTP-Status>».</li><li>Wenn `testbedarf.json` Schema-Fehler: Abbruch «testbedarf.json ungültig: <Feld>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: 3 Seeded Pages mit je 1-2 **gezielt eingebauten Fehlern** pro Kriterium → für jeden Fehler: Prüfung ob axe ihn laut ACT-Regel finden kann, gezielte Assertion pro Fehler.</li><li>Fixture: ACT Test Cases (9 Suites) → Precision/Recall pro Regel dokumentiert.</li><li>Fixture: mit `testbedarf.json` (nur Button-Selektor) → nur Button-bezogene Befunde.</li></ul> |
| **Priorität** | Muss |

---

### B13: Story und Komponente zusammenführen (optional)

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B13 `merging-story-component` |
| **Zweck** | Erzeugt einen gemeinsamen Testplan aus Story-Journeys und Komponenten-Testbedarf. |
| **Auslöser** | Eine Person oder die Pipeline übergibt `journey.json` + `testbedarf.json`. |
| **Pflichteingaben** | <ul><li>`journey: journey.json` — aus B2 (Story-Analyse).</li><li>`testbedarf: testbedarf.json` — aus B1 (Komponentenanalyse).</li></ul> |
| **Optionale Eingaben** | Keine. |
| **Ausgabe** | `testplan.json` (Schema v1):<ul><li>`journeys: JourneyStep[]` — aus `journey.json` angereichert mit `testbedarf` pro Komponente.</li><li>`components: ComponentTestPlan[]` — pro Komponente: Selektor, Kriterien, Navigationsmodi, Tier-Zuordnung.</li><li>`gaps: { journey: string, missingTestbedarf: string[] }[]` — Journeys ohne Komponenten-Testbedarf.</li></ul> |
| **Regeln** | <ul><li>**Optional** — Bausteine B1..B12 funktionieren ohne B13.</li><li>Matching: Journey-Schritt nennt Komponente (z. B. «Klick auf Submit-Button») → sucht `testbedarf` für `button[type=submit]`.</li><li>Keine Ausführung — nur Plan.</li></ul> |
| **Nicht-Ziele** | Führt keine Tests aus. Ersetzt keine menschliche Planung. |
| **Rechtsbezug** | eCH-0059 V3, WCAG 2.2 — via Profile in Eingaben. |
| **Fehlerverhalten** | <ul><li>Wenn eine Datei Schema-Fehler: Abbruch «Eingabe ungültig: <Datei> <Feld>».</li><li>Wenn Journey-Komponente kein `testbedarf` hat: Eintrag in `gaps`, kein Abbruch.</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: `journey.json` (3 Schritte: Form füllen, Absenden, Bestätigung) + `testbedarf.json` (Form, Button, Toast) → `testplan.json` mit 3 Journeys, 3 Komponenten, 0 gaps.</li><li>Fixture: Journey nennt «Modal-Dialog» aber `testbedarf` fehlt → gap gelistet, Plan trotzdem vollständig.</li></ul> |
| **Priorität** | Kann |

---

## Skill 9: `fetching-wcag-source` → Querschnitt (Q-01, Q-02)

> **Kein eigener Baustein.** Liefert **authoritative SC-Daten** für alle Bausteine.

| Feld | Inhalt |
|------|--------|
| **ID und Name** | `fetching-wcag-source` (WCAG Source Provider) |
| **Zweck** | Holt und verifiziert WCAG-Erfolgskriterien, Understanding Docs, Techniques von W3C (GitHub). |
| **Auslöser** | Ein Baustein oder eine Person fordert SC-Daten an (Kriterium, Version, Profil). |
| **Pflichteingaben** | `request: FetchRequest` — eine von:<ul><li>`criterion: string` — z. B. `1.4.3`</li><li>`version: '2.0' \| '2.1' \| '2.2'`</li><li>`all: true` — alle Kriterien eines Profils</li></ul> |
| **Optionale Eingaben** | `includeTechniques: boolean` (Default: false). |
| **Ausgabe** | <ul><li>`WCAGSuccessCriterion`: id, title, level, version, profile, text, subPoints, notes, understandingURL, techniquesURL.</li><li>`VerifyToolkitResult`: Abgleich `wcag-criteria.ts` vs. W3C-Quelle (added/removed/changed).</li></ul> |
| **Regeln** | <ul><li>Caching: 7 Tage (SC/Understanding), 30 Tage (Techniques).</li><li>Version-bewusst: Kriterium aus korrektem Ordner (20/21/22 je Einführung).</li><li>**4.1.1 Parsing**: `removedIn: '2.2'` → nicht in `wcag22-aa` Profil.</li><li>**6 neue Kriterien in 2.2 (A/AA)**: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8 — **korrekt versioniert**. 2.4.12 und 2.4.13 sind **AAA**.</li></ul> |
| **Nicht-Ziele** | Führt keine Prüfungen durch. Erzeugt keine Berichte. |
| **Rechtsbezug** | WCAG 2.0/2.1/2.2 (W3C), eCH-0059 V3 (referenziert WCAG 2.1), W013 v1.0 (referenziert WCAG 2.1 AA) — **Datum ungeprüft**. |
| **Fehlerverhalten** | <ul><li>Wenn GitHub API Limit: Abbruch «GitHub API Limit erreicht, Cache nutzen».</li><li>Wenn Kriterium nicht existiert: Abbruch «Kriterium <id> nicht in Version <version>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li><strong>Q-01-01</strong>: Fixture `fetch_criterion 1.4.3` → liefert SC mit level=AA, version=2.0, profile=both.</li><li><strong>Q-01-02</strong>: Fixture `verify_toolkit_criteria` → 0 Abweichungen (wcag-criteria.ts ≡ W3C Quelle).</li><li><strong>Q-01-03</strong>: Fixture 4.1.1 → `removedIn: '2.2'`, nicht in `wcag22-aa` Profil gelistet.</li><li><strong>Q-01-04</strong>: Fixture 2.4.12, 2.4.13 → level=AAA, nicht in A/AA Profilen.</li><li><strong>Q-01-05</strong>: Fixture 3.3.7, 3.3.8 → level=A/AA, in `wcag22-aa` Profil.</li><li><strong>Q-02-01</strong>: Fixture `fetch_all_criteria AA` → 55 Kriterien, cached, keine Fehler.</li><li><strong>Q-02-02</strong>: Fixture `fetch_understanding 1.4.3` → Understanding Doc mit Sections.</li><li><strong>Q-02-03</strong>: Fixture `check_updates` → `hasUpdates: boolean`, `updatedCriteria: string[]`.</li><li><strong>Q-02-04</strong>: Fixture `get_cache_status` → criteriaCount, understandingCount, cacheSizeBytes.</li><li><strong>Q-02-05</strong>: Ungültige Eingabe (Kriterium `9.9.9` nicht existent) → Abbruch mit Meldung «Kriterium 9.9.9 nicht in Version 2.2».</li></ul> |
| **Priorität** | Muss |

---

## Skill 10: `accessible-cli-output` → Querschnitt (Q-05)

> **Kein eigener Baustein.** Erzwingt **screenreader-freundliche CLI-Ausgabe** für alle Skills.

| Feld | Inhalt |
|------|--------|
| **ID und Name** | `accessible-cli-output` (CLI Output Enforcer) |
| **Zweck** | Stellt Formatierungsfunktionen und Validierung für Q-05-konforme CLI-Ausgabe bereit. |
| **Auslöser** | Ein Baustein oder Skript will Fortschritt, Befund, Zusammenfassung auf Konsole schreiben. |
| **Pflichteingaben** | Je nach Funktion:<ul><li>`formatFinding`: rule, wcag, level, element, url, severity.</li><li>`formatProgress`: current, total, url.</li><li>`formatSummary`: total, critical, high, medium, low, reportPath.</li><li>`validate`: filePath.</li></ul> |
| **Optionale Eingaben** | `--icon-friendly` — opt-in für Emoji/Symbole. `--screen-reader` — erzwingt SR-Modus. `--no-color` — deaktiviert Farbe. |
| **Ausgabe** | <ul><li>Formatierte Strings (Title Case Labels: `Error:`, `Warning:`, `Okay:`, `Info:`, `Step:`).</li><li>JSON/HTML Reports mit Schema-Dokumentation (`output-schema`).</li><li>Validierungsergebnis (12 Regeln, subset Q-05).</li></ul> |
| **Regeln** | <ul><li>**Default = screenreader-freundlich**: keine Emoji, keine Spinner, keine Tabellen, Textlabels, 80 Spalten, Summary am Ende.</li><li>**Opt-in = icon-friendly**: `--icon-friendly` Flag.</li><li>Umgebungsvariablen: `NO_COLOR`, `CLICOLOR`, `TERM`, `BIT_A11Y_SR_MODE`.</li><li>**Keine ALL CAPS Wörter** (Screenreader buchstabieren sie) — **Beleg: WCAG2ICT / gute Praxis**, nicht direkt eCH-0059/WCAG.</li></ul> |
| **Nicht-Ziele** | Keine inhaltliche Prüfung. Keine Test-Ausführung. |
| **Rechtsbezug** | WCAG2ICT (Anwendung von WCAG auf Nicht-Web-Software), WCAG 2.1 AA (1.4.1, 1.4.3, 2.4.6) — angewendet auf Tool-Output. eCH-0059 V3 nur indirekt. |
| **Fehlerverhalten** | <ul><li>Wenn Validierung fehlschlägt: Exit Code 1, Liste der Verstösse.</li><li>Wenn `--icon-friendly` ohne TTY: Warnung «Icon-Modus nur in interaktivem Terminal sinnvoll».</li></ul> |
| **Akzeptanzkriterien** | <ul><li><strong>Q-05-01</strong>: Fixture `formatFinding` → «Error: Rule color-contrast, WCAG 1.4.3 AA, Element #submit, URL https://example.ch».</li><li><strong>Q-05-02</strong>: Fixture `formatProgress` 3/12 → «Progress: Check page 3 of 12: /contact».</li><li><strong>Q-05-03</strong>: Fixture `validate` mit Emoji/Spinner → 2 Verstösse, autoFixable=true.</li><li><strong>Q-05-04</strong>: Fixture `detect-tty` → true/false korrekt, `env-color-prefs` → NO_COLOR/CLICOLOR erkannt.</li><li><strong>Q-05-05</strong>: Negativ-Fixture: CLI-Output mit Emoji/Spinner/ALL CAPS → `passed=false`, `errors>0`, konkrete Regel-IDs.</li><li><strong>Q-05-06</strong>: Leere Datei → graceful handling: `passed=true`, `errors=0`.</li></ul> |
| **Priorität** | Muss |

---

## Skill 11: `accessible-story-writer` → Baustein B2

### B2: Story-Analyse

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B2 `analyzing-story` |
| **Zweck** | Prüft eine User Story auf Vollständigkeit der Akzeptanzkriterien für alle 4 Tiers und erzeugt `journey.json`. |
| **Auslöser** | Eine Person übergibt Story-Datei (Markdown) zur Prüfung oder Erweiterung. |
| **Pflichteingaben** | `story: string` — Story-Text (Markdown) mit ACs. |
| **Optionale Eingaben** | <ul><li>`personas: string[]` — zu prüfende Bedarfsgruppen (Default: **10** Standard: `screen_reader_navigation`, `keyboard_navigation`, `zoom_reflow`, `high_contrast`, `reduced_motion`, `voice_control`, `switch_control`, `cognitive_load`, `captions_transcripts`, `color_independent`).</li><li>`wcagLevel: 'ech0059-v3' \| 'wcag22-aa'` — Default: **`ech0059-v3`** (rechtlich massgebend für Bund).</li><li>`projectContext: string` — z. B. «Oblique Components, Angular».</li></ul> |
| **Ausgabe** | Vier Modi (je eigener Aufruf):<ul><li>`extend`: Story + ergänzte ACs (Markdown).</li><li>`review`: ReviewResult — `missing: Gap[]`, `weak: WeakAC[]`, `covered: AC[]`, `threeTierGap: TierGap[]`.</li><li>`fix`: Story mit korrigierten ACs (Markdown).</li><li>`validate`: `DoDCheckResult` — `tier1: boolean`, `tier2: boolean`, `tier3a: boolean`, `tier3b: boolean`, `details: string[]`.</li></ul>Zusätzlich: `journey.json` (für B6, B7, B13) mit:<ul><li>`journeys: { name: string, steps: Step[], tier3a: boolean, tier3b: boolean }[]`</li><li>`criticalFlows: string[]` — für Tier 3b Contract.</li></ul> |
| **Regeln** | <ul><li>**Keine Personas nach Behinderung** — Bedarfsorientiert (Navigation, Wahrnehmung, Interaktion).</li><li>ACs müssen **testbar** sein: WCAG-SC-Nummer, erwartetes Verhalten, messbar.</li><li>Tier 3b (Bezahlte Expert*innen) ist **Mandatory** für Frontend-Features — `validate` schlägt fehl, wenn keine Tier-3b-ACs.</li><li>Keine Komponenten-Analyse — nur Story-Text.</li><li>Default-Profil `ech0059-v3` für Bund-Projekte.</li></ul> |
| **Nicht-Ziele** | Keine Komponenten-Analyse. Keine Test-Ausführung. Keine Rechtsberatung. |
| **Rechtsbezug** | eCH-0059 V3 (Profil `ech0059-v3`), WCAG 2.2 AA (Profil `wcag22-aa`), BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4 — für Tier-3b-Pflicht. |
| **Fehlerverhalten** | <ul><li>Wenn Story-Datei nicht lesbar: Abbruch «Story nicht lesbar: <Pfad>».</li><li>Wenn `personas` unbekannt: Abbruch «Unbekannte Persona: <Wert> — erlaubt: <Liste>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li><strong>B2-01</strong>: Fixture Story ohne ACs → `review.missing.length > 0`, `validate.tier3b = false`.</li><li><strong>B2-02</strong>: Fixture Story mit schwachem AC «Button zugänglich» → `weak` erkannt, `fix` macht testbar (SC 4.1.2, 2.1.1, 2.4.7).</li><li><strong>B2-03</strong>: Fixture Story mit ACs für alle 4 Tiers → `validate` alle true, `journey.json` mit 2 Journeys, 1 criticalFlow.</li><li><strong>B2-04</strong>: Output-Validierung: `accessible-cli-output validate` → 0 Verstösse.</li><li><strong>B2-05</strong>: Ungültige Eingabe (leere Story) → Abbruch mit Meldung «Story nicht lesbar: ...» oder «Ungültige Story-Datei».</li></ul> |
| **Priorität** | Muss |

---

## Fehlender Baustein: B12 PDF prüfen

### B12: PDF prüfen

| Feld | Inhalt |
|------|--------|
| **ID und Name** | B12 `checking-pdf-accessibility` |
| **Zweck** | Prüft PDF-Dateien auf Barrierefreiheit (veraPDF + PAC-Hinweis). |
| **Auslöser** | Eine Person oder die Pipeline übergibt PDF-Datei. |
| **Pflichteingaben** | `pdfFile: string` — Pfad zur PDF-Datei. |
| **Optionale Eingaben** | `profile: 'PDF/UA-1' \| 'WCAG2AA' \| 'Matterhorn'` (Default: `PDF/UA-1`). |
| **Ausgabe** | `befunde.earl.json` mit:<ul><li>Prüfart: `automatisch` (veraPDF) für maschinenprüfbare Kriterien.</li><li>**PAC nicht als Tool in EARL** — Eintrag für manuelle Prüfung: `earl:untested` mit `description: "manuelle PAC-Prüfung offen"` und `tool: "PAC"` (nur als Hinweis).</li><li>Profil: `PDF/UA-1` (bzw. Mapping zu WCAG).</li></ul> |
| **Regeln** | <ul><li>veraPDF für maschinenprüfbare Kriterien (Tags, Struktur, Metadaten).</li><li>**Hinweis**: PAC-Prüfung manuell nötig — Toolkit kann nicht alles automatisieren. Ergebnis als `untested` mit Tool-Hinweis.</li><li>Keine Konformitätsbescheinigung.</li></ul> |
| **Nicht-Ziele** | Ersetzt keine manuelle PAC-Prüfung. Keine HTML-Prüfung. |
| **Rechtsbezug** | eCH-0059 V3 (Dokumente), PDF/UA-1 (ISO 14289-1), WCAG 2.1 AA (Mapping). |
| **Fehlerverhalten** | <ul><li>Wenn PDF nicht lesbar: Abbruch «PDF nicht lesbar: <Pfad>».</li><li>Wenn veraPDF nicht installiert: Abbruch «veraPDF nicht gefunden: <Installationshinweis>».</li></ul> |
| **Akzeptanzkriterien** | <ul><li>Fixture: Tagged PDF → veraPDF 0 Fehler, EARL valide.</li><li>Fixture: Untagged PDF → veraPDF Struktur-Fehler, EARL mit `automatisch` Befunden + `untested` Eintrag für PAC.</li></ul> |
| **Priorität** | Soll |

---

## Zusammenfassung: Abdeckung

| Baustein | Skill | Status |
|----------|-------|--------|
| B1 Komponentenanalyse | `writing-a11y-tests` | 🔄 Code da, **Evals fehlen** |
| B2 Story-Analyse | `accessible-story-writer` | 🔄 Code da (36 Tests), **Evals fehlen** |
| B3 Automatische Prüfung | `auditing-accessibility` | 🔄 Code da, **Evals fehlen** |
| B4 SR-Regression | `checking-screen-reader-support` | 🔄 Code da (Orca exp.), **Evals fehlen** |
| B5 Tests aus Code | `writing-a11y-tests` | 🔄 Code da, **Evals fehlen** |
| B6 Tests aus Journeys | `writing-a11y-tests` | 🔄 Neu implementiert, **Evals fehlen** |
| B7 Manuelle SR-Skripts | `writing-manual-sr-scripts` | 🔄 Code da, **Evals fehlen** |
| B8 Läufe vergleichen | `recording-a11y-results` | 🔄 Code da, **Evals fehlen** |
| B9 Abdeckung zeigen | `recording-a11y-results` | 🔄 Code da, **Evals fehlen** |
| B10 Erklären/Berichten | `explaining-a11y-results` | 🔄 Code da, **Evals fehlen** |
| B11 Recht/Ethik | `advising-a11y-obligations` | 🔄 Code da (17 Fedlex-Tests), **Evals fehlen** |
| B12 PDF prüfen | — | ❌ **Fehlt** (neuer Skill nötig) |
| B13 Story+Komponente | `auditing-accessibility` | 🔄 Optional, grundlegend da |

| Querschnitt | Skill | Status |
|-------------|-------|--------|
| Q-01..Q-07 Validierung | `validating-a11y-output` | 🔄 Code da, **Evals fehlen** |
| WCAG Source Provider | `fetching-wcag-source` | 🔄 Code da, **Evals fehlen** |
| CLI Output Enforcer | `accessible-cli-output` | 🔄 Code da, **Evals fehlen** |

> **Hinweis**: Status «✅ Implementiert» wurde entfernt. Ein Baustein gilt erst als **belegt implementiert**, wenn **mindestens ein Eval pro Anforderung** in CI läuft (Fixture-Eingabe, erwartete Ausgabe, Bewertungsregel).

---

## DWP Accessibility Manual

**Bleibt im Konzept-Doc** (nicht entfernt). Wird als Referenz für manuelle Prüfprozesse und Tier 3b-Methodik genutzt.

---

## Nächste Schritte (Priorität nach Review)

1. **Evals schreiben** — für **jede Anforderung** in allen 13 Bausteinen + 3 Querschnitte (Fixtures + erwartete Ausgabe + Bewertungsregel). Ohne Evals ist nichts «belegt».
2. **Unabhängigkeitstests in CI** — jeder Skill startet in leerer Umgebung nur mit seinen Fixtures.
3. **B12** als neuen Skill `checking-pdf-accessibility` implementieren (veraPDF + PAC-Hinweis als `untested`).
4. **B6** Evals vervollständigen (Journey-File → Playwright + Guidepup Tests).
5. **WCAG 2.2 Mapping** in `fetching-wcag-source` und `wcag-criteria.ts` gegen W3C Quelle verifizieren (6 neue A/AA: 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8).
6. **Rechtsbezüge** in B11, B2, B10, B3 auf BehiG Art. 14 Abs. 2, BehiV Art. 10, EMBAG Art. 3 Abs. 4 korrigieren; DigiV/W013 als ungeprüft kennzeichnen.