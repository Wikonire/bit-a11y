---
type: shared
title: Shared exploration strategies, interaction contexts, and learning considerations
description: >
  Reusable guidance for several access strategies and task contexts. Include only entries
  relevant to the evaluation; these do not describe a default person or capabilities
  shared by everyone. This file is supporting content, not a standalone evaluation lens.
shared_exclusions:
  nonvisual-access:
    - visual-scanning-and-layout-comprehension
    - mouse-pointer-interaction
  keyboard-interaction:
    - mouse-pointer-interaction
  voice-control:
    - mouse-pointer-interaction
---

# Shared Accessibility Considerations

This file collects reusable exploration strategies, interaction contexts, and learning
considerations. No strategy applies to everyone. Each elaborated consideration document includes
applicable entries inline and excludes strategies outside its evaluation scope. The entries describe
interface support for possible ways of interacting, not a default user.

> Use considerations to evaluate interface barriers, not to classify real people. Do not infer
> disability, diagnosis, capability, or accommodation from behavior, zoom level, preferences, or
> assistive-technology use. See
> [`methodology/responsible-consideration-use.md`](../methodology/responsible-consideration-use.md).

## Exploration Strategies

### Visual scanning and layout comprehension

When visual scanning is available and preferred, page regions such as header, navigation, main content, sidebar, and footer are visually distinguishable through spacing, alignment, and visual hierarchy.

**AT Mechanisms**: Eyes, screen magnification, high contrast mode
**Behavior**: User visually scans page to understand structure and locate content
**UI Requirements**: Clear visual hierarchy. Consistent layout. Distinguishable regions.

### Mouse pointer interaction

When mouse or touch pointer is available, users can hover, click, drag, and scroll with precision pointing.

**AT Mechanisms**: Mouse, trackpad, touch screen, stylus, eye tracking, head tracking
**Behavior**: User points and clicks/taps to activate, hovers for tooltips, drags to reorder
**UI Requirements**: Sufficient target sizes (44x44 CSS pixels). Hover states for discoverability. Drag handles visible.

### Heading navigation

When heading hierarchy is available, users can navigate by heading level to understand document structure and jump to sections.

**AT Mechanisms**: H/Shift+H (JAWS, NVDA), VO+Cmd+H (VoiceOver), Rotor > Headings, "Show headings" (Voice Control)
**Behavior**: User jumps between headings to understand page structure and locate content
**UI Requirements**: Properly nested heading hierarchy (h1-h6). Every visually distinct section has a heading. No skipped levels.

### Landmark navigation

When landmark regions are available, users can jump between major page areas (main, nav, aside, header, footer, search).

**AT Mechanisms**: R/Shift+R (JAWS), D/Shift+D (NVDA), Rotor > Landmarks, "Show landmarks" (Voice Control)
**Behavior**: User jumps between landmark regions to orient and navigate efficiently
**UI Requirements**: Distinct regions marked with appropriate landmark roles (main, navigation, complementary, banner, contentinfo, search, region with label).

### Elements list

When elements list is available, users can open a dialog listing all elements of a specific type (headings, links, form controls, landmarks, tables, images).

**AT Mechanisms**: Insert+F7 (JAWS), NVDA+F7 (NVDA), Rotor > Form Controls/Links/Headings, "Show [type]" (Voice Control)
**Behavior**: User opens list of elements to find and activate specific items
**UI Requirements**: All interactive elements properly labeled. No duplicate or ambiguous names. Descriptive link text.

### Sequential reading

When sequential reading is available, users can read content linearly from current position.

**AT Mechanisms**: Insert+Down (JAWS), NVDA+Down (NVDA), VO+A (VoiceOver), "Read all" (Voice Control)
**Behavior**: User reads content sequentially from current position
**UI Requirements**: Logical reading order matching visual layout. Proper punctuation for pause/intonation. No hidden content read unexpectedly.

### Tab navigation

When tab navigation is available, users move focus through interactive elements in DOM order.

**AT Mechanisms**: Tab/Shift+Tab (all), VO+Tab (VoiceOver), "Press tab" (Voice Control)
**Behavior**: User moves focus through interactive elements in DOM order
**UI Requirements**: Logical tab order matching visual flow. All interactive elements reachable. No tab stops on non-interactive elements.

### Keyboard shortcuts

When keyboard shortcuts are available, users can activate functions via key combinations.

**AT Mechanisms**: Custom shortcuts, accesskey, browser shortcuts, "Press [key]" (Voice Control)
**Behavior**: User activates functions via key combinations
**UI Requirements**: Shortcuts documented. No conflicts with AT/browser shortcuts. Modifier keys (Ctrl, Alt, Meta) preferred.

### Focus management

When focus management is implemented, focus moves predictably on dynamic changes (modals, routing, updates).

**AT Mechanisms**: Programmatic focus(), ARIA attributes, "Focus [name]" (Voice Control)
**Behavior**: Focus moves predictably on dynamic changes (modals, routing, updates)
**UI Requirements**: Focus trapped in modals. Focus returns to trigger on dismiss. Skip links for main content.

