# Subagent: a11y-auditor

**Version:** 0.1.0
**Status:** Specification
**Package:** @bit-a11y/a11y-quality

---

## Purpose

End-to-end accessibility audit automation agent. Uses all 10 MCP skills to run complete audits for BIT/FOITT projects, from legal obligation detection through test execution to compliance reporting.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      a11y-auditor Agent                          │
├─────────────────────────────────────────────────────────────────┤
│  Input: Project context (URLs, org type, WCAG target, tiers)   │
│  Output: Complete audit report (executive, technical, legal,    │
│          remediation, accessibility statement)                  │
└─────────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌───────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Automated Test   │    │  Regression AT   │    │  Manual Tests   │
│  Generation       │    │  Tests           │    │  (pre-release)  │
│  (every commit)   │    │  (nightly)       │    │                 │
├───────────────────┤    ├──────────────────┤    ├─────────────────┤
│ writing-      │    │ checking-     │    │ writing-      │
│ a11y-tests    │    │ screen-reader-│    │ manual-sr-    │
│               │    │ support       │    │ scripts       │
│ recording-    │    │               │    │               │
│ a11y-results  │    │ recording-    │    │ recording-    │
│               │    │ a11y-results  │    │ a11y-results  │
│ validating-   │    │               │    │               │
│ a11y-output   │    │ validating-   │    │ explaining-   │
│               │    │ a11y-output   │    │ a11y-results  │
│ advising-     │    │               │    │               │
│ a11y-         │    │ advising-     │    │ advising-     │
│ obligations   │    │ a11y-         │    │ a11y-         │
│               │    │ obligations   │    │ obligations   │
└───────────────┘    └───────────────┘    └───────────────┘
        │                     │                     │
        └─────────────────────┼─────────────────────┘
                              ▼
                    ┌───────────────────┐
                    │  Analysis &       │
                    │  Reporting        │
                    │                   │
                    │ auditing-         │
                    │ accessibility     │
                    │                   │
                    │ explaining-       │
                    │ a11y-results      │
                    │                   │
                    │ accessible-       │
                    │ cli-output        │
                    └───────────────────┘
