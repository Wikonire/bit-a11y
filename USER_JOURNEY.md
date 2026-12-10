# @bit-a11y/a11y-quality — User Journey Overview

> **From: "Developer starts a project" → To: "Accessible product with legal compliance"**

---

## 🎬 Starting Point

**You are a frontend developer/team at BIT/FOITT (or Swiss public sector).**
You build a web application (Angular + Oblique Design System).
**Legal requirement:** WCAG 2.1 AA (eCH-0059 V3, W013, BehiG, DigiV).
**Your goal:** Ship accessible features — every sprint, every release — with evidence.

---

## 📦 Step 1: Install the Toolkit

```bash
# In your project root
npm install @bit-a11y/a11y-quality
# or as workspace package in monorepo
```

**What you get:**
- 10 MCP Skills (callable via AI agent or CLI)
- 9 CLI scripts (`run-checks`, `record-earl`, `fact-check`, etc.)
- 1 Schematic: `ci-cd` (generates complete CI/CD pipeline)
- 1 Subagent spec: `a11y-auditor` (end-to-end audit automation)
- Evaluation infrastructure (ACT rules, seeded pages, Oblique test app)

---

## 🛠️ Step 2: Generate CI/CD Pipeline (One-Time Setup)

```bash
npx @bit-a11y/ci-cd-schematic ci-cd
# Interactive prompts:
# - CI system: GitHub Actions / GitLab CI / Jenkins / all
# - Project name, repo URL, test URL
# - Automated Test Generation browsers, fail severity
# - Regression AT Tests nightly schedule
# - Manual Dev Tests journeys (all 7 mandatory)
# - Expert pool, min experts (≥2), compensation
```

**What gets generated in YOUR repo:**

| File | Purpose |
|------|---------|
| `.github/workflows/a11y-automated-test-generation.yml` | Runs on **every commit/PR** — axe + Playwright (Automated Test Generation) |
| `.github/workflows/a11y-regression-at-tests.yml` | Runs **nightly** — NVDA, VoiceOver, Orca via Guidepup (Regression AT Tests) |
| `.github/workflows/a11y-manual-dev-tests.yml` | **Manual trigger** per sprint/feature — 7 developer journeys |
| `.github/workflows/a11y-manual-at-tests.yml` | **Manual trigger** per feature/release — paid disabled experts |
| `scripts/a11y-triage.ts` | **Requirement gate** — run pre-commit/PR |
| `scripts/ci/manual-dev-tests-checklist.sh` | Interactive developer DoD checklist |
| `scripts/ci/manual-at-tests-contract.sh` | Expert contract + scheduling generator |
| `docs/a11y-ci-cd/a11y-dod.md` | Complete Test-Type Definition of Done |
| `docs/a11y-ci-cd/expert-onboarding.md` | Give to Manual AT Tests experts |
| `contracts/expert-contacts.json` | Your expert pool contacts |

**Add to your `package.json`** (from `scripts/package-json-scripts.json`):
```json
{
  "scripts": {
    "a11y:automated-test-generation": "...",
    "a11y:regression-at-tests:nvda": "...",
    "a11y:manual-dev-tests": "...",
    "a11y:manual-at-tests": "...",
    "a11y:triage": "..."
  }
}
```

---

## 🚦 Step 3: Requirement Engineering (Shift-Left)

**Before first line of code — for every story:**

```bash
npx tsx scripts/a11y-triage.ts story.md
```

**What it does:**
- Reads your user story (Markdown)
- Checks: Does it have accessibility acceptance criteria?
- Checks: Are personas with disabilities considered?
- **Blocks** the story if a11y ACs missing
- Suggests: "Add AC for keyboard navigation, screen reader labels, focus management"

**Result:** No story enters sprint without accessibility baked in.

---

## 🧪 Step 4: Development — Automated Test Generation (Every Commit)

**You push code → CI runs automatically:**

```yaml
# .github/workflows/a11y-automated-test-generation.yml triggers on push/PR
```

**What runs:**
- `axe-core` + Playwright against your test URL
- WCAG 2.2 AA tags: `wcag2aa`, `wcag21aa`
- Browsers: Chromium, Firefox, WebKit

**Pass criteria:**
- 0 Critical violations
- 0 High violations
- Medium/Low → documented in suppression register if accepted

**Artifacts you get:**
- `earl-automated-test-generation.json` — Machine-readable (EARL 1.0 JSON-LD)
- `reports/automated-test-generation/index.html` — Human-readable HTML report
- GitHub PR comment with summary

**Local equivalent:**
```bash
npm run a11y:automated-test-generation
# or
npx tsx packages/a11y-quality/scripts/cli/run-checks.ts \
  --url http://localhost:4200/a11y-test \
  --output earl-automated-test-generation.json
```

---

## 🌙 Step 5: Nightly — Regression AT Tests (Screen Reader Regression)

**Runs automatically at 02:00 UTC (configurable):**

| Runner | Screen Reader | Browser |
|--------|---------------|---------|
| `windows-latest` | NVDA 2024 | Chrome |
| `macos-latest` | VoiceOver (macOS 14+) | Safari |
| `ubuntu-latest` | Orca (Ubuntu 24.04) | Firefox |

