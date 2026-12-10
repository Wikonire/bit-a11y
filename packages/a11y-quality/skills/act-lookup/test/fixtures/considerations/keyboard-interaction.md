---
clause: "4.2.7"
title: "Usage without a pointing device"
alias: keyboard-interaction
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
fps_statement: "Where ICT provides modes of operation that require a pointing device, the ICT provides at least one mode of operation that does not require a pointing device."
---

## Evaluation Considerations

Evaluate whether all functionality is operable through a keyboard interface. Check focus management, keyboard shortcuts, and absence of keyboard traps.

**Checklist:**
- **Tab navigation**: Logical tab order through all interactive elements
- **Focus indicators**: Visible focus styles on all focusable elements
- **Keyboard shortcuts**: Documented shortcuts for common actions
- **No keyboard traps**: Focus can move away from all components
- **Drag and drop**: Keyboard alternative for drag-drop operations

## Assistive Technologies

### NVDA
**Category**: screen_reader
**Platforms**: Windows
**Device context**: desktop
NVDA browse mode uses Tab/Shift+Tab for focusable elements. Focus mode passes keys to element. NVDA+Ctrl+Space toggles browse/focus mode.

### VoiceOver macOS
**Category**: screen_reader
**Platforms**: macOS
**Device context**: desktop
VoiceOver uses Tab/Shift+Tab for navigation. VO+Left/Right for fine navigation. VO+Space activates. Quick Nav (arrows) for non-interactive content.

### Switch control
**Category**: switch
**Platforms**: iOS, macOS, Windows
**Device context**: all
Switch control scans through items. User activates with switch. Requires proper focus order and semantic structure.

## Exploration Strategies

### Tab navigation
**AT Mechanisms**: Tab/Shift+Tab (all), VO+Tab (VoiceOver)
**Behavior**: User moves focus through interactive elements in DOM order
**UI Requirements**: Logical tab order matching visual flow. All interactive elements reachable. No tab stops on non-interactive elements.

### Keyboard shortcuts
**AT Mechanisms**: Custom shortcuts, accesskey, browser shortcuts
**Behavior**: User activates functions via key combinations
**UI Requirements**: Shortcuts documented. No conflicts with AT/browser shortcuts. Modifier keys (Ctrl, Alt, Meta) preferred.

### Focus management
**AT Mechanisms**: Programmatic focus(), ARIA attributes
**Behavior**: Focus moves predictably on dynamic changes (modals, routing, updates)
**UI Requirements**: Focus trapped in modals. Focus returns to trigger on dismiss. Skip links for main content.

### Arrow key navigation
**AT Mechanisms**: Arrow keys in composite widgets (menus, tabs, trees, grids)
**Behavior**: User navigates within composite widget using arrow keys
**UI Requirements**: ARIA roles (menu, tablist, tree, grid). Proper roving tabindex. Home/End support.

## Interaction Contexts

### Keyboard-only user
**Primary AT**: None (browser only)
**Behavior**: Uses Tab, arrows, Enter, Space, Escape. No screen reader. Relies on visible focus indicators.
**Expects**:
- Clear visible focus on all interactive elements
- Logical tab order
- All functionality via keyboard
- No keyboard traps

### Screen reader keyboard user
**Primary AT**: NVDA, JAWS, VoiceOver
**Behavior**: Uses Tab for focusable, arrows for virtual cursor, shortcuts for navigation. Relies on focus announcements.
**Expects**:
- Focus announced on movement
- Focus management on dynamic updates
- Consistent keystrokes across app
- Skip links for repeated content

### Switch control user
**Primary AT**: Switch Control (iOS/macOS), Windows Switch Access
**Behavior**: Scans through focusable items. Activates with switch. May use auto-scan or step-scan.
**Expects**:
- Logical focus order
- Sufficient scan time
- Clear item boundaries
- No hover-only actions

## Learning Considerations

### First visit
User tabs through page to discover structure. Uses skip links to bypass navigation. Learns shortcut keys for frequent actions.

### Repeated use
User memorizes shortcut keys and tab stops. Uses direct navigation for common tasks. Expects consistent focus behavior.

### Error recovery
When focus lost, user tabs from known location or uses skip link. Escape key dismisses modals/overlays.

## Heuristic Lens Overrides

### Heuristic 1 — Visibility of System Status
Focus position must be visually and programmatically apparent. Loading states announced or focus moved to progress.

### Heuristic 3 — User Control and Freedom
Escape key must dismiss modals, dropdowns, overlays. Focus returns to trigger. No keyboard traps in components.

### Heuristic 4 — Consistency and Standards
Tab order, arrow navigation, and shortcuts consistent across application. Same widget type = same keystrokes.

### Heuristic 6 — Recognition Rather Than Recall
Focus indicators, headings, and labels serve as recognition cues. Shortcuts documented and discoverable.

### Heuristic 7 — Flexibility and Efficiency of Use
Shortcuts for power users. Customizable key bindings. Skip links for repeated content.

### Heuristic 9 — Help Users Recognize, Diagnose, and Recover from Errors
Focus moved to error on validation. Error announced. Escape clears error state.