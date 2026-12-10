# 9. Help Users Recognize, Diagnose, and Recover from Errors

## Definition
Error messages should be expressed in plain language (no codes), precisely indicate
the problem, and constructively suggest a solution.

## Accessibility Lens
Error messages must be specific, announced, and linked to the field in
error. Focus management critical: move focus to first error on submit. Error announced via
aria-live or role=alert. Error message associated with field via aria-describedby or aria-errormessage.
Clear instructions for correction. "Try again" not sufficient — explain what went wrong.