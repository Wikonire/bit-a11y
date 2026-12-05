# Legal Foundations – Switzerland (Federal Level)

**Date:** 2026-12-05
**Version:** 1.1 (updated with W013 v1.0 & DigiV)
**Context:** BIT/FOITT projects – **not legal advice**

---

## 1. Constitutional Law

| Norm | Content | Relevance for a11y |
|------|---------|-------------------|
| **BV Art. 8 Para. 2** | No one may be discriminated against on grounds of physical, mental, or psychological disability. | Supreme standard – prohibition of discrimination applies to all state actions |

---

## 2. International Law

| Norm | Status | Content | Source |
|------|--------|---------|--------|
| **UN-CRPD Art. 9** | In force for CH since 15.05.2014 | Access to information & communication (Para. 2 lit. g), accessible technology from early stage (lit. h) | [EDA](https://www.eda.admin.ch/de/uebereinkommen-ueber-die-rechte-von-menschen-mit-behinderungen), [Art. 9 IDA](https://www.internationaldisabilityalliance.org/sites/default/files/article_9_crpd.pdf) |
| **UN-CRPD Art. 21** | - | Freedom of information, accessible formats, sign language | |
| **UN-CRPD Art. 4(3)** | - | Close consultation & active involvement of disability organizations | |

---

## 3. Federal Laws

### 3.1 Disability Equality Act (BehiG)

| Norm | Since | Content | Relevance |
|------|-------|---------|-----------|
| **BehiG Art. 2** | 01.07.2020 | Definitions: disability, discrimination, disproportionate burden | Basics |
| **BehiG Art. 4** | 01.07.2020 | Prohibition of discrimination in public services | Core obligation |
| **BehiG Art. 8** | 01.07.2020 | Reasonable accommodations | Obligation to adapt |
| **BehiG Art. 14 Para. 2** | 01.07.2020 | Federal internet services: "accessible without complicating conditions" for visually impaired | **Direct web obligation** |
| **BehiG Art. 15** | 01.07.2020 | Mediation procedure | Legal recourse |

**Source:** [LexFind BehiG](https://www.lexfind.ch/tolv/197274/de)

### 3.2 BehiG Ordinance (BehiV)

| Norm | Since | Content | Relevance |
|------|-------|---------|-----------|
| **BehiV Art. 10** | 01.07.2020 | Internet info, communication & transaction services accessible for people with speech, hearing, visual, motor disabilities | Concrete implementation requirement |
| **BehiV Art. 3–5** | 01.07.2020 | Communication, structural measures, deadlines | Detailing |

**Source:** [Omnilex BehiV Art. 10](https://app.omnilex.ai/de/sources/commentaries/ch-fedlex--151.31--10)

### 3.3 E-Government Act (EMBAG)

| Norm | Since | Content | Relevance |
|------|-------|---------|-----------|
| **EMBAG Art. 3 Para. 4** | 01.05.2025 | "They ensure that their services are accessible to the entire population." | Organizational obligation |
| **EMBAG Art. 4** | 01.05.2025 | Accessibility of electronic procedures | E-Gov Accessibility |

**Source:** [EMBAG PDF](https://res.cloudinary.com/adminch/image/private/s--WWMIVNdn--/v1746067875/Bundespublikationen/172-019d.pdf)

### 3.3.1 Digitalization Ordinance (DigiV) – SR 172.019.1

| Norm | Since | Content | Relevance |
|------|-------|---------|-----------|
| **DigiV Art. 40** | 01.01.2026 | Directive for sustainable digital transformation (basis for W013) | Legal basis for W013 |

**Source:** [DigiV on Fedlex](https://www.fedlex.admin.ch/eli/cc/2025/XXX_XXX_XXX/de)

### 3.4 Other Relevant Federal Laws

| Law | Relevant Provisions |
|-----|---------------------|
| **BVG (Federal Act on Occupational Pension)** | Art. 66 – Accessible communication with insured |
| **UVG (Accident Insurance Act)** | Art. 47 – Disability-appropriate communication |
| **KVG (Health Insurance Act)** | Art. 31 – Aids (MiGeL) |
| **IVG (Invalidity Insurance Act)** | Art. 14 Assistance contribution, Art. 15 Aids |
| **BESA (Vocational Rehabilitation)** | Art. 5 Workplace aids |

---

## 4. Standards & Weisungen

### 4.1 eCH-0059 Version 3 (Binding ICT Standard)

| Aspect | Requirement |
|--------|-------------|
| **Standard** | WCAG 2.2 Level AA (minimum standard: WCAG 2.1 AA per eCH-0059 V3) |
| **Adoption** | DTI division of Federal Chancellery, declared binding 2021 |
| **Scope** | All federal ICT procurement and development |
| **Source** | [BIT Accessibility](https://www.bit.admin.ch/en/accessibility), [EBGB Checklist v2.1](https://www.ebgb.admin.ch/dam/de/sd-web/G5Au8IXxycUv/Livingdocs%20Accessibility%20Checkliste%20v2.1.pdf) |

> **Important:** eCH-0059 V3 = **WCAG 2.1 AA (minimum standard)**. **BIT/FOITT applies WCAG 2.2 AA as current state of the art** (backward compatible, fulfills 2.1 AA automatically). 2.2 AA is **Binding Baseline** for this toolkit.

### 4.2 Directive W013 v1.0 (Decision 2025-12-10, Effective 2026-01-01)

**Legal Basis:** Art. 40 DigiV (SR 172.019.1) – Ordinance on Digital Services and Digital Transformation in Federal Administration

| Aspect | Requirement |
|--------|-------------|
| **Scope** | Central federal administration |
| **Objects** | Publicly accessible digital information: documents, websites, authority services, applications, apps |
| **Requirement** | "MUST" meet WCAG 2.1 Level AA conformance (2.3.1.1, 2.3.1.2, 2.3.1.4) |
| **Concrete Standard** | WCAG 2.1 AA (per directive); **Toolkit applies WCAG 2.2 AA** (state of the art, backward compatible) |
| **Additional Obligations (all MUST)** | |
| | 2.3.1.1 Websites & mobile apps: WCAG 2.1 AA |
| | 2.3.1.2 Publicly accessible documents: WCAG 2.1 AA, PDF/UA (ISO 14289-1) SHOULD |
| | 2.3.1.3 Alternative communication: Plain language & sign language within proportionality (SHOULD) |
| | 2.3.1.4 Native apps: WCAG 2.1 AA per OS guidelines (iOS APG, Android Resources) |
| | 2.3.1.5 Accessibility statement: Regularly updated, easily findable, accessible & machine-readable |
| | 2.3.1.6 Feedback mechanism: Reporting, inquiry & application function |
| **Transitional Provisions** | Applies to newly created and fundamentally revised digital authority services, websites, apps, documents from 2026-01-01 |
| **Review** | DTI reviews within 4 years (by 2030) |

**Sources:**
- [BK W013](https://www.bk.admin.ch/bit/de/home/das-bit/weisungen-und-standards/weisung-w013.html)
- [BK Accessibility Update](https://www.bk.admin.ch/dam/de/sd-web/aqsiEEujQPHg/02_Accessibility%20Update%20Mit%20Community-Power%20zu%20inklusiven%20Beh%C3%B6rdenleistungen.pdf)
- **Full text:** Directive W013 v1.0 (Decision 2025-12-10, Effective 2026-01-01) – communicated via DTI channel

> **Status:** Full text of Directive W013 v1.0 available (see above). Details updated per directive text.

### 4.3 Federal PDF Documents

| Standard | Test Tool | Source |
|----------|-----------|--------|
| **PDF/UA (ISO 14289-1)** | PAC (PDF Accessibility Checker) | [EBGB PDF Requirements 2016](https://www.ebgb.admin.ch/dam/de/sd-web/Elp5LyQOFQzl/Vorgaben_f%C3%BCr_barrierefreie_PDF-Dokumente_des_Bundes_v2.pdf) |

---

## 5. Pilot Projects & Practice

### 5.1 NAMoS 2026 (ADIS Pilot Study)

| Aspect | Description |
|--------|-------------|
| **Sponsor** | ADIS (Compensation Fund for Disabled People) |
| **Methodology** | Automated tests + expert tests + **tests with affected users** |
| **Result** | Tests with affected users = "indispensable for real usability" |
| **Source** | [BK Accessibility Update](https://www.bk.admin.ch/dam/de/sd-web/aqsiEEujQPHg/02_Accessibility%20Update%20Mit%20Community-Power%20zu%20inklusiven%20Beh%C3%B6rdenleistungen.pdf) |

---

## 6. Contact Points (Federal)

| Office | Responsibility | Contact |
|--------|----------------|---------|
| **EBGB** (Federal Office of Buildings and Logistics) | eCH-0059, PDF/UA, procurement | ebgb@ebgb.admin.ch |
| **BK DTI** (Federal Chancellery, Digital Transformation & ICT) | W013, eGov standards, WCAG implementation | dti@bk.admin.ch |
| **eGov-Accessibility-Community** | Exchange, best practices, support | egov-accessibility@bit.admin.ch |
| **BIT** (Federal Office of Information Technology, Systems and Telecommunication) | ICT procurement, operations, security | accessibility@bit.admin.ch |
| **EDA** (Federal Department of Foreign Affairs) | UN-CRPD, state reporting | unbehindert@eda.admin.ch |

---

## 7. Not Applicable for BIT Projects (as of 12/2026)

| Topic | Reason |
|-------|--------|
| **EAA (European Accessibility Act)** | EU directive, not directly applicable |
| **BehiG Revision (Private Services)** | Not yet in force, concerns private sector |
| **Cantonal Laws** | Separate document: `legal-ch-kantone.md` |

---

## 8. Checklist for BIT Projects (Excerpt)

```
☐ WCAG 2.2 AA as conformance target (state of the art, fulfills eCH-0059 V3)
☐ eCH-0059 V3 (WCAG 2.1 AA) documented as minimum standard
☐ Accessibility statement: status, exceptions, date, last review
☐ Feedback mechanism: "report barrier" – itself accessible
☐ PDF/UA (ISO 14289-1) tested with PAC
☐ Tests with affected users planned/budgeted (NAMoS model)
☐ Evidence in project documentation (EARL report + audit)
☐ W013 directive text verified against full text
☐ Cantonal enforcement requirements checked (if cantonal scope)
```

---

## 9. Disclaimer

> **This document is not legal advice.** It serves as orientation for technical implementation in the a11y-quality toolkit. Only the respectively applicable law texts in their official version are binding. For legal questions, contact the above-mentioned offices (EBGB, BK DTI, BIT).

**Next review:** Upon law changes, latest 2027-12-31 (W013 review by 2030).