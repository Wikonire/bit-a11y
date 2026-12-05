# WCAG 2.2 AA – Criteria Mapping for BIT/FOITT

**Date:** 2026-12-05
**Basis:** eCH-0059 Version 3 (minimum standard) + **WCAG 2.2 AA as current state of the art**
**Scope:** WCAG 2.2 Level AA (58 criteria = 50 from 2.1 + 8 new in 2.2)
**Legal Classification:** eCH-0059 V3 = minimum standard (WCAG 2.1 AA). **Current state of the art = WCAG 2.2 AA** (backward compatible, fulfills 2.1 AA automatically). BIT/FOITT projects apply 2.2 AA.

---

## Principle 1: Perceivable

### 1.1 Text Alternatives
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 1.1.1 | A | Non-text Content | automatic + manual | axe-core, playwright | ARIA snapshot for regression |

### 1.2 Time-based Media
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 1.2.1 | A | Audio-only/Video-only (Prerecorded) | manual | — | Check transcript/captions |
| 1.2.2 | A | Captions (Prerecorded) | manual | — | |
| 1.2.3 | A | Audio Description/Media Alternative | manual | — | |
| 1.2.4 | AA | Captions (Live) | manual | — | Live captions |
| 1.2.5 | AA | Audio Description (Prerecorded) | manual | — | |

### 1.3 Adaptable
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 1.3.1 | A | Info and Relationships | automatic + manual | axe-core, playwright | ARIA snapshot |
| 1.3.2 | A | Meaningful Sequence | automatic + manual | axe-core | Tab order |
| 1.3.3 | A | Sensory Characteristics | manual | — | No purely sensory instructions |
| 1.3.4 | AA | Orientation | automatic | axe-core | Portrait/Landscape |
| 1.3.5 | AA | Identify Input Purpose | automatic | axe-core | autocomplete attributes |

### 1.4 Distinguishable
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 1.4.1 | A | Use of Color | automatic + manual | axe-core | Color not sole information carrier |
| 1.4.2 | A | Audio Control | automatic | axe-core | Autoplay stoppable |
| 1.4.3 | AA | Contrast (Minimum) | automatic | axe-core, playwright | 4.5:1 / 3:1 large text |
| 1.4.4 | AA | Resize Text | automatic + manual | playwright | 200% zoom without horizontal scroll |
| 1.4.5 | AA | Images of Text | manual | — | Real text preferred |
| 1.4.10 | AA | Reflow | automatic | playwright | 320px width, no horizontal scroll |
| 1.4.11 | AA | Non-text Contrast | automatic | axe-core | UI components 3:1 |
| 1.4.12 | AA | Text Spacing | automatic | playwright | Spacing CSS test |
| 1.4.13 | AA | Content on Hover/Focus | automatic + manual | axe-core | Tooltip/Dismissible |

---

## Principle 2: Operable

### 2.1 Keyboard Accessible
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 2.1.1 | A | Keyboard | automatic + manual | playwright | Record tab order |
| 2.1.2 | A | No Keyboard Trap | automatic + manual | playwright | Escape works |
| 2.1.4 | A | Character Key Shortcuts | manual | — | Disableable/changeable |

### 2.2 Enough Time
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 2.2.1 | A | Timing Adjustable | manual | — | Extendable |
| 2.2.2 | A | Pause, Stop, Hide | automatic + manual | axe-core | Animations controllable |

### 2.3 Seizures & Physical Reactions
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 2.3.1 | A | Three Flashes or Below | automatic | axe-core | No flashing > 3Hz |

### 2.4 Navigable
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 2.4.1 | A | Bypass Blocks | automatic | axe-core | Skip links |
| 2.4.2 | A | Page Titled | automatic | axe-core | `<title>` present |
| 2.4.3 | A | Focus Order | automatic + manual | playwright | Logical tab order |
| 2.4.4 | A | Link Purpose (In Context) | automatic + manual | axe-core | Link text meaningful |
| 2.4.5 | AA | Multiple Ways | manual | — | Navigation + search + sitemap |
| 2.4.6 | AA | Headings and Labels | automatic + manual | axe-core | Descriptive |
| 2.4.7 | AA | Focus Visible | automatic + manual | playwright | Screenshot per focus step |
| 2.4.11 | AA | Focus Not Obscured (Minimum) | automatic | playwright | **WCAG 2.2** – Focus not obscured |
| 2.4.12 | AA | Focus Not Obscured (Enhanced) | automatic | playwright | **WCAG 2.2** – Focus fully visible |