### Arrow key navigation

When arrow key navigation is implemented in composite widgets, users navigate within the widget using arrow keys.

**AT Mechanisms**: Arrow keys in menus, tabs, trees, grids, "Press arrow [direction]" (Voice Control)
**Behavior**: User navigates within composite widget using arrow keys
**UI Requirements**: ARIA roles (menu, tablist, tree, grid). Proper roving tabindex. Home/End support.

### Voice command navigation

When voice command navigation is available, users speak element names or numbers to activate controls.

**AT Mechanisms**: "Click [name]", "Click [number]", "Show numbers", "Show grid" (Voice Control)
**Behavior**: User speaks element name or number to activate
**UI Requirements**: Concise, unique accessible names. No duplicate names. Names match visible labels.

## Interaction Contexts

### Desktop screen reader user

Uses screen reader (NVDA, JAWS, VoiceOver macOS) with keyboard for all navigation. Relies on heading/landmark/element lists for orientation. Expects focus management on dynamic updates.

**Primary AT**: NVDA, JAWS, VoiceOver macOS
**Uses strategies**: heading-navigation, landmark-navigation, elements-list, sequential-reading, tab-navigation, keyboard-shortcuts, focus-management, arrow-key-navigation
**Expects**:
- Fast navigation through heading hierarchy
- Predictable interaction patterns
- Immediate feedback for actions
- No keyboard traps

### Mobile screen reader user

Uses touch screen reader (VoiceOver iOS, TalkBack Android) with gestures. Explores by touch before activating. Relies on heading/landmark navigation via rotor.

**Primary AT**: VoiceOver iOS, TalkBack Android
**Uses strategies**: heading-navigation, landmark-navigation, elements-list, sequential-reading, voice-command-navigation
**Expects**:
- Sufficient touch target sizes (44x44 CSS pixels minimum)
- Clear touch exploration feedback
- Rotor access to headings, landmarks, links
- No hover-only interactions

### Keyboard-only user

Uses keyboard only (Tab, arrows, Enter, Space, Escape). No screen reader. Relies on visible focus indicators.

**Primary AT**: None (browser only)
**Uses strategies**: tab-navigation, keyboard-shortcuts, focus-management, arrow-key-navigation
**Expects**:
- Clear visible focus on all interactive elements
- Logical tab order
- All functionality via keyboard
- No keyboard traps

### Voice Control desktop user

Speaks commands to click, type, scroll, navigate. Uses numbers/grid for unnamed elements.

**Primary AT**: Voice Control macOS, Windows Voice Access
**Uses strategies**: voice-command-navigation, dictation-text-input, grid-navigation
**Expects**:
- Unique accessible names for all controls
- Names matching visible labels
- Sufficient target sizes for grid clicking
- No hover-only interactions

### Switch control user

Scans through focusable items with switch. Activates with switch. May use auto-scan or step-scan.

**Primary AT**: Switch Control (iOS/macOS), Windows Switch Access
**Uses strategies**: tab-navigation, focus-management
**Expects**:
- Logical focus order
- Sufficient scan time
- Clear item boundaries
- No hover-only actions

### Zoom/magnification user

Uses screen magnifier or browser zoom (up to 200% or more). Relies on reflow and visible focus.

**Primary AT**: Windows Magnifier, macOS Zoom, browser zoom
**Uses strategies**: visual-scanning-and-layout-comprehension, mouse-pointer-interaction
**Expects**:
- Content reflows at 200% zoom (no horizontal scrolling)
- Focus indicator visible at high zoom
- No loss of content or functionality
- Text remains readable

### Reduced motion user

Prefers reduced motion due to vestibular disorders or preference. Uses prefers-reduced-motion media query.

**Primary AT**: OS reduced motion setting, prefers-reduced-motion
**Uses strategies**: visual-scanning-and-layout-comprehension
**Expects**:
- Animations disabled or reduced
- No auto-playing motion
- Parallax/scroll effects disabled
- Transitions instant or removed

### High contrast user

Uses high contrast mode for visibility. Relies on system colors and borders.

**Primary AT**: Windows High Contrast, macOS Increase Contrast, forced colors
**Uses strategies**: visual-scanning-and-layout-comprehension
**Expects**:
- System colors respected
- Borders visible in forced colors
- Focus indicator uses system colors
- No information conveyed by color alone

## Learning Considerations

### First visit

User checks orientation through headings and landmarks before attempting a task. May use elements list to understand available actions.

**Facts**: New users spend time understanding structure. Skip links critical for bypassing repeated content. Consistent layout reduces learning curve.

### Repeated use

User develops mental model of page structure. Uses direct heading/landmark jumps for frequent tasks. Expects consistent structure across pages.

**Facts**: Power users memorize shortcuts and heading paths. Inconsistent structure breaks mental models. Custom commands improve efficiency.

### Error recovery

When lost, user returns to known landmark (main, nav) or heading level 1. Uses browser back or skip links to reorient.

**Facts**: Escape key dismisses modals. Focus return to trigger critical. Clear error announcements with focus management.