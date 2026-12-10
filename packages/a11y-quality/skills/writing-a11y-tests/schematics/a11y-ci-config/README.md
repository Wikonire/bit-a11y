# CI/CD Config Schematic

Generates three-tier accessibility CI/CD pipeline configuration for GitHub Actions, GitLab CI, and Jenkins.

## Usage

```bash
# Interactive mode (prompts for all options)
npx -p @bit-a11y/a11y-quality ng generate @bit-a11y/writing-a11y-tests:ci-config

# Non-interactive with options
npx -p @bit-a11y/a11y-quality ng generate @bit-a11y/writing-a11y-tests:ci-config \
  --ci-system=github-actions \
  --tiers.automated.enabled=true \
  --tiers.screen-reader.enabled=true \
  --tiers.manual.enabled=true
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `ciSystem` | `github-actions \| gitlab-ci \| jenkins \| all` | `github-actions` | CI system to generate config for |
| `tiers.automated.enabled` | `boolean` | `true` | Enable Automated Test Generation (axe-core + VSR) |
| `tiers.automated.trigger` | `push \| pr \| schedule` | `push` | When to run automated tests |
| `tiers.screenReader.enabled` | `boolean` | `true` | Enable Regression AT Tests (real SR via Guidepup) |
| `tiers.screenReader.trigger` | `schedule \| manual \| pr` | `schedule` | When to run screen reader tests |
| `tiers.screenReader.schedule` | `string` | `0 2 * * *` | Cron schedule for nightly runs |
| `tiers.screenReader.timezone` | `string` | `Europe/Zurich` | Timezone for cron schedule |
| `tiers.manual.enabled` | `boolean` | `true` | Enable Manual Dev Tests + Manual AT Tests (manual testing) |
| `tiers.manual.trigger` | `manual \| schedule \| release` | `manual` | When to run manual tests |
| `tiers.manual.testers` | `array` | `[{role: developer, count: 2}, {role: expert, count: 2}]` | Tester composition |
| `tiers.manual.compensation.expertHourlyRate` | `number` | `150` | Expert compensation (CHF/hour) |
| `tiers.manual.compensation.equalPayForDevelopers` | `boolean` | `true` | Equal pay for developer testers |
| `artifacts.retentionDays` | `number` | `30` | Artifact retention period |
| `notifications.enabled` | `boolean` | `true` | Enable notifications |
| `notifications.channels` | `array` | `["email"]` | Notification channels |
| `outputDir` | `string` | `.ci` | Output directory for CI configs |
| `projectName` | `string` | `a11y-quality` | Project name for CI job names |

## Generated Files

| CI System | Files Generated |
|-----------|-----------------|
| GitHub Actions | `.github/workflows/a11y.yml` |
| GitLab CI | `.gitlab-ci.yml` |
| Jenkins | `Jenkinsfile` |
| All | `.a11yci.yml` (shared config) |

## Four-Test-Type Model

### Automated Test Generation (every commit/PR)
- **Tools**: axe-core + Virtual Screen Reader (VSR)
- **Coverage**: All 55 WCAG 2.2 AA criteria testable automatically
- **Duration**: ~5-10 minutes
- **Fail policy**: Configurable (new violations only by default)

### Regression AT Tests (nightly)
- **Tools**: Guidepup (NVDA, VoiceOver, Orca)
- **Matrix**: 14 combinations (Windows 2022/2025, macOS 14/15, Ubuntu 22.04/24.04)
- **Duration**: ~30-60 minutes per combination
- **Fail policy**: Configurable (new violations only by default)

### Manual Dev Tests + Manual AT Tests (developers + experts)
- **Testers**: Developers (daily) + Paid disabled experts (pre-release audit)
- **Compensation**: Professional hourly rate, equal pay for developers
- **Device policy**: Own devices
- **Scheduling**: Flexible
- **Ethics**: Fair compensation, no vouchers

## Legal Compliance

The schematic generates pipeline structure only. Legal obligations (which laws apply, deadlines, required WCAG criteria) are determined by `advising-a11y-obligations` skill based on `organization.type` in `auditor-config.json`.

Applicable laws by organization type:
- **Bund**: BehiG, EMBAG, DigiV Art. 40, W013 v1.0, eCH-0059 V3
- **Kanton**: Kantonale Behindertengleichstellungsgesetze
- **Gemeinde**: Kantonale Gesetze
- **Öffentlich**: BehiG Art. 13, Beschaffungsrecht
- **Private**: only for public contracts

## Payment Policy (Ethically Binding)

- Screen reader users as **professionals** (hourly rate), not vouchers
- **Equal pay** for developer testers
- **Own devices** policy
- **Flexible scheduling**
- Fair compensation required by Contributor Covenant 3.0 + Mozilla Enforcement Ladder