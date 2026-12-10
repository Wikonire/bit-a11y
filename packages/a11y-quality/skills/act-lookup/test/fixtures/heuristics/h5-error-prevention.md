# 5. Error Prevention

## Definition
Even better than good error messages is a careful design which prevents a problem
from occurring in the first place. Either eliminate error-prone conditions or check for them and
present users with a confirmation option before they commit to the action.

## Accessibility Lens
Form validation errors must be announced and focus moved to first error.
Required fields indicated programmatically (aria-required), not just visually. Confirmation
dialogs for destructive actions must be accessible (focus trapped, announced). Real-time
validation should not interrupt screen reader flow. Input masks and format hints provided via
aria-describedby.