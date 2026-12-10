# 3. User Control and Freedom

## Definition
Users often choose system functions by mistake and will need a clearly marked
emergency exit to leave the unwanted state without having to go through an extended dialogue.

## Accessibility Lens
Screen reader users need clear escape routes from modals, overlays, and
complex interactions. Focus must return to trigger element on dismiss. Keyboard users need Escape
key to dismiss modals, dropdowns, overlays. Voice Control users need "Cancel", "Close", "Back"
commands. No keyboard traps in components. Focus management critical: on route change, focus moves
to main content; on modal open, focus traps; on modal close, focus returns to trigger.