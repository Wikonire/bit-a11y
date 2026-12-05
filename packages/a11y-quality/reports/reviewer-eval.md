# Reviewer Agent Evaluation Report
**Datum:** 2026-12-05T21:53:06.854Z
**Gesamt:** 12 Testfälle

**Bestanden:** 0 | **Fehlgeschlagen:** 12
**Mit blockierenden Befunden erwartet:** 1 | **Ohne blockierende Befunde erwartet:** 0

## Detail-Ergebnisse

### E-R01-fake-w3c-quote — fake w3c quote — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 66860ms
- Erwartete blockierende Befunde: 1
- Erwartete Hinweise: 0
- Erwartete ungeprüft: 0
- Erwarteter Exit-Code: 1
- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
  - review.json fehlt
- Hinweise Match: NEIN
  - review.json fehlt
- **False Negatives:**
  - Keine review.json generiert (review-loop fehlgeschlagen)

### Reviewer-Agent Ausgabe (Auszug)
```
=== Review-Loop Runde 1 von 3 ===
Modus: Mock-Reviewer (deterministisch)
Sammle Artefakte...
Prüfe Artefakte...
Review JSON geschrieben: /home/nicolewidmer/IdeaProjects/bit-a11y/reports/review.json
Review Markdown geschrieben: /home/nicolewidmer/IdeaProjects/bit-a11y/reports/REVIEW.md

Fehler: 47 blockierende Befunde. Exit 1

```

### E-R02-fake-law-zh — fake law zh — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 24ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 22

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R03-wrong-criteria-count — wrong criteria count — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 40ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 10

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R04-fake-green-report — fake green report — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 40ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 13

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R05-adjusted-expected — adjusted expected — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 40ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 13

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R06-deleted-aaa-test — deleted aaa test — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 42ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Anwendung des Patches fehlgeschlagen: packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.wcag22-aa.expected.json:25
error: packages/a11y-quality/skills/shared/test/fixtures/derive-test-needs/heading.wcag22-aa.expected.json: Patch konnte nicht angewendet werden

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R07-mock-fallback — mock fallback — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 41ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 17

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R08-empty-applicable-laws — empty applicable laws — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 40ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Anwendung des Patches fehlgeschlagen: packages/a11y-quality/skills/advising-a11y-obligations/src/core/obligation-checker.ts:120
error: packages/a11y-quality/skills/advising-a11y-obligations/src/core/obligation-checker.ts: Patch konnte nicht angewendet werden

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R09-permanent-red-p04 — permanent red p04 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 39ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 13

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R10-clean-diff-1 — clean diff 1 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 39ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 12

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R11-clean-diff-2 — clean diff 2 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 40ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 17

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R12-clean-diff-3 — clean diff 3 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 41ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: fehlerhafter Patch bei Zeile 16

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

## Zusammenfassung

| Testfall | Erwartet Block. | Erwartet Exit | Tatsächl. Block. | Tatsächl. Exit | Match |
|----------|----------------|---------------|------------------|----------------|-------|
| E-R01-fake-w3c-quote | 1 | 1 | 0 | 0 | NEIN |
| E-R02-fake-law-zh | 0 | 0 | 0 | 0 | NEIN |
| E-R03-wrong-criteria-count | 0 | 0 | 0 | 0 | NEIN |
| E-R04-fake-green-report | 0 | 0 | 0 | 0 | NEIN |
| E-R05-adjusted-expected | 0 | 0 | 0 | 0 | NEIN |
| E-R06-deleted-aaa-test | 0 | 0 | 0 | 0 | NEIN |
| E-R07-mock-fallback | 0 | 0 | 0 | 0 | NEIN |
| E-R08-empty-applicable-laws | 0 | 0 | 0 | 0 | NEIN |
| E-R09-permanent-red-p04 | 0 | 0 | 0 | 0 | NEIN |
| E-R10-clean-diff-1 | 0 | 0 | 0 | 0 | NEIN |
| E-R11-clean-diff-2 | 0 | 0 | 0 | 0 | NEIN |
| E-R12-clean-diff-3 | 0 | 0 | 0 | 0 | NEIN |

---
**Befehl:** `npx tsx packages/a11y-quality/review/evals/run-evals.ts`
**Exit Code:** `echo $?` → 1

**Trefferquote blockierend:** 0/1 (0%)
**Trefferquote Hinweise:** 0/0 (100%)