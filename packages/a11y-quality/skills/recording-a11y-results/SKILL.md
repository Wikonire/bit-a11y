---
name: recording-a11y-results
description: Records, merges, diffs, and suppresses accessibility results as EARL 1.0 JSON-LD and builds WCAG coverage matrices and suppression registers.
---
# Skill: recording-a11y-results

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/a11y-quality

---

## Purpose

Records and aggregates accessibility test results into **EARL 1.0 JSON-LD** format – the single source of truth for this toolkit.

Collects from:
- Automated checks (axe-core, Playwright)
- Virtual Screen Reader (Guidepup VSR)
- Real Screen Readers (NVDA, VoiceOver via Guidepup fixtures)
- Manual tests (paid expert testers)

---

## Triggers

| Trigger | Context |
|---------|---------|
| **CI Run** | After every automated test run (axe, Playwright, VSR) |
| **Nightly SR** | After real SR regression tests |
| **Manual Session** | After expert tester completes manual script |
| **Audit** | Aggregates all sources for full audit report |

---

## Capabilities

### 1. EARL Report Creation
- Creates valid EARL 1.0 JSON-LD from raw test results
- Normalizes results from different tools (axe, Playwright, Guidepup, manual)
- Adds metadata: tool versions, commit hash, branch, timestamp, environment

### 2. Result Aggregation
- Merges multiple EARL reports (per tool, per SR, per run)
- Deduplicates assertions by criterion + selector + tool
- Computes coverage matrix (automatic | manual | screenreader | untested)

### 3. Baseline Management
- Stores baseline EARL reports for diff comparison
- Supports ratchet mode (only new violations block CI)

### 4. Output Formats
| Format | Purpose |
|--------|---------|
| `earl-reports/earl-<uuid>.json` | Machine-readable EARL 1.0 |
| `earl-reports/earl-<timestamp>.jsonld` | Linked Data format |
| `earl-reports/summary-<timestamp>.md` | Human-readable summary |

---

## Inputs

```typescript
interface RecordingInput {
  source: 'axe' | 'playwright' | 'vsr' | 'nvda' | 'voiceover' | 'manual' | 'merged';
  rawResults: any;                    // Tool-specific raw output
  context: {
    url: string;
    commit: string;
    branch: string;
    toolVersions: Record<string, string>;
    environment: {
      os: string;
      browser: string;
      screenreader?: string;
      screenreaderVersion?: string;
    };
    wcagBaseline: string[];           // e.g. WCAG 2.2 AA criteria IDs
  };
  suppressions?: SuppressionEntry[];  // Known/accepted violations
}
```

---

## Outputs

```typescript
interface EARLReport {
  '@context': 'http://www.w3.org/ns/earl#';
  '@type': 'Report';
  assertions: EARLAssertion[];
  generatedAt: string;
  generatedBy: Agent;
  toolVersions: Record<string, string>;
  commit: string;
  branch: string;
}

interface EARLAssertion {
  '@type': 'Assertion';
  assertionId: string;                // urn:uuid:...
  subject: TestSubject;
  test: TestCriterion;
  result: Result;
  mode: 'automatic' | 'manual' | 'screenreader' | 'semiauto';
  testedBy: Agent;
  date: string;
}
```

---

## EARL Structure (W3C Standard + Extensions)

### TestSubject
```json
{
  "@type": "TestSubject",
  "title": "Login Page",
  "url": "https://bit.admin.ch/login",
  "snippet": "button[data-testid=submit]"
}
```

### TestCriterion
```json
{
  "@type": "TestCriterion",
  "title": "1.4.3 Contrast Minimum",
  "description": "Text has 4.5:1 contrast ratio",
  "wcagCriterion": "1.4.3",
  "actRule": "color-contrast"
}
```

### Result
```json
{
  "@type": "Result",
  "outcome": "passed" | "failed" | "cantTell" | "inapplicable",
  "description": "Contrast ratio 5.2:1 meets 4.5:1 requirement",
  "pointer": "button[data-testid=submit]",
  "confidence": 0.95
}
```

### Agent (Tool or Human)
```json
{
  "@type": "Agent",
  "name": "axe-core",
  "type": "Software",
  "version": "4.8.0"
}
```
```json
{
  "@type": "Agent",
  "name": "Maria Screenreader-User",
  "type": "Person",
  "description": "Paid expert tester, NVDA user"
}
```

---

## Suppression Register

```typescript
interface SuppressionEntry {
  id: string;                         // urn:uuid:...
  ruleId: string;                     // axe rule ID or WCAG criterion
  tool: string;                       // axe, playwright, vsr, nvda, voiceover, manual
  selector: string;                   // CSS selector
  justification: string;              // Why accepted
  responsible: string;                // Person who approved
  createdAt: string;
  expiresAt?: string;                 // Optional expiry
  status: 'active' | 'expired' | 'revoked';
}
```

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `create_earl_report` | Creates EARL report from raw results |
| `merge_earl_reports` | Merges multiple EARL reports into one |
| `load_earl_report` | Loads and validates an EARL report |
| `list_earl_reports` | Lists available EARL reports |
| `add_suppression` | Adds entry to suppression register |
| `list_suppressions` | Lists suppression entries |
| `generate_coverage_matrix` | Creates coverage matrix from EARL |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@bit-a11y/a11y-quality-shared` | EARL builders, validators, WCAG registry |
| `@bit-a11y/a11y-quality` | Types, WCAG criteria |

---

## References

- [W3C EARL 1.0 Schema](https://www.w3.org/ns/earl)
- [ACT Rules Format](https://www.w3.org/TR/act-rules-format/)
- [Methodology](../references/methodology.md) – Three-tier model, EARL as single source of truth
- [Limits](../references/limits.md) – Tool limitations, statistical limits

---

## Ethical Notes

> **Manual results from paid experts** are recorded with full attribution (name, type: Person). No anonymous "manual" entries.
> **Suppression register** is auditable – every entry has responsible person, justification, expiry.
> **Data ownership** – Expert testers own their results; toolkit only aggregates with consent.