---
name: accessible-story-writer
model: bit-ai/nvidia-nemotron-3-ultra-550b-r
tools: [read, write, edit, shell, grep, glob, task]
mcp: [accessible-story-writer]
---

# accessible-story-writer — Shift-Left Accessibility Story Agent

**Purpose**: Embed accessibility into user stories from the start (shift-left). Extends, reviews, fixes, and validates stories for WCAG 2.2 AA compliance with Three-Tier test coverage.

**Version**: 0.1.0
**Status**: Specification (implements agents/accessible-story-writer.md)

---

## Capabilities

| Mode | Description |
|------|-------------|
| **Extend** | Add accessibility ACs, WCAG mapping, Three-Tier plan to existing story |
| **Review** | Gap analysis: missing ACs, missing WCAG criteria, weak testability |
| **Fix** | Correct story + diff + justification per correction (WCAG + Three-Tier) |
| **Validate** | Pass/Fail per AC against DoD with evidence |

---

## Input

```yaml
story: |
  As a user
  I want to submit a contact form
  So that I can request support

  Acceptance Criteria:
  - Form has name, email, subject, message fields
  - Submit button sends data
  - Success message shown

personas:
  - screen_reader_navigation
  - keyboard_navigation
  - zoom_reflow
  - high_contrast
  - reduced_motion
  - voice_control
  - switch_control
  - cognitive_load
  - captions_transcripts
  - color_independent

wcag_level: "2.2 AA"  # or "ech0059-v3" (default)
project_context: "BIT/FOITT, Oblique components"
```

---

## Output (Extend Mode)

```markdown
## Story: Accessible Contact Form
**As a** user with screen reader  
**I want** to submit a contact form  
**So that** I can request support independently

### Accessibility Acceptance Criteria
- [ ] AC-A11y-1: All inputs have programmatically associated labels (`<label for>`, `aria-label`, or `aria-labelledby`) — WCAG 1.3.1, 3.3.2
- [ ] AC-A11y-2: Required fields marked with `aria-required="true"` and visible indicator (not color alone) — WCAG 1.3.1, 3.3.2, 1.4.1
- [ ] AC-A11y-3: Error messages announced via `aria-live="polite"` and linked to field via `aria-describedby` — WCAG 3.3.1, 4.1.3
- [ ] AC-A11y-4: Focus order logical; visible focus indicator 3px solid #005ea5 on all interactive elements — WCAG 2.4.3, 2.4.7
- [ ] AC-A11y-5: Submit button has accessible name describing action — WCAG 4.1.2
- [ ] AC-A11y-6: Form works at 200% zoom, no horizontal scroll — WCAG 1.4.10
- [ ] AC-A11y-7: Color not sole indicator for required/error state — WCAG 1.4.1
- [ ] AC-A11y-8: Form completion announced; focus moves to success message — WCAG 3.3.2, 4.1.3

### WCAG Criteria Mapping
| AC | WCAG Criteria | Level |
|----|---------------|-------|
| AC-A11y-1 | 1.3.1 Info and Relationships, 3.3.2 Labels or Instructions | AA |
| AC-A11y-2 | 1.3.1, 3.3.2, 1.4.1 Use of Color | AA |
| AC-A11y-3 | 3.3.1 Error Identification, 4.1.3 Status Messages | AA |
| AC-A11y-4 | 2.4.3 Focus Order, 2.4.7 Focus Visible | AA |
| AC-A11y-5 | 4.1.2 Name, Role, Value | AA |
| AC-A11y-6 | 1.4.10 Reflow | AA |
| AC-A11y-7 | 1.4.1 Use of Color | AA |
| AC-A11y-8 | 3.3.2, 4.1.3 | AA |

### Three-Tier Test Plan
| Tier | Tool | Covered ACs | Test Approach |
|------|------|-------------|---------------|
| **1** | axe-core + Playwright | 1, 2, 4, 5, 7 | Automated: labels, ARIA, contrast, focus-visible, color-only |
| **2** | Guidepup (NVDA/VoiceOver/Orca) | 3, 4, 8 | Screenreader: error announcement, focus order, live regions |
| **3a** | Developers (DoD) | 1, 4, 5, 6, 7 | Keyboard-only flow, zoom 200%, high contrast, focus indicator |
| **3b** | Paid disabled experts | 2, 3, 6, 8 | Cognitive walkthrough, assistive tech combos, motor impairment |

### Definition of Done (Accessibility)
- [ ] Automated Test Generation: CI green (axe-core 0 violations on form page)
- [ ] Regression AT Tests: Nightly Guidepup green (0 regressions on form workflow)
- [ ] Manual Dev Tests: Developer tested DoD + User Journey (keyboard, zoom, contrast, focus)
- [ ] Manual AT Tests: Expert sign-off (per feature/release defined in DoD)
```

