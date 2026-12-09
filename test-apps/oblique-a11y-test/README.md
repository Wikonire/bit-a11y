# Oblique A11y Test App

Testanwendung für @bit-a11y/a11y-quality Integrationstests mit Angular 22 + Oblique 16.

## Setup

```bash
cd test-apps/oblique-a11y-test
npm ci
npm run start  # Port 4200
```

## Technologie-Stack

- Angular 22.3 (Standalone Components, Signals, Zoneless)
- Oblique 16.0.5 (via ObliqueTestingModule für Test-Zwecke)
- Angular Material 22
- SCSS

## Injektierte Accessibility-Fehler (10)

| # | WCAG | Kategorie | Selektor | Beschreibung |
|---|------|-----------|----------|--------------|
| 1 | 1.1.1 | missing-alt | `img[src*="logo"]` | Informatives Bild ohne alt-Attribut |
| 2 | 1.3.1 | missing-label | `input[name="email"]` | E-Mail-Feld nur mit placeholder, kein Label |
| 3 | 1.4.3 | contrast | `button[style*="color: #666"]` | Button mit zu geringem Kontrast |
| 4 | 1.3.1 | table-structure | `table[mat-table]` | Tabelle ohne `<caption>` |
| 5 | 1.3.1 | form-structure | `input[name="taxYear"]` | Radio-Gruppe ohne fieldset/legend |
| 6 | 4.1.2 | missing-accessible-name | `button[mat-icon-button]:not([aria-label])` | Icon-Button (Print) ohne accessible name |
| 7 | 1.2.2 | missing-captions | `video` | Video ohne Untertitel/Track |
| 8 | 2.4.6 | non-descriptive-heading | `mat-card-title:has-text("Section")` | Nicht beschreibende Überschrift "Section" |
| 9 | 2.4.4 | ambiguous-link-text | `a:has-text("Read more")` | Mehrdeutiger Link-Text "Read more" |
| 10 | 2.4.1 | missing-skip-link | - | **Nicht injiziert** - Skip-Link ist vorhanden (Korrektur) |

## Bewusst korrekt implementiert

- Skip-Link (`<a href="#main-content" class="skip-link">`)
- Haupt-Landmarks (header/main/footer mit roles)
- Form-Labels (außer E-Mail-Feld absichtlich)
- ARIA-Attribute auf Oblique-Komponenten

## Evaluation

```bash
# Aus packages/a11y-quality/
npx tsx scripts/eval/eval-oblique-app.ts
```

Erwartete Detection-Rate: ~10-30% (axe-core Limitierung)

## Three-Tier Modell

| Tier | Tool | Frequenz | Erkennbarkeit |
|------|------|----------|---------------|
| 1 | axe-core + Playwright | Jeder Commit | ~30-50% (automatisch) |
| 2 | NVDA/VoiceOver/Orca via Guidepup | Nightly | ~70-80% (Screenreader) |
| 3 | Manuelle Tests mit bezahlten behinderten Experten | Pre-Release | 100% (inkl. kognitive, motorische Barrieren) |

## Bekannte Probleme

- ObliqueTestingModule statt ObliqueModule (vermeidet WINDOW Provider-Probleme in Lazy-Loaded Components)
- Doppelte Landmarks (app-root + app-a11y-test) → false positives in axe-core
- `mat-card-title:contains()` Selektoren funktionieren nicht in Playwright → Text-basierte Selektoren nötig