### 2.5 Input Modalities
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 2.5.1 | A | Pointer Gestures | automatic | playwright | Simple gestures |
| 2.5.2 | A | Pointer Cancellation | automatic | playwright | Up-event cancels |
| 2.5.3 | A | Label in Name | automatic | axe-core | Accessible name contains label |
| 2.5.4 | A | Motion Actuation | manual | — | Alternative to motion |
| 2.5.5 | AA | Target Size (Minimum) | automatic | playwright | **WCAG 2.2** – 24×24 CSS px |
| 2.5.7 | AA | Dragging Movements | automatic | playwright | **WCAG 2.2** – Alternative to drag |
| 2.5.8 | AAA | Target Size (Enhanced) | automatic | playwright | **WCAG 2.2** – 44×44 CSS px |

---

## Principle 3: Understandable

### 3.1 Readable
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 3.1.1 | A | Language of Page | automatic | axe-core | `lang` attribute |
| 3.1.2 | AA | Language of Parts | automatic | axe-core | `lang` on parts |

### 3.2 Predictable
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 3.2.1 | A | On Focus | automatic | axe-core | No context change on focus |
| 3.2.2 | A | On Input | automatic | axe-core | No unexpected submit |
| 3.2.3 | AA | Consistent Navigation | manual | — | Navigation consistent |
| 3.2.4 | AA | Consistent Identification | automatic + manual | axe-core | Same function = same label |
| 3.2.6 | A | Consistent Help | manual | — | **WCAG 2.2** – Help consistent |

### 3.3 Input Assistance
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|-----------|-------|-------|
| 3.3.1 | A | Error Identification | automatic + manual | axe-core | Errors clearly marked |
| 3.3.2 | A | Labels or Instructions | automatic | axe-core | Labels/instructions |
| 3.3.3 | AA | Error Suggestion | manual | — | Correction suggestion |
| 3.3.4 | AA | Error Prevention (Legal/Financial/Data) | manual | — | Confirmation/reversible |
| 3.3.7 | A | Redundant Entry | automatic + manual | axe-core | **WCAG 2.2** – No duplicate entry |
| 3.3.8 | AA | Accessible Authentication (Minimum) | manual | — | **WCAG 2.2** – No cognitive test |
| 3.3.9 | AAA | Accessible Authentication (Enhanced) | manual | — | **WCAG 2.2** – Enhanced |

---

## Principle 4: Robust

### 4.1 Compatible
| ID | Level | Title | Test Type | Tools | Notes |
|----|-------|-------|---------|-------|-------|
| 4.1.1 | A | Parsing | automatic | axe-core, playwright | Valid HTML |
| 4.1.2 | A | Name, Role, Value | automatic | axe-core, playwright | ARIA correct |
| 4.1.3 | AA | Status Messages | automatic | axe-core | `aria-live`/`role=status` |

---

## Test Type Legend

| Code | Meaning |
|------|---------|
| **automatic** | Fully automated (axe-core, Playwright, Guidepup VSR) |
| **manual** | Human evaluation required |
| **screenreader** | Screen reader test (NVDA, VoiceOver via Guidepup) |
| **semiAuto** | Automated + human evaluation (e.g., focus screenshots) |

---

## Mapping to EARL

Each criterion is referenced in EARL as `TestCriterion` with `wcagCriterion` (e.g., `"1.4.3"`) and optional `actRule` (e.g., `"axe-core:color-contrast"`).

```json
{
  "@type": "TestCriterion",
  "title": "Contrast (Minimum)",
  "wcagCriterion": "1.4.3",
  "actRule": "axe-core:color-contrast"
}
```