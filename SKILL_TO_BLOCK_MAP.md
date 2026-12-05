# Skill → Baustein Mapping

| Skill | Enthält Bausteine | Hinweise |
|-------|-------------------|----------|
| `writing-a11y-tests` | **B1**, **B5** | B1: Komponentenanalyse (testbedarf.json). B5: Test-Generierung aus Code. |
| `checking-screen-reader-support` | **B4** | SR-Regression mit Guidepup (VoiceOver, NVDA, Orca exp.). |
| `writing-manual-sr-scripts` | **B7** | Manuelle SR-Testskripts aus journey.json / testbedarf.json. |
| `recording-a11y-results` | **B8**, **B9** | B8: Läufe vergleichen (diff). B9: Abdeckungsmatrix. |
| `explaining-a11y-results` | **B10** | Erklären, Berichte, Barrierefreiheitserklärung. |
| `validating-a11y-output` | (kein direkter B-Baustein) | Querschnitts-Validierung: Q-01 bis Q-07, Output-Schema. |
| `advising-a11y-obligations` | **B11** | Recht, Ethik, Grenzen mit Fedlex-Beleg. |
| `auditing-accessibility` | **B3**, **B13** | B3: Automatische Prüfung orchestrieren. B13: Story+Komponente→testplan.json (optional). |
| `fetching-wcag-source` | (kein direkter B-Baustein) | Liefert autoritative SC-Daten für Q-01, Profile, Versionierung. |
| `accessible-cli-output` | (kein direkter B-Baustein) | Querschnitt: Q-05 Umsetzung (Textlabels, keine Spinner, Summary am Ende). |
| `accessible-story-writer` | **B2** | Story-Analyse → journey.json (ACs, Journeys, Critical Flows). |

---

## Fehlende Bausteine

| Baustein | Status | Vorschlag |
|----------|--------|-----------|
| **B12** PDF prüfen | Nicht implementiert | Neuer Skill `checking-pdf-accessibility` (veraPDF + PAC-Hinweis) |

---

## Querschnitts-Skills (keine eigenen Bausteine, aber Q-Anforderungen)

| Skill | Erfüllt |
|-------|---------|
| `validating-a11y-output` | Q-01, Q-03, Q-04, Q-05, Q-07 (Validierung aller Outputs) |
| `fetching-wcag-source` | Q-01, Q-02 (authoritative SC-Daten, Profile, Versionen) |
| `accessible-cli-output` | Q-05 (CLI-Output-Regeln für alle Skills) |

---

## Nächster Schritt: Fähigkeitskarten für jeden Skill ausfüllen

Für jeden der 11 Skills: Karte aus Abschnitt 2 des Konzept-Docs vollständig ausfüllen.