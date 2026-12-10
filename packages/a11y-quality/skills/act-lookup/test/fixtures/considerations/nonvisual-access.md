---
clause: "4.2.1"
title: "Usage without vision"
alias: nonvisual-access
status: elaborated
device_context: all
shared_excludes:
  - visual-scanning-and-layout-comprehension
  - mouse-pointer-interaction
provenance:
  source_urls:
    - https://github.com/microsoft/Microsoft-Accessibility/tree/main/Accessibility-Considerations-Toolkit
  upstream_license: MIT
  repository_license: MIT
  required_notice: Microsoft Accessibility Considerations Toolkit (ACT)
  adaptation: true
  reviewed_on: "2024-01-15"
fps_statement: "Where ICT provides visual modes of operation, the ICT provides at least one mode of operation that does not require vision."
---

## Evaluation Considerations

Evaluate whether tasks can be completed without relying on visual output. Check structural navigation, focus management, and nonvisual feedback.

**Checklist:**
- **Headings**: Properly nested heading hierarchy. Every visually distinct section should have a heading.
- **Landmarks**: Distinct regions identifiable as landmarks (main, nav, aside, etc.).
- **Focus order**: Logical tab order matching visual flow.
- **Accessible names**: All interactive elements have accessible names.
- **Live regions**: Dynamic content changes announced via aria-live.

## Assistive Technologies

### NVDA
**Category**: screen_reader
**Platforms**: Windows
**Device context**: desktop
NVDA uses browse mode (virtual buffer) for reading and focus mode for interaction. Toggle with NVDA+Space. Browse mode provides virtual cursor for heading/landmark/element navigation. Focus mode passes keys to focused element.

### JAWS
**Category**: screen_reader
**Platforms**: Windows
**Device context**: desktop
JAWS uses virtual PC cursor for reading and forms mode for interaction. Toggle with Insert+Z. Virtual cursor provides heading/landmark/element lists. Forms mode passes keys to focused control.

### VoiceOver macOS
**Category**: screen_reader
**Platforms**: macOS
**Device context**: desktop
VoiceOver uses rotor for navigation modes. VO+U opens rotor with Headings, Landmarks, Links, Form Controls. VO+Cmd+H navigates headings. VO+Right/Left moves through rotor items.

## Exploration Strategies

### Heading navigation
**AT Mechanisms**: H/Shift+H (JAWS, NVDA), VO+Cmd+H (VoiceOver), Rotor > Headings
**Behavior**: User jumps between headings to understand page structure and locate content
**UI Requirements**: Properly nested heading hierarchy. Every visually distinct section should have a heading.

### Landmark navigation
**AT Mechanisms**: R/Shift+R (JAWS), D/Shift+D (NVDA), Rotor > Landmarks (VoiceOver)
**Behavior**: User jumps between landmark regions (main, nav, aside, header, footer)
**UI Requirements**: Distinct regions marked with appropriate landmark roles (main, navigation, complementary, banner, contentinfo)

### Elements list
**AT Mechanisms**: Insert+F7 (JAWS), NVDA+F7 (NVDA), Rotor > Form Controls/Links/Headings (VoiceOver)
**Behavior**: User opens dialog listing all elements of a type (headings, links, form controls, landmarks)
**UI Requirements**: All interactive elements properly labeled. No duplicate or ambiguous names.

### Sequential reading
**AT Mechanisms**: Insert+Down (JAWS), NVDA+Down (NVDA), VO+A (VoiceOver)
**Behavior**: User reads content sequentially from current position
**UI Requirements**: Logical reading order matching visual layout. Proper punctuation for pause/intonation.

## Interaction Contexts

### Desktop screen reader user
**Primary AT**: NVDA, JAWS, VoiceOver macOS
**Behavior**: Uses keyboard for all navigation. Relies on heading/landmark/element lists for orientation. Expects focus management on dynamic updates.
**Expects**:
- Fast navigation through heading hierarchy
- Predictable interaction patterns
- Immediate feedback for actions
- No keyboard traps

### Mobile screen reader user
**Primary AT**: VoiceOver iOS, TalkBack Android
**Behavior**: Uses touch gestures (swipe, double-tap, rotor). Explores by touch before activating. Relies on heading/landmark navigation via rotor.
**Expects**:
- Sufficient touch target sizes (44x44 CSS pixels minimum)
- Clear touch exploration feedback
- Rotor access to headings, landmarks, links
- No hover-only interactions

## Learning Considerations

### First visit
User checks orientation through headings and landmarks before attempting a task. May use elements list to understand available actions.

### Repeated use
User develops mental model of page structure. Uses direct heading/landmark jumps for frequent tasks. Expects consistent structure across pages.

### Error recovery
When lost, user returns to known landmark (main, nav) or heading level 1. Uses browser back or skip links to reorient.

## Heuristic Lens Overrides

### Heuristic 1 — Visibility of System Status
System status must be available through screen-reader speech or braille. Visual-only indicators (spinners, color changes, toast notifications) must have nonvisual equivalents via aria-live or role=status.

### Heuristic 2 — Match Between System and Real World
Language and metaphors must make sense without a visual referent. Avoid spatial references like "above", "below", "to the right" without programmatic alternatives.

### Heuristic 3 — User Control and Freedom
Screen reader users need clear escape routes from modals, overlays, and complex interactions. Focus must return to trigger element on dismiss.

### Heuristic 4 — Consistency and Standards
Heading hierarchy, landmark usage, and interaction patterns must be consistent across the application. Same function = same keystroke.

### Heuristic 5 — Error Prevention
Form validation errors must be announced and focus moved to first error. Required fields indicated programmatically (aria-required), not just visually.

### Heuristic 6 — Recognition Rather Than Recall
Headings, landmarks, and labels serve as recognition cues. User should not need to memorize page structure or keystroke sequences.

### Heuristic 7 — Flexibility and Efficiency of Use
Power users need heading/landmark/element shortcuts. Customizable verbosity settings for different experience levels.

### Heuristic 8 — Aesthetic and Minimalist Design
Nonvisual clutter (redundant announcements, verbose labels, unnecessary landmarks) increases cognitive load. Be concise.

### Heuristic 9 — Help Users Recognize, Diagnose, and Recover from Errors
Error messages must be specific, announced, and linked to the field in error. Focus management critical.

### Heuristic 10 — Help and Documentation
Help content must be accessible via same navigation methods. Search results announced. Context-sensitive help discoverable via landmark or heading.