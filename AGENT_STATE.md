# AGENT_STATE.md — Projektstand @bit-a11y/a11y-quality

> **Letzte Aktualisierung**: 2026-12-06  
> **Kontext**: Frontend CoP Project — [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)

---

## 1. Kernprinzipien (unverhandelbar)

- **Accessibility First**: Default = screenreader-accessible. Icon-friendly nur Opt-in (`--icon-friendly`).
- **Deterministisch**: Jede Rechtsaussage mit Quelle, Paragraph, Datum.
- **EARL 1.0 JSON-LD** = Single Source of Truth für Testergebnisse.
- **Human Testing Pflicht**: Automatisierung ersetzt **nie** manuelle Tests mit bezahlten behinderten Expert*innen.
- **Three-Tier Model**:
  - Tier 1: Automatisiert (axe/Playwright) — jeder Commit (CI)
  - Tier 2: Automatisierter Screenreader (Guidepup: NVDA/VoiceOver/Orca) — nightly
  - Tier 3a: Entwickler — jeder Sprint/Feature (DoD + User Journey)
  - Tier 3b: Bezahlte behinderte Expert*innen — pro Feature/Release (abnahmekritisch, im DoD definiert)
- **Fact-Check Enforcement**: `fact-check.ts` validiert jede Behauptung gegen EARL-Daten.
- **Relevanzmodell**: `profil` | `projekt` (mit `grundlage`) | `freiwillig` — im Bericht getrennt, kein `wcag22-aaa`.
- **Entwürfe, Belege, Annahmen** sind als solche zu kennzeichnen.

---

## 2. Profil-Definitionen (korrigiert)

| Profil | Kriterien | Rechtlicher Status | WCAG-Version |
|--------|-----------|-------------------|--------------|
| `ech0059-v3` | **50** (WCAG 2.1 AA) | **Pflicht** (Bundesverwaltung) — Kantone/Gemeinden ungeprüft | WCAG 2.1 AA |
| `wcag22-aa` | **55** (WCAG 2.2 AA) | **Freiwillig** (über eCH-0059 V3 hinaus) | WCAG 2.2 AA |

> **Hinweis**: WCAG 2.2 entfernt 4.1.1 (Parsing). eCH-0059 V3 referenziert WCAG 2.1 AA (50 Kriterien, **inkl. 4.1.1**). WCAG 2.2 AA fügt 6 neue A/AA-Kriterien hinzu (2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8) → **55 aktiv (31 A + 24 AA + 0 AAA)**. **Keine "57 criteria" mehr verwenden.**
>
> **Asserts (Eval)**: `getCriteriaByProfile('wcag22-aa')` → 55 (31 A, 24 AA, 0 AAA); `getCriteriaByProfile('ech0059-v3')` → 50 (inkl. 4.1.1).

---

## 3. Architektur: 11 MCP Skills (alle nicht abgenommen)

| # | Skill | Zweck | Status |
|---|-------|-------|--------|
| 1 | `writing-a11y-tests` | Tests aus Komponenten/Journeys generieren | nicht abgenommen |
| 2 | `checking-screen-reader-support` | Echter SR-Regressionstest (NVDA/VO/Orca via Guidepup) | nicht abgenommen |
| 3 | `writing-manual-sr-scripts` | Mensch-ausführbare SR-Testskripte | nicht abgenommen |
| 4 | `recording-a11y-results` | EARL-Erstellung, Merge, Coverage, Suppressions | nicht abgenommen |
| 5 | `explaining-a11y-results` | Faktgeprüfte Erklärungen aus EARL | nicht abgenommen |
| 6 | `validating-a11y-output` | 12 Validierungsregeln (ALL CAPS, Klammern, Emoji, etc.) | nicht abgenommen |
| 7 | `advising-a11y-obligations` | Rechtliche Pflichten via Fedlex (BehiG, W013, kantonal) | nicht abgenommen |
| 8 | `auditing-accessibility` | Orchestriert volle Audits (8 Phasen) | nicht abgenommen |
| 9 | `fetching-wcag-source` | Holt/verifiziert WCAG-Quelle von w3c/wcag | nicht abgenommen |
| 10 | `accessible-story-writer` | Barrierefreie User Stories schreiben/prüfen | nicht abgenommen |
| 11 | `accessible-cli-output` | Erzwingt screenreader-zugängliche CLI-Ausgabe | nicht abgenommen |

