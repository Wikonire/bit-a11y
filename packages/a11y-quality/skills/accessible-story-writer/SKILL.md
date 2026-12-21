---
name: accessible-story-writer
description: Extends, reviews, fixes, and validates accessibility user stories with WCAG mapping, acceptance criteria, and three-tier definition-of-done test coverage.
---
# @bit-a11y/accessible-story-writer — MCP Skill Specification

> **Purpose**: Embed accessibility into user stories from the start (shift-left). Extends, reviews, fixes, and validates stories for WCAG 2.2 AA compliance with Three-Tier test coverage.

---

## Capabilities (4 Modes)

| Mode | Method | Description |
|------|--------|-------------|
| **Extend** | `extendStory` | Add accessibility ACs, WCAG mapping, Three-Tier plan to existing story |
| **Review** | `reviewStory` | Gap analysis: missing ACs, missing WCAG criteria, weak testability |
| **Fix** | `fixStory` | Correct story + diff + justification per correction (WCAG + Three-Tier) |
| **Validate** | `validateStory` | Pass/Fail per AC against DoD |

---

## Input Schema (All Modes)

```typescript
interface StoryInput {
  story: string;                    // Raw story markdown/text
  personas?: Persona[];             // Target disability personas
  wcagLevel?: '2.1 AA' | '2.2 AA'; // Default: '2.2 AA'
  projectContext?: string;          // e.g., 'BIT/FOITT, Oblique components'
  existingACs?: AcceptanceCriterion[]; // For review/fix/validate modes
}

type Persona = 
  | 'screen_reader_navigation'
  | 'keyboard_navigation'
  | 'zoom_reflow'
  | 'high_contrast'
  | 'reduced_motion'
  | 'voice_control'
  | 'switch_control'
  | 'cognitive_load'
  | 'captions_transcripts'
  | 'color_independent';

interface AcceptanceCriterion {
  id: string;
  text: string;
  wcagCriteria?: string[];          // WCAG criterion IDs (e.g., ['1.3.1', '3.3.2'])
  testable?: boolean;               // Whether AC is testable
  tierCoverage?: TierCoverage;      // Which tiers cover this AC
}

interface TierCoverage {
  automatedTestGeneration: boolean;  // axe-core automated
  regressionATTests: boolean;        // Guidepup screenreader
  manualDevTests: boolean;           // Developer manual
  manualATTests: boolean;            // Paid disabled experts
}
```

---

## Output Schemas

### Extend Mode Output

```typescript
interface ExtendedStory {
  story: StoryInput;
  accessibilityACs: AccessibilityAC[];
  wcagMapping: WCAGMapping[];
  threeTierPlan: ThreeTierPlan;
  dod: DoDChecklist;
}

interface AccessibilityAC {
  id: string;                    // e.g., 'AC-A11y-1'
  text: string;                  // Testable criterion
  wcagCriteria: string[];        // WCAG criterion IDs
  severity: 'critical' | 'high' | 'medium' | 'low';
  rationale: string;             // Why this AC is needed
  tierCoverage: TierCoverage;
  obliqueComponent?: string;     // Relevant Oblique component
}

interface WCAGMapping {
  acId: string;
  wcagCriteria: WCAGCriterionRef[];
}

interface WCAGCriterionRef {
  id: string;        // e.g., '1.3.1'
  title: string;     // e.g., 'Info and Relationships'
  level: 'A' | 'AA';
  principle: 'perceivable' | 'operable' | 'understandable' | 'robust';
}

interface ThreeTierPlan {
  automatedTestGeneration: TierTestPlan;
  regressionATTests: TierTestPlan;
  manualDevTests: TierTestPlan;
  manualATTests: TierTestPlan;
}

interface TierTestPlan {
  tool: string;
  coveredACs: string[];
  testApproach: string;
  automationLevel: 'full' | 'partial' | 'manual';
}

interface DoDChecklist {
  automatedTestGeneration: boolean;
  regressionATTests: boolean;
  manualDevTests: boolean;
  manualATTests: boolean;
}
```

### Review Mode Output