```

---

## Capabilities

### 1. Project Initialization
- Detect organization type from context (Federal, Canton, Municipality, Public Enterprise, Private)
- Load applicable laws via `advising-a11y-obligations`
- Determine required WCAG criteria and deadlines
- Generate audit configuration

### 2. Test Generation (Automated Test Generation)
- Use `writing-a11y-tests` to generate Playwright tests from:
  - Component selectors (code-based)
  - User journey descriptions (journey-based)
- Generate ARIA snapshot tests
- Generate Guidepup VSR tests
- Output: `tests/a11y/*.spec.ts`, `snapshots/*.aria.yml`

### 3. Automated Test Execution (Automated Test Generation)
- Run axe-core + Playwright checks via `scripts/cli/run-checks.ts`
- Run VSR checks (Guidepup virtual screen reader)
- Record results to EARL via `recording-a11y-results`
- CI: Runs on every commit

### 4. Screen Reader Regression (Regression AT Tests - Nightly)
- Configure `checking-screen-reader-support` matrix (NVDA/VoiceOver/Orca × OS × Browser)
- Execute real SR tests via Guidepup fixtures
- Compare against baselines (role/name/state)
- Record results to EARL
- CI: Runs nightly (02:00 UTC)

### 5. Manual Test Preparation (Manual Tests - Pre-release)
- Use `writing-manual-sr-scripts` to generate test scripts
- P1 combinations: NVDA+Chrome, VoiceOver+Safari, NVDA+Firefox, VoiceOver+Chrome
- Scripts saved for paid expert testers
- Fair compensation, own devices, flexible scheduling

### 6. Analysis & Aggregation
- Merge all EARL reports via `recording-a11y-results`
- Generate coverage matrix (auto/manual/SR/mixed/untested)
- Gap analysis against legal obligations via `advising-a11y-obligations`
- Manage suppression register

### 7. Explanation & Validation
- Generate fact-checked explanations via `explaining-a11y-results`
- Validate all outputs via `validating-a11y-output`
- Format CLI output via `accessible-cli-output`

### 8. Reporting
- Executive summary (non-technical)
- Technical report (detailed findings)
- Legal compliance section
- Remediation roadmap with priorities
- Accessibility statement draft (W013 2.3.1.5)

---

## Input Schema

```typescript
interface AuditorInput {
  // Project identification
  project: {
    name: string;
    urls: string[];
    type: 'new' | 'existing' | 'redesign';
    scope: 'website' | 'webapp' | 'mobile' | 'document' | 'kiosk' | 'mixed';
    wcagTarget: '2.2-aa';
    testSelectors?: string[];
    wcagCriteria?: string[];
    journeys?: JourneyInput[];
  };
  
  // Organization context (determines legal obligations)
  organization: {
    type: 'bund' | 'kanton' | 'gemeinde' | 'oeffentliches-unternehmen' | 'privat';
    name: string;
    canton?: string;
    legalForm?: string;
    mandate?: string;
  };
  
  // Test type configuration
  tiers: {
    automated: boolean;      // Automated Test Generation: axe + VSR (every commit)
    screenReader: boolean;   // Regression AT Tests: real SR (nightly)
    manual: boolean;         // Manual AT Tests: paid experts (pre-release)
  };
  
  // Execution options
  execution?: {
    ciMode?: boolean;           // Running in CI (auto-execute)
    generateOnly?: boolean;     // Only generate tests, don't execute
    baselineUpdate?: boolean;   // Update SR baselines after approval
    outputDir?: string;         // Custom output directory
  };
  
  // Output configuration
  output?: {
    formats: ('html' | 'pdf' | 'json' | 'earl' | 'sarif')[];
    executiveSummary: boolean;
    technicalReport: boolean;
    accessibilityStatement: boolean;
    remediationRoadmap: boolean;
  };
}
```

---

## Output Schema

```typescript
interface AuditorOutput {
  auditId: string;
  status: 'running' | 'completed' | 'failed' | 'partial';
  startedAt: string;
  completedAt?: string;
  
  // Phase results
  phases: {
    scope: PhaseResult;
    automated: PhaseResult;
    screenReader: PhaseResult;
    manual: PhaseResult;
    analysis: PhaseResult;
    explanation: PhaseResult;
    validation: PhaseResult;
    reporting: PhaseResult;
  };
  
  // Aggregated results
  coverageMatrix: CoverageMatrix;
  gaps: Gap[];
  suppressions: SuppressionEntry[];
  
  // Reports
  reports: {
    executiveSummary: string;     // HTML
    technicalReport: string;      // HTML
    accessibilityStatement: string; // HTML
    remediationRoadmap: string;   // JSON
    earlReport: string;           // JSON-LD
    sarifReport?: string;         // SARIF for IDE
  };
  
  // Metadata
  legalObligations: ObligationResult;
  factCheck: FactCheckResult;
}
```

---

## Workflow

### Phase 1: Scope Definition
```javascript
// 1. Check legal obligations
const obligations = await advisingSkill.checkObligationsTool({
  organization: input.organization,
  project: input.project
});

// 2. Determine required WCAG criteria from laws
const requiredCriteria = obligations.requiredCriteria;

// 3. Create audit config with all phases
const auditConfig = {
  organization: input.organization,
  project: { ...input.project, wcagCriteria: requiredCriteria },
  tiers: input.tiers,
  output: input.output
};
```

### Phase 2: Automated Testing (Automated Test Generation)
```javascript
// 1. Generate tests from code selectors
const codeTests = await writingTestsSkill.generateTestsTool({
  type: 'code',
  component: 'full-page',
  selectors: input.project.testSelectors || DEFAULT_SELECTORS,
  wcagCriteria: requiredCriteria,
  url: input.project.urls[0]
});

// 2. Generate tests from journeys
if (input.project.journeys) {
  for (const journey of input.project.journeys) {
    await writingTestsSkill.generateTestsTool({
      type: 'journey',
      ...journey
    });
  }
}

// 3. Write test files
await writeTestFiles(generatedTests);

// 4. Execute in CI (if ciMode)
if (input.execution?.ciMode) {
  // Run: npx tsx scripts/cli/run-checks.ts --url <url> --mode automatic
  // Results recorded to EARL automatically
}
```

### Phase 3: Screen Reader Testing (Regression AT Tests)
```javascript
// 1. Get matrix combinations
const matrix = checkingSRSkill.getMatrixCombinations();

// 2. Configure nightly CI
const srConfig = {
  urls: input.project.urls,
  selectors: input.project.testSelectors || DEFAULT_SELECTORS,
  matrix,
  baselineDir: 'sr-snapshots',
  resultsDir: 'sr-results',
  earlDir: 'earl-reports'
};

// 3. In CI nightly: execute with Guidepup fixtures
// npx tsx scripts/cli/run-checks.ts --url <url> --screenreader nvda
// npx tsx scripts/cli/run-checks.ts --url <url> --screenreader voiceover
```

### Phase 4: Manual Testing (Manual AT Tests)
```javascript
// 1. Generate scripts for P1 combinations
const scripts = await writingManualSRSkill.generateScriptTool({
  source: 'journey',
  sourceRef: 'full-audit',
  targetCombinations: writingManualSRSkill.getStandardCombinations(['P1']),
  wcagCriteria: requiredCriteria
});

// 2. Save for expert testers
// 3. Experts execute and record results
// 4. Results merged into EARL
```

### Phase 5-8: Analysis, Explanation, Validation, Reporting
```javascript
// Via auditing-accessibility skill (orchestrates all)
const audit = await auditingSkill.runAuditTool({
  config: auditConfig,
  existingEarlReports: [...earlReports],
  suppressions: [...suppressions]
});

// Wait for completion
while (audit.status === 'running') {
  await sleep(5000);
  audit = await auditingSkill.getAuditStatusTool({ auditId: audit.auditId });
}

// Generate all reports
const reports = await auditingSkill.generateReportTool({
  auditId: audit.auditId,
  type: 'all',
  format: 'html'
});
```

---

## MCP Tools Required

| Tool | Skill | Purpose |
|------|-------|---------|
| `check_obligations` | advising-a11y-obligations | Legal scope detection |
| `get_deadlines` | advising-a11y-obligations | Deadline tracking |
| `gap_analysis` | advising-a11y-obligations | Legal gap analysis |
| `generate_tests` | writing-a11y-tests | Test generation |
| `validate_selectors` | writing-a11y-tests | Selector validation |
| `run_sr_checks` | checking-screen-reader-support | SR regression |
| `get_matrix_combinations` | checking-screen-reader-support | CI matrix |
| `generate_script` | writing-manual-sr-scripts | Manual test scripts |
| `run_audit` | auditing-accessibility | Full audit orchestration |
| `get_audit_status` | auditing-accessibility | Poll status |
| `generate_report` | auditing-accessibility | Final reports |
| `explain_report` | explaining-a11y-results | Fact-checked explanations |
| `validate_output` | validating-a11y-output | Output validation |
| `format_finding` | accessible-cli-output | Accessible CLI formatting |

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/a11y-audit.yml
name: Accessibility Audit

on:
  push:
    branches: [main, develop]
  schedule:
    - cron: '0 2 * * *'  # Nightly at 02:00 UTC
  workflow_dispatch:
    inputs:
      tier:
        type: choice
        options: [automated, screenreader, manual, all]
        default: all

jobs:
  automated:
    if: github.event_name == 'push' || inputs.tier == 'automated' || inputs.tier == 'all'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - name: Run Automated Tests (Automated Test Generation)
        run: |
          npx tsx scripts/cli/run-checks.ts --url ${{ vars.TARGET_URL }} --mode automatic
      - name: Validate Output
        run: |
          npx tsx scripts/cli/fact-check.ts --explanation explanation.md --earl earl-report.json
      - name: Upload EARL Report
        uses: actions/upload-artifact@v4
        with:
          name: earl-report
          path: earl-reports/

  screenreader:
    if: github.event_name == 'schedule' || inputs.tier == 'screenreader' || inputs.tier == 'all'
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        include:
          - os: macos-14
            sr: voiceover
            browser: safari
          - os: macos-15
            sr: voiceover
            browser: chrome
          - os: windows-2022
            sr: nvda
            browser: chrome
          - os: windows-2025
            sr: nvda
            browser: edge
    steps:
      - uses: actions/checkout@v4
      - name: Setup Guidepup
        uses: guidepup/setup-action@v1
      - name: Run SR Tests (Regression AT Tests)
        run: |
          npx tsx scripts/cli/run-checks.ts --url ${{ vars.TARGET_URL }} --screenreader ${{ matrix.sr }}

  manual:
    if: inputs.tier == 'manual' || inputs.tier == 'all'
    runs-on: ubuntu-latest
    steps:
      - name: Generate Manual Scripts (Manual AT Tests)
        run: |
          # Generate scripts for expert testers
          # Scripts saved to manual-sr-scripts/
          # Notify expert testers
      - name: Wait for Manual Results
        # Manual process - experts upload results
      - name: Merge Manual Results
        run: |
          npx tsx scripts/cli/record-earl.ts merge manual-results/
```

---

## Ethical Requirements (Binding)

1. **Fair Compensation**: Expert testers paid at market rate for accessibility testing
2. **Own Devices**: Testers use their own configured assistive technology
3. **Flexible Scheduling**: Tests scheduled at tester's convenience
4. **No Automation Substitution**: Manual testing never replaced by automated tools
5. **Informed Consent**: Testers informed of scope, data usage, compensation

---

## Error Handling

- Partial completion: If any tier fails, continue with others, mark phase as `partial`
- Retry logic: Network failures retry 3x with exponential backoff
- Fallback: If real SR unavailable, flag for manual scheduling
- Fact-check: All explanations validated against EARL before output

---

## Configuration

```yaml
# .a11y-auditor.yml
project:
  name: "BIT Portal"
  urls:
    - "https://www.bit.admin.ch"
    - "https://www.bit.admin.ch/services"
  type: "existing"
  scope: "website"
  wcagTarget: "2.2-aa"
  testSelectors:
    - "main"
    - "nav"
    - "header"
    - "footer"
    - "form"
    - "button"
    - "a[href]"
    - "input, select, textarea"
  wcagCriteria: []  # Auto-populated from legal obligations

organization:
  type: "bund"
  name: "Federal Office of Information Technology, Systems and Telecommunication (FOITT/BIT)"
  
tiers:
  automated: true
  screenReader: true
  manual: true

execution:
  ciMode: true
  generateOnly: false

output:
  formats: ["html", "json", "earl"]
  executiveSummary: true
  technicalReport: true
  accessibilityStatement: true
  remediationRoadmap: true
```

---

## Dependencies

- All 10 MCP skills must be installed and configured
- Guidepup fixtures available in CI (macOS/Windows runners)
- Fedlex API accessible (for legal obligations)
- Playwright browsers installed
- Node.js >= 20