---

## 4. K-04: `deriveTestNeeds()` Shared Library — **BESTANDEN**

### Umsetzung
- `shared/src/wcag/derive-test-needs.ts` — wird von B1 (`analyze_component`) und B5 (`generateFromCode`) genutzt
- B1: `skills/writing-a11y-tests/src/b1-analyze.ts`
- B5: `skills/writing-a11y-tests/src/b5-generate.ts`
- ESLint `no-restricted-imports` erzwingt Unabhängigkeit (B1↔B5, Shared→Main-Package)

### Q-08: Zitate wörtlich + URL
- Alle 6 Fixtures (`button/heading/nav × ech0059-v3/wcag22-aa`) haben `quelle`-Feld mit **exakter W3C-URL + wörtlichem Test-Rules-Zitat** oder `"ungeprüft"`
- 2.4.3: `screenreader` entfernt (Understanding-Seite nennt keinen SR-Test)
- 2.4.3-Zitat korrigiert: `"The focus order may not..."` (nicht `"Focus order may not..."`)

### Eval
- Testdatei: `skills/shared/test/derive-test-needs.test.ts` (**.test.ts**, nicht .eval.ts)
- 6 Tests grün (Button/Heading/Nav × 2 Profile)

### Exit 134 behoben
- `pool: 'forks'` in allen `vitest.config.ts` (alle 11 Skills)
- `npm test` → Exit 0, 104 Tests grün

### Import-Restrictions (CI-Befehle lokal verifiziert)
```bash
# writing-a11y-tests: B1→B5 und B5→B1 blockiert
npx eslint --no-eslintrc -c .eslintrc.imports.json skills/writing-a11y-tests/src  # sauber

# shared: Import aus @bit-a11y/a11y-quality blockiert
npx eslint --no-eslintrc -c .eslintrc.imports.json skills/shared/src  # sauber

# fetching-wcag-source: Import aus @bit-a11y/a11y-quality blockiert
npx eslint --no-eslintrc -c .eslintrc.imports.json skills/fetching-wcag-source/src  # sauber
```

**Verstösse schlagen fehl (Exit 1):**
- B1 importiert B5 → Fehler
- B5 importiert B1 → Fehler
- Shared importiert Main-Package → Fehler
- fetching-wcag-source importiert Main-Package → Fehler

---

## 5. Rechtliche Referenzen (korrigiert, mit Zitatspflicht)

| Gesetz/Standard | Referenz | Status |
|-----------------|----------|--------|
| BehiG Art. 14 Abs. 2 | SR 151.3 | SR-Nummer geprüft, Wortlaut ungeprüft |
| BehiV Art. 10 | SR 151.31 | SR-Nummer geprüft, Wortlaut ungeprüft |
| EMBAG Art. 3 Abs. 4 | SR 172.019 | SR-Nummer geprüft, Wortlaut ungeprüft |
| W013 v1.0 (11.12.2025) | — | **UNGEPRÜFT** (11.12.2025 laut Folien der Bundeskanzlei, ungeprüft) |
| DigiV | SR 172.019.1 | **UNGEPRÜFT** |
| Kantonsgesetze | Diverse | **UNGEPRÜFT** |

> **Regel**: Jede Rechtsaussage muss Quelle, Paragraph, Datum haben. Ungeprüft = "ungeprüft" kennzeichnen.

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
npx vitest run             # Alle Skills
npx vitest run test/derive-test-needs.test.ts  # K-04 Eval

# Lint (Import-Restrictions)
npx eslint --no-eslintrc -c .eslintrc.imports.json <skill>/src

# Quote-Verifikation (nightly, separat, braucht Netzwerk)
npx tsx scripts/verify-quotes.ts

