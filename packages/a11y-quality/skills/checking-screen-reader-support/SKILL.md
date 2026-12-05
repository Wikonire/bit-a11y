# Skill: checking-screen-reader-support

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/a11y-quality

---

## Purpose

Runs **real screen reader regression tests** (Tier 3):
- **NVDA** on Windows (via Guidepup)
- **VoiceOver** on macOS (via Guidepup)

Compares `spokenPhraseLog` against baselines, checks role/name/state, documents per combination + version.

---

## Triggers

| Trigger | Frequency | Environment |
|---------|-----------|-------------|
| **Nightly CI** | Daily (02:00 UTC) | macOS 14/15 + Windows 2022/2025 |
| **Pre-Release** | Before each release | Same Matrix |
| **Manual** | On demand | Local / CI |

---

## Capabilities

### 1. Use Guidepup Fixtures
- `voiceOverTest` (macOS) – controls VoiceOver via AppleScript
- `nvdaTest` (Windows) – controls NVDA via COM/Automation
- Both return `spokenPhraseLog` array

### 2. Snapshot Comparison
- **One snapshot per SR + version + OS**
- Comparison: role, name, state (not exact wording)
- Metadata stored: SR version, OS version, browser version, commit

### 3. ARIA-AT Cross-Reference
- Checks against [W3C APG Support Tables](https://www.w3c.org/WAI/ARIA/apg/about/at-support-tables)
- Documents: Supported / Partial / Not supported per pattern

### 4. CI Integration
- GitHub Action `guidepup/setup-action` for environment setup
- Matrix: macOS 14/15 (VoiceOver), Windows 2022/2025 (NVDA)
- TCC/SIP check on macOS – warning if permissions missing

### 5. EARL Output
- `mode: "screenreader"`
- Assertions per element: role, name, state, announcement
- `testedBy`: `{ name: "NVDA", version: "2024.1", type: "Software" }`

---

## Test Matrix

| Screenreader | OS | Browser | Guidepup Fixture | Status |
|--------------|-----|---------|------------------|--------|
| VoiceOver | macOS 14 (Sonoma) | Safari | `voiceOverTest` | ✅ |
| VoiceOver | macOS 15 (Sequoia) | Safari | `voiceOverTest` | ✅ |
| VoiceOver | macOS 15 (Sequoia) | Chrome | `voiceOverTest` | ✅ |
| NVDA | Windows 2022 | Chrome | `nvdaTest` | ✅ |
| NVDA | Windows 2022 | Edge | `nvdaTest` | ✅ |
| NVDA | Windows 2025 | Chrome | `nvdaTest` | ✅ |
| NVDA | Windows 2025 | Edge | `nvdaTest` | ✅ |

**Not automated (manual tests):**
- JAWS (Windows) – no Guidepup support
- TalkBack (Android) – no Guidepup support
- VoiceOver iOS – no Guidepup support

---

## Snapshot Strategy

```yaml
# snapshots/sr/button-primary-nvda-2024.1.yml
screenreader: nvda
version: "2024.1"
os: "Windows 2022"
browser: "chrome"
commit: "abc123"
element:
  selector: "button.primary"
  role: "button"
  name: "Submit"
  state: "enabled"
spokenPhraseLog:
  - "Submit, button"
  - "Press enter to activate"
```

### Release Process
1. Test runs, generates new `spokenPhraseLog`
2. Diff against baseline
3. **Check role/name/state only** (not exact wording)
4. On change: **Manual review** by SR user
4. Update baseline after approval

---

## Eingaben

```typescript
interface SRCheckInput {
  urls: string[];                    // Zu testende URLs
  selectors: string[];               // Zu prüfende Elemente
  matrix?: SRMatrixConfig;           // Optional: custom matrix
  baselineDir?: string;              // Baseline-Verzeichnis
}

interface SRMatrixConfig {
  screenreaders: ('nvda' | 'voiceover')[];
  os: ('macos-14' | 'macos-15' | 'windows-2022' | 'windows-2025')[];
  browsers: ('chrome' | 'edge' | 'safari')[];
}
```

---

## Outputs

| Datei | Inhalt |
|-------|--------|
| `sr-results/<sr>-<os>-<browser>-<timestamp>.json` | Rohes `spokenPhraseLog` + Metadaten |
| `sr-snapshots/<selector>-<sr>-<version>.yml` | Baseline Snapshots |
| `sr-diff-<timestamp>.md` | Diff-Report (neue/geänderte/entfernte Ansagen) |
| `earl-reports/earl-sr-<runId>.json` | EARL Report mit `mode: "screenreader"` |
| `apg-support-check-<timestamp>.json` | APG Support Table Abgleich |

---

## Beispiel-Output (Diff)

```markdown
# Screenreader Diff Report – 2024-12-05

## NVDA 2024.1 / Windows 2022 / Chrome

### 🔴 Regression: button.primary
**Baseline:** "Absenden, Button"
**Current:**  "Button, Absenden"
**Change:**   Wortreihenfolge geändert
**Impact:**   Rolle/Name/Zustand identisch – **OK** (nur Formulierung)

### 🟢 Fixed: nav.main a[href="/login"]
**Baseline:** "Link, Anmelden"
**Current:**  "Anmelden, Link"
**Change:**   Wortreihenfolge korrigiert
**Status:**   Erwartete Änderung nach APG Pattern

### 🟡 New: dialog.confirm
**Element:**  Neuer Bestätigungsdialog
**Spoken:**   "Bestätigen, Dialog, Schließen Button, Bestätigen Button"
**Status:**   Neu – Baseline erstellen nach Review
```

---

## Abhängigkeiten

| Package | Zweck |
|---------|-------|
| `@guidepup/playwright` | `voiceOverTest`, `nvdaTest` fixtures |
| `@guidepup/setup` | GitHub Action für CI-Setup |
| `playwright` | Browser-Automatisierung |
| `@bit-a11y/a11y-quality` | EARL, WCAG Criteria, APG Tables |

---

## CI-Konfiguration (GitHub Actions)

```yaml
# .github/workflows/sr-regression.yml
name: Screenreader Regression
on:
  schedule:
    - cron: '0 2 * * *'  # Daily 02:00 UTC
  workflow_dispatch:

jobs:
  sr-regression:
    strategy:
      matrix:
        os: [macos-14, macos-15, windows-2022, windows-2025]
        include:
          - os: macos-14
            sr: voiceover
            browser: safari
          - os: macos-15
            sr: voiceover
            browser: safari
          - os: windows-2022
            sr: nvda
            browser: chrome
          - os: windows-2025
            sr: nvda
            browser: chrome
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: guidepup/setup-action@v0.23.0
      - run: npx tsx scripts/run-sr-checks.ts --matrix=${{ toJson(matrix) }}
```

---

## TCC/SIP auf macOS (Wichtig!)

> Guidepup benötigt Zugriff auf macOS Datenschutzdatenbank (TCC).
> Bei SIP (System Integrity Protection) kann Automatisierung unzuverlässig werden.
> **CI-Check:** `guidepup/setup-action` warnt, wenn TCC nicht konfigurierbar.
> **Workaround:** `tccutil reset ScreenCapture` in CI, oder dedizierte macOS-Runner mit vorbereitetem Profil.

---

## Referenzen

- [Guidepup Playwright](https://www.npmjs.com/package/@guidepup/playwright) – Fixtures & API
- [Guidepup Setup](https://unpkg.com/@guidepup/setup@0.23.0/README.md) – CI Action
- [APG Support Tables](https://www.w3.org/WAI/ARIA/apg/about/at-support-tables) – SR-Support Matrix
- [Methodology](../references/methodology.md) – Drei-Ebenen-Modell
- [Limits](../references/limits.md) – SR-Limitationen, TCC/SIP

---

## Grenzen

> **Nur NVDA + VoiceOver (macOS).** JAWS, TalkBack, VoiceOver iOS **nicht** automatisierbar – erfordern manuelle Tests.

> **Kein exakter Wortlaut normativ.** APG Support Tables schreiben bewusst keine exakte Formulierung vor. Prüfen: **Rolle, Name, Zustand**.

> **SR-Versionen ändern Ansagen.** Ein Versionswechsel kann Snapshot ändern ohne Code-Änderung. **Version in Metadaten speichern**, Baseline erst nach Review freigeben.