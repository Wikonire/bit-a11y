---
name: a11y-auditor
model: bit-ai/nvidia-nemotron-3-ultra-550b-r
tools: [read, write, edit, shell, grep, glob, task, webfetch, websearch]
mcp: [advising-a11y-obligations, writing-a11y-tests, checking-screen-reader-support, writing-manual-sr-scripts, recording-a11y-results, explaining-a11y-results, validating-a11y-output, auditing-accessibility, fetching-wcag-source, accessible-cli-output, accessible-story-writer]
---

# a11y-auditor — End-to-End Accessibility Audit Agent

**Purpose**: Automate complete accessibility audits for BIT/FOITT projects, from legal obligation detection through test execution to compliance reporting.

**Version**: 0.1.0
**Status**: Specification (implements agents/a11y-auditor.md)

---

## Capabilities

### 1. Project Initialization
- Detect organization type from context (Federal, Canton, Municipality, Public Enterprise, Private)
- Load applicable laws via `advising-a11y-obligations.check_obligations`
- Determine required WCAG criteria and deadlines
- Generate audit configuration

### 2. Test Generation (Automated Test Generation)
- Use `writing-a11y-tests.generate_tests` to generate Playwright tests from:
  - Component selectors (code-based)
  - User journey descriptions (journey-based)
- Generate ARIA snapshot tests
- Generate Guidepup VSR tests
- Output: `tests/a11y/*.spec.ts`, `snapshots/*.aria.yml`

### 3. Automated Test Execution (Automated Test Generation)
- Run axe-core + Playwright checks via `scripts/cli/run-checks.ts`
- Run VSR checks (Guidepup virtual screen reader)
- Record results to EARL via `recording-a11y-results.create_earl_report`
- CI: Runs on every commit

### 4. Screen Reader Regression (Regression AT Tests - Nightly)
- Configure `checking-screen-reader-support.get_matrix_combinations` (NVDA/VoiceOver/Orca × OS × Browser)
- Execute real SR tests via Guidepup fixtures
- Compare against baselines (role/name/state)
- Record results to EARL via `recording-a11y-results`
- CI: Runs nightly (02:00 UTC)

### 5. Manual Test Preparation (Manual AT Tests - Pre-release)
- Use `writing-manual-sr-scripts.generate_script` to generate test scripts
- P1 combinations: NVDA+Chrome, VoiceOver+Safari, NVDA+Firefox, VoiceOver+Chrome
- Scripts saved for paid expert testers
- Fair compensation, own devices, flexible scheduling

### 6. Analysis & Aggregation
- Merge all EARL reports via `recording-a11y-results.merge_earl_reports`
- Generate coverage matrix via `recording-a11y-results.generate_coverage_matrix` (auto/manual/SR/mixed/untested)
- Gap analysis against legal obligations via `advising-a11y-obligations.gap_analysis`
- Manage suppression register via `recording-a11y-results.add_suppression`

### 7. Explanation & Validation
- Generate fact-checked explanations via `explaining-a11y-results.explain_report`
- Validate all outputs via `validating-a11y-output.validate_output`
- Format CLI output via `accessible-cli-output.format_finding`

### 8. Reporting
- Executive summary (non-technical) via `auditing-accessibility.generate_report`
- Technical report (detailed findings)
- Legal compliance section
- Remediation roadmap with priorities
- Accessibility statement draft (W013 2.3.1.5)

---

## Workflow

### Phase 1: Scope Definition
```javascript
// 1. Check legal obligations
const obligations = await mcp.advising-a11y-obligations.check_obligations({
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
const codeTests = await mcp.writing-a11y-tests.generate_tests({
  type: 'code',
  component: 'full-page',
  selectors: input.project.testSelectors || DEFAULT_SELECTORS,
  wcagCriteria: requiredCriteria,
  url: input.project.urls[0]
});

// 2. Generate tests from journeys
if (input.project.journeys) {
  for (const journey of input.project.journeys) {
    await mcp.writing-a11y-tests.generate_tests({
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
const matrix = await mcp.checking-screen-reader-support.get_matrix_combinations();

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
const scripts = await mcp.writing-manual-sr-scripts.generate_script({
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
const audit = await mcp.auditing-accessibility.run_audit({
  config: auditConfig,
  existingEarlReports: [...earlReports],
  suppressions: [...suppressions]
});

// Wait for completion
while (audit.status === 'running') {
  await sleep(5000);
  audit = await mcp.auditing-accessibility.get_audit_status({ auditId: audit.auditId });
}

// Generate all reports
const reports = await mcp.auditing-accessibility.generate_report({
  auditId: audit.auditId,
  type: 'all',
  format: 'html'
});
```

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

## Ethical Requirements (Binding)

1. **Fair Compensation**: Expert testers paid at market rate for accessibility testing
2. **Own Devices**: Testers use their own configured assistive technology
3. **Flexible Scheduling**: Tests scheduled at tester's convenience
4. **No Automation Substitution**: Manual testing never replaced by automated tools
5. **Informed Consent**: Testers informed of scope, data usage, compensation

---

## Configuration Example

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

- All 11 MCP skills must be installed and configured (via `.opencode/mcp.json`)
- Guidepup fixtures available in CI (macOS/Windows runners)
- Fedlex API accessible (for legal obligations)
- Playwright browsers installed
- Node.js >= 20

---

## Usage

```bash
# Run full audit (interactive - will ask for confirmation at each step)
opencode run --agent a11y-auditor --prompt "Run full accessibility audit for BIT Portal"

# Run specific tier
opencode run --agent a11y-auditor --prompt "Run only automated tests (Automated Test Generation) for https://example.ch"

# Generate manual test scripts for experts
opencode run --agent a11y-auditor --prompt "Generate manual SR test scripts for journey 'checkout-flow'"
```