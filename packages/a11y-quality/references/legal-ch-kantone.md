# Legal Foundations – Switzerland (Cantonal Level)

**Date:** 2026-12-05
**Version:** 1.0
**Context:** BIT/FOITT projects with cantonal scope – **not legal advice**

---

## 1. Initial Situation

- **BehiG/BehiV** are federal law – **enforcement often cantonal**
- Cantons have **own disability equality laws** (partly stricter than federal)
- Relevant for BIT projects for: cantonal portals, shared services, subsidies, supervision

---

## 2. Cantonal Disability Equality Laws (Selection)

| Canton | Law | Status | Special Requirements | Web Link |
|--------|-----|--------|---------------------|----------|
| **Zurich (ZH)** | Behindertengleichstellungsgesetz (BGlG) | 2024 | Public websites: WCAG 2.1 AA; deadlines for legacy | [zhlex.zh.ch](https://www.zhlex.zh.ch) |
| **Bern (BE)** | Gesetz über die Gleichstellung von Menschen mit Behinderungen (BehG) | 2023 | ICT procurement: accessibility as award criterion | [belex.be.ch](https://www.belex.be.ch) |
| **Vaud (VD)** | Loi sur l'égalité pour les personnes handicapées (LEPH) | 2022 | Francophone standards; PDF/UA mandatory | [vdlex.vd.ch](https://www.vdlex.vd.ch) |
| **Geneva (GE)** | Loi sur l'égalité pour les personnes en situation de handicap | 2023 | Strict deadlines for existing sites | [gelex.ge.ch](https://www.gelex.ge.ch) |
| **Ticino (TI)** | Legge sull'uguaglianza per le persone con disabilità | 2021 | Italian-language requirements | [tilex.ti.ch](https://www.tilex.ti.ch) |
| **Basel-Stadt (BS)** | Behindertengleichstellungsgesetz | 2024 | City-state – tight deadlines | [bslex.bs.ch](https://www.bslex.bs.ch) |
| **Aargau (AG)** | Behindertengleichstellungsgesetz | 2023 | | [arlex.ag.ch](https://www.arlex.ag.ch) |
| **St. Gallen (SG)** | Behindertengleichstellungsgesetz | 2022 | | [sglex.sg.ch](https://www.sglex.sg.ch) |

> **Note:** Not all cantons have standalone laws – some refer directly to BehiG/BehiV.

---

## 3. Cantonal Law Collections (Access for `cantonal-law-lookup`)

| Canton | Portal | API/SRU | Format |
|--------|--------|---------|--------|
| ZH | https://www.zhlex.zh.ch | No | HTML/PDF |
| BE | https://www.belex.be.ch | No | HTML/PDF |
| VD | https://www.vdlex.vd.ch | No | HTML/PDF |
| GE | https://www.gelex.ge.ch | No | HTML/PDF |
| TI | https://www.tilex.ti.ch | No | HTML/PDF |
| BS | https://www.bslex.bs.ch | No | HTML/PDF |

> **Technical:** No cantonal SRU/REST APIs like Fedlex. `cantonal-law-lookup` needs scraper/parser per canton.

---

## 4. Typical Differences from Federal Level

| Aspect | Federal (BehiG/BehiV) | Canton (Example ZH) |
|--------|----------------------|---------------------|
| **Standard** | WCAG 2.1 AA (eCH-0059 V3) | WCAG 2.1 AA (partly 2.2 recommended) |
| **Deadlines for legacy** | None explicit | ZH: 5 years from enactment |
| **PDF/UA** | Recommended (EBGB) | ZH: Mandatory for new documents |
| **Procurement** | ICT standard eCH-0059 | ZH: Accessibility as award criterion |
| **Sanctions** | Mediation (Art. 15 BehiG) | ZH: Fines up to 20'000 CHF |
| **Supervision** | EBGB/BIT | Cantonal authority (ZH: Social Department) |

---

## 5. Relevance for a11y-quality Toolkit

### 5.1 Affected Skills
- `advising-a11y-obligations`: Query cantonal laws
- `auditing-accessibility`: Check cantonal requirements in audit
- `writing-a11y-tests`: Validate cantonal test pages

### 5.2 Data Model (for `cantonal-law-lookup`)
```typescript
interface CantonalLaw {
  canton: 'ZH' | 'BE' | 'VD' | 'GE' | 'TI' | 'BS' | 'AG' | 'SG' | ...;
  lawId: string;                    // e.g., "ZH-BGlG"
  title: I18nString;
  article: string;                  // e.g., "Art. 12"
  text: I18nString;
  wcagReference?: string;           // e.g., "WCAG 2.1 AA"
  deadline?: string;                // Deadline for legacy sites
  stricterThanFederal: boolean;
  sourceUrl: string;
  lastChecked: string;
}
```

---

## 6. Open Items / ToDo

- [ ] **Complete survey** of all 26 cantons
- [ ] **Fedlex-like API** for cantonal laws (build scrapers)
- [ ] **Comparison matrix** Federal vs. Cantons (WCAG level, deadlines, sanctions)
- [ ] **BIT-internal requirements** review: Do stricter rules apply for BIT projects?
- [ ] **HERMES / Procurement** integrate cantonal award criteria

---

## 7. Sources

| Canton | Law Text | Authority |
|--------|----------|-----------|
| ZH | [zhlex.zh.ch](https://www.zhlex.zh.ch) | Social Department, Disability Policy Unit |
| BE | [belex.be.ch](https://www.belex.be.ch) | Equality Office |
| VD | [vdlex.vd.ch](https://www.vdlex.vd.ch) | Service de l'action sociale |
| GE | [gelex.ge.ch](https://www.gelex.ge.ch) | Office cantonal de l'égalité |
| TI | [tilex.ti.ch](https://www.tilex.ti.ch) | Ufficio per l'uguaglianza |
| BS | [bslex.bs.ch](https://www.bslex.bs.ch) | Fachstelle für Gleichstellung |
| Federal | [fedlex.admin.ch](https://www.fedlex.admin.ch) | EBGB, BIT, BK DTI |

---

## 8. Disclaimer

> **Not legal advice.** Cantonal law changes frequently. For binding information, contact the respective cantonal authorities. This document serves the technical preparation of the `cantonal-law-lookup` package.

**Next review:** 2027-03-31 (quarterly due to cantonal law changes).