```typescript
interface ReviewResult {
  covered: ReviewItem[];
  missing: MissingAC[];
  weak: WeakAC[];
  threeTierGap: TierGap[];
  summary: string;
}

interface ReviewItem {
  acId: string;
  wcagCriteria: string[];
  tierCoverage: TierCoverage;
}

interface MissingAC {
  gap: string;
  wcagCriteria: string[];
  severity: 'critical' | 'high' | 'medium' | 'low';
  suggestedAC: AccessibilityAC;
}

interface WeakAC {
  originalAC: string;
  issue: string;
  suggestion: string;
}

interface TierGap {
  tier: 'automatedTestGeneration' | 'regressionATTests' | 'manualDevTests' | 'manualATTests';
  current: number;
  target: number;
  gapACs: string[];
}
```

### Fix Mode Output

```typescript
interface FixResult {
  correctedStory: string;
  diff: DiffItem[];
  justifications: Justification[];
}

interface DiffItem {
  type: 'added' | 'modified' | 'removed';
  acId: string;
  oldText?: string;
  newText: string;
}

interface Justification {
  acId: string;
  wcagCriterion: string;
  wcagTitle: string;
  rationale: string;
  tierImpact: TierCoverage;
  obliqueComponent?: string;
}
```

### Validate Mode Output

```typescript
interface ValidationResult {
  results: ValidationItem[];
  dodVerdict: DoDVerdict;
  overallPass: boolean;
}

interface ValidationItem {
  acId: string;
  status: 'pass' | 'fail' | 'partial';
  evidence: string;
  tierCoverage: TierCoverage;
}

interface DoDVerdict {
  automatedTestGeneration: 'pass' | 'fail' | 'partial';
  regressionATTests: 'pass' | 'fail' | 'partial';
  manualDevTests: 'pass' | 'fail' | 'partial';
  manualATTests: 'pass' | 'fail' | 'partial';
}
```

---

## MCP Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `extend_story` | Add a11y ACs to story | `StoryInput` |
| `review_story` | Gap analysis | `StoryInput` |
| `fix_story` | Correct story with justifications | `StoryInput` |
| `validate_story` | Validate against DoD | `StoryInput` + `DoDChecklist` |

---

## Deterministic Rules (No LLM)

1. **WCAG Registry**: Uses `@bit-a11y/a11y-quality-shared` WCAG criteria (55 active, `wcag22-aa` profile)
2. **Three-Tier Mapping**: Fixed mapping per WCAG criterion → tier coverage
3. **Oblique Patterns**: Built-in component accessibility patterns
3. **Testability Check**: AC must be specific, measurable, automatable where possible
4. **Citation Required**: Every correction cites WCAG criterion + Tier impact
5. **Output**: Markdown + machine-readable JSON (EARL-compatible)

---

## Oblique Component Patterns (Built-in)

| Component | Accessibility Pattern | Automated Test Generation Rule |
|-----------|----------------------|-------------|
| `ob-input` | Auto-generates label via `obFormField` | `label` |
| `ob-select` | Native `<select>` + `aria-labelledby` | `select` |
| `ob-button` | Supports `aria-label`, `aria-describedby` | `button-name` |
| `ob-alert` | Role=alert, auto-announced | `alert` |
| `ob-master-layout` | Skip link, landmarks, focus mgmt | `skip-link`, `landmark-*` |
| `ob-table` | Caption, headers, scope | `table-caption`, `th-has-data-cells` |
| `ob-modal` | Focus trap, aria-modal, escape key | `focus-trap`, `dialog` |

---

## Example Usage

```typescript
import { AccessibleStoryWriter } from '@bit-a11y/accessible-story-writer';

const writer = new AccessibleStoryWriter();

// Extend
const extended = await writer.extendStory({
  story: `As a user I want to submit a form...`,
  personas: ['screen_reader_navigation', 'keyboard_navigation']
});

// Review
const review = await writer.reviewStory({
  story: existingStory,
  existingACs: parsedACs
});

// Fix
const fix = await writer.fixStory({
  story: existingStory,
  existingACs: parsedACs
});

// Validate
const validation = await writer.validateStory({
  story: implementedStory,
  existingACs: implementedACs
});
```

---

## Test Fixtures

Located in `fixtures/`:
- `story-basic.md` — Minimal story without a11y
- `story-with-ac.md` — Story with some ACs
- `story-oblique.md` — Story using Oblique components
- `expected-extend.md` — Golden file for extend
- `expected-review.md` — Golden file for review
- `expected-fix.md` — Golden file for fix
- `expected-validate.json` — Golden file for validate