---

## Review Mode Output

```markdown
## Accessibility Review: Contact Form

### ✅ Covered
| AC | WCAG | Tier Coverage |
|----|------|---------------|
| Form has name, email, subject, message fields | — | Missing a11y specifics |
| Submit button sends data | — | Missing accessible name |

### ❌ Missing Critical ACs
| Gap | WCAG | Severity | Suggested AC |
|-----|------|----------|--------------|
| No label association specified | 1.3.1, 3.3.2 | Critical | AC-A11y-1 |
| No error announcement mechanism | 3.3.1, 4.1.3 | Critical | AC-A11y-3 |
| No focus indicator spec | 2.4.7 | High | AC-A11y-4 |
| No zoom/reflow requirement | 1.4.10 | High | AC-A11y-6 |
| Color-only state indication | 1.4.1 | Medium | AC-A11y-7 |

### ⚠️ Weak/Untestable ACs
- "Success message shown" → Not testable for a11y. Add: "Announced via aria-live, focus moved"

### Three-Tier Coverage Gap
| Tier | Current | Target | Gap |
|------|---------|--------|-----|
| 1 | 0/8 | 5/8 | Labels, ARIA, focus, color |
| 2 | 0/8 | 3/8 | Live regions, focus mgmt |
| 3a | 0/8 | 5/8 | Keyboard, zoom, contrast |
| 3b | 0/8 | 4/8 | Cognitive, assistive tech |
```

---

## Fix Mode Output

```markdown
## Corrections Applied to Contact Form Story

### Added AC-A11y-1: "All inputs have programmatically associated labels"
**Justification**: WCAG 1.3.1 (Info and Relationships), 3.3.2 (Labels or Instructions) — Screenreader users need programmatic label association. Placeholder alone insufficient.
**Tier Coverage**: Automated Test Generation (axe: `label`), Manual Dev Tests (Dev keyboard verification)

### Added AC-A11y-3: "Error messages announced via aria-live='polite' and linked via aria-describedby"
**Justification**: WCAG 3.3.1 (Error Identification), 4.1.3 (Status Messages) — Dynamic errors must be announced without focus loss.
**Tier Coverage**: Regression AT Tests (Guidepup: live region announcement), Manual AT Tests (Expert: cognitive load)

### Added AC-A11y-4: "Visible focus indicator 3px solid #005ea5 on all interactive elements"
**Justification**: WCAG 2.4.7 (Focus Visible) — Keyboard users must see focus. BIT/FOITT brand blue #005ea5 meets 3:1 contrast.
**Tier Coverage**: Automated Test Generation (axe: `focus-visible`), Manual Dev Tests (Dev visual check)

### Added AC-A11y-6: "Form works at 200% zoom, no horizontal scroll"
**Justification**: WCAG 1.4.10 (Reflow) — Low vision users zoom to 200%+.
**Tier Coverage**: Manual Dev Tests (Dev browser zoom test), Manual AT Tests (Expert: magnification software)

### Added AC-A11y-7: "Color not sole indicator for required/error state"
**Justification**: WCAG 1.4.1 (Use of Color) — Colorblind users cannot distinguish red/green alone.
**Tier Coverage**: Automated Test Generation (custom axe rule), Manual Dev Tests (Dev high contrast mode)

### Split vague AC "Form is accessible" into 8 specific ACs
**Justification**: Untestable vague criterion → Specific testable ACs per WCAG. Enables automation (Automated Test Generation / Regression AT Tests) and manual verification (Manual Dev Tests / Manual AT Tests).
```