**What runs:**
- Guidepup fixtures: `nvdaTest`, `voiceOverTest`, `orcaTest`
- Journeys: keyboard, forms, headings, links, navigation
- **Baseline comparison** — spoken output vs approved baseline

**Pass criteria:**
- 0 regressions vs approved baselines
- Semantic changes flagged for review; formulation changes auto-approved

**Artifacts:**
- `earl-regression-at-tests-{sr}.json` per screen reader
- `baseline-report-{sr}.json` — diff details
- `reports/regression-at-tests/{sr}/` — HTML reports

**If intentional change:**
```bash
npx tsx packages/a11y-quality/skills/checking-screen-reader-support/src/cli.ts approve \
  --sr nvda --report baseline-report-nvda.json
```

---

## 👨‍💻 Step 6: Sprint End — Manual Dev Tests (Developer DoD)

**Manual trigger per feature (you run it):**

```bash
npm run a11y:manual-dev-tests -- --feature "contact-form" --sprint "42"
# or via GitHub Actions workflow_dispatch
```

**You test 7 MANDATORY user journeys:**

| # | Journey | What You Verify |
|---|---------|-----------------|
| 1 | **Keyboard-only** | Tab, Shift+Tab, Enter, Space, Arrows, Escape — complete feature |
| 2 | **Zoom 200%** | Content reflows, no horizontal scroll (WCAG 1.4.10) |
| 3 | **Forms** | Labels, required indicators, error messages, `aria-live`, focus mgmt |
| 4 | **Headings** | Logical hierarchy (h1→h6), no skipped levels, descriptive |
| 5 | **Links** | Descriptive text, no "click here"/"read more" without context |
| 6 | **Reduce Motion** | Respects `prefers-reduced-motion`, no auto-play >5s |
| 7 | **Full Flow** | End-to-end critical user journey entry→goal |

**Tool support:**
- Interactive checklist: `./scripts/ci/manual-dev-tests-checklist.sh`
- Generates `earl-manual-dev-tests.json` with evidence
- Documents pass/fail per journey

**Pass criteria:** All 7 journeys PASS — evidence captured (screenshots, notes, EARL)

---

## 🎯 Step 7: Release — Manual AT Tests (Paid Disabled Experts) **MANDATORY**

**Cannot be skipped, delayed, or waived. Per Feature AND Per Release.**

```bash
npm run a11y:manual-at-tests -- --feature "contact-form" --release "v2.1.0"
# Generates contract, schedules experts
```

**What happens:**

1. **Contract generated** (`contracts/expert-contact-form-v2.1.0.md`)
   - 8 mandatory expert journeys
   - Minimum 2 experts, ≥2 disability types
   - Fair compensation, own devices, flexible scheduling
   - SLA: 20 business days max

2. **You schedule experts** (internal or external agency)
   - Screen reader + Braille user
   - Motor impairment user (voice/switch control)
   - …or other disability types

3. **Experts test on their own devices** with their preferred AT
   - They document barriers in `barrier-template.md` format
   - Each barrier: WCAG criterion, severity, reproduction, impact, remediation

4. **Deliverables per expert:**
   - EARL report (machine-readable)
   - Barrier documentation (human-readable)
   - Signed DoD sign-off (digital signature)
   - Optional: session recording (with consent)

5. **You remediate** Critical/High barriers
   - Update accessibility statement
   - Prioritize remediation roadmap by legal basis

**Pass criteria:**
- All experts completed testing
- All Critical/High barriers remediated OR mitigation documented
- Signed DoD from ALL experts
- Merged EARL attached to release

---

## 📊 Step 8: Continuous Evidence & Reporting

**Every test type produces EARL 1.0 JSON-LD — Single Source of Truth:**

| Test Type | EARL File | Use Case |
|-----------|-----------|----------|
| Automated Test Generation | `earl-automated-test-generation.json` | CI gate, PR comments |
| Regression AT Tests | `earl-regression-at-tests-{sr}.json` | Regression tracking, baseline mgmt |
| Manual Dev Tests | `earl-manual-dev-tests.json` | Sprint DoD evidence |
| Manual AT Tests | `earl-manual-at-tests.json` | Release gate, legal compliance |

**Fact-check everything:**
```bash
npx tsx packages/a11y-quality/scripts/cli/fact-check.ts --earl earl-automated-test-generation.json
```
- Validates ALL claims against EARL data
- Flags uncheckable claims (hallucination detection)

**Generate reports:**
```bash
npx tsx packages/a11y-quality/scripts/cli/record-earl.ts report \
  --input earl-automated-test-generation.json --output-dir reports/automated-test-generation --format html,json
```

**Explain results (fact-checked):**
```bash
npx tsx packages/a11y-quality/scripts/explain-results.ts --earl earl-automated-test-generation.json
```

---

## 📋 Step 9: Transparency & Legal Compliance

**AlgorithmWatch HUMAN Framework aligned:**

