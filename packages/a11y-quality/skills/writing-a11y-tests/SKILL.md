---
name: writing-a11y-tests
description: Generates accessibility tests from component code or user journey descriptions. Produces Playwright test files, ARIA snapshot candidates and Guidepup test scaffolds. EARL output and approval enforcement are not implemented.
---
# Skill: writing-a11y-tests

**Version:** 0.1.0
**Status:** PoC
**Package:** @bit-a11y/writing-a11y-tests

---

## Purpose

Generates **Playwright tests and Guidepup test scaffolds** from two input types:
1. **Code** – Component selectors, Page Objects, Test IDs
2. **User Journey** – Natural language description of a process (e.g., "Login, then fill form, then submit, then confirmation")

Both input types produce Playwright test files (`.spec.ts`) and ARIA snapshot candidates. `.aria.yml` files, spoken-phrase logs and EARL reports are not produced by the current generator.

---

## Triggers

| Input Type | Example | Output |
|------------|---------|--------|
| **Code** | `test('Button has accessible name', async ({ page }) => { await expect(page.locator('#submit')).toHaveAccessibleName(); });` | Playwright Test + ARIA Snapshot |
| **Journey** | "Check the checkout process: cart, then address, then payment, then confirmation. Focus order, error messages, ARIA labels." | Playwright Test Suite + Guidepup VSR Steps |

---

## Capabilities

### 1. Code-based Test Generation
- Uses Playwright `test()` and `expect()` API
- Integrates axe-core via `@axe-core/playwright`
- Generates ARIA snapshots with `page.accessibility.snapshot()`
- Uses `toHaveAccessibleName()`, `toHaveAttribute()`, `toBeVisible()` etc.

### 2. Journey-based Test Generation
- Parses natural language user journeys
- Extracts: steps, expectations, WCAG criteria
- Generates Playwright test suite with `test.step()`
- Adds Guidepup VSR commands (`virtualScreenReader.speak()`, `virtualScreenReader.navigate()`)

### 3. Guidepup VSR Integration
- Adds `@guidepup/virtual-screen-reader` commands
- Checks: role, name, state, focus order
- Stores `spokenPhraseLog` as snapshot (unit test only, **not** SR proof)

### 4. ARIA Snapshots (Regression)
- Generates snapshot expectations/candidates; `.aria.yml` output is not implemented
- The generator does not enforce approval; treat snapshots as candidates until a protected PR review approves them
- For axe only fingerprint: `Rule-ID + Selector` (Playwright recommendation)

### 5. EARL Output (not implemented)
- Generated tests do not write EARL JSON-LD in the current implementation

---

## Inputs

```typescript
interface CodeInput {
  type: 'code';
  component: string;           // e.g., 'Button', 'Form', 'Navigation'
  selectors: string[];         // CSS selectors / Test IDs
  wcagCriteria: string[];      // e.g., ['1.4.3', '2.1.1', '4.1.2']
  customChecks?: string[];     // Additional Playwright expects
}

interface JourneyInput {
  type: 'journey';
  description: string;         // Natural language journey
  wcagCriteria?: string[];     // Optional: explicit criteria
  screenreader?: 'vsr' | 'nvda' | 'voiceover'; // Default: 'vsr'
}
```

---

## Outputs

| File | Content |
|------|---------|
| `tests/a11y/<component>.spec.ts` | Playwright Tests |
| `snapshots/<component>.aria.yml` | Not implemented; snapshot candidates only |

---

## Example: Code Input

**Input:**
```json
{
  "type": "code",
  "component": "LoginForm",
  "selectors": ["#email", "#password", "#submit", ".error-message"],
  "wcagCriteria": ["1.3.1", "1.3.5", "2.1.1", "3.3.1", "3.3.2", "4.1.2"]
}
```

**Output (Auszug):**
```typescript
// tests/a11y/LoginForm.spec.ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('LoginForm Accessibility', () => {
  test('form fields have accessible names', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#email')).toHaveAccessibleName('E-Mail-Adresse');
    await expect(page.locator('#password')).toHaveAccessibleName('Passwort');
  });

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/login');
    await page.keyboard.press('Tab');
    await expect(page.locator('#email')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#password')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#submit')).toBeFocused();
  });

  test('axe WCAG 2.1 AA', async ({ page }) => {
    await page.goto('/login');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test('ARIA snapshot matches baseline', async ({ page }) => {
    await page.goto('/login');
    const snapshot = await page.accessibility.snapshot();
    expect(snapshot).toMatchAriaSnapshot('LoginForm');
  });
});
```

---

## Beispiel: Journey-Eingabe

**Input:**
```json
{
  "type": "journey",
  "description": "User Journey: Newsletter-Anmeldung. Schritte: 1. Navigiere zu /newsletter 2. Fülle E-Mail-Feld aus 3. Klicke 'Anmelden' 4. Erwarte Bestätigungsmeldung. Prüfe: Fokus-Reihenfolge, Fehlermeldung bei ungültiger E-Mail, ARIA-Live-Region für Bestätigung.",
  "wcagCriteria": ["2.1.1", "2.4.3", "3.3.1", "3.3.3", "4.1.3"],
  "screenreader": "vsr"
}
```

**Output (Auszug):**
```typescript
// tests/a11y/newsletter-journey.spec.ts
import { test, expect } from '@playwright/test';
import { VirtualScreenReader } from '@guidepup/virtual-screen-reader';

test.describe('Newsletter Signup Journey', () => {
  test('complete newsletter signup journey', async ({ page }) => {
    const vsr = new VirtualScreenReader(page);
    await vsr.start();

    await test.step('Navigate to newsletter page', async () => {
      await page.goto('/newsletter');
      await expect(page).toHaveTitle(/Newsletter/);
    });

    await test.step('Fill email and submit', async () => {
      await page.fill('#email', 'test@example.com');
      await page.click('#subscribe');
    });

    await test.step('Verify confirmation announced', async () => {
      await page.waitForSelector('[role="status"]');
      const spoken = await vsr.getSpokenPhrases();
      expect(spoken.some(s => s.includes('Bestätigung') || s.includes('erfolgreich'))).toBeTruthy();
    });

    await test.step('ARIA snapshot', async () => {
      const snapshot = await page.accessibility.snapshot();
      expect(snapshot).toMatchAriaSnapshot('newsletter-journey');
    });

    await vsr.stop();
  });
});
```

---

## Dependencies

| Package | Zweck |
|---------|-------|
| `@playwright/test` | Test-Framework |
| `@axe-core/playwright` | axe-core Integration |
| `@guidepup/virtual-screen-reader` | VSR for unit tests |
| `@bit-a11y/a11y-quality` | EARL Recording, WCAG Criteria |

---

## Referenzen

- [WCAG Map](../../references/wcag-map.md) – criteria to tools mapping
- [Methodology](../../references/methodology.md) – Drei-Ebenen-Modell, EARL, Fact-Check
- [Limits](../../references/limits.md) – Statistische Grenzen, VSR Limitationen

---

## Grenzen (wichtig!)

> **Virtual screen reader is a simulation.** There is no specification for screenreader output. Use VSR only as a fast unit test, **never as proof for real screenreaders**.

> **ARIA snapshots freeze errors in.** Release the first snapshot only after manual review.

> **Passed ≠ conformant.** A passed ACT test only means no violations were found. The criterion may still be violated.