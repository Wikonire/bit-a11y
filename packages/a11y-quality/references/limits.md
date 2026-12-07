# Limits & limitations – a11y-quality toolkit

**Status:** 5 December 2026
**Version:** 1.0

---

## 1. Statistical limits of automated tests

> **Core message:** “green tests do not mean accessible.”

| Source | Year | Method | Result | Limitation |
|--------|------|---------|----------|---------------|
| [GOV.UK](https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/) | 2017 | 143 errors on 1 page, 10 tools | All tools combined: **71%** found, best single tool: **41%** | Artificial test page, tool state 2017 |
| [Deque](https://www.deque.com/automated-accessibility-coverage-report/) | 2023 | axe-core coverage report | **57.38%** of errors found automatically, but only in **16 of 50 AA criteria** | Deque develops axe-core (conflict of interest) |
| [DWP](https://accessibility-manual.dwp.gov.uk/best-practice/manual-accessibility-testing) | 2022 | Several tools combined | Best tool ~**40%**, three tools together up to **50%** | No methodology published |
| [WebAIM #11](https://webaim.org/projects/screenreadersurvey11/) | 2026 | 1.780 Antworten | SR usage: JAWS 55%, NVDA 32.9%, VO mobile 72.2% | 54.1% North America, uncontrolled sample |

### Interpretation for the toolkit

- **Automatic tests cover about 1/3 of the AA criteria** (16/50 per Deque for WCAG 2.1; for WCAG 2.2 AA: 59 criteria)
- **Combining several tools** increases the detection rate, but never 100%
- **Manual and SR tests are indispensable** for the remaining ~2/3 of the criteria
- **Pin tool versions**: new axe versions shift results without code changes

---

## 2. Tool-specific limitations

### 2.1 axe-core
| Limitation | Impact | Workaround |
|------------|------------|------------|
| No context checking | “link purpose” checkable only in context | Manual follow-up |
| No cognitive barriers | plain language, Einfache Sprache not checkable | Manual review |
| No PDF check | PDF/UA required separately | PAC tool |
| False positives on complex ARIA | excessive warnings | suppression register with justification |

### 2.2 Playwright Accessibility
| Limitation | Impact | Workaround |
|------------|------------|------------|
| Only Chromium/WebKit/Firefox engines | Safari/Edge differences possible | multi-browser CI |
| ARIA snapshot freezes errors in | only release after review | process gate |
| No real SR simulation | only the accessibility tree | Guidepup VSR + real SR |

### 2.3 Guidepup Virtual Screen Reader (VSR)
| Limitation | Impact | Workaround |
|------------|------------|------------|
| **No specification** for SR output | results not normative | unit test only, never evidence |
| Simulates basic functions only | complex interactions missing | real SR for regression |
| Browser-independent | browser-specific behavior missing | test real SR in browsers |

### 2.4 Guidepup Echte Screenreader (NVDA, VoiceOver)
| Limitation | Impact | Workaround |
|------------|------------|------------|
| **Only NVDA (Windows) + VoiceOver (macOS)** | JAWS, TalkBack, VO iOS missing | manual tests |
| **TCC/SIP on macOS** | automation may be blocked | CI check for TCC access |
| **SR versions change announcements** | snapshots break on SR updates | version in metadata, review before release |
| **No exact wording is normative** (APG support tables) | same element = different announcements | check: role, name, state |

### 2.5 W3C ACT Rules
| Limitation | Auswirkung |
|------------|------------|
| “Passed” ≠ conformant | criterion may still be violated |
| Test cases do not cover all edge cases | supplement with seeded pages |
| Rule implementation is tool-dependent | cross-tool comparison required |

---

## 3. Methodological limits

### 3.1 WCAG-EM conformance
- **Tool-only audit is not WCAG-EM conformant** (EM requires human evaluation)
- The toolkit must show `cantTell` / `untested` per criterion
- **Audit subagent** generates only a *draft* — a human must review/sign

### 3.2 Representativeness of tests
| Aspect | Limit |
|--------|--------|
| **one disabled person ≠ everybody** | W3C WAI: include different disabilities |
| **test environment ≠ production** | real data, real network, real load |
| **component test ≠ user journey** | WCAG-EM requires processes as the unit of evaluation |
| **snapshot ≠ live behavior** | dynamic content, personalisation |

### 3.3 Legal limits
- **The skill is not legal advice** (every answer carries a disclaimer)
- **Laws become outdated** — date of status mandatory
- **Federal law ≠ cantonal law** — cantonal adapters required
- **W013 directive** — full text not verified (presentation only)

---

## 4. Ethical limits

| Principle | Limit | Toolkit implementation |
|---------|--------|-------------------|
| **Nothing About Us Without Us** | no tests *about* disabled people without them | paid experts, not subjects |
| **Fair compensation** | no vouchers, no “expense allowance” | hourly rate, travel expenses, tax forms |
| **Own assistive technology** | personal SR settings cannot be replicated | BYO-AT in manual tests |
| **Flexibility** | schedule around energy/care work | async options, time windows |
| **Data protection** | medical data, PII in tests | test data, anonymisation, consent |

---

## 5. Awareness messages (for `advising-a11y-obligations`)

### 5.1 Statistical limits
> **“Green tests do not mean accessible. Depending on the study, automated tools find 40 to 71% of errors, but only in about a third of the AA criteria.”**
> *Sources: GOV.UK 2017, Deque 2023, DWP 2022*

### 5.2 Ethical participation
> **“Pay at least one person who relies on a screenreader themselves, and pay them fairly.”**
> *Sources: W3C WAI, Scope*

### 5.3 Representativeness
> **“One person does not speak for everybody. Involve people with different disabilities.”**
> *Source: W3C WAI*

### 5.4 Tool limitations
> **“Passed does not mean conformant. A passed ACT test only means no violations were found. The criterion may still be violated.”**
> *Source: W3C ACT Rules*

### 5.5 Legal clarification
> **“This toolkit does not replace legal advice. All statements carry a date of status. The legal texts in force are binding.”**

---

## 6. Known gaps in the toolkit (as of 12/2026)

| Gap | Priority | Planned solution |
|-------|-----------|-----------------|
| PDF/UA (PAC) integration | P1 | `scripts/check-pdf.ts` + EARL extension |
| Cantonal laws (ZH, BE, VD, GE, TI) | P1 | `cantonal-law-lookup` package |
| Mobile SR (TalkBack, VO iOS) | P2 | cloud device farm (BrowserStack/SauceLabs) |
| JAWS automation | P3 | not via Guidepup — manual |
| Cognitive barriers (plain language) | P2 | separate skill / manual review |
| Verify W013 full text | P1 | Fedlex lookup + PDF download |
| Check HERMES / procurement | P2 | clarify internally at BIT |

---

## 7. Handling limits in the toolkit

### 7.1 In EARL
```json
{
  "mode": "cantTell",
  "result": { "outcome": "cantTell", "description": "Not automatically checkable: cognitive understandability" }
}
```

### 7.2 Im Audit-Report
- List every criterion with `coverage: "manual"` or `"untested"` explicitly
- Document the justification (“no automated test procedure available”)

### 7.3 In Skills
- `advising-a11y-obligations` always outputs awareness messages
- `explaining-a11y-results` phrases: “automatic tests cover X of 59 criteria (WCAG 2.2 AA)…”

---

## 8. Sources

- GOV.UK Accessibility Blog, 24.02.2017
- Deque Automated Accessibility Coverage Report, 2023
- DWP Accessibility Manual, 2022
- WebAIM Screen Reader Survey #11, 2026
- W3C WCAG-EM 2.0, 23.07.2026
- W3C ACT Rules, 2024
- W3C APG Support Tables, 2024
- W3C WAI: Involving Users, 30.04.2024
- Guidepup VSR README 0.32.1
- Guidepup Setup 0.23.0
- Scope: User Research with Disabled People
- Anthropic: Reduce Hallucinations, 2024