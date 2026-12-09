# Methodology – a11y-quality Toolkit

**Date:** 2026-12-05
**Version:** 1.0

---

## 1. Core Principles

### 1.1 Deterministic Scripts, Explanatory Skills
- **Scripts** (`scripts/`): Count, compare, write results. No LLM involvement.
- **Skills** (`skills/`): Explain, advise, generate tests. Read **only** EARL data.
- **Fact-Check** (`scripts/cli/fact-check.ts`): Validates every skill output against EARL.

### 1.2 Unified Data Format: EARL 1.0 JSON-LD
- All test paths (automated, manual, screen reader) write to the **same format**.
- No proprietary formats. Comparability across time, tools, teams guaranteed.
- Schema: W3C EARL 1.0 + extensions for tool versions, commit, screen reader config.

### 1.3 No Fabricated Facts
- Every number, rule ID, criterion in skill outputs **must exist in EARL**.
- Fact-check triggers: output is not delivered.

---

## 2. Test Types (Four-Test-Type Model)

| Test Type | Tool | Frequency | Purpose |
|-----------|------|-----------|---------|
| **Automated Test Generation** | axe-core + Playwright | Every commit (CI) | Automated WCAG checks, tab order, reflow |
| **Regression AT Tests** | Guidepup NVDA (Windows) + VoiceOver (macOS) + Orca | Nightly | Real screen readers, `spokenPhraseLog` snapshots |
| **Manual Dev Tests** | Developers (DoD + User Journey) | Per sprint/feature | Keyboard, zoom 200%, forms, headings, links, reduce motion, full flow |
| **Manual AT Tests** | Paid disabled experts (JAWS, TalkBack, VoiceOver iOS, etc.) | Per feature/release | Cognitive barriers, complex processes, assistive tech combos |

**Not automated:**
- JAWS, TalkBack, VoiceOver iOS – manual tests with paid experts; or employed with equal pay to non-disabled colleagues
- Cognitive barriers, complex processes – user journeys with affected users

---

## 3. Test Design

### 3.1 Two Input Types for `writing-a11y-tests`

| Input Type | Description | Output |
|------------|-------------|--------|
| **Code** | Component tests, Page Objects, selectors | Playwright tests, ARIA snapshots |
| **Journey** | User journeys (e.g., "Login, submit form, confirmation") | Playwright tests + Guidepup VSR steps |

Both produce the **same**: Playwright test files + EARL results.

### 3.2 ARIA Snapshots (Regression)
- `.aria.yml` via Playwright `ariaSnapshot()`
- **First snapshot only after manual approval** (no frozen bugs)
- For axe only fingerprint: `Rule-ID + Selector` (Playwright recommendation)

### 3.3 Screen Reader Snapshots (Regression)
- `spokenPhraseLog` via Guidepup Fixtures (`voiceOverTest`, `nvdaTest`)
- **One snapshot per SR + version + OS**
- Check: role, name, state (not exact wording)
- Metadata: SR version, OS version, browser version stored per run

---

## 4. Reporting & Audit (WCAG-EM 2.0)

### 4.1 Test Type per Criterion (Mandatory)
Each of the **58 WCAG 2.2 AA criteria** (50 from 2.1 + 8 new in 2.2) is assigned a test type:

| Test Type | EARL `mode` | Meaning |
|-----------|-------------|---------|
| `automatic` | `automatic` | Tool finds violations without human |
| `manual` | `manual` | Human checks (no tool available) |
| `screenreader` | `semiAuto` | Guidepup NVDA/VoiceOver |
| `cantTell` | `cantTell` | Tool cannot decide |
| `untested` | — | Not tested (flagged in audit) |

### 4.2 Audit Structure (Subagent `a11y-auditor`)
1. **Summary**: Conformance status (conformant / partially conformant / non-conformant)
2. **Detail per Criterion**: Test type, result, tool version, date, finding IDs
3. **Exceptions**: Documented `cantTell` / `untested` with justification
4. **Accessibility Statement**: Draft generated from EARL
5. **Feedback Mechanism**: Check for existence + accessibility

---

## 5. Data flows

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  writing-   │────▶│  recording- │────▶│ explaining- │
│  a11y-tests │     │ a11y-results│     │ a11y-results│
└─────────────┘     └──────┬──────┘     └──────┬──────┘
                           │                   │
                    ┌──────▼──────┐     ┌──────▼──────┐
                    │   EARL      │     │  fact-check │
                    │  (single    │     │  (validates)│
                    │   source)   │     └─────────────┘
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │diff-runs │ │coverage- │ │suppress- │
        │  .ts     │ │ matrix   │ │ register │
        └──────────┘ └──────────┘ └──────────┘
              │            │            │
              ▼            ▼            ▼
        ┌────────────────────────────────┐
        │     a11y-auditor (Subagent)    │
        │   WCAG-EM Report Generator     │
        └────────────────────────────────┘
```

---

## 7. Versioning & Reproducibility

| Artifact | Versioning |
|----------|------------|
| axe-core | Fixed in `package.json` (no `^`) |
| Playwright | Fixed in `package.json` |
| Guidepup | Fixed in `package.json` |
| Browser | CI Matrix: Chrome/Edge/Firefox/Safari latest |
| OS | CI Matrix: macOS 14/15, Windows 2022/2025 |
| Screenreader | NVDA latest stable, VoiceOver OS-bundled |
| EARL Report | Contains all versions, commit, branch, timestamp |

---

## 8. Quality Metrics (Evals)

| Metric | Target | Measurement |
|--------|--------|-------------|
| **ACT Precision** | ≥ 95% | W3C ACT Testcases |
| **ACT Recall** | ≥ 90% | W3C ACT Testcases |
| **Seeded Pages Detection** | ≥ 80% | GOV.UK 143-Error Page |
| **False Positive Rate** | ≤ 5% | ACT + Seeded |
| **Fact-Check Pass** | 100% | No fabricated rule IDs/numbers |
| **SR Snapshot Stability** | 0 Flaky | NVDA/VO over 5 runs |

---

## 9. Privacy & Ethics

- **Journey Tests**: No real accounts/PII – use test data
- **Screenshots**: Automatically blur on PII detection
- **Participation**: Screen reader users as paid professionals (not test subjects); or employed with equal pay to non-disabled colleagues
- **Compensation**: Fair, transparent, communicated upfront (W3C WAI, Scope)

---

## 10. Open Items / Future Work

- [ ] PDF/UA (PAC) Integration in EARL
- [ ] Cantonal legal situation (ZH, BE, VD, GE, TI) in `legal-ch-kantone.md`
- [ ] HERMES / Procurement requirements review (BIT-internal)
- [ ] W013 directive text fully integrate
- [ ] Mobile Testing (TalkBack, VoiceOver iOS) via Cloud Devices