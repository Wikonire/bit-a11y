# ACT rules reference for seeded pages

> Quelle: W3C ACT Rules (https://github.com/w3c/act-rules) — Commit-SHA: `1255390731136befaf5935642af5e53d778739df` (w3c/act-rules, main branch, Stand 2026-12-07)
> Every expected violation has an ACT rule reference. **Never store axe output as the target value.**
> Note: the commit SHA `49be47d` belongs to `w3c/wcag`, not `w3c/act-rules`.

---

## Page 1: Missing Alt Text (page-1-missing-alt.html)

| WCAG | ACT rule | Expected violation (axe-core) | Rationale |
|------|-----------|--------------------------------|------------|
| 1.1.1 | ACT-R1 (Image with no alt attribute) | 1 violation: `<img src="chart.png">` without alt | ACT-R1 checks img elements without alt attribute |
| 1.1.1 | ACT-R2 (Image with empty alt attribute) | 0 violations: `<img src="logo.png" alt="">` | axe-core 4.14 does not report empty alt on non-decorative images (limitation) |
| 1.1.1 | ACT-R3 (Image alt text not descriptive) | 0 violations: `<img src="diagram.png" alt="diagram">` | axe-core 4.14 does not check the descriptive quality of alt text |

**Note**: axe-core finds only the image without alt attribute (chart.png). The other two images have alt attributes (empty or “diagram”) and are not reported as violations.

---

## Page 2: Color Contrast (page-2-color-contrast.html)

| WCAG | ACT rule | Expected violation (axe-core) | Rationale |
|------|-----------|--------------------------------|------------|
| 1.4.3 | ACT-R4 (Text contrast) | 3 violations: .low-contrast text, .low-contrast-link link, .button-low button | ACT-R4 checks text contrast ≥ 4.5:1 (AA) for normal text |
| 1.4.3 | ACT-R5 (Placeholder contrast) | 0 violations | axe-core 4.14 does not check placeholder contrast by default |

**Bekannte axe-Abweichung**: axe-core `color-contrast` Regel kann False Positives bei Gradienten oder Pseudoklassen melden.

---

## Page 3: Keyboard Focus (page-3-keyboard-focus.html)

| WCAG | ACT rule | Expected violation (axe-core) | Rationale |
|------|-----------|--------------------------------|------------|
| 2.1.1 | ACT-R6 (Keyboard focus indicator) | 0 violations | The page has visible focus indicators (no violation) |
| 2.4.7 | ACT-R7 (Focus visible) | 0 violations | The page has visible focus indicators (no violation) |
| 2.4.1 | ACT-R8 (Bypass blocks) | 0 violations | Skip link is present and functional |

**Note**: this page is correctly implemented for focus navigation — axe-core rightly reports 0 violations.

---

## Page 4: Heading Structure (page-4-heading-structure.html)

| WCAG | ACT rule | Expected violation (axe-core) | Rationale |
|------|-----------|--------------------------------|------------|
| 1.3.1 | ACT-R9 (Heading order) | 0 violations | Heading hierarchy is logical (h1 → h2 → h3) |
| 1.3.1 | ACT-R10 (Role heading) | 0 violations | No ARIA heading without a corresponding h-tag |
| 1.3.1 | ACT-R11 (Section heading) | 0 violations | Sections have correct heading levels |

**Note**: this page has a correct heading structure — axe-core rightly reports 0 violations.

---

## Page 5: Forms and Landmarks (page-5-forms-landmarks.html)

| WCAG | ACT rule | Expected violation (axe-core) | Rationale |
|------|-----------|--------------------------------|------------|
| 1.3.1 | ACT-R12 (Landmark regions) | 0 violations | Landmarks (main, nav, aside, footer) are present |
| 3.3.2 | ACT-R13 (Form field label) | 0 violations | Email field has label via `<label>` |
| 4.1.2 | ACT-R14 (Name role value) | 1 violation: `<select name="land">` without accessible name | ACT-R14 checks name/role/value for UI components — select is missing its label |

---

## Page 6: Language and Title (page-6-language-title.html)

| WCAG | ACT rule | Expected violation (axe-core) | Rationale |
|------|-----------|--------------------------------|------------|
| 3.1.1 | ACT-R15 (Page language) | 1 violation: html element without lang attribute | ACT-R15 checks the main page language |
| 3.1.1 | ACT-R16 (Part language) | 0 violations | blockquote has lang attribute for foreign-language content |
| 2.4.2 | ACT-R17 (Page titled) | 1 violation: title element empty | ACT-R17 checks for a meaningful page title |
| 1.4.10 | ACT-R18 (Reflow viewport) | 1 violation: `user-scalable=no` in viewport meta | ACT-R18 checks zoom capability up to 200% |

---

## Summary of expected violations per page (axe-core 4.14)

| Page | WCAG criteria | Expected violations total |
|-------|----------------|---------------------------|
| 1 | 1.1.1 | 1 |
| 2 | 1.4.3 | 3 |
| 3 | 2.1.1, 2.4.7, 2.4.1 | 0 |
| 4 | 1.3.1 | 0 |
| 5 | 1.3.1, 3.3.2, 4.1.2 | 1 |
| 6 | 3.1.1, 2.4.2, 1.4.10 | 3 |

**Total**: 8 expected violations across 6 pages, 6 different WCAG criteria (1.1.1, 1.4.3, 1.4.10, 2.4.2, 3.1.1, 4.1.2).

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

Tests do **not** read this reference at runtime. The expected values are **hardcoded** in the test file with a reference to this file (commit SHA). This guarantees determinism.

Änderungen an ACT-Regeln → neue Commit-SHA → Test aktualisieren → Mutationsnachweis wiederholen.