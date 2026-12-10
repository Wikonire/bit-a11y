---
clause: "4.2.7"
title: "Usage with limited manipulation or strength"
alias: voice-control
status: elaborated
device_context: all
shared_excludes:
  - mouse-pointer-interaction
provenance:
  source_urls:
    - https://github.com/microsoft/Microsoft-Accessibility/tree/main/Accessibility-Considerations-Toolkit
  upstream_license: MIT
  repository_license: MIT
  required_notice: Microsoft Accessibility Considerations Toolkit (ACT)
  adaptation: true
  reviewed_on: "2024-01-15"
fps_statement: "Where ICT provides modes of operation that require manipulation or strength, the ICT provides at least one mode of operation that does not require fine motor control or simultaneous actions."
---

## Evaluation Considerations

Evaluate whether voice control users can operate all functionality. Check accessible names, command recognition, and absence of drag-drop-only interactions.

**Checklist:**
- **Accessible names**: All controls have concise, unique, speakable names
- **Number overlays**: Voice Control shows numbers on clickable elements
- **Grid overlays**: Voice Control grid for precise clicking
- **No drag-drop only**: Keyboard/voice alternative for drag-drop
- **No simultaneous actions**: No multi-touch or chorded gestures required

## Assistive Technologies

### Voice Control macOS
**Category**: voice_control
**Platforms**: macOS, iOS
**Device context**: all
Voice Control uses numbers (say "Click 12") or grid ("Show grid", "Click 5"). Requires accessible names for reliable command recognition. Dictation for text input.

### Windows Voice Access
**Category**: voice_control
**Platforms**: Windows 11+
**Device context**: desktop
Windows Voice Access uses numbers and grid overlays. "Click [name]" or "Click [number]". Requires accessible names. Number labels on interactive elements.

### Dragon NaturallySpeaking
**Category**: voice_control
**Platforms**: Windows, macOS
**Device context**: desktop
Dragon uses custom commands and natural language. "Click button", "Press enter". Requires consistent accessible names and roles.

## Exploration Strategies

### Voice command navigation
**AT Mechanisms**: "Click [name]", "Click [number]", "Show numbers", "Show grid"
**Behavior**: User speaks element name or number to activate
**UI Requirements**: Concise, unique accessible names. No duplicate names. Names match visible labels.

### Dictation text input
**AT Mechanisms**: Continuous dictation, "Press [key]", "Type [text]"
**Behavior**: User dictates text and speaks punctuation/commands
**UI Requirements**: Standard form controls. Proper input types. No custom text editors without accessibility support.

### Grid navigation
**AT Mechanisms**: "Show grid", "Click [number]", "Zoom in/out"
**Behavior**: User overlays numbered grid for precise clicking on non-labeled elements
**UI Requirements**: Sufficient touch target sizes. Elements not overlapping. Clear visual boundaries.

## Interaction Contexts

### Voice Control desktop user
**Primary AT**: Voice Control macOS, Windows Voice Access
**Behavior**: Speaks commands to click, type, scroll, navigate. Uses numbers/grid for unnamed elements.
**Expects**:
- Unique accessible names for all controls
- Names matching visible labels
- Sufficient target sizes for grid clicking
- No hover-only interactions

### Voice Control mobile user
**Primary AT**: Voice Control iOS
**Behavior**: Speaks commands with numbers/grid. Uses "Show numbers" for quick access. Dictation for text.
**Expects**:
- Large touch targets (44x44 minimum)
- Names announced by VoiceOver also work for Voice Control
- No multi-finger gestures required
- Orientation-independent layout

## Learning Considerations

### First visit
User says "Show numbers" to see all clickable elements. Learns names for frequent actions. Uses grid for unnamed elements.

### Repeated use
User memorizes names for common controls. Creates custom commands for complex workflows. Expects consistent naming.

### Error recovery
"Undo" or "Go back" commands. "Show numbers" to reorient. Escape equivalent via "Click cancel" or "Press escape".

## Heuristic Lens Overrides

### Heuristic 1 — Visibility of System Status
Status changes must be announced or reflected in accessible name. Visual-only feedback insufficient.

### Heuristic 2 — Match Between System and Real World
Accessible names must match visible labels exactly. No abbreviated or technical names.

### Heuristic 3 — User Control and Freedom
"Cancel", "Close", "Back" must be speakable. No voice-only traps. Grid escape via "Hide grid".

### Heuristic 4 — Consistency and Standards
Same action = same name across application. Standard names (Save, Cancel, Delete) preferred.

### Heuristic 6 — Recognition Rather Than Recall
Names visible and speakable. No need to memorize numbers or grid positions.

### Heuristic 7 — Flexibility and Efficiency of Use
Custom commands for power users. Number/grid fallback for unnamed elements.

### Heuristic 9 — Help Users Recognize, Diagnose, and Recover from Errors
Error messages speakable. Focus on error field. "Click [error field name]" works.