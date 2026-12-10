# Manual SR Test Script: sr-script-manual-audit-https-example-com-2026-12-10

## Metadata

  Script ID: sr-script-manual-audit-https-example-com-2026-12-10
  Target URL: TBD
  WCAG Criteria: 1.1.1, 1.3.1, 1.4.3, 2.1.1, 2.4.1, 2.4.3, 2.4.7, 3.3.1, 3.3.2, 4.1.2
  Source: journey: manual-audit-https---example-com
  Created: 2026-12-10T19:17:34.926Z
  Author: a11y-team

## Screenreader Combinations

• [P1] NVDA + Chrome (Windows): Priority: P1 - Baseline reference
• [P1] VoiceOver + Safari (macOS): Priority: P1 - Announces fewer elements by default; uses "Textfeld" not "Bearbeitungsfeld"
• [P1] NVDA + Firefox (Windows): Priority: P1 - Similar to Chrome; may differ on ARIA support
• [P1] VoiceOver + Chrome (macOS): Priority: P1 - Growing usage; similar to Safari

---

## NVDA + Chrome (Windows) – P1
*Note: Baseline reference*

### Step 1: Open Page

• [Action] Action: Navigate to target URL
• [Expected] Expected Announcement: Seitenname, Dokument, 12 Elemente
• [Role] Expected Role: document
• [State] Expected State: focused
• [Verify] Verification: Screenreader announces page title and landmark structure
• [WCAG] WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• [Action] Action: Press Skip Link or navigate to main landmark
• [Expected] Expected Announcement: Hauptinhalt, Bereich
• [Role] Expected Role: main
• [State] Expected State: focused
• [Verify] Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• [WCAG] WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• [Action] Action: Press Tab repeatedly through all focusable elements
• [Expected] Expected Announcement: Elementname, Rolle, Zustand
• [Role] Expected Role: various
• [State] Expected State: focused
• [Verify] Verification: Focus order is logical; each element announces role, name, state
• [WCAG] WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• [Action] Action: Fill form fields and submit
• [Expected] Expected Announcement: Feldname, Bearbeitungsfeld, Zustand
• [Role] Expected Role: textbox
• [State] Expected State: focused
• [Verify] Verification: Each field announces label, role, state; errors announced via live region
• [WCAG] WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• [Action] Action: Submit invalid data
• [Expected] Expected Announcement: Fehler: Fehlermeldung, Warnung
• [Role] Expected Role: alert
• [State] Expected State: visible
• [Verify] Verification: Error message announced immediately via ARIA live region
• [WCAG] WCAG Criteria: 3.3.1, 4.1.3

---

## VoiceOver + Safari (macOS) – P1
*Note: Announces fewer elements by default; uses "Textfeld" not "Bearbeitungsfeld"*

### Step 1: Open Page

• [Action] Action: Navigate to target URL
• [Expected] Expected Announcement: Seitenname, 12 Elemente
• [Role] Expected Role: document
• [State] Expected State: focused
• [Verify] Verification: Screenreader announces page title and landmark structure
• [WCAG] WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• [Action] Action: Press Skip Link or navigate to main landmark
• [Expected] Expected Announcement: Hauptinhalt, Bereich
• [Role] Expected Role: main
• [State] Expected State: focused
• [Verify] Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• [WCAG] WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• [Action] Action: Press Tab repeatedly through all focusable elements
• [Expected] Expected Announcement: Elementname, Rolle
• [Role] Expected Role: various
• [State] Expected State: focused
• [Verify] Verification: Focus order is logical; each element announces role, name, state
• [WCAG] WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• [Action] Action: Fill form fields and submit
• [Expected] Expected Announcement: Feldname, Textfeld
• [Role] Expected Role: textbox
• [State] Expected State: focused
• [Verify] Verification: Each field announces label, role, state; errors announced via live region
• [WCAG] WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• [Action] Action: Submit invalid data
• [Expected] Expected Announcement: Fehler: Fehlermeldung, Warnung
• [Role] Expected Role: alert
• [State] Expected State: visible
• [Verify] Verification: Error message announced immediately via ARIA live region
• [WCAG] WCAG Criteria: 3.3.1, 4.1.3

