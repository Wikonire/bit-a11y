---
name: auditing-accessibility
description: Orchestrates accessibility audit phases and reports missing screen reader and manual AT checks without claiming conformance unless all mandatory tiers and WCAG criteria have results.
---
# Skill: auditing-accessibility

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/auditing-accessibility

---

## Purpose

Orchestrates accessibility audit phases by combining other skills. The skill does not execute real screen reader or manual AT tests; it generates configurations/scripts and reports missing checks. Audit reports never claim `passed` without every mandatory tier and every applicable WCAG criterion result.

---

## Triggers

| Trigger | Context |
|---------|---------|
| **Project Audit** | Scheduled or on-demand full accessibility audit |
| **Release Gate** | Pre-release compliance verification |
| **Compliance Review** | Periodic legal compliance check (W013, BehiG, EMBAG) |
| **Regression Check** | Post-change audit to detect regressions |

---

## Capabilities

### 1. Audit Orchestration Workflow

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUDIT WORKFLOW                                │
├─────────────────────────────────────────────────────────────────┤
│  1. SCOPE DEFINITION                                            │
│     ├── Organization type & project classification               │
│     ├── Legal obligations (advising-a11y-obligations)           │
│     ├── WCAG target (2.2 AA baseline)                           │
│     └── Test scope (pages, components, flows)                   │
├─────────────────────────────────────────────────────────────────┤
│  2. AUTOMATED TEST GENERATION                                  │
│     ├── axe-core + Playwright checks (writing-a11y-tests)       │
│     ├── Test generation only (no VSR execution here)            │
│     └── Test generation only; EARL only after inline execution  │
├─────────────────────────────────────────────────────────────────┤
│  3. REGRESSION AT TESTS (Nightly)                    │
│     ├── Planned only; not executed by this skill               │
│     └── Reports missing SR tests as not_run                    │
├─────────────────────────────────────────────────────────────────┤
│  4. MANUAL AT TESTS (Pre-release)                       │
│     ├── Manual AT scripts generated only                       │
│     ├── No expert results are collected by this skill           │
│     └── Reports manual tier as needs_human_review               │
├─────────────────────────────────────────────────────────────────┤
│  5. AGGREGATION & ANALYSIS                                      │
│     ├── Merge all EARL reports (recording-a11y-results)         │
│     ├── Coverage matrix (auto/manual/SR/mixed/untested)         │
│     ├── Gap analysis vs legal obligations (advising-a11y-obligations)│
│     ├── Suppression register management                         │
│     └── Fact-checked explanations (explaining-a11y-results)     │
├─────────────────────────────────────────────────────────────────┤
│  6. REPORTING                                                   │
│     ├── Executive summary (non-technical)                       │
│     ├── Technical report (placeholder with status block)        │
│     ├── Legal compliance section                                │
│     ├── Remediation roadmap with priorities                     │
│     └── Accessibility statement draft                           │
└─────────────────────────────────────────────────────────────────┘
```

### 2. Audit Phases

| Phase | Skills Used | Output |
|-------|-------------|--------|
| **Scope** | `advising-a11y-obligations` | Legal obligations, deadlines, required WCAG criteria |
| **Automated** | `writing-a11y-tests`, `recording-a11y-results` | Test generation; EARL only with inline execution, otherwise not_run |
| **Screen Reader** | `checking-screen-reader-support` | Configuration only; no SR execution (not_run) |
| **Manual** | `writing-manual-sr-scripts`, `recording-a11y-results` | Scripts only; needs_human_review |
| **Analysis** | `recording-a11y-results`, `advising-a11y-obligations` | Coverage matrix, gaps, suppressions |
| **Explanation** | `explaining-a11y-results` | Fact-checked explanations per finding |
| **Validation** | `validating-a11y-output` | Report accessibility validation |
| **Reporting** | All | Executive + Technical reports |

### 3. Audit Configuration

```typescript
interface AuditConfig {
  organization: {
    type: 'bund' | 'kanton' | 'gemeinde' | 'oeffentliches-unternehmen' | 'privat';
    name: string;
    canton?: string;
    legalForm?: string;
  };
  project: {
    type: 'new' | 'existing' | 'redesign';
    scope: 'website' | 'webapp' | 'mobile' | 'document' | 'kiosk' | 'mixed';
    wcagTarget: '2.2-aa';
    urls: string[];                    // Pages to audit
    components?: string[];             // Component paths
    journeys?: JourneyDefinition[];    // User journeys
  };
  tiers: {
    automated: boolean;                // Automated Test Generation: VSR + axe/Playwright
    screenReader: boolean;             // Mandatory tier; real SR not executed here (not_run)
    manual: boolean;                   // Manual AT Tests: Paid experts
  };
  schedule?: {
    automatedFrequency: 'commit' | 'daily' | 'weekly';
    screenReaderFrequency: 'nightly' | 'weekly';
    manualFrequency: 'pre-release' | 'quarterly';
  };
  output: {
    formats: ('html' | 'json')[];      // pdf, earl and sarif output are not implemented
    executiveSummary: boolean;
    technicalReport: boolean;
    accessibilityStatement: boolean;
    remediationRoadmap: boolean;
  };
}
```

### 4. Coverage Matrix (from recording-a11y-results)

| Category | Criteria Count | Tested | Passed | Failed | Gaps |
|----------|----------------|--------|--------|--------|------|
| **Automatic** | 30 | 30 | 28 | 2 | 0 |
| **Manual** | 15 | 10 | 8 | 2 | 5 |
| **Screen Reader** | 13 | 13 | 11 | 2 | 0 |
| **Mixed** | 8 | 5 | 4 | 1 | 3 |
| **Untested** | 5 | 0 | 0 | 0 | 5 |
| **TOTAL** | 55 (WCAG 2.2 AA baseline) | - | - | - | - |

### 5. Remediation Roadmap

| Priority | Criteria | Legal Basis | Effort | Owner | Target Date |
|----------|----------|-------------|--------|-------|-------------|
| Critical | 1.1.1, 1.4.3, 2.1.1 | BehiG Art. 8, W013 2.3.1.1 | High | Dev Team | Sprint 1 |
| High | 2.4.6, 3.3.2 | W013 2.3.1.5 | Medium | Dev Team | Sprint 2 |
| Medium | 1.3.1, 2.4.3 | BehiG Art. 10 | Medium | UX + Dev | Sprint 3 |
| Low | 3.1.5 (Leichte Sprache) | W013 2.3.1.3 (SOLL) | Low | Content | Sprint 4 |

---

## Inputs

```typescript
interface AuditInput {
  config: AuditConfig;
  existingEarlReports?: string[];     // Paths to existing EARL reports
  suppressions?: SuppressionEntry[];  // Pre-existing suppressions
}

