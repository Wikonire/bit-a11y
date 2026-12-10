# @bit-a11y/ci-cd-schematic

> **Four-Test-Type Accessibility CI/CD Pipeline Generator**
> Generates complete CI/CD configuration for automated accessibility testing with **mandatory Manual AT Tests (paid disabled experts)**.

---

## 🎯 What It Generates

| Test Type | Description |
|-----------|-------------|
| **Automated Test Generation** | Automated axe/Playwright on every commit (GitHub Actions / GitLab CI / Jenkins) |
| **Regression AT Tests** | Nightly screen reader regression (NVDA, VoiceOver, Orca via Guidepup) |
| **Manual Dev Tests** | Developer DoD checklist (7 mandatory user journeys per sprint/feature) |
| **Manual AT Tests** | **MANDATORY** paid disabled experts per feature & release (contract, scheduling, sign-off) |
| **Requirement Gate** | `a11y-triage` — blocks stories without a11y ACs before first commit |
| **Story Management** | Integration with `accessible-story-writer` (extend, review, fix, validate) |
| **Documentation** | DoD, expert onboarding, transparency register (AlgorithmWatch), barrier template |
| **Scripts** | Local npm commands for all test types |

---

## 🚀 Quick Start

```bash
# Install schematic globally (or use npx)
npm install -g @bit-a11y/ci-cd-schematic

# Run in your project root
npx @bit-a11y/ci-cd-schematic ci-cd

# Or with Angular CLI
ng generate @bit-a11y/ci-cd-schematic:ci-cd
```

---

## 📋 Interactive Prompts

The schematic asks for:

| Prompt | Default | Description |
|--------|---------|-------------|
| CI System | `all` | GitHub Actions, GitLab CI, Jenkins, or all |
| Project Name | (from package.json) | Used in workflow names |
| Repository URL | (from git remote) | For transparency register |
| Branch Strategy | `main-pr` | main-only, main-pr, gitflow, trunk |
| Node Version | `20` | Node.js version |
| Test URL | `http://localhost:4200/a11y-test` | Your test app URL |
| Playwright Browsers | `chromium,firefox,webkit` | Automated Test Generation browsers |
| Automated Test Generation Fail On | `critical,high` | Violation severities |
| Regression AT Tests Schedule | `0 2 * * *` | Nightly cron (UTC) |
| Manual Dev Tests Journeys | all 7 | keyboard, zoom200, forms, headings, links, reduce-motion, full-flow |
| Expert Pool | `external-agency` | internal, external-agency, mixed |
| Min Experts | `2` | **Minimum 2** (enforced) |
| Compensation | `per-session` | hourly, per-session, per-feature |
| Notifications | `none` | slack, teams, email, none |

---

## ⚠️ Non-Negotiable (Locked)

| Setting | Value | Reason |
|---------|-------|--------|
| Manual AT Tests Required | `true` | Legal (BehiG, W013) + Ethical (AlgorithmWatch, UN CRPD) |
| Manual AT Tests Trigger | Per feature + per release | DoD gate |
| Min Experts | ≥ 2 | Diverse disability perspectives |
| Compensation | Fair, own devices, flexible | AlgorithmWatch HUMAN / UN CRPD |
| Legal Basis | BehiG, W013, DigiV, eCH-0059, UN CRPD | Swiss Federal + Cantonal |

---

## 📁 Generated Structure

```
.github/workflows/          # GitHub Actions (4 workflows)
├── a11y-automated-test-generation.yml         # Every commit (Automated Test Generation)
├── a11y-regression-at-tests.yml         # Nightly (3 OS matrix) (Regression AT Tests)
├── a11y-manual-dev-tests.yml   # Manual Dev Tests (per sprint/feature)
└── a11y-manual-at-tests.yml    # Manual AT Tests (per feature/release)

.gitlab-ci.yml             # GitLab CI (all tiers)
Jenkinsfile                # Jenkins (all tiers)

scripts/
├── ci/
│   ├── manual-dev-tests-checklist.sh    # Developer DoD (7 journeys)
│   └── manual-at-tests-contract.sh      # Expert contract + scheduling
├── a11y-triage.ts             # Requirement gate (pre-commit/PR)
└── package-json-scripts.json  # npm scripts to add to package.json

docs/a11y-ci-cd/
├── README.md                # This index
├── a11y-dod.md              # Definition of Done (complete)
├── expert-onboarding.md     # Guide for Manual AT Tests experts
├── transparency-register.json  # AlgorithmWatch-compliant
└── barrier-template.md      # Per-barrier documentation

contracts/
├── expert-{feature}-{release}.md   # Per-feature/release contract
└── expert-contacts.json            # Expert pool contacts
```

