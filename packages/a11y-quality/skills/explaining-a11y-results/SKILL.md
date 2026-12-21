---
name: explaining-a11y-results
description: Generates fact-checked explanations of EARL accessibility results for developers, product owners, executives, and screen reader users in DE, FR, IT, and EN.
---
# Skill: explaining-a11y-results

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/a11y-quality

---

## Purpose

Generates **fact-checked, human-readable explanations** of accessibility test results from EARL data.

Every claim in the output **must be traceable to an EARL assertion** — no hallucinations, no inferred facts.

---

## Triggers

| Trigger | Context |
|---------|---------|
| **CI Report** | After automated test run, generate summary for PR |
| **Nightly SR Report** | After real SR regression, explain changes |
| **Audit Delivery** | Executive + technical reports for stakeholders |
| **Manual Review** | Tester needs explanation of specific failure |

---

## Capabilities

### 1. Fact-Checked Explanations
- Input: EARL report(s)
- Output: Structured explanation per criterion/assertion
- **Every sentence cites assertion ID(s)**
- Flags claims not backed by EARL data

### 2. Multi-Audience Output
| Audience | Format | Detail Level |
|----------|--------|--------------|
| **Developers** | Markdown/JSON | Technical (selector, rule, code fix hint) |
| **Product Owners** | Markdown | Business impact, WCAG criterion, priority |
| **Executives** | Markdown/PDF | Summary, risk, compliance status |
| **Screen Reader Users** | Markdown | SR-friendly (no icons, explicit labels) |

### 3. Explanation Types
| Type | Description |
|------|-------------|
| **Violation Explanation** | What failed, why it matters, how to fix |
| **Pass Explanation** | What passed, what was checked |
| **Regression Explanation** | What broke, since when, impact |
| **Suppression Explanation** | Why accepted, expiry, responsible |
| **Coverage Gap** | What wasn't tested, why, risk |

### 4. Language Support
- German (DE) — primary for BIT/FOITT
- French (FR) — for Romandie cantons
- Italian (IT) — for Ticino
- English (EN) — for international projects

---

## Inputs

```typescript
interface ExplainInput {
  earlReportPaths: string[];           // One or more EARL reports
  audience: 'developer' | 'product-owner' | 'executive' | 'screenreader-user';
  language: 'de' | 'fr' | 'it' | 'en';
  scope?: {
    criteria?: string[];               // Specific WCAG criteria
    modes?: ('automatic' | 'manual' | 'screenreader')[];
    outcomes?: ('passed' | 'failed' | 'cantTell' | 'inapplicable')[];
  };
  includePasses?: boolean;             // Default: false (only failures)
  includeSuppressed?: boolean;         // Default: true
  maxLength?: number;                  // Token limit for LLM consumption
}
```

---

## Outputs

```typescript
interface ExplanationOutput {
  generatedAt: string;
  audience: string;
  language: string;
  summary: {
    totalAssertions: number;
    passed: number;
    failed: number;
    cantTell: number;
    inapplicable: number;
    suppressed: number;
  };
  explanations: ExplanationEntry[];
  factCheck: FactCheckResult;
}

interface ExplanationEntry {
  assertionId: string;
  criterion: string;                   // WCAG criterion ID
  rule: string;                        // Tool rule ID (axe, ACT, etc.)
  outcome: 'passed' | 'failed' | 'cantTell' | 'inapplicable';
  selector: string;
  mode: 'automatic' | 'manual' | 'screenreader';
  explanation: string;                 // Fact-checked, cited
  citations: string[];                 // Assertion IDs
  fixHint?: string;                    // For developers
  businessImpact?: string;             // For product owners
  severity?: 'critical' | 'high' | 'medium' | 'low';
}

interface FactCheckResult {
  checked: number;
  verified: number;
  flagged: number;                     // Claims without EARL backing
  hallucinated: string[];              // Claims removed
}
```

---

## Fact-Check Process

1. **Parse EARL** → Extract all assertions with metadata
2. **Generate Draft Explanation** → Template-based per criterion/outcome
3. **Validate Each Claim** → Every factual statement must match an assertion
4. **Flag/Remove Unsupported** → Any claim not in EARL → flagged or removed
5. **Output + Report** → Explanation + fact-check summary

> **Rule**: If a claim cannot be verified against EARL, it is either flagged with `[UNVERIFIED]` or omitted entirely.

---

## Template System

### Violation Template (Developer)
```markdown
## {criterion} — {rule} — FAILED

**Selector:** `{selector}`
**Mode:** {mode}
**Assertion:** {assertionId}

**What happened:** {tool} reported: {result.description}

**Why it matters:** {criterionDescription} — {wcagDescription}

**How to fix:** {fixHint}

**Citations:** {assertionId}
```

### Violation Template (Product Owner)
```markdown
## {criterion} — {severity}

**Component:** `{selector}`
**Test Type:** {mode}

**Issue:** {plainLanguageDescription}

**Impact on Users:** {userImpact}

**Compliance:** Violates WCAG {criterion} ({level})

**Citations:** {assertionId}
```

### Regression Template
```markdown
## REGRESSION — {criterion} — {rule}

**Selector:** `{selector}`
**Previous Run:** {previousDate} ({previousCommit})
**Current Run:** {currentDate} ({currentCommit})
**Change:** {previousOutcome} → {currentOutcome}

**Likely Cause:** {diffAnalysis}

**Citations:** {previousAssertionId}, {currentAssertionId}
```

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `explain_report` | Generates full explanation from EARL report(s) |
| `explain_assertion` | Explains a single assertion by ID |
| `get_templates` | Returns available explanation templates |
| `fact_check` | Validates an explanation against EARL data |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@bit-a11y/a11y-quality-shared` | EARL validators, WCAG registry, i18n |
| `@bit-a11y/a11y-quality` | Types, WCAG criteria |
| `@bit-a11y/recording-a11y-results` | Load EARL reports |

---

## References

- [EARL 1.0 Schema](https://www.w3.org/ns/earl)
- [WCAG 2.2 Understanding Docs](https://www.w3.org/WAI/WCAG22/Understanding/)
- [Methodology](../references/methodology.md) — Fact-check enforcement
- [Limits](../references/limits.md) — What tools can't detect