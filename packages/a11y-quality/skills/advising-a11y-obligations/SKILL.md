---
name: advising-a11y-obligations
description: Looks up Swiss accessibility legal obligations and deadlines for federal, cantonal, municipal, public enterprise, and private organizations via Fedlex, including gap analysis.
---
# Skill: advising-a11y-obligations

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/a11y-quality

---

## Purpose

Provides **legal obligation lookup** for accessibility compliance in the Swiss context. Uses Fedlex (Swiss Federal Law) to fetch current legal requirements, deadlines, and responsibilities for different organization types.

This skill answers questions like:
- What accessibility laws apply to a federal agency vs. a canton vs. a municipality?
- What are the deadlines for implementing WCAG 2.2 AA?
- Which articles of BehiG, EMBAG, W013, eCH-0059 apply to my organization?
- What are the penalties for non-compliance?

---

## Triggers

| Trigger | Context |
|---------|---------|
| **Project Setup** | Determine applicable laws for new project |
| **Audit Planning** | Identify legal scope for audit |
| **Compliance Review** | Check current obligations and deadlines |
| **Risk Assessment** | Gap analysis against legal requirements |

---

## Capabilities

### 1. Organization Type Classification

| Org Type | Key Laws | Notes |
|----------|----------|-------|
| **Bund** (Federal) | BehiG, EMBAG, W013, eCH-0059 V3, IVG, BESA | Direct federal obligation |
| **Kanton** (Canton) | BehiG, kantonale ELG/BehiG, eCH-0059 | Varies by canton |
| **Gemeinde** (Municipality) | kantonale ELG, BehiG (indirect) | Delegated from canton |
| **Öffentl. Unternehmen** (Public enterprise) | BehiG, EMBAG (if federal mandate) | Depends on legal form |

### 2. Core Federal Laws (from Fedlex)

| SR Number | Law | Key Articles for AT/CRPD |
|-----------|-----|--------------------------|
| **151.3** | BehiG (Behindertengleichstellungsgesetz) | Art. 8 Angemessene Vorkehrungen, Art. 9 Zugang zu Bauwerken, Art. 10-13 Dienstleistungen |
| **172.010.1** | EMBAG (E-Government-Gesetz) | Art. 3 Barrierefreiheit, Art. 4 Zugänglichkeit |
| **172.019.1** | DigiV (Digitalisierungsverordnung) | Art. 40 Nachhaltige digitale Transformation (Basis für W013) |
| **W013 v1.0** | Weisung nachhaltige digitale Transformation | 2.3.1.1 Websites/Apps, 2.3.1.2 Dokumente, 2.3.1.3 Leichte Sprache/Gebärdensprache, 2.3.1.4 Native Apps, 2.3.1.5 Erklärung, 2.3.1.6 Feedback |
| **eCH-0059 V3** | Standard Barrierefreie Websites | WCAG 2.1 AA baseline (superseded by WCAG 2.2 AA) |
| **831.20** | IVG (Invalidenversicherung) | Art. 14 Assistenzbeitrag, Art. 15 Hilfsmittel |
| **832.10** | KVG (Krankenversicherungsgesetz) | Art. 31 Hilfsmittel |
| **831.10** | BESA (Berufliche Rehabilitation) | Art. 1-3 Rehabilitation |

### 3. Deadline Tracking

| Law | Requirement | Deadline | Status |
|-----|-------------|----------|--------|
| BehiG Art. 8 | Angemessene Vorkehrungen für Web | Ongoing | In force |
| EMBAG Art. 3-4 | Barrierefreie E-Gov Services | 2024-01-01 | In force |
| DigiV Art. 40 | Nachhaltige digitale Transformation (W013 Erlass) | 2026-01-01 | In force |
| W013 2.3.1.1 | WCAG 2.1 AA für Websites/mobile Apps (neu/grundlegend überarbeitet) | 2026-01-01 | In force |
| W013 2.3.1.2 | WCAG 2.1 AA / PDF-UA für Dokumente (neu/grundlegend überarbeitet) | 2026-01-01 | In force |
| W013 2.3.1.3 | Leichte Sprache & Gebärdensprache (SOLL) | 2026-01-01 | In force |
| W013 2.3.1.4 | WCAG 2.1 AA für Native Apps (neu/grundlegend überarbeitet) | 2026-01-01 | In force |
| W013 2.3.1.5 | Erklärung zur Barrierefreiheit | 2026-01-01 | In force |
| W013 2.3.1.6 | Feedback-Mechanismus | 2026-01-01 | In force |
| W013 Review | Weisung Überprüfung durch DTI | 2030-01-01 | Upcoming |
| eCH-0059 V3 | WCAG 2.1 AA compliance | 2024-01-01 | In force |

### 4. Gap Analysis

Compares current project state against legal requirements:
- Which WCAG criteria are legally required vs. recommended
- Which laws apply to the specific organization
- Missing documentation (declaration of conformity, etc.)
- Testing gaps (manual, automated, screen reader)

---

## Inputs

