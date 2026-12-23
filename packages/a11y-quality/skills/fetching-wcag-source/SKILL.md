---
name: fetching-wcag-source
description: Reads and verifies official WCAG criteria and understanding documents from the local w3c/wcag snapshot for deterministic fact-checking.
---
# Skill: fetching-wcag-source

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/fetching-wcag-source

---

## Purpose

Reads a bundled local WCAG snapshot to enable deterministic fact-checking of WCAG references. Network fetching, cache refresh, ETag checks and update checks are not implemented; `check_updates` is unregistered and direct calls report `not_run`.

This skill ensures that all WCAG criteria numbers, text, conformance levels, and mappings in the toolkit are verified against the authoritative source — not hallucinated or outdated.

---

## Triggers

| Trigger | Context |
|---------|---------|
| **Fact-check run** | `fact-check.ts` script validates WCAG references |
| **Skill initialization** | Other skills need authoritative WCAG data |
| **CI/CD pipeline** | Nightly verification against upstream changes |
| **Manual verification** | Developer wants to confirm a specific criterion |

---

## Capabilities

### 1. Source Repository Access

| Source | URL Pattern | Content |
|--------|-------------|---------|
| **Success Criteria (SC)** | `guidelines/sc/22/{sc-handle}.html` | Normative SC text, level, change status |
| **Definitions** | `guidelines/terms/22/{term}.html` | Term definitions with `dfn` IDs |
| **Understanding Docs** | `understanding/22/{sc-handle}.html` | How to meet, examples, resources |
| **Techniques** | `techniques/{technology}/{technique-id}.html` | Sufficient/advisory techniques per SC |
| **WCAG 2.2 Index** | `guidelines/index.html` | Complete SC list with numbering |

### 2. Data Extraction

```typescript
interface WCAGSuccessCriterion {
  number: string;           // "1.1.1"
  handle: string;           // "non-text-content"
  title: string;            // "Non-text Content"
  level: 'A' | 'AA' | 'AAA';
  change: 'Unchanged' | 'Changed' | 'New';  // vs WCAG 2.1
  text: string;             // Normative SC text
  understandingUrl: string; // Link to understanding doc
  techniques: TechniqueRef[];
}

interface TechniqueRef {
  id: string;               // "H37", "G196", "ARIA1"
  technology: 'html' | 'css' | 'aria' | 'general' | 'svg' | 'pdf' | 'flash' | 'silverlight';
  type: 'sufficient' | 'advisory' | 'failure';
  title: string;
}
```

### 3. Verification Functions

| Function | Purpose |
|----------|---------|
| `verifyCriterion(number)` | Returns authoritative SC data for a criterion number |
| `verifyAllCriteria(version)` | Verifies the AA baseline from the local snapshot (55 criteria for 2.2) |
| `verifyMapping(criterion, technique)` | Checks if technique is listed for criterion |
| `getCriterionText(number)` | Returns exact normative text |
| `getConformanceLevel(number)` | Returns A/AA/AAA |
| `checkForUpdates()` | Not implemented; snapshot is static |

### 4. Caching Strategy

```
~/.cache/bit-a11y/wcag-source/
├── sc-22/                 # Success criteria HTML files
├── understanding-22/      # Understanding docs
├── techniques/            # Technique files (by technology)
├── index.json             # Parsed index of all criteria
├── manifest.json          # Cache metadata (fetchedAt, etags, versions)
└── verification-report.json  # Last verification results
```

- **TTL**: 7 days for SC/Understanding, 30 days for Techniques
- **Invalidation**: On-demand via `checkForUpdates()` or CI nightly
- **Offline-first**: Works without network after initial fetch

---

## Inputs

```typescript
interface FetchInput {
  version?: '2.0' | '2.1' | '2.2';  // Default: '2.2'
  criteria?: string[];              // Specific criteria to fetch (e.g. ['1.1.1', '2.4.11'])
  includeUnderstanding?: boolean;   // Default: true
  includeTechniques?: boolean;      // Default: false (large)
  technologies?: string[];          // If techniques: ['html', 'aria', 'css']
  forceRefresh?: boolean;           // Bypass cache
}
```

---

## Outputs

```typescript
interface FetchResult {
  version: string;
  fetchedAt: string;
  criteria: WCAGSuccessCriterion[];
  cacheStatus: 'hit' | 'miss' | 'updated';
  errors: string[];
}

interface VerificationResult {
  criterion: string;
  expected: WCAGSuccessCriterion;
  actual: WCAGSuccessCriterion;      // From toolkit (wcag-criteria.ts)
  match: boolean;
  mismatches: Mismatch[];
}

interface Mismatch {
  field: 'number' | 'title' | 'level' | 'text' | 'change';
  expected: string;
  actual: string;
}
```

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `fetch_criterion` | Read single criterion from local snapshot (e.g., "1.1.1") |
| `fetch_all_criteria` | Read all criteria for a version from local snapshot (default 2.2) |
| `fetch_understanding` | Read understanding doc from local snapshot |
| `fetch_techniques` | Read techniques from local snapshot |
| `verify_toolkit_criteria` | Compare toolkit's wcag-criteria.ts against source |
| `check_updates` | Not implemented and unregistered |
| `get_cache_status` | Show cache metadata (age, size, last verification) |