# Fact-Check gegen EARL
npx tsx scripts/fact-check.ts
```

---

## 8. Offene Punkte / Nächste Schritte

| ID | Thema | Status |
|----|-------|--------|
| B11 | `advising-a11y-obligations` dataQuality in ObligationResult | **OFFEN** (siehe Details unten) |
| K-04b | B5 `generateFromCode` Eval ohne `testbedarf.json` | Offenes Paket |
| Skill 9 | `fetching-wcag-source`: Versions-Vorprüfung Mock-Aufrufzähler 0 belegen, Mock-Fallback entfernen, Testzahlen aus vitest JSON | OFFEN |
| Skill 10 | `accessible-cli-output` mit `validating-a11y-output` verbinden + auf alle CLI-Skripte anwenden | In Progress |
| Subagent `a11y-auditor` | End-to-End-Automatisierung | Geplant |
| Integration Tests | ACT Test Cases + Seeded Error Pages | Geplant |
| CI/CD Pipeline | Three-Tier Automation (GitHub Actions) | **VORBEREITET** (Workflows in `.github/workflows/`, aber NICHT AKTIV — kein Remote) |
| CONTRIBUTING.md | Contribution Guidelines mit CoC 2.1 | Geplant |
| Paket A1 | `verify-quotes.ts` URL-Pfad fix + Offline-Evals | **ERLEDIGT** (2026-12-05) |
| Paket A2 | `status-report.ts` (vitest JSON → STATUS.md mit Requirement-ID-Mapping) | **ERLEDIGT** (2026-12-05) |
| Paket A3 | `protected-paths.txt` + `check-protected.ts` + pre-commit Hook | **ERLEDIGT** (2026-12-05), CI-Workflows **VORBEREITET, NICHT AKTIV** |

### B11: dataQuality in ObligationResult (OFFEN)

| Aufgabe | Beschreibung | Status |
|---------|--------------|--------|
| a) | Typ `privat` ergibt **nicht** `no-laws-found`, für Private, die Dienstleistungen öffentlich anbieten, gilt BehiG Art. 6 (Quelle: BehiG-PDF aus Register, Wortlaut zeigen) | OFFEN |
| b) | `missing-canton` aufteilen in `kein-kantonales-gesetz` (Quelle EBGB-Übersicht, Stand April 2026) und `kanton-nicht-erfasst` | OFFEN |
| c) | Bund ohne gefundene Gesetze wirft einen Fehler | OFFEN |
| d) | Typ `kanton` oder `gemeinde` ohne `canton` wirft einen Fehler | OFFEN |
| Tests | Je ein negativer Test pro Aufgabe | OFFEN |

### Skill 9: fetching-wcag-source (OFFEN)

| Aufgabe | Beschreibung | Status |
|---------|--------------|--------|
| a) | Versions-Vorprüfung mit Mock-Aufrufzähler 0 belegen | OFFEN |
| b) | Mock-Fallback entfernen | OFFEN |
| c) | Testzahlen aus vitest JSON auslesen und dokumentieren | OFFEN |

### Skill 11: accessible-story-writer / Mock-Reviewer (OFFEN)

| Aufgabe | Beschreibung | Status |
|---------|--------------|--------|
| a) | Mock-Reviewer ohne fest eingebaute Texte | OFFEN |
| b) | Für E-R03 bis E-R12 je den Grund dokumentieren, warum sie nicht laufen (Fälle nicht ändern) | OFFEN |

### B5 Eval

| Aufgabe | Beschreibung | Status |
|---------|--------------|--------|
| B5 Eval | `generateFromCode` Eval **ohne** `testbedarf.json` zeigen (K-04b) | OFFEN |

---

## 9. Wichtige Dateien (Quick Reference)

| Datei | Zweck |
|-------|-------|
| `skills/shared/src/wcag/derive-test-needs.ts` | Shared `deriveTestNeeds()` + `QUELLE_BY_CRITERION` |
| `skills/shared/src/wcag/criteria-map.ts` | WCAG → Playwright/axe/VSR Mappings |
| `skills/shared/src/wcag/criteria-registry.ts` | 50/55 Kriterien, Profile, Helper |
| `skills/shared/src/wcag/relevance.ts` | Relevanzmodell (profil/projekt/freiwillig) |
| `skills/shared/test/fixtures/derive-test-needs/*.expected.json` | 6 Eval-Fixtures mit `quelle` |
| `skills/shared/test/derive-test-needs.test.ts` | Eval-Test (6 Tests) |
| `skills/writing-a11y-tests/src/b1-analyze.ts` | B1 Modul (analyze_component) |
| `skills/writing-a11y-tests/src/b5-generate.ts` | B5 Modul (generateFromCode) |
| `skills/writing-a11y-tests/.eslintrc.imports.json` | Import-Restrictions B1/B5/Main |
| `skills/shared/.eslintrc.imports.json` | Import-Restriction Shared→Main |
| `skills/fetching-wcag-source/.eslintrc.imports.json` | Import-Restriction fetching→Main |
| `scripts/verify-quotes.ts` | Prüft Zitate gegen W3C-Seiten (nightly) |
| `vitest.config.ts` (alle 11 Skills) | `pool: 'forks'` gegen Exit 134 |

---

## 10. Agent-Verhaltensregeln (für dieses Repo)

- **Fakten prüfen** vor Aussagen — `src/`, `references/`, `WORKBOOK.md`, `AGENT_STATE.md` checken
- **Keine Annahmen** zu Rechtslage — bei Unklarheit nachfragen
- **Accessibility by Default** — jede Ausgabe-Änderung muss `accessible-cli-output` Validierung bestehen
- **Deterministische Skripte** — keine LLM-generierte Testlogik
- **Rechtliche Präzision** — "Art. 14 Abs. 2 BehiG (SR 151.3)" nicht "das Behindertengleichstellungsgesetz"
- **Deutsche Pronomen** für Nik: dey/dem
- **Englisch** für Code/Commits/Docs
- **Zusammenfassung nur in `AGENT_STATE.md` pflegen** — nicht neu generieren
- **Dateiname**: `.test.ts` (nicht `.eval.ts`)
- **Kriterien-Zahl**: 50 (ech0059-v3) / 55 (wcag22-aa) — **keine "57"**
- **P-04 = Negativ-Fixture**: Grüner Test mit ungültiger Eingabe → erwartete Fehlermeldung. **Kein** dauerhaft fehlschlagender Test.
- **Requirement-IDs**: Schema `<Baustein>-<Nummer>` z. B. `B2-01`, `B5-01`, `Q-05-01` — aus `SKILL_CAPABILITY_CARDS.md`
- **Q-08 verify-quotes**: "ungeprüft" zählt **nie** als bestanden. Exit 1 bei nicht abrufbar/nicht gefunden.
- **Evals offline**: Fixtures (W3C-Quelldateien) + gemockter `fetch`. **Keine** Timeouts erhöhen.
- **Abweichungen listen**: Wenn Soll (expected.json) und Ist (Implementierung) abweichen → Abweichung dokumentieren und nachfragen, **nicht** Soll an Ist anpassen.
- **Entwürfe, Belege, Annahmen** sind als solche zu kennzeichnen.
- **Import-Restrictions** werden via `.eslintrc.imports.json` durchgesetzt (CI: `npx eslint --no-eslintrc -c .eslintrc.imports.json`).
- **BEHOBEN** nur mit Testausgabe (Exit 0, Testanzahl) dokumentieren.

---

## 11. Decisions (Architekturentscheidungen)

### 11.1 Fehlerbehandlung in MCP Skills (2026-12-05)

| Ebene | Verhalten |
|-------|-----------|
| **MCP-Tool** (SEP-1303) | Gibt Eingabe- und Fachfehler als `CallToolResult` mit `isError: true` zurück. Keine Exceptions nach außen. |
| **Bibliotheksfunktion** | Wirft eigenen Fehlertyp (z. B. `WcagSourceError`, `FetchError`, `ValidationError`). |
| **Tool-Schicht** | Fängt Bibliotheksfehler ab, übersetzt in `CallToolResult { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: '...' }) }] }`. |
| **CLI-Skript** | Endet mit Exit-Code ≠ 0 bei Fehlern. |

**Unbekannte Kriterien** (z. B. `9.9.9`):
- Erzeugen **nie** ein Platzhalter-Objekt.
- Bibliothek wirft `WcagSourceError('Criterion not found: 9.9.9')`.
- Tool gibt `isError: true` zurück.
- Eval prüft: unbekannte Kriterium → Abbruch, kein Result-Objekt mit Platzhalter.

### 11.2 Level-Format WCAG — **BEHOBEN**

| Soll | Aktuell (Abweichung) |
|------|---------------------|
| `"AA"` | ~~`"Level AA"` (inkl. Präfix)~~ **BEHOBEN** |
| `"A"` | ~~`"Level A"`~~ **BEHOBEN** |

→ Fix in `parseSuccessCriterion`: level ohne Präfix extrahieren (Regex `/Level\s+(AAA|AA|A)/`).

### 11.3 fetchCriterion prüft gegen alle WCAG 2.2-Kriterien (A, AA, AAA) — **BEHOBEN**

- `fetchSingleCriterion` prüft vor Netzwerkaufruf gegen `WCAG_22_ALL_CRITERIA` (86 Kriterien: A, AA, AAA aus shared). Profil-Filterung (`wcag22-aa` = 55, `ech0059-v3` = 50) erfolgt erst nach dem Abruf.
- Echte Fixtures pro Level: `non-text-content.html` (1.1.1, Level A), `contrast-minimum.html` (1.4.3, Level AA), `three-flashes.html` (2.3.2, Level AAA).
- `WCAG_22_AA_CRITERIA` in `fetching-wcag-source/src/types.ts` gelöscht → Single Source of Truth in `shared/src/wcag/criteria-registry.ts` (`getAllWCAG22CriterionIds()`).
- `test.fails` Tests durch reguläre Tests ersetzt (Sollverhalten nun implementiert).
- AAA-Test für 2.3.2 wieder hergestellt (SOLL-LEVEL-AAA).

### 11.4 Unbekannte Kriterien (9.9.9) — **BEHOBEN**

| Aspekt | Verhalten |
|--------|-----------|
| **Bibliothek** (`fetchSingleCriterion`) | Wirft `WcagSourceError.criterionNotFound('9.9.9', '2.2')` |
| **MCP-Tool** (`fetchCriterionTool`) | Gibt `isError: true` mit `{ error: 'Criterion not found: 9.9.9', code: 'CRITERION_NOT_FOUND' }` zurück |
| **Eval** | Prüft: `rejects.toThrow(/Criterion not found: 9\.9\.9/)` |

### 11.5 Zod-Validierung in MCP-Tools — **BEHOBEN**

| Tool | Verhalten bei ungültigem Input (z. B. `criterion: 'invalid'`) |
|------|--------------------------------------------------------------|
| Alle MCP-Tools | Fangen `ZodError` ab, geben `isError: true` mit `{ error: 'Invalid input', details: ... }` zurück |
| Keine Exception nach außen | Entspricht MCP SEP-1303 |

### 11.6 Q-05-05 Negativ-Fixture (accessible-cli-output) — **NEU**

- **Q-05-05**: CLI-Output mit Emoji/Spinner/ALL CAPS → `passed=false`, `errors>0`, konkrete Regel-IDs, `autoFixable=true` für sichere Regeln.
- **Q-05-06**: Leere Datei → graceful handling: `passed=true`, `errors=0` (ehemals Q-05-05).

### 11.7 B5-04 Mutationsnachweis — **AKTUALISIERT**

- Mutation an der **Eingabeprüfung** (Entfernung der `type`-Prüfung), nicht am Meldungstext.
- Test prüft: ungültige Eingabe → erwartete Fehlermeldung `"CodeToTestsGenerator expects CodeInput"`.

### 11.8 advising-a11y-obligations = **B11** (nicht B3)

- Baustein-Nummer korrigiert: `advising-a11y-obligations` ist **B11** (Legal/Compliance).

### 11.9 fetching-wcag-source Dependency Resolution — **BEHOBEN**

- `verifyToolkit` importiert `WCAG_CRITERIA` und `getCriteriaByProfile` nun aus `@bit-a11y/a11y-quality-shared` statt `@bit-a11y/a11y-quality`.
- Vermeidet zirkuläre Abhängigkeit.

### 11.10 Korrektur: BehiG Art. 14 Kontext (2026-12-06)

**Fehler**: In der vorherigen Statusmeldung wurde fälschlich behauptet, der Kontext für BehiG Art. 14 stamme aus der abgerufenen Fedlex-Seite. Tatsächlich war die Fedlex-Seite (SPA) im initialen HTML **leer** — kein "Art. 14", kein "von Menschen mit Behinderungen", keine SR-Nummer im HTML enthalten.

**Richtig**: Fedlex-Seiten sind JavaScript-rendered (SPA). Der initiale HTML-Response enthält nur das App-Shell-Markup. Der tatsächliche Gesetzestext wird clientseitig nachgeladen. `verify-legal` erkennt dies korrekt als **JS-RENDERED (ungeprüft)**.

**Konsequenz**: Fedlex-Einträge (SR 151.3, 151.31, 172.019) können **nur** über lokale PDF-Fixtures (`localPdfPath`, `localPdfSha256`, `localPdfRetrievedAt`) verifiziert werden, nicht über HTML-Abruf.