---
name: checking-screen-reader-support
description: Designed for screen reader regression tests with Guidepup fixtures. Current implementation reports not_run for SR execution and requires PR review approval for baselines.
---
# Skill: checking-screen-reader-support

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/checking-screen-reader-support

---

## Purpose

Designed for **real screen reader regression tests** (Regression AT Tests). Current implementation status: `run_sr_checks` is unregistered, the CLI reports `not_run` and exits non-zero, no real SR tests are executed yet:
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
- Planned: checks against [W3C APG Support Tables](https://www.w3.org/WAI/ARIA/apg/about/at-support-tables); currently the APG report is an empty placeholder

### 4. CI Integration
- GitHub Action `guidepup/setup-action` for environment setup
- Matrix: macOS 14/15 (VoiceOver), Windows 2022/2025 (NVDA)
- TCC/SIP check on macOS is not implemented in the skill code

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
| NVDA | Windows 2022 | Edge | `nvdaTest` | Not in generated CI workflow |
| NVDA | Windows 2025 | Chrome | `nvdaTest` | ✅ |
| NVDA | Windows 2025 | Edge | `nvdaTest` | Not in generated CI workflow |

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
  selectors: string[];               // elements to check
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
| `sr-diff-<timestamp>.md` | Diff report (new/changed/removed announcements) |
| `earl-reports/earl-sr-<runId>.json` | EARL Report mit `mode: "screenreader"` |
| `apg-support-check-<timestamp>.json` | Planned APG support report (empty placeholder) |

---

## Beispiel-Output (Diff)

```markdown
# Screenreader Diff Report – 2024-12-05

## NVDA 2024.1 / Windows 2022 / Chrome

### 🔴 Regression: button.primary
**Baseline:** "Absenden, Button"
**Current:**  "Button, Absenden"
**Change:**   word order changed
**Impact:**   Rolle/Name/Zustand identisch – **OK** (nur Formulierung)

### 🟢 Fixed: nav.main a[href="/login"]
**Baseline:** "Link, Anmelden"
**Current:**  "Anmelden, Link"
**Change:**   Wortreihenfolge korrigiert
**Status:**   Erwartete Änderung nach APG Pattern

### 🟡 New: dialog.confirm
**Element:**  New confirmation dialog
**Spoken:**   "Bestätigen, Dialog, Schließen Button, Bestätigen Button"
**Status:**   Neu – Baseline erstellen nach Review
```

---

## Dependencies

| Package | Zweck |
|---------|-------|
| `@guidepup/playwright` | `voiceOverTest`, `nvdaTest` fixtures |
| `@guidepup/setup` | GitHub Action for CI setup |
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
      - run: npx tsx skills/checking-screen-reader-support/src/core/cli.ts --matrix=${{ toJson(matrix) }}
```

---

## TCC/SIP auf macOS (Wichtig!)

> Guidepup needs access to the macOS privacy database (TCC).
> With SIP (system integrity protection) automation may become unreliable.
> **CI check:** `guidepup/setup-action` warns when TCC cannot be configured.
> **Workaround:** `tccutil reset ScreenCapture` in CI, or dedicated macOS runners with a prepared profile.

---

## Referenzen

- [Guidepup Playwright](https://www.npmjs.com/package/@guidepup/playwright) – Fixtures & API
- [Guidepup Setup](https://unpkg.com/@guidepup/setup@0.23.0/README.md) – CI Action
- [APG Support Tables](https://www.w3.org/WAI/ARIA/apg/about/at-support-tables) – SR-Support Matrix
- [Methodology](../../references/methodology.md) – Drei-Ebenen-Modell
- [Limits](../../references/limits.md) – SR-Limitationen, TCC/SIP

---

## Grenzen

> **Nur NVDA + VoiceOver (macOS).** JAWS, TalkBack, VoiceOver iOS **nicht** automatisierbar – erfordern manuelle Tests.

> **Implementation status:** the CLI currently exits with `not_run`; baselines require approval through a protected PR review, not a local boolean flag.
>
> **No exact wording is normative.** APG support tables deliberately do not mandate exact phrasing. Check: **role, name, state**.

> **SR versions change announcements.** A version change can change the snapshot without code changes. **Store the version in the metadata**, release the baseline only after review.