---

## Example Usage

```bash
# Fetch single criterion
npx tsx fetching-wcag-source fetch --criterion 1.1.1

# Fetch all WCAG 2.2 AA criteria
npx tsx fetching-wcag-source fetch-all --level AA

# Verify toolkit against source
npx tsx fetching-wcag-source verify

# Check for upstream updates
npx tsx fetching-wcag-source check-updates
```

```typescript
// MCP Tool: fetch_criterion
await mcpTools.fetch_criterion({
  criterion: '2.4.11',  // Focus Not Obscured (Minimum) - new in 2.2
  version: '2.2',
  includeUnderstanding: true
});

// MCP Tool: verify_toolkit_criteria
await mcpTools.verify_toolkit_criteria({
  version: '2.2',
  level: 'AA'
});
```

---

## Integration Points

| Consumer | Use Case |
|----------|----------|
| `fact-check.ts` script | Validates all WCAG references in explanations |
| `wcag-criteria.ts` | Shared WCAG registry source (55 active WCAG 2.2 AA criteria) |
| `advising-a11y-obligations` | Legal mappings reference authoritative SC text |
| `explaining-a11y-results` | Explanations cite exact normative text |
| CI/CD pipeline | No nightly update check (not implemented) |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `cheerio` | HTML parsing of SC/Understanding/Technique files |
| `zod` | Input validation |
| `commander` | CLI |
| `@bit-a11y/a11y-quality-shared` | Config, cache utilities |

---

## References

- [w3c/wcag Repository](https://github.com/w3c/wcag)
- [WCAG 2.2 Guidelines](https://w3c.github.io/wcag/guidelines/22/)
- [WCAG 2.2 Understanding Docs](https://www.w3.org/WAI/WCAG22/Understanding/)
- [WCAG Techniques](https://www.w3.org/WAI/WCAG22/Techniques/)
- [GitHub Raw Content URL Pattern](https://raw.githubusercontent.com/w3c/wcag/main/guidelines/sc/22/non-text-content.html)

---

## Implementation Notes

### GitHub Access Strategy

**Legacy design note (not implemented): Raw GitHub URLs**
```
https://raw.githubusercontent.com/w3c/wcag/main/guidelines/sc/22/{handle}.html
```
- Not used: no GitHub network access in current implementation
- Simple, no API dependency

**Legacy design note (not implemented): GitHub REST API**
```
GET /repos/w3c/wcag/contents/guidelines/sc/22
```
- Lists all files, gets metadata (ETag, size)
- `GITHUB_TOKEN` is not read by the current code

**Recommended**: Hybrid — use raw URLs for fetching, API for listing/checking updates.

### Parsing Strategy

SC HTML structure (from repository documentation):
```html
<section class="sc">
  <h4>Non-text Content</h4>
  <p class="conformance-level">A</p>
  <p class="change">Unchanged</p>
  <p>All non-text content...</p>
  <dl>
    <dt>Controls, Input</dt>
    <dd>...</dd>
  </dl>
  <p class="note">...</p>
</section>
```

Legacy design note (not active; the current implementation reads pre-extracted JSON):
- `h4` → title/handle
- `.conformance-level` → A/AA/AAA
- `.change` → Unchanged/Changed/New
- `p` (first) → main text
- `dl` → sub-points
- `.note` → notes

### Version Handling

| Version | Folder | Status |
|---------|--------|--------|
| 2.0 | `guidelines/sc/20/` | Frozen (Recommendation) |
| 2.1 | `guidelines/sc/21/` | Frozen (Recommendation) |
| 2.2 | `guidelines/sc/22/` | Current (Recommendation) |
| 3.0 | `guidelines/sc/30/` | Draft (future) |

Toolkit targets **WCAG 2.2 AA** (55 active criteria in the shared registry).

---

## Error Handling

No network path is implemented; the skill reads a local snapshot. Missing criteria return a `WcagSourceError`. Legacy network error designs (timeout, rate limit, GitHub outage) are not implemented.

---

## Testing

| Test | Description |
|------|-------------|
| Unit: parseSC() | Parse sample SC HTML → WCAGSuccessCriterion |
| Unit: fetchAll() | Read all 2.2 AA criteria from local snapshot → 55 items |
| Integration: verifyToolkit() | Compare wcag-criteria.ts against fetched data |
| E2E: cache behavior | Miss → fetch → cache → hit → force refresh |
| E2E: update detection | Simulate upstream change → detect → report |