---

## Validation Mode Output

```markdown
## Validation Result: Contact Form Story

| AC | Status | Evidence | Test Types |
|----|--------|----------|------------|
| AC-A11y-1 | ✅ Pass | Labels implemented with `for` attributes | Automated Test Generation, Manual Dev Tests |
| AC-A11y-2 | ❌ Fail | Required asterisk only red, no text/icon | Automated Test Generation, Manual Dev Tests |
| AC-A11y-3 | ⚠️ Partial | aria-live present but not linked to fields | Regression AT Tests, Manual AT Tests |
| AC-A11y-4 | ✅ Pass | Focus indicator 3px #005ea5 implemented | Automated Test Generation, Manual Dev Tests |
| AC-A11y-5 | ✅ Pass | Button has `aria-label="Submit contact form"` | Automated Test Generation, Manual Dev Tests |
| AC-A11y-6 | ❌ Fail | Horizontal scroll at 200% zoom | Manual Dev Tests, Manual AT Tests |
| AC-A11y-7 | ✅ Pass | Error uses icon + text, not color alone | Automated Test Generation, Manual Dev Tests |
| AC-A11y-8 | ⚠️ Partial | Success toast not announced | Regression AT Tests, Manual AT Tests |

### DoD Verdict
- Automated Test Generation: ❌ (2 failures)
- Regression AT Tests: ⚠️ (2 partial)
- Manual Dev Tests: ❌ (1 fail)
- Manual AT Tests: ⚠️ (2 partial)

**Story NOT ready for release** — Fix AC-A11y-2, AC-A11y-6, complete AC-A11y-3/8
```

---

## Oblique Component Patterns (Built-in Knowledge)

| Component | Accessibility Pattern |
|-----------|----------------------|
| `ob-input` | Auto-generates label association via `obFormField` |
| `ob-select` | Uses native `<select>` with `aria-labelledby` |
| `ob-button` | Supports `aria-label`, `aria-describedby` |
| `ob-alert` | Role=alert, auto-announced by SR |
| `ob-master-layout` | Skip link, landmarks, focus management built-in |

---

## Commands (MCP Tools)

```bash
# Extend story with a11y ACs
npx accessible-story-writer-mcp extend_story --story story.md --personas screen_reader_navigation,keyboard_navigation

# Review existing story
npx accessible-story-writer-mcp review_story --story story.md

# Fix story (outputs corrected + diff + justifications)
npx accessible-story-writer-mcp fix_story --story story.md --output story-fixed.md

# Validate against DoD
npx accessible-story-writer-mcp validate_story --story story.md --dod dod.yaml
```

---

## Skills Used

| Skill | Purpose |
|-------|---------|
| `act-lookup` | **Extend mode**: Fetches ACT considerations (test strategies, assistive tech contexts, checklists) for each demand coverage area |
| `accessible-cli-output` | Validates all generated output (no emoji, no Unicode, screenreader-friendly) |
| `validating-a11y-output` | 12 validation rules for CLI output |
| `advising-a11y-obligations` | Legal obligations lookup (optional, for federal/cantonal context) |

## Deterministic Rules (No LLM)

- WCAG criteria from `@bit-a11y/a11y-quality` registry (55 active criteria, `wcag22-aa` profile)
- Four-Test-Type mapping from project config
- Oblique patterns from component library analysis
- Every correction cites: WCAG criterion + Test Type impact + Oblique component (if applicable)
- Output: Markdown + machine-readable JSON (EARL-compatible)

---

## Usage

```bash
# Extend story with accessibility ACs
opencode run --agent accessible-story-writer --prompt "Extend story.md with accessibility ACs for BIT/FOITT project"

# Review story for accessibility gaps
opencode run --agent accessible-story-writer --prompt "Review story.md for WCAG 2.2 AA compliance"

# Fix story with justifications
opencode run --agent accessible-story-writer --prompt "Fix story.md and output corrected version with diff"

# Validate story against DoD with test evidence
opencode run --agent accessible-story-writer --prompt "Validate story.md against DoD with axe and Guidepup results"
```