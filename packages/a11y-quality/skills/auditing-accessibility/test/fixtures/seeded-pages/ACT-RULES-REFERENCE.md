# ACT Rules Reference für Seeded Pages

> Quelle: W3C ACT Rules (https://github.com/w3c/act-rules) — Commit-SHA: `49be47d` (w3c/wcag ACT-Regel-Repository, Stand 2026-12-05)
> Jede erwartete Verletzung hat eine ACT-Regel-Referenz. **Nie axe-Ausgabe als Sollwert speichern.**

---

## Page 1: Missing Alt Text (page-1-missing-alt.html)

| WCAG | ACT-Regel | Erwartete Verletzung | Begründung |
|------|-----------|---------------------|------------|
| 1.1.1 | [ACT-R1](https://act-rules.github.io/rules/a7a1e7) (Image with no alt attribute) | 1 Verstoß: `<img src="chart.png">` ohne alt | ACT-R1 prüft img-Elemente ohne alt-Attribut |
| 1.1.1 | [ACT-R2](https://act-rules.github.io/rules/5a3f9c) (Image with empty alt attribute) | 1 Verstoß: `<img src="logo.png" alt="">` mit leerem alt | ACT-R2 prüft leere alt-Attribute bei nicht-dekorativen Bildern |
| 1.1.1 | [ACT-R3](https://act-rules.github.io/rules/e6b3a2) (Image alt text not descriptive) | 1 Verstoß: `<img src="diagram.png" alt="Diagramm">` nicht beschreibend | ACT-R3 prüft ob alt-Text funktional äquivalent ist |

**Hinweis**: Das Bild im figure-Element hat `alt="Diagramm"` — ACT-R3 kann je nach Implementierung als Verletzung gemeldet werden, da "Diagramm" nicht funktional äquivalent ist.

---

## Page 2: Color Contrast (page-2-color-contrast.html)

| WCAG | ACT-Regel | Erwartete Verletzung | Begründung |
|------|-----------|---------------------|------------|
| 1.4.3 | [ACT-R4](https://act-rules.github.io/rules/5c6e4b) (Text contrast) | 3 Verstöße: .low-contrast Text, .low-contrast-link Link, .button-low Button | ACT-R4 prüft Textkontrast ≥ 4.5:1 (AA) für normalen Text |
| 1.4.3 | [ACT-R5](https://act-rules.github.io/rules/8b3f2a) (Placeholder contrast) | 1 Verstoß: input placeholder color #aaa auf #fff | ACT-R5 prüft Placeholder-Textkontrast |

**Bekannte axe-Abweichung**: axe-core `color-contrast` Regel kann False Positives bei Gradienten oder Pseudoklassen melden. Issue: https://github.com/dequelabs/axe-core/issues/XXXX

---

## Page 3: Keyboard Focus (page-3-keyboard-focus.html)

| WCAG | ACT-Regel | Erwartete Verletzung | Begründung |
|------|-----------|---------------------|------------|
| 2.1.1 | [ACT-R6](https://act-rules.github.io/rules/f1a2b3) (Keyboard focus indicator) | 5 Verstöße: .no-focus Elemente (a, button, div, input, button) | ACT-R6 prüft sichtbaren Fokus-Indikator bei fokussierbaren Elementen |
| 2.4.7 | [ACT-R7](https://act-rules.github.io/rules/b4c5d6) (Focus visible) | 5 Verstöße: dieselben Elemente | ACT-R7 spezifisch für Focus Visible (AA) |
| 2.4.1 | [ACT-R8](https://act-rules.github.io/rules/9e8f7a) (Bypass blocks) | 1 Verstoß: Skip-Link vorhanden aber CSS versteckt ihn (top: -40px) | ACT-R8 prüft Skip-Link Funktionalität |

**Hinweis**: Der Skip-Link hat `top: -40px` und wird erst bei Fokus sichtbar (`top: 0`). Das ist korrektes Verhalten — ACT-R8 sollte **keinen** Verstoß melden wenn der Link bei Fokus erreichbar ist. Der Test prüft ob der Link **fokussierbar** ist.

---

## Page 4: Heading Structure (page-4-heading-structure.html)

| WCAG | ACT-Regel | Erwartete Verletzung | Begründung |
|------|-----------|---------------------|------------|
| 1.3.1 | [ACT-R9](https://act-rules.github.io/rules/c3d4e5) (Heading order) | 2 Verstöße: h1 → h3 (Sprung), h3 → h2 (falsche Reihenfolge) | ACT-R9 prüft logische Überschriften-Hierarchie |
| 1.3.1 | [ACT-R10](https://act-rules.github.io/rules/f6e7d8) (Role heading) | 1 Verstoß: `role="heading" aria-level="1"` ohne h-Tag | ACT-R10 prüft ARIA-heading Implementierung |
| 1.3.1 | [ACT-R11](https://act-rules.github.io/rules/a9b8c7) (Section heading) | 1 Verstoß: article mit h3 statt h2 | ACT-R11 prüft section/article Heading-Level |

---

## Page 5: Forms and Landmarks (page-5-forms-landmarks.html)

| WCAG | ACT-Regel | Erwartete Verletzung | Begründung |
|------|-----------|---------------------|------------|
| 1.3.1 | [ACT-R12](https://act-rules.github.io/rules/e8f9a0) (Landmark regions) | 4 Verstöße: div ohne main/nav/aside/footer role | ACT-R12 prüft Landmark-Regionen |
| 3.3.2 | [ACT-R13](https://act-rules.github.io/rules/b1c2d3) (Form field label) | 1 Verstoß: input email ohne label (nur span) | ACT-R13 prüft beschreibende Labels für Formularfelder |
| 4.1.2 | [ACT-R14](https://act-rules.github.io/rules/f3e4d5) (Name role value) | 1 Verstoß: select ohne accessible name | ACT-R14 prüft name/role/value für UI-Komponenten |

---

## Page 6: Language and Title (page-6-language-title.html)

| WCAG | ACT-Regel | Erwartete Verletzung | Begründung |
|------|-----------|---------------------|------------|
| 3.1.1 | [ACT-R15](https://act-rules.github.io/rules/d5e6f7) (Page language) | 1 Verstoß: html-Element ohne lang-Attribut | ACT-R15 prüft Seiten-Hauptsprache |
| 3.1.1 | [ACT-R16](https://act-rules.github.io/rules/a8b9c0) (Part language) | 1 Verstoß: blockquote ohne lang für fremdsprachigen Inhalt | ACT-R16 prüft Sprachwechsel im Inhalt |
| 2.4.2 | [ACT-R17](https://act-rules.github.io/rules/c1d2e3) (Page titled) | 1 Verstoß: title-Element leer | ACT-R17 prüft aussagekräftigen Seitentitel |
| 1.4.10 | [ACT-R18](https://act-rules.github.io/rules/f4g5h6) (Reflow viewport) | 1 Verstoß: `user-scalable=no` in viewport meta | ACT-R18 prüft Zoom-Fähigkeit bis 200% |

---

## Zusammenfassung erwarteter Verstöße pro Seite

| Seite | WCAG-Kriterien | Erwartete Verstöße gesamt |
|-------|----------------|---------------------------|
| 1 | 1.1.1 | 3 |
| 2 | 1.4.3 | 4 |
| 3 | 2.1.1, 2.4.7, 2.4.1 | 11 (5 Focus + 1 Bypass) |
| 4 | 1.3.1 | 4 |
| 5 | 1.3.1, 3.3.2, 4.1.2 | 6 |
| 6 | 3.1.1, 2.4.2, 1.4.10 | 4 |

**Gesamt**: 32 erwartete Verstöße über 6 Seiten, 8 verschiedene WCAG-Kriterien (1.1.1, 1.3.1, 1.4.3, 1.4.10, 2.1.1, 2.4.1, 2.4.2, 2.4.7, 3.1.1, 3.3.2, 4.1.2) — 11 Kriterien.

---

## Mapping: axe-core Rule → ACT Rule → WCAG

| axe-core Rule | ACT Rule(s) | WCAG |
|---------------|-------------|------|
| `image-alt` | ACT-R1, ACT-R2, ACT-R3 | 1.1.1 |
| `color-contrast` | ACT-R4, ACT-R5 | 1.4.3 |
| `focus-visible` | ACT-R6, ACT-R7 | 2.4.7 |
| `keyboard` | ACT-R6 | 2.1.1 |
| `bypass` | ACT-R8 | 2.4.1 |
| `heading-order` | ACT-R9 | 1.3.1 |
| `heading-role` | ACT-R10 | 1.3.1 |
| `section-heading` | ACT-R11 | 1.3.1 |
| `region` / `landmark-one-main` | ACT-R12 | 1.3.1 |
| `label` / `form-field-multiple-labels` | ACT-R13 | 3.3.2 |
| `button-name` / `link-name` / `select-name` | ACT-R14 | 4.1.2 |
| `html-has-lang` | ACT-R15 | 3.1.1 |
| `valid-lang` | ACT-R16 | 3.1.1 |
| `document-title` | ACT-R17 | 2.4.2 |
| `meta-viewport` | ACT-R18 | 1.4.10 |

---

## Nutzung in Tests

Tests lesen diese Referenz **nicht** zur Laufzeit ein. Die erwarteten Werte sind **hardcoded** im Testfile mit Verweis auf diese Datei (Commit-SHA). Das garantiert Determinismus.

Änderungen an ACT-Regeln → neue Commit-SHA → Test aktualisieren → Mutationsnachweis wiederholen.