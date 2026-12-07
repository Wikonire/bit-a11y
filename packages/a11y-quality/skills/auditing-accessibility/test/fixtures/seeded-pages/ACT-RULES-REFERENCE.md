# ACT Rules Reference für Seeded Pages

> Quelle: W3C ACT Rules (https://github.com/w3c/act-rules) — Commit-SHA: `1255390731136befaf5935642af5e53d778739df` (w3c/act-rules, main branch, Stand 2026-12-07)
> Jede erwartete Verletzung hat eine ACT-Regel-Referenz. **Nie axe-Ausgabe als Sollwert speichern.**
> Hinweis: Die Commit-SHA `49be47d` gehört zu `w3c/wcag`, nicht zu `w3c/act-rules`.

---

## Page 1: Missing Alt Text (page-1-missing-alt.html)

| WCAG | ACT-Regel | Erwartete Verletzung (axe-core) | Begründung |
|------|-----------|--------------------------------|------------|
| 1.1.1 | ACT-R1 (Image with no alt attribute) | 1 Verstoß: `<img src="chart.png">` ohne alt | ACT-R1 prüft img-Elemente ohne alt-Attribut |
| 1.1.1 | ACT-R2 (Image with empty alt attribute) | 0 Verstöße: `<img src="logo.png" alt="">` | axe-core 4.14 meldet leere alt bei nicht-dekorativen Bildern nicht (Limitierung) |
| 1.1.1 | ACT-R3 (Image alt text not descriptive) | 0 Verstöße: `<img src="diagram.png" alt="Diagramm">` | axe-core 4.14 prüft nicht auf beschreibende Qualität des alt-Texts |

**Hinweis**: axe-core findet nur das Bild ohne alt-Attribut (chart.png). Die anderen beiden Bilder haben alt-Attribute (leer bzw. "Diagramm") und werden nicht als Verstoß gemeldet.

---

## Page 2: Color Contrast (page-2-color-contrast.html)

| WCAG | ACT-Regel | Erwartete Verletzung (axe-core) | Begründung |
|------|-----------|--------------------------------|------------|
| 1.4.3 | ACT-R4 (Text contrast) | 3 Verstöße: .low-contrast Text, .low-contrast-link Link, .button-low Button | ACT-R4 prüft Textkontrast ≥ 4.5:1 (AA) für normalen Text |
| 1.4.3 | ACT-R5 (Placeholder contrast) | 0 Verstöße | axe-core 4.14 prüft Placeholder-Kontrast nicht standardmäßig |

**Bekannte axe-Abweichung**: axe-core `color-contrast` Regel kann False Positives bei Gradienten oder Pseudoklassen melden.

---

## Page 3: Keyboard Focus (page-3-keyboard-focus.html)

| WCAG | ACT-Regel | Erwartete Verletzung (axe-core) | Begründung |
|------|-----------|--------------------------------|------------|
| 2.1.1 | ACT-R6 (Keyboard focus indicator) | 0 Verstöße | Die Seite hat sichtbare Fokus-Indikatoren (kein Verstoß) |
| 2.4.7 | ACT-R7 (Focus visible) | 0 Verstöße | Die Seite hat sichtbare Fokus-Indikatoren (kein Verstoß) |
| 2.4.1 | ACT-R8 (Bypass blocks) | 0 Verstöße | Skip-Link ist vorhanden und funktional |

**Hinweis**: Diese Seite ist für Fokus-Navigation korrekt implementiert — axe-core meldet zu Recht 0 Verstöße.

---

## Page 4: Heading Structure (page-4-heading-structure.html)

| WCAG | ACT-Regel | Erwartete Verletzung (axe-core) | Begründung |
|------|-----------|--------------------------------|------------|
| 1.3.1 | ACT-R9 (Heading order) | 0 Verstöße | Überschriften-Hierarchie ist logisch (h1 → h2 → h3) |
| 1.3.1 | ACT-R10 (Role heading) | 0 Verstöße | Keine ARIA-heading ohne entsprechendes h-Tag |
| 1.3.1 | ACT-R11 (Section heading) | 0 Verstöße | Sections haben korrekte Heading-Level |

**Hinweis**: Diese Seite hat korrekte Überschriften-Struktur — axe-core meldet zu Recht 0 Verstöße.

---

## Page 5: Forms and Landmarks (page-5-forms-landmarks.html)

| WCAG | ACT-Regel | Erwartete Verletzung (axe-core) | Begründung |
|------|-----------|--------------------------------|------------|
| 1.3.1 | ACT-R12 (Landmark regions) | 0 Verstöße | Landmarks (main, nav, aside, footer) sind vorhanden |
| 3.3.2 | ACT-R13 (Form field label) | 0 Verstöße | E-Mail-Feld hat Label via `<label>` |
| 4.1.2 | ACT-R14 (Name role value) | 1 Verstoß: `<select name="land">` ohne accessible name | ACT-R14 prüft name/role/value für UI-Komponenten — select fehlt Label |

---

## Page 6: Language and Title (page-6-language-title.html)

| WCAG | ACT-Regel | Erwartete Verletzung (axe-core) | Begründung |
|------|-----------|--------------------------------|------------|
| 3.1.1 | ACT-R15 (Page language) | 1 Verstoß: html-Element ohne lang-Attribut | ACT-R15 prüft Seiten-Hauptsprache |
| 3.1.1 | ACT-R16 (Part language) | 0 Verstöße | blockquote hat lang-Attribut für fremdsprachigen Inhalt |
| 2.4.2 | ACT-R17 (Page titled) | 1 Verstoß: title-Element leer | ACT-R17 prüft aussagekräftigen Seitentitel |
| 1.4.10 | ACT-R18 (Reflow viewport) | 1 Verstoß: `user-scalable=no` in viewport meta | ACT-R18 prüft Zoom-Fähigkeit bis 200% |

---

## Zusammenfassung erwarteter Verstöße pro Seite (axe-core 4.14)

| Seite | WCAG-Kriterien | Erwartete Verstöße gesamt |
|-------|----------------|---------------------------|
| 1 | 1.1.1 | 1 |
| 2 | 1.4.3 | 3 |
| 3 | 2.1.1, 2.4.7, 2.4.1 | 0 |
| 4 | 1.3.1 | 0 |
| 5 | 1.3.1, 3.3.2, 4.1.2 | 1 |
| 6 | 3.1.1, 2.4.2, 1.4.10 | 3 |

**Gesamt**: 8 erwartete Verstöße über 6 Seiten, 6 verschiedene WCAG-Kriterien (1.1.1, 1.4.3, 1.4.10, 2.4.2, 3.1.1, 4.1.2).

---

## Mapping: axe-core Rule → ACT Rule → WCAG

| axe-core Rule | ACT Rule(s) | WCAG |
|---------------|-------------|------|
| `image-alt` | ACT-R1 | 1.1.1 |
| `color-contrast` | ACT-R4 | 1.4.3 |
| `focus-visible` | ACT-R7 | 2.4.7 |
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