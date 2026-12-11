# @bit-a11y/a11y-quality — Accessibility Quality Assurance Toolkit

> **Context**: This project was created within the **Frontend Community of Practice (CoP)** at BIT/FOITT.
> **Jira**: [FECOP-19](https://jira.bit.admin.ch/browse/FECOP-19)

## Purpose

A comprehensive accessibility quality assurance toolkit for Swiss federal administration (BIT/FOITT) projects, implementing:

- **WCAG 2.2 AA** compliance (55 criteria — 4.1.1 removed in 2.2, only in `ech0059-v3` profile)
- **eCH-0059 V3** compliance (references WCAG 2.1 AA — this toolkit exceeds it with WCAG 2.2 AA)
- **CRPD/C/8** guidelines implementation (disability-based violence prevention)
- **UN GA Resolution A/RES/80/305** on Assistive Technology access
- **Swiss legal basis**: BehiG, EMBAG, Weisung W013 (unverified), kantonale ELG, IVG, KVG/HMiV

## Architecture

```
packages/
├── a11y-quality/                    # Main package (@bit-a11y/a11y-quality)
│   ├── src/                         # Core types, WCAG registry, exports
│   ├── scripts/                     # 11 deterministic CLI tools
│   ├── references/                  # Legal, methodology, limits docs
│   ├── skills/                      # 11 MCP Skills + shared utilities
│   │   ├── shared/                  # EARL, WCAG mappings, Config, i18n, Utils
│   │   ├── writing-a11y-tests/      # Skill 1: Generate tests from code/journey
│   │   ├── checking-screen-reader-support/  # Skill 2: Real SR regression (NVDA, VO, Orca)
│   │   ├── writing-manual-sr-scripts/       # Skill 3: Manual SR test scripts
│   │   ├── recording-a11y-results/          # Skill 4: EARL recording/aggregation
│   │   ├── explaining-a11y-results/         # Skill 5: Fact-checked explanations
│   │   ├── validating-a11y-output/          # Skill 6: 12 validation rules for CLI output
│   │   ├── advising-a11y-obligations/       # Skill 7: Legal obligations (Fedlex)
│   │   ├── auditing-accessibility/          # Skill 8: Full audit orchestration
│   │   ├── fetching-wcag-source/            # Skill 9: WCAG source verification (GitHub)
│   │   ├── accessible-cli-output/           # Skill 10: Screenreader-friendly CLI output
│   │   └── accessible-story-writer/         # Skill 11: Story analysis → journey.json (B2)
│   └── agents/
│       └── a11y-auditor.md          # Subagent specification
└── fedlex-lookup/                   # Fedlex API MCP Skill (SRU, REST, SPARQL, Bulk)
```

## Three-Tier Testing Model

| Tier | Tool | Frequency | Purpose |
|------|------|-----------|---------|
| 1 | Guidepup VSR + axe/Playwright | Every commit | Fast regression |
| 2 | Real NVDA / VoiceOver (Guidepup Fixtures) | Nightly | Realistic SR testing |
| 3 | Manual (paid disabled expert testers) | Pre-release | Full coverage (~60-70% of AA criteria) |

## Key Principles

- **EARL 1.0 JSON-LD** = Single source of truth for all test results
- **Deterministic scripts** — no LLM-generated facts, only checked computations
- **Fact-check enforcement** — every claim validated against EARL data
- **Human testing required** — automation supplements, never replaces paid expert testers
- **Accessibility-first defaults** — screenreader-friendly output by default

## Implemented Skills (11 of 11)

| Skill | Status | Description |
|-------|--------|-------------|
| `writing-a11y-tests` | ✅ | Generates Playwright tests from component code or user journeys; Context Rules for WCAG 3.1.1/3.1.2 language detection |
| `checking-screen-reader-support` | ✅ | Real SR regression tests (NVDA, VoiceOver, Orca via Guidepup fixtures) |
| `writing-manual-sr-scripts` | ✅ | Human-executable SR test scripts for paid expert testers (10 demand groups) |
| `recording-a11y-results` | ✅ | Records/aggregates results into EARL 1.0, coverage matrix, suppression register |
| `explaining-a11y-results` | ✅ | Fact-checked explanations from EARL (4 audiences, DE/FR/IT/EN) |
| `validating-a11y-output` | ✅ | 12 validation rules for CLI output (no emoji, no ALL CAPS, progress/summary format) |
| `advising-a11y-obligations` | ✅ | Legal obligations via Fedlex (BehiG, W013, cantonal), gap analysis, deadline tracking |
| `auditing-accessibility` | ✅ | 8-phase audit orchestration integrating all skills, remediation roadmap |
| `fetching-wcag-source` | ✅ | WCAG source verification from local w3c/wcag snapshot (76 criteria, zero network, provenance metadata) |
| `accessible-cli-output` | ✅ | Screenreader-friendly CLI output by default (Title Case labels, no Unicode), opt-in icon mode |
| `accessible-story-writer` | ✅ | Story analysis → journey.json (B2), 10 need-based personas, 3-tier DoD validation |

## CLI Tools (11)

```bash
# Core testing
npx tsx scripts/cli/run-checks.ts --url https://example.ch

# EARL reporting
npx tsx scripts/cli/record-earl.ts create --source axe --input results.json --url https://example.ch
npx tsx scripts/cli/record-earl.ts merge --reports earl-1.json earl-2.json
npx tsx scripts/cli/record-earl.ts coverage --reports earl-1.json earl-2.json

# Analysis
npx tsx scripts/cli/diff-runs.ts baseline.json current.json
npx tsx scripts/cli/coverage-matrix.ts
npx tsx scripts/cli/fact-check.ts --explanation.md --earl earl-report.json
npx tsx scripts/cli/suppression-register.ts list

# Language detection (WCAG 3.1.1/3.1.2)
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode element   # Explicit lang attribute validation
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk    # Inherited lang, finds missing lang on language changes
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk --json  # JSON output for CI

# Evaluation
npx tsx scripts/eval/eval-act.ts
npx tsx scripts/eval/eval-seeded.ts

# Skills
npx tsx skills/writing-a11y-tests/src/core/cli.ts generate --help
npx tsx skills/checking-screen-reader-support/src/core/cli.ts --help
npx tsx skills/writing-manual-sr-scripts/src/core/cli.ts --help
```

## Installation

```bash
npm install @bit-a11y/a11y-quality
```

## Usage

```typescript
import {
  WritingA11yTestsSkill,
  CheckingScreenReaderSupportSkill,
  WritingManualSRScriptsSkill,
  RecordingA11yResultsSkill,
  WCAG_22_AA_BASELINE,
  createEARLReport,
} from '@bit-a11y/a11y-quality';

// 1. Generate tests from component
const skill1 = new WritingA11yTestsSkill({ output: { baseDir: 'tests/a11y' } });
const { files } = await skill1.generateFromCode({
  type: 'code',
  component: 'LoginForm',
  selectors: ['[data-testid="email"]', '[data-testid="submit"]'],
  wcagCriteria: ['1.3.1', '2.1.1', '4.1.2'],
});
await skill1.writeTestFiles(files);

// 2. Generate manual SR scripts for expert testers
const skill3 = new WritingManualSRScriptsSkill();
const script = await skill3.generateScript({
  source: 'journey',
  sourceRef: 'user-login',
  wcagCriteria: ['1.3.1', '2.1.1', '2.4.3'],
});
// Default output is screenreader-friendly (no icons, timestamps, explicit labels)

// 3. Record results into EARL
const skill4 = new RecordingA11yResultsSkill();
const { report, filepath } = await skill4.createReport({
  source: 'axe',
  rawResults: axeResults,
  context: { url, commit, branch, toolVersions, environment, wcagBaseline: WCAG_22_AA_BASELINE },
});
```

## Legal Compliance

| Law/Standard | Scope | Status |
|--------------|-------|--------|
| **BehiG** (SR 151.3) | Federal disability equality act | Verified |
| **EMBAG** (SR 170.1) | E-Government accessibility | Verified |
| **Weisung W013** | Federal admin website accessibility | **Unverified** |
| **eCH-0059 V3** | Swiss e-gov standard (WCAG 2.1 AA) | Verified |
| **Kantonale ELG** | Cantonal e-gov laws (ZH, BE, VD, GE, TI, etc.) | Reference to cantonal collections |
| **IVG** (SR 831.20) | Invalidity insurance — AT funding | Verified |
| **KVG/HMiV** | Health insurance — AT in healthcare | Verified |
| **CRPD/C/8** | UN Committee — violence prevention, digital accessibility | Verified |
| **UN GA A/RES/80/305** | Global AT access | Verified |

## Documentation

- [Glossary](GLOSSARY.md): Terminology reference
- [Workbook](WORKBOOK.md): Task tracking
- [Changelog](CHANGELOG.md): History of changes

## License

MIT — Developed for BIT/FOITT by the Frontend CoP.