---

## NVDA + Firefox (Windows) – P1
*Note: Similar to Chrome; may differ on ARIA support*

### Step 1: Open Page

• [Action] Action: Navigate to target URL
• [Expected] Expected Announcement: Seitenname, Dokument, 12 Elemente
• [Role] Expected Role: document
• [State] Expected State: focused
• [Verify] Verification: Screenreader announces page title and landmark structure
• [WCAG] WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• [Action] Action: Press Skip Link or navigate to main landmark
• [Expected] Expected Announcement: Hauptinhalt, Bereich
• [Role] Expected Role: main
• [State] Expected State: focused
• [Verify] Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• [WCAG] WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• [Action] Action: Press Tab repeatedly through all focusable elements
• [Expected] Expected Announcement: Elementname, Rolle, Zustand
• [Role] Expected Role: various
• [State] Expected State: focused
• [Verify] Verification: Focus order is logical; each element announces role, name, state
• [WCAG] WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• [Action] Action: Fill form fields and submit
• [Expected] Expected Announcement: Feldname, Bearbeitungsfeld, Zustand
• [Role] Expected Role: textbox
• [State] Expected State: focused
• [Verify] Verification: Each field announces label, role, state; errors announced via live region
• [WCAG] WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• [Action] Action: Submit invalid data
• [Expected] Expected Announcement: Fehler: Fehlermeldung, Warnung
• [Role] Expected Role: alert
• [State] Expected State: visible
• [Verify] Verification: Error message announced immediately via ARIA live region
• [WCAG] WCAG Criteria: 3.3.1, 4.1.3

---

## VoiceOver + Chrome (macOS) – P1
*Note: Growing usage; similar to Safari*

### Step 1: Open Page

• [Action] Action: Navigate to target URL
• [Expected] Expected Announcement: Seitenname, 12 Elemente
• [Role] Expected Role: document
• [State] Expected State: focused
• [Verify] Verification: Screenreader announces page title and landmark structure
• [WCAG] WCAG Criteria: 2.4.1, 1.3.1

### Step 2: Navigate to Main Content

• [Action] Action: Press Skip Link or navigate to main landmark
• [Expected] Expected Announcement: Hauptinhalt, Bereich
• [Role] Expected Role: main
• [State] Expected State: focused
• [Verify] Verification: Focus moves to main content; SR announces "Hauptinhalt" or "Main"
• [WCAG] WCAG Criteria: 2.4.1

### Step 3: Tab Through Interactive Elements

• [Action] Action: Press Tab repeatedly through all focusable elements
• [Expected] Expected Announcement: Elementname, Rolle
• [Role] Expected Role: various
• [State] Expected State: focused
• [Verify] Verification: Focus order is logical; each element announces role, name, state
• [WCAG] WCAG Criteria: 2.4.3, 2.1.1

### Step 4: Test Form Interaction

• [Action] Action: Fill form fields and submit
• [Expected] Expected Announcement: Feldname, Textfeld
• [Role] Expected Role: textbox
• [State] Expected State: focused
• [Verify] Verification: Each field announces label, role, state; errors announced via live region
• [WCAG] WCAG Criteria: 1.3.1, 3.3.2, 4.1.2

### Step 5: Test Error Handling

• [Action] Action: Submit invalid data
• [Expected] Expected Announcement: Fehler: Fehlermeldung, Warnung
• [Role] Expected Role: alert
• [State] Expected State: visible
• [Verify] Verification: Error message announced immediately via ARIA live region
• [WCAG] WCAG Criteria: 3.3.1, 4.1.3

---

## Usage Instructions

1. Open the target URL in the specified browser/screenreader combination.
2. Follow each step in order, performing the action and verifying the expected announcement.
3. Mark each step as Pass/Fail/Partial with notes.
4. Report any discrepancies between expected and actual announcements.

---

*Generated: 2026-12-10T19:17:34.927Z*
*Tool: @bit-a11y/writing-manual-sr-scripts v0.1.0*