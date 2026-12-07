# Skill → Baustein Mapping

| Skill | Covers Bausteine | Notes |
|-------|-------------------|----------|
| `writing-a11y-tests` | **B1**, **B5** | B1: Komponentenanalyse (testbedarf.json). B5: Test-Generierung aus Code. |
| `checking-screen-reader-support` | **B4** | SR-Regression mit Guidepup (VoiceOver, NVDA, Orca exp.). |
| `writing-manual-sr-scripts` | **B7** | Manuelle SR-Testskripts aus journey.json / testbedarf.json. |
| `recording-a11y-results` | **B8**, **B9** | B8: compare runs (diff). B9: coverage matrix. |
| `explaining-a11y-results` | **B10** | Erklären, Berichte, Barrierefreiheitserklärung. |
| `validating-a11y-output` | (kein direkter B-Baustein) | Querschnitts-Validierung: Q-01 bis Q-07, Output-Schema. |
| `advising-a11y-obligations` | **B11** | Law, ethics, limits with Fedlex evidence. |
| `auditing-accessibility` | **B3**, **B13** | B3: orchestrate automatic checks. B13: story+component → testplan.json (optional). |
| `fetching-wcag-source` | (no direct Baustein) | Provides authoritative SC data for Q-01, profiles, versioning. |
| `accessible-cli-output` | (kein direkter B-Baustein) | Querschnitt: Q-05 Umsetzung (Textlabels, keine Spinner, Summary am Ende). |
| `accessible-story-writer` | **B2** | Story-Analyse → journey.json (ACs, Journeys, Critical Flows). |

---

## Fehlende Bausteine

| Baustein | Status | Vorschlag |
|----------|--------|-----------|
| **B12** check PDF | Not implemented | New skill `checking-pdf-accessibility` (veraPDF + PAC note) |

---

## Querschnitts-Skills (keine eigenen Bausteine, aber Q-Anforderungen)

| Skill | Satisfies |
|-------|---------|
| `validating-a11y-output` | Q-01, Q-03, Q-04, Q-05, Q-07 (Validierung aller Outputs) |
| `fetching-wcag-source` | Q-01, Q-02 (authoritative SC-Daten, Profile, Versionen) |
| `accessible-cli-output` | Q-05 (CLI output rules for all skills) |

---

## Next step: fill in capability cards for every skill

For each of the 11 skills: fully fill in the card from Section 2 of the concept doc.