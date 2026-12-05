# CRPD/C/8 Guidelines on Disability-Based Violence
## Technical Implementation Analysis for AI, Skills, MCPs, Programming Projects & Federal Offices

**Source:** [IDA Analysis of *Challenging violence, coercion and control: Analysis of the CRPD Committee Guidelines on identifying and addressing disability-based violence (CRPD/C/8, August 2026)*](https://www.internationaldisabilityalliance.org/resources/challenging-violence-coercion-and-control---crpd-guidelines-on-disability-related-violence) – 6 October 2026

**Date:** 2026-12-05
**Project:** bit-a11y / FOITT/BIT
**Status:** Working document for technical implementation — Version 1.1 (corrected & extended)

---

## Table of Contents

1. [Directly Relevant Passages](#1-directly-relevant-passages)
2. [Derivation for AI / Skills / MCPs / Programming Projects](#2-derivation-for-ai--skills--mcps--programming-projects)
3. [User Stories for Programming Projects](#3-user-stories-for-programming-projects)
4. [Risk Analysis Framework](#4-risk-analysis-framework-for-software-projects)
5. [Checklists for Federal Offices / Public Procurement](#5-checklists-for-federal-offices--public-procurement)
6. [Architecture Principles (CRPD-C8-Compliant)](#6-architecture-principles-cprd-c8-compliant)
7. [Immediately Actionable Artifacts](#7-immediately-actionable-artifacts-for-your-project)
8. [Next Steps](#8-next-steps)
9. [Evidence Protocol (Annex B)](#9-evidence-protocol-annex-b)

---

## 1. Directly Relevant Passages

### 1.1 Chapter 12: Digital violence, emergencies, and international cooperation (Para. 136–139, 100–103)

> **Para. 136–139:**
> "Paragraphs 136–139 extend the analysis to **algorithms, surveillance, control of credentials, fraud, exposure of personal information and inaccessible reporting systems**. The advance is to recognise that **technology can reproduce existing support and guardianship power in new forms**. A device intended for assistance may become a means of monitoring movement or enforcing compliance. **Accessibility and privacy must therefore be assessed together**; making a platform easier to use is insufficient if a guardian or provider controls the account and its data."

> **Para. 138:**
> "cyber-harassment as occurring beyond national enforcement mechanisms. That wording should not be read as a legal proposition that online abuse lies outside all national jurisdiction. **Jurisdiction depends on the conduct, actors, effects and applicable national and international rules.** Cross-border investigation and enforcement can be difficult; the appropriate response includes cooperation and effective domestic remedies, rather than assuming a jurisdictional vacuum."

> **Para. 100–103:** (armed conflict, climate disasters, displacement, health emergencies)
> "Inaccessible warnings, evacuation and continuity of support are not simply planning omissions when they expose persons with disabilities to preventable harm. **Article 11 supplies an explicit CRPD foundation.** Implementation requires **participation in preparedness, accessible communication and continuity of survivor services, housing, assistance and devices during evacuation and recovery.**"

### 1.2 Chapter 9: Access to justice & effective remedies (Para. 92–94, 155–156)

> **Para. 156(e):**
> "**Communication differences must not be treated as grounds to discount a report of violence.** The remedy must change evidence-taking procedures, rather than simply asking an inaccessible system to be sympathetic."

> **Para. 156(g)(iii):**
> "**Rejects mandatory mediation or conciliation** because of coercion, unequal power and revictimization risks."

> **Para. 154–156:**
> Requirements for **independent, accessible complaints, legal aid, communication support, procedural accommodations, protection against retaliation**.

### 1.3 Chapter 8: State responsibility, private actors and due diligence (Para. 3, 73–75, 150(d))

> **Para. 3:**
> Violence "perpetrated, facilitated, condoned or legitimised by **State authorities, private actors and social systems**."

> **Para. 73–75, 156(b):**
> "A violence-prevention system must scrutinise **licensing, commissioning, funding, professional standards, consent requirements, legal standing and independent oversight**. **A provider's accreditation or compliance with a contract is inadequate if the approved model itself authorises segregation or coercion.**"

### 1.4 Annex – OPD Toolkit (concrete for software projects)

#### A. Implementation assessment/audit – Audit Questions

| Audit Question | Evidence to Seek | Guidance Ref |
|----------------|------------------|--------------|
| Can people report privately, communicate in their preferred way and obtain an independent response? | **End-to-end access tests, accommodation requests, case files, retaliation complaints and appeal routes** | Paras. 22(c), 75(b), 154–156 |
| Do digital systems and emergency arrangements increase control or exclusion? | **Platform complaint routes, surveillance rules, evacuation plans, accessible warnings and continuity-of-support protocols** | Paras. 100–103, 136–139, 157(f) |

#### D. Test the complete complaints and support pathway

> "Ask survivors and diverse OPDs to test the whole journey: **finding information, making contact, communicating privately, obtaining support, filing a complaint, receiving updates, challenging a refusal and accessing a remedy**. Use consenting testers and simulations; do not expose actual survivors to unsafe channels merely to demonstrate failure."

> "A pathway passes only if people can use it **without a provider or alleged abuser's permission**; obtain their chosen communication support; **preserve assistive devices and essential support**; access an independent decision-maker; and receive protection against retaliation. **Test Easy Read, sign language, tactile communication, augmentative and alternative communication, low-bandwidth options and in-person access.** Require named responsibility for accommodation requests, explanations for decisions and an independent escalation route."

> "**The Guidance expressly rejects replacing independent complaints with an institution's internal mechanism.**"

#### E. Turn monitoring into corrective action – Indicators

| Indicator | Interpretation Safeguard |
|-----------|--------------------------|
| Percentage of tested complaints pathways meeting the full accessibility and independence standard | **Report who tested them and which communication requirements remain unmet** |
| Time from reported urgent need to survivor-chosen support; proportion of agreed support actually provided | **Speed does not justify an unwanted intervention** |
| Corrective actions completed and independently verified; reparations delivered and assessed by survivors | **Training sessions and adopted policies are inputs, not proof of changed practice** |
| Voluntary survivor feedback on autonomy, safety and respectful treatment | **Protect confidentiality; report response rates and selection limits** |

> "**Never set 'fewer complaints' as a stand-alone success target.** Increased reporting may reflect greater trust and access; declining reports may reflect intimidation."

---

## 2. Derivation for AI / Skills / MCPs / Programming Projects

### 2.1 AI Systems & Algorithms (para. 136–139)

| Requirement | Technical Consequence |
|-------------|----------------------|
| **Algorithms must not digitally replicate existing guardianship/power structures** | No automated scoring equating support needs with endangerment; no "predictive policing" models for mental health crises |
| **Accessibility + Privacy together** | AI interfaces must be *simultaneously* accessible (screen reader, Easy Read, Sign Language Avatars, AAC) **and** privacy-friendly (local, on-device, no forced cloud) |
| **Control of credentials** | Users must have **full control** over API keys, accounts, data exports – no "guardian" roles that can block/monitor access |
| **Surveillance via assistive tech** | Devices/apps sold as assistance must **not secretly send movement data, usage patterns, communication content** to third parties (authorities, providers, relatives) |

### 2.2 Skills / MCPs (Model Context Protocols)

| Topic | Requirement from Guidelines |
|-------|----------------------------|
| **Skill Design** | Skills must **not implement substituted decision-making** (e.g., "agent decides for user"). Instead: **Supported Decision-Making** – skill offers options, explains consequences, user decides. |
| **MCP Server** | Must be **auditable**: logs of who accessed what data when; **no covert telemetry**. |
| **Tool Calling** | Tools triggering sensitive actions (reports, health data access, location) need **explicit, revocable consent flows** per call – no blanket consent. |
| **Interoperability** | Open standards (e.g., **MCP, A2A, OpenAPI**) so users can **switch providers** without lock-in (para. 95–99: portability of support). |

---

## 3. User Stories for Programming Projects

```gherkin
# Epic: Accessible Violence Reporting Pathway
# Ref: Guidance Paras. 22(c), 75(b), 154–156, Annex D

User Story 1: Private Reporting
  As a person with disability
  I want to report an act of violence,
  without my guardian, institution, or alleged perpetrator
  finding out or gaining access to my devices.
  Acceptance Criteria:
  - End-to-end encrypted, no metadata to third parties
  - Works with screen reader, Easy Read, Sign Language Video, AAC Symbols
  - Low-bandwidth mode (SMS/USSD fallback)
  - No forced registration with real name/phone number

User Story 2: Chosen Communication Support
  As a user
  I want to maintain my preferred communication mode (text, speech, video, symbols, tactile)
  throughout the entire complaint procedure.
  Acceptance Criteria:
  - No media break (not: "Call us" after online form)
  - Interpreters / assistance at system cost, not person cost
  - Protocol available in *my* communication mode

User Story 3: No Forced Mediation
  As an affected person
  I do not want to be pushed into mediation/conciliation
  when a power imbalance exists.
  Acceptance Criteria:
  - System does *not* offer mediation as default step
  - Clear info: "You have the right to an independent procedure"
  - No blocking of access to criminal prosecution/civil action

User Story 4: Portability of Support
  As a person with assistance needs
  I want to be able to switch my assistance provider
  without losing housing, income, device access.
  Acceptance Criteria (Backend):
  - APIs for data transfer (Data portability Art. 20 GDPR + CRPD Art. 19/28)
  - No proprietary formats creating lock-in
  - Contractual notice periods ≤ 4 weeks, no penalties

User Story 5: Independent Complaint Pathway
  As a user
  I want to submit a complaint to an *independent* body,
  not the provider of the potentially violent service.
  Acceptance Criteria:
  - UI does not lead into institution's internal ticket system as dead end
  - Direct links to ombuds offices, courts, UN individual communications
  - No "mediation first" obligation

User Story 6: Emergency/Offline Reporting
  As a person in crisis situation (disaster, network outage, violence)
  I want to be able to call for help even without internet/cloud.
  Acceptance Criteria:
  - SMS/USSD fallback works
  - Peer-to-peer mesh messages (Bluetooth/LoRa) for offline reporting
  - Local storage until sync possible

User Story 7: Intersectional Violence Reporting
  As a woman with disability and migration background
  I want to report acts of violence,
  without my communication, residence status, or support
  being used against me.
  Acceptance Criteria:
  - Report in my language & communication mode (incl. interpreters at system cost)
  - No sharing with immigration authority / child protection without my consent
  - Independent body checks whether discriminatory stereotypes (sanism, racism, sexism, audism, cissexism) affected credibility
  - Protection from retaliation by partner, guardian, institution, authorities
  - Disaggregated recording: Disability × Gender × Race × Migration × SOGIE × Age

User Story 8: Reproductive Autonomy & Post-Violence Care
  As a woman with disability
  I want to decide autonomously about reproduction & receive accessible care after violence,
  without pressure from relatives, guardians, institutions, professionals.
  Acceptance Criteria:
  - Accessible information on contraception, abortion, prenatal diagnostics in Easy Read, Sign Language, AAC
  - Consent flows: granular, revocable, without substituted decision-making (Para. 150(c)–(e))
  - Post-violence care: forensic examination, PEP, emergency contraception, psychosocial support — accessible, without guardian consent
  - Protection from forced sterilization, abortion, contraception (Para. 33–40, 150(c))

User Story 9: Child Protection Without Disability-Based Separation
  As a child with disability
  I want to be protected from violence, without being separated from family due to my disability.
  Acceptance Criteria:
  - No institutionalization as "protective measure" (Para. 76–79, 66–67)
  - Support for parents with disability instead of child removal (Para. 76–79, 128)
  - Accessible reporting for children: AAC, Sign Language, Easy Read, trusted adults selectable
  - Digital Exploitation Protection: No posting/monetizing images of children in distress by relatives (Para. 137)
  - Participation: My views are sought age-appropriately & communication-inclusively (Para. 59, 150(e))

User Story 10: Financial Control Portability
  As a person with assistance needs
  I want to retain control over my financial flows (IV, EL, assistance contributions)
  and be able to switch providers without losing income or housing.
  Acceptance Criteria:
  - Direct payment to user (not to institution/provider) — choice right (Para. 142–145)
  - No "institutional deductions" creating dependency
  - API for portability of financial flows on provider switch (Art. 20 GDPR + CRPD Art. 19/28)
  - Transparent cost overview in my communication mode
```

---

## 4. Risk Analysis Framework for Software Projects

Based on Guidance Para. 1–4, 24, 136–139, Annex A/E

| Risk Category | Test Criteria (from Guidelines) | Measurable Indicators |
|---------------|--------------------------------|----------------------|
| **Structural Violence by Design** | Does the system reproduce coercion, disempowerment, segregation? (Para. 1, 24, 66) | - Number of hard coercive defaults (opt-out vs. opt-in)<br>- Presence of "guardian-override" roles |
| **Algorithmic Discrimination** | Are assumptions about capacity, dangerousness, neediness encoded? (Para. 15–18, 136) | - Audit of ML models for disability bias<br>- No scoring models for "compliance"/"risk" |
| **Inaccessible Reporting/Complaints** | Do barriers block reporting? (Para. 92–94, 155–156, Annex A/D) | - End-to-end tests with diverse OPDs (Annex D)<br>- % successful test cases per communication mode |
| **Surveillance & Control** | Do assistance features serve surveillance? (Para. 136, 139) | - Data flow diagram: who sees what?<br>- Local processing vs. cloud logging |
| **Lock-in / Dependency** | Can user switch providers without loss? (Para. 95–99, Annex C) | - API openness, export formats, cancellability |
| **Mandatory Mediation/Internal Complaints** | Does the system replace independent pathways? (Para. 156(g)(iii), Annex D) | - No "internal ticket system" as sole gateway |
| **Retaliation Risk** | Does the system protect from retaliation? (Para. 154, 156(j)) | - Anonymity/pseudonymity technically enforced<br>- No metadata leaks (IP, device ID, location) |
| **Emergency/Disaster Continuity** | Does reporting/support work during crisis? (Para. 100–103, 138) | - Offline capability, SMS/USSD fallback, decentralized architecture |
| **Financial Control as Coercion** | Are benefits tied to institutions? Do providers/guardians control finances? (Para. 142–145) | - % users with *direct* control over budget (vs. provider-managed)<br>- Presence of "institutional deductions"<br>- Portability of financial flows on provider switch |
| **Intersectional Discrimination in Reporting/Remedy** | Do stereotypes (sanism, racism, sexism, audism, cissexism) act as credibility filters? (Para. 27, 56, 149–150, 156(e)) | - Disaggregated success rates per intersection (Disability × Gender × Race × Migration × SOGIE × Age)<br>- OPD testers reflect intersectionality<br>- Independent bias review of evidence-taking procedures |
| **Reproductive Coercion** | Does the system allow forced sterilization, abortion, contraception? Are accessible post-violence care pathways blocked? (Para. 33–40, 150(c)–(e)) | - Consent flows for reproductive decisions: granular, revocable, without guardian override<br>- Accessible post-violence care pathway tested with OPDs<br>- No substituted decision-making in reproductive matters |
| **Child Digital Exploitation / Disability-Based Separation** | Are images of children in distress posted/monetized? Does "protection" replace institutionalization? (Para. 76–79, 108, 137) | - Digital consent for minors: granular, age-appropriate, without parental monitoring when abuse suspected<br>- Child protection paths: support for parents instead of separation (Para. 76–79)<br>- Accessible reporting for children tested |
| **Cross-Border Digital Violence Jurisdiction** | Does reporting/enforcement work cross-border? (Para. 138) | - Jurisdiction mapping for cloud services, international reporting offices<br>- Cooperation agreements with foreign ombuds offices/courts<br>- Data localization options for sensitive data |

### Risk Assessment Matrix (Template)

```markdown
## Risk Assessment: [Feature/System Name]

| Risk ID | Category | Likelihood (1-5) | Impact (1-5) | Score | Mitigation | Owner | Status |
|---------|----------|------------------|--------------|-------|------------|-------|--------|
| R-001 | Structural Violence | 4 | 5 | 20 | Remove guardian-override; implement supported decision-making | Tech Lead | Open |
| R-002 | Algorithmic Discrimination | 3 | 5 | 15 | Bias audit; no risk scoring for disability | ML Engineer | In Progress |
| R-003 | Inaccessible Reporting | 5 | 5 | 25 | OPD-led E2E testing; multi-modal UI | UX Lead | Open |
| R-004 | Surveillance | 4 | 4 | 16 | Local-first architecture; data flow audit | Security | Open |
| R-005 | Vendor Lock-in | 3 | 4 | 12 | Open APIs; data portability; open standards | Architect | Planned |
| R-006 | Forced Mediation | 2 | 5 | 10 | Remove mediation gateway; signpost independent routes | PO | Done |
| R-007 | Retaliation | 4 | 5 | 20 | Anonymous reporting; metadata minimization | Security | Open |
| R-008 | Emergency Failure | 3 | 5 | 15 | Offline-first; SMS/USSD; mesh fallback | DevOps | Planned |
| R-009 | Financial Control as Coercion | 4 | 5 | 20 | Direct payment to user; portable budget APIs; no institutional deductions | Finance/Architect | Open |
| R-010 | Intersectional Discrimination | 4 | 5 | 20 | Disaggregated testing; intersectional OPD testers; bias audit evidence procedures | UX/PO | Open |
| R-011 | Reproductive Coercion | 3 | 5 | 15 | Granular consent flows; accessible post-violence care; no substituted decision-making | Health/UX | Open |
| R-012 | Child Digital Exploitation/Separation | 3 | 5 | 15 | Child-safe consent; family support over separation; accessible child reporting | Child Protection | Open |
| R-013 | Cross-Border Jurisdiction Gap | 2 | 4 | 8 | Jurisdiction mapping; intl cooperation agreements; data localization options | Legal/Architect | Planned |
| R-014 | Mesh/LoRa Metadata Leaks (Emergency) | 3 | 4 | 12 | Threat model for P2P fallback; device fingerprinting mitigation; minimal metadata | Security | Open |
```

---

## 5. Checklists for Federal Offices / Public Procurement

### 5.1 For Tenders / Procurement (Para. 73–75, 156(b), Annex A/C/E)

```
☐ Mandatory: Accessibility (EN 301 549 / WCAG 2.2 AA) **plus** Privacy-by-Design
☐ Mandatory: No "guardian/provider-override" roles in admin interfaces (exception: court order / explicit, revocable will of the person)
☐ Mandatory: Open APIs / Data portability / Vendor-lock-in ban (Para. 95–99, Annex C)
☐ Mandatory: Independent complaint pathways **not** replaced by provider-internal systems (Annex D)
☐ Mandatory: OPDs / Survivor orgs as **testers** (Annex D) – paid (hourly rate, travel costs, assistance costs), not "consultation"; or employed with equal pay to non-disabled colleagues
☐ Mandatory: Monitoring indicators from Annex E (not "fewer complaints") — **disaggregated by Disability × Gender × Race × Migration × SOGIE × Age**
☐ Contractual penalty for non-compliance with corrective measures (Annex E)
☐ Budget for OPD involvement, monitoring, independent evaluation **explicitly earmarked** (unit-cost, recurrent funding, accessibility costs)
☐ Fund flow tracking: Proof that funds reach *survivor-chosen support* (Annex C)
☐ No funding of segregation/institutionalization (Para. 66–75, 156(i))
☐ Intersectional violence explicitly addressed: disaggregated data, OPD testers reflect intersectionality
☐ Reproductive Autonomy: Accessible Post-Violence Care, Consent Flows without Guardian Override (Para. 150(c)–(e))
☐ Child Protection: No disability-based separation; Support for parents; Accessible Child Reporting; Digital Exploitation Protection (Para. 76–79, 108, 137)
☐ Financial Control: Direct payment to user (choice right), no institutional deductions, portable financial flows (Para. 142–145)
☐ Immediate Cessation: Coercive features *immediately* disabled on discovery, not "roadmap" (Para. 5(a))
☐ Cross-Border Jurisdiction: Mapping for cloud services, cooperation agreements (Para. 138)
```

### 5.2 For E-Government / Admin Portals (Para. 92–94, 155–156, 136–139, 27, 56, 142–145)

| Requirement | Implementation |
|-------------|----------------|
| **Communication Diversity** | Forms: Text + Easy Read + Sign Language Video + Symbol Support (AAC) + Voice Input + Phone/Relay Service + Tactile Communication |
| **Procedural Accommodations** | Deadline extension on request, oral hearing via video/chat, evidence-taking in preferred communication mode |
| **No Credibility Downgrading** | System must **never** flag "atypical" communication as inconsistency/untruth (Para. 156(e)) |
| **Intersectional Bias Check** | Evidence-Taking Procedures: independent review for sanism, racism, sexism, audism, cissexism (Para. 56(b), 156(e)) |
| **Retaliation Protection** | Pseudonymous reporting possible, no IP logs for reporters, no sharing with authority without consent |
| **Independent Body** | Complaint does not land with same authority that is subject of complaint |
| **Reproductive Autonomy** | Accessible Post-Violence Care Pathway (forensic, PEP, emergency contraception, psychosocial) — without Guardian Consent (Para. 150(c)–(e)) |
| **Child Protection** | No disability-based separation; Support for parents with disability; Accessible Child Reporting (AAC, Sign, Easy Read) (Para. 76–79) |
| **Financial Control Portability** | Direct payment of IV/EL/assistance contributions to user (choice right); API for portability; no institutional deductions (Para. 142–145) |
| **Cross-Border Digital Violence** | Jurisdiction mapping; cooperation agreements with foreign ombuds offices/courts (Para. 138) |

### 5.3 For AI Use in Authorities (Para. 136, 139, 129–135, 148(c), 5(a))

```
FORBIDDEN:
☐ AI systems implementing *substituted decision-making*: final decisions on 
   involuntary commitment, removal of legal capacity, assistance allocation, child removal, medical 
   coercive measures *without* the affected person making the decision themselves 
   (Supported Decision-Making per Para. 65, 148(c))
☐ Scoring models for "dangerousness", "therapy adherence", "parental fitness" based on 
   disability (Para. 129–135, 142–145)
☐ Predictive policing / risk assessment for mental health crises that *trigger or prepare* 
   coercive powers (Para. 148(c)(iii)–(iv))
☐ AI-supported triage / resource allocation with disability-devaluing metrics (SOFA, QALY, 
   DALY) without individual clinical review & opt-out (Para. 130–132)

ALLOWED (with Safeguards):
☐ AI as *support* for accessible communication (STT, TTS, translation, Easy Read, AAC)
☐ AI for *accessibility testing* (automated WCAG checks + OPD-led user testing)
☐ AI for *data analysis* (anonymized, aggregated) for structural violence pattern detection 
   → only with OPD governance, opt-out, retention periods, purpose limitation
☐ AI for *crisis communication* (peer support matching, accessible crisis contact) – **without** 
   automatic escalation to coercive systems (Para. 91, 148(d))
☐ AI for *supported decision-making*: present options, explain consequences, person 
   decides themselves – **no** decision substitute (Para. 65(b)–(d), 148(c)(ii), 154(b))

IMMEDIATE CESSATION (Para. 5(a)):
☐ Any feature actively using guardian override, forced mediation gates, predictive policing triggers 
   or disability-based scoring – not "next sprint", but immediately
```

---

## 6. Architecture Principles (CRPD-C8-Compliant)

```yaml
# CRPD-C8-Compliant Architecture Principles

principles:
  - name: "No Substituted Decision-Making in Code"
    description: |
      No algorithm, no rules engine, no agent decides *for* the person.
      Systems provide options, explanations, warnings – decision stays with user.
      Supported Decision-Making: present options, explain consequences, person decides.
    refs: [Para. 59, 65(b-d), 148(c)(iii-iv), 154(b)]

  - name: "Accessibility AND Privacy by Design"
    description: |
      Accessibility must not be bought with surveillance.
      Prefer local processing, on-device AI, zero-knowledge architectures.
    refs: [Para. 136, 139, 95-99]

  - name: "Portability & Interoperability"
    description: |
      Users can switch providers, tools, platforms without data loss.
      Open standards (MCP, A2A, Solid, FHIR, WCAG-APIs).
      Financial flows (IV, EL, assistance contributions) portable — direct payment to user (choice right).
    refs: [Para. 95-99, 142-145, Annex C]

  - name: "Independent Complaints Pathway"
    description: |
      Complaint system is organizationally and technically independent from the provider
      of the potentially violent service (institution, platform, authority).
    refs: [Para. 22(c), 75(b), 154, 156, Annex D]

  - name: "Survivor-Led Testing & Monitoring"
    description: |
      OPDs/Survivor orgs test end-to-end (Annex D), define indicators (Annex E),
      have veto on "go-live". Testers reflect intersectionality (paid).
    refs: [Annex A, D, E, Para. 5(b-c), 147, 157, 27, 56]

  - name: "No Forced Mediation / Internal-Only Remedies"
    description: |
      UI/UX does not lead into mediation, conciliation, internal ticket systems as dead ends.
      Clear signposting to independent bodies (ombuds, courts, UN individual communications).
    refs: [Para. 156(g)(iii), Annex D]

  - name: "Continuity in Emergencies"
    description: |
      Systems work offline, low-bandwidth, without cloud dependency.
      Decentralized architecture, peer-to-peer fallback for reporting.
      Threat model for Mesh/LoRa: metadata leaks, device fingerprinting minimization.
    refs: [Para. 100-103, 138, 157(f)]

  - name: "Communication Differences ≠ Unreliability"
    description: |
      Systems must NEVER treat communication differences (AAC, sign language, Easy Read, non-verbal)
      as indicators of untrustworthiness.
      Change evidence-taking procedures, not make system "sympathetic".
    refs: [Para. 156(e), 155(b)]

  - name: "Support ≠ Control"
    description: |
      Assistance features (calendar, reminders, navigation, medication management)
      give control to user, not to guardian/provider.
      No guardian-override roles without court order / explicit, revocable will.
    refs: [Para. 95-99, 142-145]

  - name: "Reparation Includes Structural Change"
    description: |
      Remediation of incidents must address systemic causes
      (laws, contracts, incentives, architecture), not just individual cases.
    refs: [Para. 156(a), (b), (f), (i)]

  - name: "Intersectionality by Design"
    description: |
      Systems recognize and address interacting discrimination mechanisms:
      ableism, sanism, audism, cissexism, racism, sexism, ageism.
      Disaggregated tests, metrics, bias audits per intersection (Disability × Gender × Race × Migration × SOGIE × Age).
      OPD testers reflect intersectionality.
    refs: [Para. 27, 56, 149-150, 156(e)]

  - name: "Financial Control Portability"
    description: |
      Users have direct control over budget flows (IV, EL, assistance contributions).
      No institutional deductions, no provider-managed budgets without choice right.
      APIs for portability on provider switch — Art. 20 GDPR + CRPD Art. 19/28.
    refs: [Para. 142-145, 95-99, Annex C]

  - name: "Child Protection Without Disability-Based Separation"
    description: |
      No institutionalization as "protective measure" (Para. 66-67, 76-79).
      Support for parents with disability instead of child removal.
      Accessible reporting for children (AAC, Sign, Easy Read, trusted adults selectable).
      Digital exploitation protection: no posting/monetizing images of distress (Para. 137).
    refs: [Para. 59, 76-79, 108, 137, 150(e)]

  - name: "Cross-Border Digital Violence Jurisdiction"
    description: |
      Jurisdiction depends on conduct, actors, effects, applicable rules (Para. 138).
      Cooperation agreements with international ombuds offices/courts.
      Data localization options for sensitive data.
    refs: [Para. 138]

  - name: "Immediate Cessation of Coercive Features"
    description: |
      Coercive features (guardian-override, forced mediation gates, predictive policing triggers,
      disability-based scoring) must be disabled *immediately* on discovery — not
      "next sprint". Progressive realization (Art. 4(2) CRPD) does NOT apply to cessation
      of disability-based violence (Para. 5(a), 156(c)).
      CI gate: PR with coercive patterns = blocked until removal.
    refs: [Para. 5(a), 156(c), 148(c)]

  - name: "Reproductive Autonomy in Systems"
    description: |
      Consent flows for reproductive decisions: granular, revocable, without
      substituted decision-making / guardian override.
      Accessible post-violence care pathway integrated (forensic, PEP, emergency contraception, psychosocial).
    refs: [Para. 33-40, 150(c)-(e)]
```

---

## 7. Immediately Actionable Artifacts for Your Project

| Artifact | Basis | Benefit | Format |
|----------|-------|---------|--------|
| **Risk Assessment Template** | Annex A + Para. 136–139 | Structured review of every feature for disability-based violence risks | Markdown/Excel |
| **Definition of Done (Extension)** | Annex D + E | "Feature is *not* done until OPD testers have successfully completed the path" | Markdown |
| **Procurement Clause Library** | Para. 73–75, Annex C | Ready-to-use contract clauses for tenders | Markdown |
| **Monitoring Dashboard Spec** | Annex E Indicators (1:1) | Dashboard shows *real* autonomy indicators with interpretation safeguards, not vanity metrics | Markdown/Spec |
| **Consent-Flow Library** | Para. 65, 91, 154(b), 156(e) | Reusable components for granular, revocable consent (per risk class) | Code (React/TypeScript) |
| **Accessibility+Privacy Test Suite** | Para. 136, 139, 155–156 | Automated + manual tests (Axe, WCAG, Screenreader, AAC, Threat Modeling) | Code/Config |
| **Architecture Decision Record (ADR) Template** | Principles above | Documentation of compliance decisions | Markdown |
| **OPD Test Protocol** | Annex D | Standardized process for survivor-led E2E testing (intersectional) | Markdown |
| **Evidence Protocol** | Annex B | Survivor-centered protocol for documentation, consent, risk assessment, response planning | Markdown + Code (Form Components) |

---

## 8. Next Steps

### Priority 0 (Immediate / Blocking)
- [ ] **Immediate Cessation CI-Gate** implement: PRs with coercive patterns (guardian-override, forced mediation, predictive policing triggers, disability-based scoring) = blocked until removal
- [ ] **AI Prohibitions Differentiation** in `guidelines/CRPD-C8_IDA_Analysis_Tech_Implementation.md` Section 5.3 (Substituted vs. Supported Decision-Making)

### Priority 1 (This Week)
- [ ] **Risk Assessment Template** as `RISK_ASSESSMENT_TEMPLATE.md` in repo (incl. R-009 to R-014)
- [ ] **DoD Extension** in `CONTRIBUTING.md` or `DEFINITION_OF_DONE.md` (OPD test mandatory, intersectional)
- [ ] **Procurement Clauses** as `PROCUREMENT_CLAUSES.md` for BIT procurement office (with budget details, intersectionality, reproductive autonomy, child protection, financial control, cross-border)

### Priority 2 (Next Sprint)
- [ ] **Consent-Flow Component Library** (React/TypeScript) – `packages/consent-flow/` (granular by risk class)
- [ ] **Accessibility+Privacy Test Suite** – Integration in CI/CD (GitHub Actions/GitLab CI)
- [ ] **Monitoring Dashboard Spec** – `docs/monitoring-dashboard-spec.md` (Annex E indicators 1:1 with safeguards)
- [ ] **Evidence Protocol** – `guidelines/EVIDENCE_PROTOCOL.md` (Annex B: purpose, permissions, recording, proportionality, response planning)

### Priority 3 (Ongoing)
- [ ] **OPD Test Program** setup: Recruitment, compensation (hourly rate, travel costs, assistance costs), process (Annex D) — intersectional testers; or employed with equal pay to non-disabled colleagues
- [ ] **Architecture Decision Records** for every new component (use ADR template)
- [ ] **Quarterly Compliance Review** with OPD representatives (Annex E indicators, disaggregated)
- [ ] **Child Protection & Reproductive Autonomy User Stories** add to backlog & prioritize
- [ ] **Jurisdiction Mapping** for Cross-Border Digital Violence (cloud services, international reporting offices)

---

## 9. Evidence Protocol (Annex B)

Based on Annex B of the IDA Analysis: **Survivor-centered protocol for documentation, consent, risk assessment, response planning**. For OPD testing, incident response, monitoring.

### 9.1 Core Principles

| Principle | Implementation |
|---------|-----------|
| **Person's Purpose First** | Start with: What does the person want? Which contact paths are safe? What support do they choose? Who controls phone, transport, money, communication? |
| **Separate Permissions** | Separate, accessible, revocable consent for: interview, recording, storage, referral, publication. Explain: Who receives info, foreseeable risks, confidentiality limits, revocation periods. No absolute confidentiality promises. |
| **Accurate Recording** | Date, place, act/omission, disability-related mechanism, withdrawn support, relevant decisions, consequences, desired remedy. Preserve own words/chosen communication. Document assistance *without* treating communication differences as unreliability. |
| **Proportionate Collection** | No unnecessary medical histories, injury photos, repeated trauma accounts. Preserve original documents & provenance. Restrict access. Separate identifiers from analysis data. Agree retention/deletion. Small-group statistics can identify — do not publish location, institution, age, rare impairment combined. |
| **Response Planning** | Before referral/publication: Check retaliation risks with person, arrange continuity of chosen support. No confrontation with alleged perpetrator / entering facility without legal authority & safety plan. Urgent risks via competent, accessible responder. Automatic police/psychiatry referral can expose to violence. Reporting duties: explain, seek expert advice, least harmful lawful response. |

### 9.2 Case Record Template (Digital)

```typescript
interface CaseRecord {
  // Identification & safe contact
  caseCode: string;                    // Pseudonymized
  safeContact: {
    method: 'signal' | 'email' | 'sms' | 'in-person' | 'relay';
    times: string;                     // Allowed contact times
    restrictions: string[];            // Contact restrictions (e.g., "no call when partner present")
  };
  
  // Person's Priorities & Communication
  priorities: {
    requestedOutcome: string;          // What the person wants
    chosenSupports: string[];          // Chosen supports
    accommodations: string[];          // Communication accommodations
    consentPermissions: ConsentPermission[]; // Granular consents
  };
  
  // Facts & Mechanism
  facts: {
    whatHappened: string;
    when: Date;
    whoActedOrFailed: string[];
    disabilityMechanism: string;       // How disability enabled violence
    intersectionalDimensions: string[]; // Gender, Race, Migration, SOGIE, Age, etc.
  };
  
  // Evidence & Uncertainty
  evidence: {
    testimony: string;                 // Own words / chosen communication
    documents: DocumentRef[];
    witnesses: WitnessRef[];
    sourceDate: Date;
    gaps: string[];                    // Known gaps
    contestedFacts: string[];
  };
  
  // Immediate Support & Risk
  immediateSupport: {
    continuingHarm: boolean;
    retaliationConcerns: string[];
    housingContinuity: boolean;
    incomeContinuity: boolean;
    assistanceContinuity: boolean;
  };
  
  // Accountability
  accountability: {
    guidanceParagraphs: string[];      // Relevant CRPD/C/8 Paras
    competentAuthority: string;        // Competent authority
    actionAuthorized: string;          // Authorized/required action
    deadline: Date;
    followUp: Date;
  };
  
  // Consent Management
  consents: ConsentPermission[];
  
  // Metadata (minimal, separated)
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    recordedBy: string;                // Interviewer (pseudonymized)
    assistanceUsed: string[];          // Interpreter, AAC, etc.
    retentionUntil: Date;
  };
}

interface ConsentPermission {
  scope: 'interview' | 'recording' | 'storage' | 'referral' | 'publication';
  granted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  conditions?: string;                 // e.g., "only to ombuds office X"
  whoReceives: string[];               // Explicit recipients
  risksExplained: boolean;
  confidentialityLimits: string;
}
```

### 9.3 Implementation Checklist for Devs

```
☐ Case Record Schema in DB: Pseudonymization, Encryption at Rest, Access Control (Need-to-Know)
☐ Consent Management UI: Granular, revocable, accessible (Easy Read, Sign, AAC, Audio)
☐ Audit Log: Who viewed/exported what data when? (Immutable)
☐ Data Minimization: Default fields minimal; optional fields only when needed
☐ Retention/Deletion: Automated jobs after agreed periods; Right to Erasure UI
☐ Referral Workflow: Safety check before automatic referral; least harmful path
☐ Intersectional Fields: Disability × Gender × Race × Migration × SOGIE × Age (optional, self-ID)
☐ Offline-First: Local storage + sync when safe; Mesh fallback for emergency reporting
☐ Threat Model: Device fingerprinting, metadata leaks, coercion via device access
```

### A. Glossary Key Terms (from Guidelines)

| Term | Definition (Guidelines) |
|------|------------------------|
| **Disability-based violence** | Acts, omissions, laws, policies, customs, practices, social systems causing physical, psychological, sexual, economic, social, bodily or mental harm on basis of disability (Para. 1–4) |
| **Structural violence** | Arrangements grounded in segregation, control, coercion, exclusion or denial of autonomy (Para. 24) |
| **Supported decision-making** | Enables person's own decisions, including refusal; not consent by third party (Para. 65, 148(c)) |
| **Institutionalization** | Disability-based segregation & deprivation of autonomy = violence per se (Para. 66) |
| **Intersectional discrimination** | Disability + gender, race, age, migration status, SOGIE, poverty etc. interacting; not addressed by adding a disability checkbox to generic programmes (Para. 27, 56, 149–150) |
| **Ableism** | Assumptions of incapacity, dangerousness, dependence, burdensomeness giving violence social/institutional legitimacy (Para. 15–18) |
| **Sanism** | Psychiatric prejudice operating through laws, institutional practices, decisions about whose choices are respected (Para. 15–19, 56(b)) |
| **Audism** | Discrimination against Deaf/deafblind persons; assumptions about communication capacity as proxy for credibility (Para. 56(b), 156(e)) |
| **Cissexism** | Discrimination against trans/non-binary persons with disabilities; interacts with guardianship & reproductive control (Para. 56(b)) |
| **Due diligence** | Effective measures appropriate to risks; individualised + structural response (Para. 3, 150(d)) |
| **Guardianship/Substitute decision-making** | Legal regimes removing legal capacity = violence enabler (Para. 57–65, 148(c)) |
| **Financial control as coercion** | Deprivation of communication aid, refusal of assistance, control over benefits/income as means of coercion (Para. 142–145) |
| **Immediate cessation** | Duties to end disability-based violence cannot be deferred by invoking progressive realization or resource constraints (Para. 5(a)) |

### B. References (Brief)

- **CRPD/C/8** – Guidelines on identifying and addressing disability-based violence (Aug 2026)
- **CRPD/C/5** – Guidelines on deinstitutionalization (2022)
- **CRPD/C/GC/1** – General Comment No. 1 on equal recognition before the law (2014)
- **CEDAW GR 19/35** – Violence against women / Gender-based violence
- **CRC GC 13/8/9/14/25** – Child rights, violence, disability, digital
- **CAT GC 2** – Torture prevention, private actors
- **ICCPR GC 35** – Liberty and security of person
- **Rome Statute / ICC Rules** – International crimes

### C. Link to Swiss Law / BIT Context

| Area | Swiss Reference | Action Needed |
|------|-----------------|---------------|
| **Guardianship Law / Child & Adult Protection (KESR)** | Art. 360–456 CC | Abolition of incapacitation; Supported Decision-Making instead of representation |
| **Psychiatric Laws (Cantons)** | Involuntary commitment, forced treatment | Repeal disability-based deprivation of liberty (Para. 148(c)) |
| **IV / Supplementary Benefits** | Assistance contributions, helplessness allowance | Portability, provider choice, no institution binding |
| **Victim Support / Violence Protection** | Victim Support Act, Violence Protection Acts | Accessible reporting, no mediation obligation, retaliation protection |
| **Digitalization Administration** | E-Government Act, BGÖV | WCAG 2.2 AA + Privacy-by-Design + Independent Complaints |
| **AI Use Authorities** | AI Guidelines Confederation, Algorithm Transparency | Ban automated coercive decisions; Bias audits |

---

*End of document. For questions: Nik (they/them / dey/dem) – bit-a11y Team*