---

## 🔧 Integration with Existing Toolkit

| Skill | CI/CD Hook |
|-------|------------|
| `writing-a11y-tests` | Automated Test Generation: Generates tests from components/journeys |
| `checking-screen-reader-support` | Regression AT Tests: Guidepup matrix + baseline comparison |
| `writing-manual-sr-scripts` | Manual Dev Tests / Manual AT Tests: Scripts for developers & experts |
| `recording-a11y-results` | All test types: EARL create/merge/coverage |
| `explaining-a11y-results` | Reports: Fact-checked explanations |
| `validating-a11y-output` | CI output: Validates no emojis, spinners, tables |
| `advising-a11y-obligations` | Gap analysis: Legal compliance check |
| `auditing-accessibility` | Full audit orchestration (8 phases) |
| `accessible-cli-output` | All scripts: SR-friendly output |
| `fetching-wcag-source` | Verification: WCAG criteria current? |
| `accessible-story-writer` | Requirement gate: Story triage, DoD validation |

---

## 📦 Installation

### As Nx/Angular Schematic (Recommended)

```json
// package.json
{
  "devDependencies": {
    "@bit-a11y/ci-cd-schematic": "file:packages/a11y-quality/schematics/ci-cd"
  }
}
```

```bash
npm install
ng generate @bit-a11y/ci-cd-schematic:ci-cd
```

### As Standalone CLI

```bash
npx @bit-a11y/ci-cd-schematic ci-cd \
  --ciSystem=github-actions \
  --projectName=my-app \
  --repositoryUrl=https://github.com/org/repo
```

---

## 🧪 Testing the Schematic

```bash
# Build schematic
cd packages/a11y-quality/schematics/ci-cd
npm run build

# Test in temp directory
cd /tmp
mkdir test-schematic && cd test-schematic
npm init -y
npm install @angular-devkit/schematics @angular-devkit/core @schematics/angular
npx schematics @bit-a11y/ci-cd-schematic:ci-cd --ciSystem=github-actions --projectName=test --repositoryUrl=https://github.com/test/test
```

---

## 📖 Generated Documentation

After generation, review:

1. **`docs/a11y-ci-cd/a11y-dod.md`** — Complete Test-Type DoD
2. **`docs/a11y-ci-cd/expert-onboarding.md`** — Share with Manual AT Tests experts
3. **`docs/a11y-ci-cd/transparency-register.json`** — AlgorithmWatch register
4. **`scripts/package-json-scripts.json`** — Copy scripts to your `package.json`

---

## ⚖️ Legal & Ethical Compliance

This schematic implements:

| Framework | Requirement |
|-----------|-------------|
| **BehiG Art. 8 (SR 151.3)** | Reasonable accommodations |
| **W013 2.3.1.1 (2026-01-01)** | WCAG 2.1 AA for websites |
| **DigiV Art. 40 (SR 172.019.1)** | Legal basis for W013 |
| **eCH-0059 V3** | WCAG 2.1 AA baseline (exceeded: 2.2 AA) |
| **UN CRPD Art. 9** | Accessibility |
| **AlgorithmWatch HUMAN** | Impact assessment, transparency, accountability |
| **AlgorithmWatch Recommendations** | Transparency register, monitoring, accountability |

**Manual AT Tests fair compensation, own devices, flexible scheduling are ethically binding.**

---

## 🤝 Contributing

See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) (when available) with Contributor Covenant 3.0.

---

## 📄 License

MIT — Part of @bit-a11y/a11y-quality toolkit