# Usability Heuristics with Accessibility Lenses

This file is the entry point for the usability heuristic frameworks used in accessibility
evaluation. Each heuristic includes an accessibility lens to apply where relevant to the task.
Per-consideration lens overrides are defined in each consideration file's "Heuristic Lens Overrides"
section, keeping considerations self-contained.

Read the supplementary concerns below, then load only the heuristic file(s) relevant to the
evaluation cell you are working on. Listed filenames are relative to this file.

## Supplementary Concerns

These concerns are not mapped to a specific heuristic but should be evaluated across all heuristics:

### Privacy / Discreet

_Incorporates EN 301 549 FPS 4.2.11 (Privacy): "Where ICT provides features that are provided for
accessibility, the ICT maintains the privacy of users of these features at the same level as other
users."_

Interfaces should support use in social contexts without embarrassment or unwanted disclosure. This
applies across all considerations and all heuristics. Evaluate whether the interface inadvertently
exposes information the user would expect to remain private, including:

- **AT output exposure**: Content spoken aloud by a screen reader or displayed on a braille display
  may be overheard or seen by others. Sensitive data (passwords, medical info, financial details)
  should have options to suppress or mask AT output.
- **Assistive technology visibility**: Physical AT (switches, braille displays, eye trackers) may
  signal disability status. Software-only AT (screen readers, voice control) may be less visible
  but audio output can still disclose usage.
- **Accommodation requests**: Requesting accommodations or enabling accessibility features should
  not require public disclosure of disability.

### Cognitive Load

Interfaces should minimize unnecessary cognitive effort. This applies across all considerations and
all heuristics. Evaluate whether the interface:

- Requires memorizing arbitrary codes, paths, or sequences
- Presents excessive options or information simultaneously
- Uses inconsistent patterns requiring relearning
- Lacks clear feedback on system state or action outcomes

### Timing

Interfaces should not impose unnecessary time pressure. This applies across all considerations and
all heuristics. Evaluate whether:

- Time limits can be extended or disabled
- Auto-advancing content can be paused
- Session timeouts provide adequate warning and extension
- Real-time requirements are essential or can be asynchronous

## Heuristics Table

| # | Heuristic | File | Accessibility Lens Summary |
|---|-----------|------|---------------------------|
| 1 | Visibility of System Status | h1-visibility.md | Nonvisual status via aria-live, role=status |
| 2 | Match Between System and Real World | h2-match.md | Language without visual referents |
| 3 | User Control and Freedom | h3-control.md | Escape routes, focus return, no traps |
| 4 | Consistency and Standards | h4-consistency.md | Consistent patterns, same function = same keystroke |
| 5 | Error Prevention | h5-error-prevention.md | Programmatic required/validation, focus on error |
| 6 | Recognition Rather Than Recall | h6-recognition.md | Headings/labels as cues, shortcuts discoverable |
| 7 | Flexibility and Efficiency of Use | h7-flexibility.md | Shortcuts for power users, customizable verbosity |
| 8 | Aesthetic and Minimalist Design | h8-minimalist.md | Nonvisual clutter reduction, concise announcements |
| 9 | Help Users Recognize, Diagnose, and Recover from Errors | h9-errors.md | Specific errors announced, focus management |
| 10 | Help and Documentation | h10-help.md | Accessible help, searchable, context-sensitive |