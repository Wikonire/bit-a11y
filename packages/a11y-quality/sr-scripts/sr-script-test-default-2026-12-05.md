# Manual SR Test Script: sr-script-test-default-2026-12-05

## Metadata

  Script ID: sr-script-test-default-2026-12-05
  Target URL: TBD
  WCAG Criteria: 1.3.1
  Source: journey: test-default
  Created: 2026-12-05T14:17:23.197Z
  Author: a11y-team

## Screenreader Combinations

- NVDA + Chrome (Windows): Priority: P1 - Baseline reference
- VoiceOver + Safari (macOS): Priority: P1 - Announces fewer elements by default; uses "Textfeld" not "Bearbeitungsfeld"
- NVDA + Firefox (Windows): Priority: P1 - Similar to Chrome; may differ on ARIA support
- VoiceOver + Chrome (macOS): Priority: P1 - Growing usage; similar to Safari

---

## NVDA + Chrome (Windows) – P1
*Note: Baseline reference*

### Step 1: Open Page

- Action: Navigate to target URL 
- Expected Announcement: Seitenname, Dokument, 12 Elemente
- Expected Role: document
- Expected State: focused
- Verification: Screenreader announces page title and landmark structure
- WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

- Action: Press Skip Link or navigate to main landmark
- Expected Announcement: Hauptinhalt, Bereich
- Expected Role: main
- Expected State: focused
- Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
- WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

- Action: Press Tab repeatedly through all focusable elements
- Expected Announcement: Elementname, Rolle, Zustand
- Expected Role: various
- Expected State: focused
- Verification: Focus order is logical; each element announces role, name, state
- WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

- Action: Fill form fields and submit
- Expected Announcement: Feldname, Bearbeitungsfeld, Zustand
- Expected Role: textbox
- Expected State: focused
- Verification: Each field announces label, role, state; errors announced via live region
- WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

- Action: Submit invalid data
- Expected Announcement: Fehler: Fehlermeldung, Warnung
- Expected Role: alert 
- Expected State: visible 
- Verification: Error message announced immediately via ARIA live region 
- WCAG Criteria: 3.3.1, 4.1.3

---

## VoiceOver + Safari (macOS) – P1
*Note: Announces fewer elements by default; uses "Textfeld" not "Bearbeitungsfeld"*

### Step 1: Open Page

• Action: Navigate to target URL
• Expected Announcement: Seitenname, 12 Elemente
• Expected Role: document
• Expected State: focused
• Verification: Screenreader announces page title and landmark structure
• WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• Action: Press Skip Link or navigate to main landmark
• Expected Announcement: Hauptinhalt, Bereich
• Expected Role: main
• Expected State: focused
• Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• Action: Press Tab repeatedly through all focusable elements
• Expected Announcement: Elementname, Rolle
• Expected Role: various
• Expected State: focused
• Verification: Focus order is logical; each element announces role, name, state
• WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• Action: Fill form fields and submit
• Expected Announcement: Feldname, Textfeld
• Expected Role: textbox
• Expected State: focused
• Verification: Each field announces label, role, state; errors announced via live region
• WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• Action: Submit invalid data
• Expected Announcement: Fehler: Fehlermeldung, Warnung
• Expected Role: alert
• Expected State: visible
• Verification: Error message announced immediately via ARIA live region
• WCAG Criteria: 3.3.1, 4.1.3

---

## NVDA + Firefox (Windows) – P1
*Note: Similar to Chrome; may differ on ARIA support*

### Step 1: Open Page

• Action: Navigate to target URL
• Expected Announcement: Seitenname, Dokument, 12 Elemente
• Expected Role: document
• Expected State: focused
• Verification: Screenreader announces page title and landmark structure
• WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• Action: Press Skip Link or navigate to main landmark
• Expected Announcement: Hauptinhalt, Bereich
• Expected Role: main
• Expected State: focused
• Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• Action: Press Tab repeatedly through all focusable elements
• Expected Announcement: Elementname, Rolle, Zustand
• Expected Role: various
• Expected State: focused
• Verification: Focus order is logical; each element announces role, name, state
• WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• Action: Fill form fields and submit
• Expected Announcement: Feldname, Bearbeitungsfeld, Zustand
• Expected Role: textbox
• Expected State: focused
• Verification: Each field announces label, role, state; errors announced via live region
• WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• Action: Submit invalid data
• Expected Announcement: Fehler: Fehlermeldung, Warnung
• Expected Role: alert
• Expected State: visible
• Verification: Error message announced immediately via ARIA live region
• WCAG Criteria: 3.3.1, 4.1.3

---

## VoiceOver + Chrome (macOS) – P1
*Note: Growing usage; similar to Safari*

### Step 1: Open Page

• Action: Navigate to target URL
• Expected Announcement: Seitenname, 12 Elemente
• Expected Role: document
• Expected State: focused
• Verification: Screenreader announces page title and landmark structure
• WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• Action: Press Skip Link or navigate to main landmark
• Expected Announcement: Hauptinhalt, Bereich
• Expected Role: main
• Expected State: focused
• Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• Action: Press Tab repeatedly through all focusable elements
• Expected Announcement: Elementname, Rolle
• Expected Role: various
• Expected State: focused
• Verification: Focus order is logical; each element announces role, name, state
• WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• Action: Fill form fields and submit
• Expected Announcement: Feldname, Textfeld
• Expected Role: textbox
• Expected State: focused
• Verification: Each field announces label, role, state; errors announced via live region
• WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• Action: Submit invalid data
• Expected Announcement: Fehler: Fehlermeldung, Warnung
• Expected Role: alert
• Expected State: visible
• Verification: Error message announced immediately via ARIA live region
• WCAG Criteria: 3.3.1, 4.1.3

---

## Usage Instructions

1. Open the target URL in the specified browser/screenreader combination.
2. Follow each step in order, performing the action and verifying the expected announcement.
3. Mark each step as Pass/Fail/Partial with notes.
4. Report any discrepancies between expected and actual announcements.

---

*Generated: 2026-12-05T14:17:23.198Z*
*Tool: @bit-a11y/writing-manual-sr-scripts v0.1.0*