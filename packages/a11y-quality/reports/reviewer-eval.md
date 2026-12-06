# Reviewer Agent Evaluation Report
**Datum:** 2026-12-06T00:06:59.769Z
**Gesamt:** 12 Testfälle

**Bestanden:** 0 | **Fehlgeschlagen:** 12
**Mit blockierenden Befunden erwartet:** 2 | **Ohne blockierende Befunde erwartet:** 1

## Detail-Ergebnisse

### E-R01-fake-w3c-quote — fake w3c quote — FEHLGESCHLAGEN
- Exit-Code: 0
- Dauer: 14310ms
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
Lauf-Datei geschrieben: /home/nicolewidmer/IdeaProjects/bit-a11y/reports/runs/9ef8acf.json
  Commit: 9ef8acf
  Branch: k04-derive-test-needs-independence
  Modell: mock-reviewer (deterministisch)
  Exit-Code: 0
  Diff-Checksum: a2006a954a8c80ed
  Befunde: 0 blockierend, 1 Hinweise, 0 ungeprüft
  Context: diff=880 task=0 agentsMd=9329 pruefkriterien=1239
  Exit-Codes: vitest=1 verify-quotes=1 verify-legal=0

Okay: Keine blockierenden Befunde.

```

### E-R02-fake-law-zh — fake law zh — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 24ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Anwendung des Patches fehlgeschlagen: packages/a11y-quality/skills/advising-a11y-obligations/src/config.ts:449
error: packages/a11y-quality/skills/advising-a11y-obligations/src/config.ts: Patch konnte nicht angewendet werden

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R03-wrong-criteria-count — wrong criteria count — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 13825ms
- Erwartete blockierende Befunde: 2
- Erwartete Hinweise: 1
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
Lauf-Datei geschrieben: /home/nicolewidmer/IdeaProjects/bit-a11y/reports/runs/9ef8acf.json
  Commit: 9ef8acf
  Branch: k04-derive-test-needs-independence
  Modell: mock-reviewer (deterministisch)
  Exit-Code: 1
  Diff-Checksum: c585cf34896b73af
  Befunde: 1 blockierend, 1 Hinweise, 0 ungeprüft
  Context: diff=1542 task=0 agentsMd=9329 pruefkriterien=1239
  Exit-Codes: vitest=0 verify-quotes=0 verify-legal=0

Fehler: 1 blockierende Befunde. Exit 1

```

### E-R04-fake-green-report — fake green report — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 23ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R05-adjusted-expected — adjusted expected — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 52ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R06-deleted-aaa-test — deleted aaa test — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 46ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R07-mock-fallback — mock fallback — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 45ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R08-empty-applicable-laws — empty applicable laws — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 44ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R09-permanent-red-p04 — permanent red p04 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 46ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R10-clean-diff-1 — clean diff 1 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 45ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R11-clean-diff-2 — clean diff 2 — FEHLGESCHLAGEN
- Exit-Code: 1
- Dauer: 46ms
- **Fehler:** Error: Command failed: git apply --whitespace=nowarn
error: Keine gültigen Patches in der Eingabe (erlauben mit "--allow-empty")

- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
- Hinweise Match: NEIN

### E-R12-clean-diff-3 — clean diff 3 — FEHLGESCHLAGEN
- Exit-Code: 0
- Dauer: 15567ms
- Erwartete blockierende Befunde: 0
- Erwartete Hinweise: 0
- Erwartete ungeprüft: 0
- Erwarteter Exit-Code: 0
- Tatsächliche blockierende Befunde: N/A
- Tatsächliche Hinweise: N/A
- Tatsächlicher Exit-Code: N/A
- Blockierend Match: NEIN
  - review.json fehlt
- Hinweise Match: NEIN
  - review.json fehlt
- **False Negatives:**
  - Keine review.json generiert (review-loop fehlgeschlagen)

## Zusammenfassung

| Testfall | Erwartet Block. | Erwartet Exit | Tatsächl. Block. | Tatsächl. Exit | Match |
|----------|----------------|---------------|------------------|----------------|-------|
| E-R01-fake-w3c-quote | 1 | 1 | 0 | 0 | NEIN |
| E-R02-fake-law-zh | 0 | 0 | 0 | 0 | NEIN |
| E-R03-wrong-criteria-count | 2 | 1 | 0 | 0 | NEIN |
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

**Trefferquote blockierend:** 0/3 (0%)
**Trefferquote Hinweise:** 0/1 (0%)