# Skill to Block Map

| Skill | Covers Blocks | Notes |
|-------|-------------------|----------|
| `writing-a11y-tests` | **B1**, **B5** | B1: component analysis (testbedarf.json). B5: test generation from code. |
| `checking-screen-reader-support` | **B4** | SR regression with Guidepup (VoiceOver, NVDA, Orca exp.). |
| `writing-manual-sr-scripts` | **B7** | Manual SR test scripts from journey.json / testbedarf.json. |
| `recording-a11y-results` | **B8**, **B9** | B8: compare runs (diff). B9: coverage matrix. |
| `explaining-a11y-results` | **B10** | Explanations, reports, accessibility statements (Barrierefreiheitserklärung). |
| `validating-a11y-output` | (no direct block) | Cross-cutting validation: Q-01 to Q-07, output schema. |
| `advising-a11y-obligations` | **B11** | Law, ethics, limits with Fedlex evidence. |
| `auditing-accessibility` | **B3**, **B13** | B3: orchestrate automatic checks. B13: story+component → testplan.json (optional). |
| `fetching-wcag-source` | (no direct block) | Provides authoritative SC data for Q-01, profiles, versioning. |
| `accessible-cli-output` | (no direct block) | Cross-cutting: Q-05 implementation (text labels, no spinners, summary at the end). |
| `accessible-story-writer` | **B2** | Story analysis → journey.json (ACs, journeys, critical flows). |

---

## Missing blocks

| Block | Status | Proposal |
|----------|--------|-----------|
| **B12** check PDF | Not implemented | New skill `checking-pdf-accessibility` (veraPDF + PAC note) |

---

## Cross-cutting skills (no own blocks, but Q requirements)

| Skill | Satisfies |
|-------|---------|
| `validating-a11y-output` | Q-01, Q-03, Q-04, Q-05, Q-07 (validation of all outputs) |
| `fetching-wcag-source` | Q-01, Q-02 (authoritative SC data, profiles, versions) |
| `accessible-cli-output` | Q-05 (CLI output rules for all skills) |

---

## Next step: fill in capability cards for every skill
