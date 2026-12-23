---
name: writing-manual-sr-scripts
description: Generates human-executable manual screen reader test scripts with screenreader-specific announcement profiles, standard combinations, and Markdown, JSON, or YAML output.
---
# Skill: writing-manual-sr-scripts

**Version:** 0.1.0
**Status:** Draft
**Package:** @bit-a11y/writing-manual-sr-scripts

---

## Purpose

Creates **step-by-step test scripts** for manual screen reader testing with disabled experts.
Each script documents: action, expected announcement, role, state – per screen reader + browser.

---

## Triggers

| Trigger | Context |
|---------|---------|
| **New Component** | Before release of new UI components |
| **Journey Change** | When user journeys change significantly |
| **SR Support Check** | After `checking-screen-reader-support` diffs |
| **Audit Preparation** | For `auditing-accessibility` subagent |

---

## Capabilities

### 1. Script Generation
- Template-based step generation; parsing of a user journey or component source is not implemented
- For each step: generic template expectations per SR/browser combo

### 2. Combination Selection (based on usage data)
Based on [WebAIM #11](https://webaim.org/projects/screenreadersurvey11/) & [GOV.UK](https://www.gov.uk/service-manual/technology/testing-with-assistive-technologies):

| Priority | Combination | Rationale |
|----------|-------------|-----------|
| **P1** | NVDA + Chrome (Windows) | 32.9% Desktop SR, most used browser |
| **P1** | VoiceOver + Safari (macOS) | 72.2% Mobile, standard on Apple |
| **P1** | NVDA + Firefox (Windows) | Common combo, open stack |
| **P1** | VoiceOver + Chrome (macOS) | Growing usage |
| **P2** | NVDA + Edge (Windows) | Enterprise standard |
| **P2** | JAWS + Chrome/Edge (Windows) | 55% Desktop SR, enterprise |
| **P3** | TalkBack + Chrome (Android) | 72.2% Mobile SR |
| **P3** | VoiceOver + Safari (iOS) | iOS standard |

> **Rule:** Cover at least P1 combinations. P2/P3 based on risk/resources.

### 3. Script Structure (Standardized)

```markdown
# Manual SR Test Script: <Component/Journey Name>

**Target:** <URL or Component>
**WCAG Criteria:** <List>
**Screenreaders:** <Selected Combinations>
**Created:** <Date>
**Author:** <Name>
**Reviewed by SR Expert:** <Name/Date>

---

## Combination: NVDA + Chrome (Windows)

### Step 1: Navigate to Page
- **Action:** Open `https://example.ch/form`
- **Expected Announcement:** "Form, input fields, 5 elements"
- **Expected Role:** `form`
- **Expected State:** `focused` on first field
- **Verification:** Tab to first field, then hear label

### Step 2: Fill Email Field
- **Action:** Type "test@example.ch" in `#email`
- **Expected Announcement:** "Email address, edit field, blank"
- **Expected Role:** `textbox`
- **Expected State:** `focused`, `invalid` (if validation)
- **Verification:** Type, then hear each character echoed

### Step 3: Submit with Invalid Email
- **Action:** Type "invalid" in `#email`, press Enter on `#submit`
- **Expected Announcement:** "Error: Invalid email address, alert"
- **Expected Role:** `alert`
- **Expected State:** `visible`
- **Verification:** ARIA live region announces error

---

## Combination: VoiceOver + Safari (macOS)

### Step 1: Navigate to Page
- **Action:** Open `https://example.ch/form`
- **Expected Announcement:** "Form, 5 elements"
- **Expected Role:** `form`
- **Expected State:** `focused` on first field
- **Note:** VO announces fewer elements by default

...
```

### 4. Metadaten pro Skript

```yaml
scriptId: "sr-script-login-form-2024-12-01"
targetUrl: "https://example.ch/login"
wcagCriteria: ["1.3.1", "2.1.1", "2.4.3", "3.3.1", "3.3.2", "4.1.2", "4.1.3"]
combinations:
  - sr: nvda
    browser: chrome
    os: windows
    priority: P1
  - sr: voiceover
    browser: safari
    os: macos
    priority: P1
  - sr: nvda
    browser: firefox
    os: windows
    priority: P1
  - sr: jaws
    browser: chrome
    os: windows
    priority: P2
createdAt: "2024-12-01T10:00:00Z"
author: "a11y-team"
reviewedBy: "sr-expert@example.ch"
reviewedAt: "2024-12-03T14:30:00Z"
```

---

## Eingaben

```typescript
interface ManualSRScriptInput {
  source: 'journey' | 'component' | 'diff';
  sourceRef: string;                    // Journey ID, Component Name, or Diff ID
  targetCombinations?: SRCombination[]; // Optional: override default P1
  wcagCriteria?: string[];              // Optional: explicit criteria
}
```

---

## Outputs

| File | Format | Purpose |
|------|--------|---------|
| `sr-scripts/<scriptId>.md` | Markdown | Human-readable test script |
| `sr-scripts/<scriptId>.json` | JSON | Machine-readable for tooling |
| `.xlsx` | Excel | Not implemented; Markdown, JSON and YAML only |

---

## Example Script (Excerpt)

```markdown
# Manual SR Test Script: Login Form

**Target:** https://bit.admin.ch/login
**WCAG Criteria:** 1.3.1, 2.1.1, 2.4.3, 3.3.1, 3.3.2, 4.1.2, 4.1.3
**Screenreaders:** NVDA/Chrome, VoiceOver/Safari, NVDA/Firefox, JAWS/Chrome
**Created:** 2024-12-01
**Author:** a11y-team
**Reviewed by SR Expert:** maria.screader@example.ch (2024-12-03)

---

## NVDA + Chrome (Windows) – P1

### Step 1: Open Login Page
- **Action:** `page.goto('https://bit.admin.ch/login')`
- **Expected:** "Login, Dialog, Email Address, Edit Field, empty"
- **Role:** `dialog` to `textbox`
- **State:** `focused` on `#email`
- **Pass Criteria:** NVDA announces dialog + first field label

### Step 2: Tab to Password
- **Action:** `page.keyboard.press('Tab')`
- **Expected:** "Password, Edit Field, empty, protected"
- **Role:** `textbox`
- **State:** `focused`, `password`
- **Pass Criteria:** NVDA announces "protected" for password field

### Step 3: Submit Empty Form
- **Action:** `page.keyboard.press('Enter')` on `#submit`
- **Expected:** "Error: Email address is required, Warning"
- **Role:** `alert`
- **State:** `visible`
- **Pass Criteria:** ARIA live region announces error immediately

---

## VoiceOver + Safari (macOS) – P1

### Step 1: Open Login Page
- **Action:** `page.goto('https://bit.admin.ch/login')`
- **Expected:** "Login, Dialog, Email Address, Text Field"
- **Note:** VO says "Text Field" not "Edit Field"
- **Pass Criteria:** VO announces dialog + first field label

...
```

---

## Piloting & Quality Measurement

> **Implementation note:** generated metadata sets `targetUrl` to an empty string, `author` to `a11y-team`, and does not populate `reviewedBy`/`reviewedAt`. `.xlsx` output is not implemented (Markdown, JSON, YAML only).
>
> **Measurement:** Screen reader users execute each script once.
> **Criteria:** Steps executable? Expected announcement matches? Time per script?

| Metric | Target |
|--------|--------|
| Executability | 100% steps doable |
| Announcement Accuracy | ≥ 90% expected = heard |
| Duration per Script | ≤ 30 min (P1 combos) |
| Tester Feedback | "Clear, executable, realistic" |

---

## Ethics & Fair Participation

> **Payment:** Pay screen reader users as professionals (hourly rate), not vouchers; or employ them with equal pay to non-disabled colleagues.
> **Own Assistive Tech:** Testers use own SR settings (personal settings hard to replicate).
> **Flexibility:** Schedule around energy, work, care commitments.
> **Sources:** [W3C WAI](https://www.w3.org/WAI/test-evaluate/involving-users), [Scope](https://www.scope.org.uk/user-research-with-disabled-people), [GOV.UK](https://www.gov.uk/service-manual/user-research/running-research-sessions-with-people-with-disabilities)

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@bit-a11y/a11y-quality` | WCAG Criteria, SR Combinations, Script Templates |
| `writing-a11y-tests` | Source Journeys/Components |

---

## References

- [WebAIM Screen Reader Survey #11](https://webaim.org/projects/screenreadersurvey11/) – Usage data
- [GOV.UK Testing with AT](https://www.gov.uk/service-manual/technology/testing-with-assistive-technologies) – Combination recommendations
- [W3C WAI Involving Users](https://www.w3.org/WAI/test-evaluate/involving-users) – Ethics
- [Methodology](../../references/methodology.md) – Combination selection
- [Limits](../../references/limits.md) – SR limitations