```typescript
interface ObligationCheckInput {
  organization: {
    type: 'bund' | 'kanton' | 'gemeinde' | 'oeffentliches-unternehmen' | 'privat';
    name: string;
    canton?: string;              // Required for kanton/gemeinde
    legalForm?: string;           // e.g., 'Anstalt öffentlichen Rechts', 'AG', 'Stiftung'
    mandate?: string;             // Federal mandate reference (for public enterprises)
  };
  project?: {
    type: 'new' | 'existing' | 'redesign';
    scope: 'website' | 'webapp' | 'mobile' | 'document' | 'kiosk' | 'mixed';
    wcagTarget: '2.1-aa' | '2.2-aa';
  };
  language?: 'de' | 'fr' | 'it';
}

interface ObligationResult {
  organization: ObligationCheckInput['organization'];
  applicableLaws: ApplicableLaw[];
  deadlines: Deadline[];
  requiredCriteria: WCAGCriterionRef[];
  gaps: Gap[];
  recommendations: Recommendation[];
}

interface ApplicableLaw {
  srNumber: string;
  title: { de: string; fr: string; it: string };
  abbreviation: { de: string; fr: string; it: string };
  articles: ApplicableArticle[];
  eliId: string;
  status: 'in_force' | 'upcoming' | 'repealed';
}

interface ApplicableArticle {
  number: string;
  title: { de: string; fr: string; it: string };
  text: { de: string; fr: string; it: string };
  requirement: 'mandatory' | 'recommended' | 'conditional';
  wcagMapping?: string[];         // WCAG criteria this article maps to
}

interface Deadline {
  law: string;
  article: string;
  requirement: string;
  deadline: string;               // ISO date
  status: 'passed' | 'upcoming' | 'ongoing';
  daysRemaining?: number;
}

interface WCAGCriterionRef {
  criterion: string;              // e.g., "1.4.3"
  title: string;
  level: 'A' | 'AA' | 'AAA';
  legalBasis: string[];           // SR numbers
  mandatory: boolean;
}

interface Gap {
  criterion: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  legalBasis: string;
  recommendation: string;
}

interface Recommendation {
  priority: 'immediate' | 'short-term' | 'medium-term' | 'long-term';
  action: string;
  legalBasis: string;
  effort: 'low' | 'medium' | 'high';
}
```

---

## Default Configuration

```json
{
  "cacheTtlMs": 86400000,
  "defaultLanguage": "de",
  "includeUpcomingDeadlines": true,
  "includeCantonalLaws": true,
  "wcagBaseline": "2.2-aa"
}
```

---

## MCP Tools

| Tool | Description |
|------|-------------|
| `check_obligations` | Returns applicable laws, articles, deadlines, and gaps for an organization/project |
| `get_deadlines` | Lists all upcoming and passed deadlines for given laws |
| `gap_analysis` | Compares current state against legal requirements |
| `get_law_details` | Fetches full article text and metadata for a specific law/article |
| `list_registered_laws` | Lists all pre-registered federal laws relevant to AT/CRPD |

---

## Example Usage

```bash
# Check obligations for a federal agency
npx tsx advising-a11y-obligations check --org-type bund --org-name "BIT" --project-type new --scope website --wcag-target 2.2-aa

# Check obligations for a canton
npx tsx advising-a11y-obligations check --org-type kanton --org-name "Zürich" --canton ZH

# Get upcoming deadlines
npx tsx advising-a11y-obligations deadlines --laws 151.3,172.010.1,W013

# Gap analysis against current EARL report
npx tsx advising-a11y-obligations gap --earl-report ./reports/earl.json --org-type bund
```

```typescript
// MCP Tool: check_obligations
await mcpTools.check_obligations({
  organization: {
    type: 'bund',
    name: 'BIT',
    legalForm: 'Bundesamt'
  },
  project: {
    type: 'new',
    scope: 'website',
    wcagTarget: '2.2-aa'
  },
  language: 'de'
});

// MCP Tool: gap_analysis
await mcpTools.gap_analysis({
  earlReportPath: './reports/earl.json',
  organization: { type: 'bund', name: 'BIT' }
});
```

---

## Integration Points

| Integration | Purpose |
|-------------|---------|
| **Project Initiation** | Determine legal scope before development |
| **Audit Planning** | `auditing-accessibility` skill uses this for scope |
| **Compliance Reporting** | Generate legal compliance section in audit reports |
| **CI/CD** | Fail build if legal deadlines missed |
| **Fedlex Lookup** | Uses `@bit-a11y/fedlex-lookup` for live law data |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@bit-a11y/fedlex-lookup` | Live Swiss federal law data (SRU, REST, SPARQL) |
| `@bit-a11y/a11y-quality-shared` | Config, EARL types, utilities |
| `zod` | Input validation |

---

## References

- [BehiG (SR 151.3)](https://www.fedlex.admin.ch/eli/cc/2002/9999_9999_9999/de)
- [EMBAG (SR 172.010.1)](https://www.fedlex.admin.ch/eli/fga/2023/78/de)
- [DigiV (SR 172.019.1)](https://www.fedlex.admin.ch/eli/cc/2025/XXX_XXX_XXX/de) — Digitalisierungsverordnung, Art. 40
- [Weisung W013 v1.0](https://www.bit.admin.ch/bit/de/home/das-bit/weisungen-und-standards/weisung-w013.html) — Nachhaltige digitale Transformation, in Kraft seit 2026-01-01
- [eCH-0059 V3](https://www.ech.ch/vechweb/page?p=dossier&documentNumber=eCH-0059&documentVersion=3.0)
- [CRPD/C/8 Guidelines](https://tbinternet.ohchr.org/_layouts/15/committee/CRPD/CRPD_C_8_10637_E.pdf)
- [UN GA Resolution A/RES/80/305](https://documents.un.org/doc/undoc/gen/n25/123/45/n2512345.pdf)