| Requirement | Implementation |
|-------------|----------------|
| **Transparency Register** | `docs/a11y-ci-cd/transparency-register.json` — auto-generated, updated per release |
| **Impact Assessment** | Manual AT Tests expert testing = affected-person involvement |
| **Monitoring** | Automated Test Generation (every commit), Regression AT Tests (nightly), Manual Dev Tests (sprint), Manual AT Tests (release) |
| **Accountability** | Manual AT Tests expert DoD sign-off required for release |
| **Fair Compensation** | Contract enforces: fair pay, own devices, flexible scheduling, 30-day payment |

**Legal evidence for auditors:**
- BehiG Art. 8 (SR 151.3) — reasonable accommodations ✓
- W013 2.3.1.1 (2026-01-01) — WCAG 2.1 AA ✓ (exceeded: 2.2 AA)
- DigiV Art. 40 (SR 172.019.1) — legal basis for W013 ✓
- eCH-0059 V3 — WCAG 2.1 AA baseline ✓
- UN CRPD Art. 9 — accessibility ✓
- Cantonal laws (ZH, BE, VD, GE, TI, BS, SG, AG, LU) — as applicable ✓

---

## 🤖 Step 10: AI-Assisted Workflows (MCP Skills)

**Call skills via AI agent (Claude, etc.) or CLI:**

| Skill | Use Case | Example Call |
|-------|----------|--------------|
| `writing-a11y-tests` | Generate tests from component/journey | "Write tests for ContactForm, keyboard journey" |
| `checking-screen-reader-support` | Real SR regression | "Run NVDA baseline comparison" |
| `writing-manual-sr-scripts` | Human-executable SR scripts | "Generate SR script for checkout flow" |
| `recording-a11y-results` | EARL create/merge/coverage | "Merge automated-test-generation+regression-at-tests EARL, show coverage" |
| `explaining-a11y-results` | Fact-checked explanations | "Explain violations in earl-automated-test-generation.json" |
| `validating-a11y-output` | Validate CLI output (no emoji, etc.) | "Validate this terminal output" |
| `advising-a11y-obligations` | Legal obligations via Fedlex | "What laws apply to canton VD website?" |
| `auditing-accessibility` | Full audit orchestration (8 phases) | "Run full audit on production URL" |
| `fetching-wcag-source` | Verify WCAG criteria current | "Is 1.4.3 still current in WCAG 2.2?" |
| `accessible-cli-output` | SR-friendly terminal output | "Format this finding for screen reader" |
| `accessible-story-writer` | Story triage/DoD validation | "Extend story with a11y ACs for 6 personas" |

---

## 🎓 Step 11: Team Enablement

**Skills your team learns/uses:**

| Area | What Team Gains |
|------|-----------------|
| **Automated testing** | axe + Playwright integration, custom rules |
| **Screen reader testing** | Guidepup, baseline management, regression workflow |
| **Manual testing** | 7 structured journeys, evidence capture |
| **Expert collaboration** | Contracting, scheduling, barrier triage |
| **Legal literacy** | Reading laws, mapping WCAG to legal requirements |
| **Reporting** | EARL, HTML reports, transparency register |
| **CI/CD** | Pipeline as code, multi-CI support |

---

## 📈 What You Get — Summary

| Output | Frequency | Audience |
|--------|-----------|----------|
| **Automated Test Generation PR comment** | Every commit | Developers, reviewers |
| **Automated Test Generation HTML report** | Every commit | Developers, QA |
| **Regression AT Tests baseline report** | Nightly | A11y lead, developers |
| **Manual Dev Tests EARL + checklist** | Per sprint/feature | Sprint team, PO |
| **Manual AT Tests expert reports** | Per feature/release | Release manager, legal, auditors |
| **Transparency register** | Per release | Public, management, AlgorithmWatch |
| **Accessibility statement** | Updated per release | Users, regulators |
| **Remediation roadmap** | Continuous | Product, engineering, legal |
| **Signed expert DoDs** | Per release | Legal archive, compliance proof |

---

## ⚡ Quick Reference — Daily Commands

```bash
# Before committing (local Automated Test Generation)
npm run a11y:automated-test-generation

# Before merging story (requirement gate)
npx tsx scripts/a11y-triage.ts story.md

# Sprint end (Manual Dev Tests)
npm run a11y:manual-dev-tests -- --feature "X" --sprint "Y"

# Release prep (Manual AT Tests - MANDATORY)
npm run a11y:manual-at-tests -- --feature "X" --release "vZ"

# Check any output for accessibility
npx accessible-cli-output validate --file output.log

# Fact-check any explanation
npx tsx packages/a11y-quality/scripts/cli/fact-check.ts --earl earl-*.json
```

---

## 🎯 Bottom Line

**You install once. You get:**

1. **Complete Three-Tier CI/CD** — generated, not written
2. **Legal compliance evidence** — automatic, auditable
3. **Disabled expert involvement** — mandatory, ethical, fair
4. **Single Source of Truth** — EARL 1.0 JSON-LD for everything
5. **No hallucinations** — deterministic checks, fact-checked explanations
6. **Screenreader-accessible tooling** — by default, not afterthought
7. **Team capability** — skills, scripts, processes that stay with you

**The product ships with:** Proof it works for real disabled users — not just automated tools.