interface AuditOutput {
  auditId: string;
  startedAt: string;
  completedAt?: string;
  status: 'running' | 'completed' | 'failed' | 'partial';
  config: AuditConfig;
  phases: AuditPhaseResult[];
  coverageMatrix: CoverageMatrix;
  gaps: Gap[];
  suppressions: SuppressionEntry[];
  reports: {
    executiveSummary?: string;        // HTML/Markdown
    technicalReport?: string;         // HTML/Markdown
    accessibilityStatement?: string;  // HTML/Markdown
    remediationRoadmap?: string;      // JSON/Markdown
    earlReport: string;               // Path to merged EARL
    sarifReport?: string;             // Not implemented
  };
  explanations: ExplanationOutput;    // From explaining-a11y-results
}

interface AuditPhaseResult {
  phase: 'scope' | 'automated' | 'screenReader' | 'manual' | 'analysis' | 'explanation' | 'validation' | 'reporting';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'not_run' | 'needs_human_review';
  startedAt: string;
  completedAt?: string;
  earlReportPath?: string;
  errors?: string[];
  warnings?: string[];
}
```

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `run_audit` | Executes full audit workflow (async, returns audit ID) |
| `get_audit_status` | Returns current status of running audit |
| `get_audit_results` | Returns completed audit results |
| `get_gaps` | Returns identified gaps with priorities |
| `generate_report` | Generates specified report format |
| `list_audits` | Lists all audits with status |
| `cancel_audit` | Cancels running audit |

---

## Example Usage

```bash
# Run full audit
npx tsx auditing-accessibility run \
  --org-type bund --org-name BIT \
  --project-type new --scope website \
  --urls "https://example.ch,https://example.ch/about" \
  --tiers automated,screenReader,manual \
  --output-formats html,json,earl

# Check audit status
npx tsx auditing-accessibility status --audit-id <id>

# Get results
npx tsx auditing-accessibility results --audit-id <id> --format html

# Generate specific report
npx tsx auditing-accessibility report --audit-id <id> --type executive
```

```typescript
// MCP Tool: run_audit
await mcpTools.run_audit({
  config: {
    organization: { type: 'bund', name: 'BIT' },
    project: {
      type: 'new',
      scope: 'website',
      wcagTarget: '2.2-aa',
      urls: ['https://example.ch']
    },
    tiers: { automated: true, screenReader: true, manual: true },
    output: { formats: ['html', 'json', 'earl'], executiveSummary: true, technicalReport: true }
  }
});

// MCP Tool: get_gaps
await mcpTools.get_gaps({ auditId: 'audit-123' });
```

---

## Integration Points

| Integration | Purpose |
|-------------|---------|
| **All Skills** | Orchestrates the complete workflow |
| **CI/CD** | `run_audit` as pipeline step |
| **Project Management** | Audit scheduling, tracking |
| **Legal/Compliance** | Evidence for W013, BehiG compliance |
| **Accessibility Statement** | Generates draft; claims conformance only when `overallState` is `passed` |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@bit-a11y/writing-a11y-tests` | Automated test generation |
| `@bit-a11y/checking-screen-reader-support` | SR regression testing |
| `@bit-a11y/writing-manual-sr-scripts` | Manual test scripts |
| `@bit-a11y/recording-a11y-results` | EARL creation, merge, coverage |
| `@bit-a11y/explaining-a11y-results` | Fact-checked explanations |
| `@bit-a11y/validating-a11y-output` | Report validation |
| `@bit-a11y/advising-a11y-obligations` | Legal scope, gap analysis |
| `@bit-a11y/a11y-quality-shared` | Config, EARL types, utilities |

---

## References

- [W013 v1.0](https://www.bk.admin.ch/bit/de/home/das-bit/weisungen-und-standards/weisung-w013.html) — Audit requirements (2.3.1.5 Erklärung, 2.3.1.6 Feedback)
- [eCH-0059 V3](https://www.ech.ch/vechweb/page?p=dossier&documentNumber=eCH-0059&documentVersion=3.0) — WCAG 2.1 AA baseline
- [BIT Accessibility Methodology](https://www.bit.admin.ch/en/accessibility) — Three-tier model
- [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) — 55 criteria baseline
- [EARL 1.0](https://www.w3.org/TR/EARL10-Schema/) — Report format