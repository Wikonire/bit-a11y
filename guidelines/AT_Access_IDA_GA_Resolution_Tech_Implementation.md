# Assistive Technology Access – UN GA Resolution A/RES/80/305 & CRPD Concluding Observations
## Technische Implementierungs-Analyse für KI, Skills, MCPs, Programmierprojekte & Bundesstellen

**Quelle:** [IDA-Papier *Assistive technology and persons with disabilities – from General Assembly resolution, CRPD Concluding Observations, to unlocking the every day*](https://www.internationaldisabilityalliance.org/resources/assistive-technology-and-persons-with-disabilities) – 4. Dezember 2026

**Datum:** 5. Dezember 2024
**Projekt:** bit-a11y / FOITT/BIT
**Status:** Arbeitsdokument für technische Umsetzung — Version 1.0

---

## Inhaltsverzeichnis

1. [Kernquellen & Rechtliche Einordnung](#1-kernquellen--rechtliche-einordnung)
2. [Direkt relevante Passagen für technische Umsetzung](#2-direkt-relevante-passagen-für-technische-umsetzung)
3. [Ableitung für KI / Skills / MCPs / Programmierprojekte](#3-ableitung-für-ki--skills--mcps--programmierprojekte)
4. [User Stories für Programmierprojekte](#4-user-stories-für-programmierprojekte)
5. [Risikoanalyse-Framework für AT-Systeme](#5-risikoanalyse-framework-für-at-systeme)
6. [Checklisten für Bundesstellen / Öffentliche Auftraggeber](#6-checklisten-für-bundesstellen--öffentliche-auftraggeber)
7. [Architektur-Prinzipien (AT-Right-Compliant)](#7-architektur-prinzipien-at-right-compliant)
8. [Sofort umsetzbare Artefakte](#8-sofort-umsetzbare-artefakte)
9. [Nächste Schritte](#9-nächste-schritte)
10. [Anhänge: Glossar, Referenzen, Schweizer Rechtsbezug](#10-anhänge-glossar-referenzen-schweizer-rechtsbezug)

---

## 1. Kernquellen & Rechtliche Einordnung

| Quelle | Datum | Relevanz |
|--------|-------|----------|
| **UN GA Resolution A/RES/80/305** | 2. Sept. 2026 | Erste GA-Resolution dediziert zu AT-Zugang; erkennt AT als Voraussetzung für Menschenrechte, selbstbestimmtes Leben, Teilhabe; bekräftigt CRPD-Verpflichtungen; primäre Verantwortung bei Staaten; ganzheitliches System (people-centred approaches, products, provision, personnel, policies) |
| **CRPD Art. 4(1)(g)(h), 20, 26(3), 28(2)(a), 32(1)(d)** | 2006 | Rechtliche Basis: Forschung/Entwicklung/Verfügbarkeit erschwinglicher AT; zugängliche Information; persönliche Mobilität & Qualität AT zu erschwinglichen Kosten; Habilitation/Rehabilitation; soziale Absicherung; internationale Zusammenarbeit |
| **CRPD Concluding Observations (16 Länder)** | 2013–2023 | Konkrete Umsetzungsbeispiele: Finanzierung, Beschaffung, Nutzer*innenwahl, lokale Produktion/Reparatur, Qualitätsstandards, dezentrale Lieferung, Bildungs-AT, nationale Strategien |
| **IDA-Forderung: Standalone Right to AT** | Laufend | Konsolidierung der verstreuten CRPD-AT-Verpflichtungen zu einem **einklagbaren Recht auf erschwingliche, qualitativ hochwertige AT für alle** |

### IDA-Kernforderung (aus dem Papier)

> Der CRPD-Ausschuss soll die verstreuten AT-Verpflichtungen der Konvention in ein **eigenständiges Recht auf erschwingliche, qualitativ hochwertige Assistive Technology für alle Menschen mit Behinderungen** kristallisieren. Eine konsolidierte Auslegung würde klarstellen: was Betroffene einfordern können, was Staaten organisieren/finanzieren müssen, wie Fortschritt gemessen wird.

### Sechs praktische Inhalte dieses Rechts (IDA-Synthese aus Länderbeispielen)

1. **Universal & Equitable Access** – Abdeckung individueller Anforderungen über alle Behinderungsgruppen, Altersgruppen, Wohnorte (inkl. ländlich, humanitär); Menschen mit intellektuellen, psychosozialen, Mehrfachbehinderungen einbeziehen
2. **Complete Service Pathway** – Zugängliche Information, Assessment, Auswahl, Anpassung, Training, Wartung, Verbrauchsmaterial, Reparatur, rechtzeitiger Ersatz; Support passt sich verändernden Bedürfnissen an
3. **Affordability Throughout Use** – Öffentliche Finanzierung deckt Vorauszahlungen & laufende Kosten; kostenlose Bereitstellung wo Gebühren Zugang verhindern; regelmäßige Überprüfung gegen tatsächliche Kosten & individuelle Bedürfnisse
4. **Quality & Sustainable Supply** – Standards für Sicherheit, Leistung, Haltbarkeit, Eignung in Nutzer*innen-Umgebung; Beschaffung/Erstattung unterstützt 적정e Wahl, zuverlässige Lieferanten, lokale Produktion/Reparatur, kontinuierlichen Zugang zu Teilen/Services
5. **Choice, Autonomy & Participation** – Nutzer*innen bestimmen eigene Ziele & Wahl; Unterstützung wo erforderlich; OPDs partizipieren an Design, Budgetierung, Beschaffungspolitik, Monitoring; AT ergänzt Barrierefreiheit, Persönliche Assistenz, Sprach-/Kommunikationsrechte; **Nutzung niemals auferlegt**
6. **Accountability & Effective Remedies** – Klare Zulassungsregeln, angemessene Fristen, zugängliche Beschwerden & Rechtsbehelfe, Daten zu ungedecktem Bedarf, Ausgaben, Qualität, Nutzer*innen-Outcomes

---

## 2. Direkt relevante Passagen für technische Umsetzung

### 2.1 UN GA Resolution A/RES/80/305 – Operative Absätze (Auszug)

| Thema | Resolutionstext (paraphrasiert) | Technische Implikation |
|-------|--------------------------------|------------------------|
| **Ganzheitliches AT-System** | „Effective access depends on an entire system: people-centred approaches, products, provision, personnel and policies“ | Keine Insellösungen: AT-Plattformen müssen Assessment, Funding, Procurement, Fitting, Training, Maintenance, Repair, Replacement integrieren |
| **National Essential/Priority AT Lists** | „Calls for national essential or priority assistive products lists that are regularly reviewed“ | Offene, maschinenlesbare AT-Produktkataloge (API-first), regelmäßige Review-Cycles, OPD-Beteiligung |
| **Disaggregated Data** | „Encourages disaggregated data on need, access and supply“ | Datenerhebung: Need × Access × Supply disaggregiert nach Disability × Age × Gender × Region × Income × Migration × SOGIE |
| **OPD Participation** | „Full, effective and meaningful participation of AT users and OPDs in all stages of policymaking and decision-making“ | Co-Design Pflicht: OPDs in Requirements, Procurement, Testing, Monitoring, Governance |
| **Humanitarian AT** | „AT to be systematically included in humanitarian preparedness and response“ | Offline-first AT, Low-Bandwidth, robuste Geräte, dezentrale Versorgungsketten |
| **International Cooperation** | „International financial institutions, donors and development partners to provide technical and economic assistance“ | Offene Standards, Technologietransfer, lokale Produktionskapazitäten aufbauen |
| **Secretary-General Follow-up** | „Request to the Secretary-General to coordinate and follow up on implementation“ | Globale Monitoring-Indikatoren, nationale Reporting-Pflichten |

### 2.2 CRPD Concluding Observations – Ländersynthese (16 Länder)

| Land | Kernthema | Konkrete Maßnahme | Para-Ref |
|------|-----------|-------------------|----------|
| **Lettland** | Finanzierung, Beschaffung, Nutzer*innenwahl | Voucher/Reimbursement-Modell statt Zentralbeschaffung; Active-Wheelchair-Voucher-Pilot; Preis/individuelle Funktion/Nutzer*innenwahl | 33 |
| **Litauen** | Kommunikation, Partizipation, Erstattung | Kommunikationshilfen für Kinder (83% Abdeckung); Erstattung ausländischer Produkte; Advance-Invoice (Vorab-Erstattung) | 18(b), 167 |
| **Moldau** | Öffentliche Finanzierung, Rollstuhlversorgung | Jährlich MDL 3.5 Mio. für ~1.000 Rollstühle; Reporting auf Delivery | 39 |
| **Ruanda** | Lokale Produktion, Reparatur, OPD-Monitoring | FABLAB E-Rollstuhl-Produktion; 7 private Orthopädie-Werkstätten; NUDOR-Monitoring gegen Roadmap | 38, 48 |
| **Slowakei** | Finanzielle Unterstützung an Marktpreise anpassen | Reimbursement-Ceilings 2017/2019 aktualisiert | 59–60 |
| **Frankreich** | Umfassende Erstattung, simpler Rollstuhl-Pfad | Vollkostenübernahme ohne Vorauszahlung (seit 12/2025); Assessment, Trials, Anpassungen, Support; Single Payer | 43(c) |
| **Japan** | Einkommensbarriere für Kinder abbauen | Haushalts-Einkommensgrenze für Kinder-AT-Leistungen abgeschafft (04/2024) | 44(b) |
| **Nepal** | Qualitätsstandards, dezentrale Lieferung | Nationaler AT-Standard 2022; Conditional Grants an Provinzen; Reha-Zentren & PPP | 32 |
| **Indien** | Breitere Produktlisten, technische Specs | ADIP-Schema: erweiterte Specs/Financial Ceilings (06/2023); Smartphones/Tablets mit Sign-Language-Software für gehörlose Students (03/2024) | 43 |
| **Mongolei** | Versicherungsschutz, Wartung jenseits Hauptstadt | Health Insurance Council: revidierte Listen/Preise/Erstattung (2018); 6 Wartungszentren außerhalb Hauptstadt | 33 |
| **El Salvador** | Provision verknüpft mit Training/Produktionskapazität | Rollstuhl-Initiative mit Training für 45 Physiotherapeuten; Hörgeräte-Fitting; Prothetik-Produktion mit ICRC | 44 |
| **Serbien** | Ressourcenzentrum-Netzwerk für Bildung | 13 Ressourcenzentren mit AT-Provision-Mechanismus; 4.000+ Students, 1.600 Staff, 494 Schulen | 47–48 |
| **Südkorea** | Bildungs-AT-Leihgabe & Beratung ausgebaut | Education Support Centres: 31→42 (2014–2017); AT Loans, Counselling, Info | 46(b) |
| **Kenia** | Nationale Strategie über ganzes AT-System | Rehabilitative Services & AT Strategy 2022–2026 + 3-Jahres Scale-Up; Finanzierung, Supply Chains, Workforce, Produktion, Infrastruktur, Daten, Koordination | 40(b), 44(d), 46(b) |
| **Uganda** | Bedarfsermittlung als Basis nationale Planung | Rapid AT Assessment 2023 → National Rehab & AT Strategic Plan 2025–2030 (05/2026) | 39(c), 41 |
| **Tschechien** | Kostenlose AT im Bildungs-Support | Schulgesetz 2016: Support-Level 2–5 kostenlos nach Beratung & Einwilligung; Braille, Displays, adaptierte Materialien, Personal | 48, 54 |

---

## 3. Ableitung für KI / Skills / MCPs / Programmierprojekte

### 3.1 KI-Systeme & Algorithmen im AT-Kontext

| Anforderung (aus Resolution/CO/IDA) | Technische Konsequenz |
|-------------------------------------|----------------------|
| **AT als Menschenrecht, nicht Gnade** | Keine Scoring-Modelle, die AT-Zugang rationieren („Priorisierung“ basierend auf Kosten-Nutzen, QALY, SOFA) |
| **People-Centred Approach** | KI unterstützt **Assessment, Selection, Fitting, Training** – Entscheidung bleibt bei Nutzer*in (Supported Decision-Making) |
| **Quality & Sustainable Supply** | KI für **Predictive Maintenance** (Reparaturbedarf vorhersagen), **Supply Chain Optimization** (lokalere Produktion, Teileverfügbarkeit), **Quality Monitoring** (Nutzer*innen-Feedback Loops) |
| **Affordability Throughout Use** | KI für **Cost Modeling** (Total Cost of Ownership über Lebenszyklus), **Funding Matching** (welche Finanzierungquelle deckt was), **Price Transparency** (Marktpreis-Vergleich) |
| **Disaggregated Data** | KI-gestützte **Equity Analytics**: Wer hat Zugang? Wer nicht? Intersectionale Lücken (Region × Disability × Income × Age × Gender) |
| **OPD Participation** | **Participatory AI Governance**: OPDs definieren Labels, evaluieren Bias, haben Vetorecht bei Go-Live |
| **Humanitarian AT** | **Offline-first KI**: On-Device Models für Assessment, Troubleshooting, Communication ohne Cloud |
| **Local Production/Repair** | KI für **Distributed Manufacturing** (3D-Druck-Dateien, CNC-Pläne, Reparaturanleitungen), **Skills Transfer** (AR/Training für lokale Techniker*innen) |

### 3.2 Skills / MCPs (Model Context Protocols) für AT-Ökosysteme

| Thema | Anforderung |
|-------|-------------|
| **AT Assessment Skill** | Führt Nutzer*in durch bedarfsbasiertes Assessment (ICF-basiert, personenzentriert); exportiert strukturierten AT-Bedarfsbericht; **keine automatische Produktempfehlung ohne Nutzer*innen-Präferenz** |
| **Funding Navigator Skill** | Identifiziert passende Finanzierungsquellen (IV, EL, Krankenkasse, Stiftungen, Kantone) basierend auf Persona, Gerät, Kanton; generiert Antragsunterlagen in zugänglicher Form; **Transparenz über Lücken** |
| **Procurement/Reimbursement Skill** | Vergleicht Marktpreise, Reimbursement-Ceilings, Voucher-Optionen; unterstützt Nutzer*innenwahl (kein Anbieter-Lock-in); **Open Data zu Produktpreisen & Anbieterbewertungen** |
| **Fitting/Training Skill** | Schritt-für-Schritt-Anleitungen (Video, AR, Easy Read, Sign Language, AAC); progressives Training; **nutzer*innen-gesteuertes Tempo** |
| **Maintenance/Repair Skill** | Predictive Maintenance Alerts; Troubleshooting-Guides; lokale Reparaturwerkstätten finden; 3D-Druck-Dateien für Ersatzteile; **Right to Repair** durchsetzen |
| **Replacement/Upgrade Skill** | Monitoring auf Changing Needs (Wachstum, Krankheitsverlauf, Alter); rechtzeitige Neu-Assessment triggern; Datenportabilität beim Gerätewechsel |
| **OPD Governance Skill** | Interface für OPDs: Requirements Review, Bias Audit, Testing Coordination, Monitoring Dashboard Access, Veto-Recht |
| **Humanitarian AT Skill** | Offline Assessment; Low-Tech Alternativen; Mesh-Netzwerk für Versorgungskoordination; Priorisierung bei knappen Ressourcen (ethisches Framework) |

### 3.3 MCP-Server Architektur für AT-Ökosysteme

```yaml
# AT-Ecosystem MCP Architecture
mcpServers:
  - name: "at-assessment"
    description: "ICF-basiertes, personenzentriertes AT-Assessment"
    tools: [assess_needs, generate_report, export_portable_format]
    governance: "OPD-reviewed labels, no auto-recommendation"
    
  - name: "at-funding-navigator"
    description: "Finanzierungsquellen-Matching, Antragsgenerierung"
    tools: [match_funding, generate_application, track_status]
    dataSources: [IV, EL, KVG, kantonale_Fonds, Stiftungen]
    
  - name: "at-product-catalog"
    description: "Offener, maschinenlesbarer nationaler AT-Produktkatalog (Priority List)"
    tools: [search_products, compare_specs, check_reimbursement, rate_quality]
    standards: [ISO 9999, ISO 15223, WCAG 2.2, EN 301 549]
    
  - name: "at-procurement"
    description: "Voucher/Reimbursement-Abwicklung, Anbieterwahl, Preisvergleich"
    tools: [create_voucher, compare_providers, track_delivery, verify_fitting]
    principles: [user_choice, no_lock_in, price_transparency]
    
  - name: "at-fitting-training"
    description: "Multimodale Anleitungen, progressives Training, Nutzer*innen-Pacing"
    tools: [get_instructions, schedule_session, track_progress, adjust_difficulty]
    accessibility: [video, AR, easy_read, sign_language, AAC, audio, tactile]
    
  - name: "at-maintenance-repair"
    description: "Predictive Maintenance, Troubleshooting, lokale Reparatur, Right to Repair"
    tools: [predict_failure, troubleshoot, find_repair_shop, get_3d_print_file, order_parts]
    principles: [local_first, open_repair_data, parts_availability]
    
  - name: "at-replacement"
    description: "Changing Needs Monitoring, Neu-Assessment, Datenportabilität"
    tools: [monitor_needs, trigger_reassessment, migrate_data, plan_transition]
    
  - name: "at-opd-governance"
    description: "OPD-Partizipation: Requirements, Bias Audit, Testing, Monitoring, Veto"
    tools: [review_requirements, audit_bias, coordinate_testing, access_dashboard, veto_release]
    
  - name: "at-humanitarian"
    description: "Offline-First AT für humanitäre Kontexte"
    tools: [offline_assessment, low_tech_alternatives, mesh_coordination, ethical_prioritization]
```

---

## 4. User Stories für Programmierprojekte

```gherkin
# Epic: AT Access as a Right – Complete Service Pathway
# Ref: GA Res A/RES/80/305, CRPD Art. 4(1)(g)(h), 20, 26(3), 28(2)(a), 32(1)(d), IDA 6 Points

User Story 1: Person-Centred AT Assessment
  Als Person mit Behinderung
  möchte ich ein bedarfsbasiertes AT-Assessment durchführen,
  das meine Ziele, Umgebung, Präferenzen und intersektionalen Bedürfnisse in den Mittelpunkt stellt.
  Akzeptanzkriterien:
  - ICF-basiert, aber nicht defizitorientiert: "Was willst du tun?" nicht "Was kannst du nicht?"
  - Multimodal: Text, Sprache, Video, Easy Read, Sign Language, AAC, taktil
  - Keine automatische Produktempfehlung ohne meine explizite Präferenzabfrage
  - Ergebnis: strukturierter, portabler AT-Bedarfsbericht (JSON/PDF/ODT) für Funding/Procurement
  - OPD-geprüfte Assessment-Items (Bias-Check auf Ableism, Sanism, Audism, Cissexism)

User Story 2: Transparent Funding & Procurement with User Choice
  Als AT-Nutzer*in
  möchte ich sehen, welche Finanzierungsquellen für mein gewünschtes Gerät greifen,
  Anbieter vergleichen und frei wählen können – ohne Lock-in.
  Akzeptanzkriterien:
  - Funding Navigator:zeigt alle Quellen (IV, EL, KVG, Kanton, Stiftungen) mit Deckungsgrad
  - Voucher/Reimbursement: Vorauszahlung vermeiden (Advance-Invoice wie Litauen)
  - Produktkatalog: offene API, Marktpreise, Reimbursement-Ceilings, Nutzer*innen-Bewertungen
  - Anbieterwahl: keine Bindung an einen Sanitätshaus; Wechsel jederzeit möglich
  - Portabilität: meine Daten, Einstellungen, Verbrauchsmaterial-Infos ziehen mit um

User Story 3: Complete Service Pathway – Fitting, Training, Maintenance, Repair
  Als AT-Nutzer*in
  möchte ich mein Gerät optimal angepasst bekommen, es selbstbestimmt nutzen lernen,
  und bei Defekt schnell & lokal reparieren können.
  Akzeptanzkriterien:
  - Fitting: Assessment in Alltagsumgebung (Trials wie Frankreich), Anpassungen iterativ
  - Training: multimodal (Video, AR, Easy Read, Sign, AAC), mein Tempo, Peer-Support-Option
  - Maintenance: Predictive Alerts (IoT/Sensorik optional, opt-in), Wartungsplan, Verbrauchsmaterial-Auto-Reorder
  - Repair: Recht auf Reparatur – 3D-Druck-Files, Schaltpläne, Teileverfügbarkeit, lokale Werkstätten-Karte
  - Replacement: Changing Needs Monitoring triggert rechtzeitiges Neu-Assessment (nicht erst bei Totalausfall)

User Story 4: National Essential AT List – Open, Reviewed, OPD-Governed
  Als OPD-Vertreter*in
  möchte ich die nationale Essential AT List mitgestalten, prüfen und freigeben können.
  Akzeptanzkriterien:
  - Offener Katalog (API-first, ISO 9999-kodiert, Qualitätsmetriken, Preisvergleich)
  - Regelmäßige Review-Cycles (jährlich) mit verbindlicher OPD-Beteiligung
  - Disaggregierte Daten: Wer wird abgedeckt? Wer fehlt? (Disability × Age × Gender × Region × Income)
  - Qualitätsstandards: Sicherheit, Leistung, Haltbarkeit, Eignung in Nutzer*innen-Umgebung
  - Lokale Produktion/Reparatur als Kriterium gewichtet

User Story 5: Equity Analytics – Who Has Access, Who Doesn't?
  Als Monitoring-Verantwortliche*r
  möchte ich intersectionale Lücken im AT-Zugang identifizieren und beheben.
  Akzeptanzkriterien:
  - Dashboard: Need × Access × Supply disaggregiert (Disability, Age, Gender, Region, Income, Migration, SOGIE)
  - Datenquellen: IV/EL-Statistik, Krankenkassen, Kantone, OPD-Surveys, Zensus
  - "Unmet Need" als Kernindikator (nicht "Ausgelieferte Geräte")
  - OPDs validieren Dateninterpretation (Participatory Monitoring)
  - Automatische Alerts bei sich vergrößernden Gaps

User Story 6: Humanitarian & Offline-First AT
  Als Person in Krisensituation (Flucht, Katastrophe, Netzausfall)
  möchte ich AT-Assessment, Kommunikation, Basis-Versorgung offline nutzen können.
  Akzeptanzkriterien:
  - Offline-First Architecture: lokale DB, On-Device KI (Assessment, Troubleshooting, AAC)
  - Low-Tech Alternativen katalogisiert (Communication Boards, Low-Cost Mobility, DIY)
  - Mesh-Netzwerk (Bluetooth/LoRa) für Peer-to-Peer Versorgungskoordination
  - Ethisches Priorisierungs-Framework bei knappen Ressourcen (OPD-konsentiert)
  - Daten-Sync sobald Verbindung sicher; keine Metadaten-Leaks

User Story 7: Local Production & Repair Ecosystem
  Als lokale Werkstatt / Maker-Space / FABLAB
  möchte ich offene Reparaturdaten, 3D-Druck-Files, Schulungen erhalten, um AT nachhaltig zu warten.
  Akzeptanzkriterien:
  - Offene Reparatur-Portale (Schema.org RepairAction, iFixit-kompatibel)
  - 3D-Druck-Dateien für gängige Ersatzteile (CC-BY-SA, validiert)
  - AR-Training für Techniker*innen (Skill-Transfer)
  - Teileverfügbarkeits-Monitoring (Early Warning bei Engpässen)
  - Finanzierungsmodelle für lokale Produktion (Micro-Grants, Social Enterprise)

User Story 8: AT in Education – Resource Centre Network
  Als Schüler*in mit Behinderung
  möchte ich AT im Schulalltag nutzen können – Leihgabe, Beratung, Support – ohne bürokratische Hürden.
  Akzeptanzkriterien:
  - Ressourcenzentrum-Netzwerk (wie Serbien): AT-Pool, Beratung, Training für Lehrkräfte & Peers
  - Leihgabe: schnelle Abwicklung, keine Vorauszahlung, flexible Laufzeiten
  - BYOD-Support: persönliche AT-Geräte in Schulnetz integrierbar (Interoperabilität)
  - Accessible Learning Materials on Demand (EPUB3, DAISY, Sign Language Video, Easy Read)
  - Transition Planning: AT-Bedarf bei Schulwechsel, Ausbildung, Berufseinstieg mitgenommen

User Story 9: Disaggregated Data & Accountability
  Als politische Entscheidungs-/Kontrollinstanz
  möchte ich messen, ob das AT-System das IDA-Recht (Universal Access, Complete Pathway, Affordability, Quality, Choice, Accountability) erfüllt.
  Akzeptanzkriterien:
  - Indikatoren 1:1 aus IDA-Synthese + Annex E (CRPD/C/8) adaptiert:
    * % Personen mit dokumentiertem AT-Bedarf, die *vollständigen* Service Pathway erhalten
    * Time from Need Identification → Fitting Completion (disaggregiert)
    * Out-of-Pocket Costs als % verfügbarem Einkommen (disaggregiert)
    * Repair Time & Parts Availability (lokal vs. zentral)
    * User Satisfaction & Autonomy Score (OPD-surveyed)
    * OPD Veto Rate bei Procurement/Policy Entscheidungen
  - "Fewer Complaints" NICHT als Erfolgsindikator
  - Öffentliches Dashboard, maschinenlesbar (CSV/JSON/API)
```

---

## 5. Risikoanalyse-Framework für AT-Systeme

Basierend auf GA Resolution, CRPD CO, IDA 6 Points, Länderbeispielen.

| Risikokategorie | Prüfkriterien | Messbare Indikatoren |
|-----------------|---------------|----------------------|
| **Exclusion by Design** | Werden Menschen mit intellektuellen, psychosozialen, Mehrfachbehinderungen, hohem Supportbedarf systematisch ausgeschlossen? | - % AT-Bewilligungen nach Disability-Type<br>- Assessment-Tools: Bias-Audit (Ableism, Sanism)<br>- OPD-Tester*innen decken alle Gruppen ab |
| **Financial Barriers Persist** | Vorauszahlungen, Deckungslücken, Einkommensgrenzen, veraltete Reimbursement-Ceilings | - Out-of-Pocket als % Einkommen (disaggregiert)<br>- Advance-Payment-Fälle<br>- Ceiling vs. Marktpreis Delta |
| **Incomplete Service Pathway** | Assessment ohne Fitting, Fitting ohne Training, Training ohne Maintenance, Gerät ohne Reparatur | - % Fälle mit vollständigem Pathway (Assessment→Fitting→Training→Maintenance→Repair→Replacement)<br>- Time-to-Completion pro Step |
| **Vendor Lock-in / No Choice** | Einzelanbieter-Verträge, proprietäre Formate, keine Portabilität, keine Anbieterwahl | - % Nutzer*innen mit echter Anbieterwahl<br>- Datenportabilität bei Wechsel (API-Test)<br>- Voucher vs. Direktbeschaffung Quote |
| **Quality & Sustainability Gaps** | Keine Standards, kurze Lebensdauer, keine lokalen Reparatur, Teile nicht verfügbar | - Geräte-Lebensdauer vs. Standard<br>- Repair Time (lokal vs. Hersteller)<br>- Teileverfügbarkeits-Index |
| **OPD Participation Tokenism** | OPDs "konsultiert" aber nicht entscheident; kein Veto, keine Ressourcen | - OPD-Veto-Recht formalisiert (Ja/Nein)<br>- Budget für OPD-Beteiligung (Stundensätze, Assistenz)<br>- OPDs in Governance-Struktur (nicht nur Advisory) |
| **Data & Monitoring Blindness** | Keine disaggregierten Daten, "Ausgelieferte Geräte" als Erfolg, Unmet Need unsichtbar | - Disaggregation: Disability × Age × Gender × Region × Income × Migration × SOGIE<br>- Unmet Need Erfassungsquote<br>- Equity Gap Trend |
| **Humanitarian AT Failure** | Keine Offline-Fähigkeit, keine Low-Tech Alternativen, keine dezentrale Versorgung | - Offline-Assessment funktionsfähig (Test)<br>- Low-Tech Katalog verfügbar<br>- Mesh-Netzwerk getestet |
| **Local Production/Repair Neglect** | Import-Abhängigkeit, keine Right-to-Repair, keine Skills-Transfer | - % Ersatzteile lokal verfügbar<br>- Anzahl geschulter lokaler Techniker*innen<br>- 3D-Druck-Files offen lizenziert |
| **Education/Work Transition Gaps** | AT bei Schulwechsel, Berufseinstieg, Rente nicht mitgenommen | - Transition Planning Quote<br>- AT-Portabilität bei Lebensübergängen<br>- Ressourcenzentrum-Abdeckung |

### Risiko-Bewertungs-Matrix (Template)

```markdown
## Risk Assessment: [AT-System/Feature Name]

| Risk ID | Category | Likelihood (1-5) | Impact (1-5) | Score | Mitigation | Owner | Status |
|---------|----------|------------------|--------------|-------|------------|-------|--------|
| AT-R01 | Exclusion by Design | 4 | 5 | 20 | Inclusive Assessment Design; OPD Bias Audit; Universal Design | UX/PO | Open |
| AT-R02 | Financial Barriers | 5 | 5 | 25 | Advance-Invoice; Ceiling Auto-Update; Zero Out-of-Pocket Option | Finance/Legal | Open |
| AT-R03 | Incomplete Pathway | 4 | 5 | 20 | Pathway Completeness Gate in DoD; Case Management Integration | PM/UX | Open |
| AT-R04 | Vendor Lock-in | 3 | 5 | 15 | Open APIs; Data Portability; Voucher Model; Provider Rating | Architect | Planned |
| AT-R05 | Quality/Sustainability | 3 | 4 | 12 | Quality Standards; Local Repair Network; Parts Availability SLA | Ops/Procurement | Planned |
| AT-R06 | OPD Tokenism | 4 | 5 | 20 | Formal Veto; Paid Participation; Governance Seats | Gov/PO | Open |
| AT-R07 | Data Blindness | 4 | 4 | 16 | Disaggregated Dashboard; Unmet Need Tracking; OPD Validation | Data/PO | Open |
| AT-R08 | Humanitarian Gap | 2 | 5 | 10 | Offline-First; Low-Tech Catalog; Mesh; Ethical Framework | DevOps | Planned |
| AT-R09 | Local Repair Neglect | 3 | 4 | 12 | Open Repair Data; 3D Print Files; Technician Training | Ops/Community | Planned |
| AT-R10 | Transition Gaps | 3 | 4 | 12 | Transition Planning Mandate; Portable AT Profile; Resource Centres | Social/Ed | Planned |
```

---

## 6. Checklisten für Bundesstellen / Öffentliche Auftraggeber

### 6.1 Bei AT-Ausschreibungen / Procurement (GA Res, CRPD Art. 20, 4(1)(g), IDA 6 Points)

```
☐ Pflicht: Barrierefreiheit (EN 301 549 / WCAG 2.2 AA) **plus** Privacy-by-Design **plus** Right-to-Repair-Ready
☐ Pflicht: **Voucher/Reimbursement-Modell** (Nutzer*innenwahl) statt reiner Zentralbeschaffung (Lettland, Litauen Modell)
☐ Pflicht: **Advance-Invoice / Vorab-Erstattung** – keine finanzielle Vorleistung durch Nutzer*in (Litauen)
☐ Pflicht: Offene, maschinenlesbare **National Essential AT List** (API-first, ISO 9999, Preistransparenz, Qualitätsmetriken)
☐ Pflicht: **Regelmäßige Review-Cycles** (jährlich) mit **verbindlicher OPD-Beteiligung** (Budget ausgewiesen)
☐ Pflicht: **Disaggregated Data Collection** (Need × Access × Supply × Disability × Age × Gender × Region × Income × Migration × SOGIE)
☐ Pflicht: **Complete Service Pathway** in Vertrag: Assessment, Fitting, Training, Maintenance, Repair, Replacement, Consumables
☐ Pflicht: **Local Repair & Production** gewichtet in Zuschlagskriterien (Offene Reparaturdaten, 3D-Druck-Files, Teileverfügbarkeit)
☐ Pflicht: **OPD Governance**: Vetorecht bei Produktauswahl, Beschaffungspolitik, Monitoring; bezahlte Teilnahme (Stundensatz, Assistenz, Reise)
☐ Pflicht: **Affordability Throughout Use**: Gesamtkosten (TCO) über Lebenszyklus; keine versteckten Folgekosten
☐ Pflicht: **Humanitarian/Offline-Ready**: Offline-Assessment, Low-Tech Alternativen, Mesh-Fallback
☐ Pflicht: **Datenportabilität & Interoperabilität** (MCP, A2A, FHIR, OpenAPI) – Wechsel ohne Datenverlust
☐ Pflicht: **Keine Lock-in-Klauseln**: Kündigungsfristen ≤ 4 Wochen, keine Strafzahlungen, Datenexport garantiert
☐ Vertragsstrafe bei Nichteinhaltung: Pathway-Completeness, Repair-SLA, OPD-Veto-Missachtung, Data-Portability
☐ Budget: Unit-Cost, Recurrent Funding, Accessibility Costs, OPD Participation, Monitoring, Independent Evaluation explizit ausgewiesen
☐ Geldfluss-Tracking: Nachweis, dass Mittel *Nutzer*innenwahl & vollständigen Pathway* erreichen
```

### 6.2 Für E-Government / IV/EL/KVG-Portale / AT-Verwaltungsplattformen

| Anforderung | Umsetzung |
|-------------|-----------|
| **One-Stop Funding Navigator** | Alle Quellen (IV, EL, KVG, Kantone, Stiftungen) in einem Flow; Deckungsgrad-Transparenz; Antragsgenerierung in zugänglicher Form |
| **AT Product Catalogue (Public API)** | Suche, Vergleich (Specs, Preis, Reimbursement, Qualität, Nutzer*innen-Bewertungen, Reparierbarkeit, lokale Verfügbarkeit) |
| **Voucher/Reimbursement Workflow** | Digitaler Voucher → Anbieterwahl → Lieferung → Fitting-Protokoll → Abrechnung (Single Payer wie FR) |
| **Case Management Integration** | Assessment → Funding → Procurement → Fitting → Training → Maintenance → Replacement als durchgängiger Prozess |
| **Predictive Maintenance & Repair Portal** | Wartungsplanung, Defekt-Meldung, lokale Werkstatt-Suche, 3D-Druck-Files, Teile-Bestellung, Recht-auf-Reparatur-Info |
| **Transition Planning Module** | AT-Bedarf bei Lebensübergängen (Schule→Beruf, Wohnortwechsel, Altersübergang) mitnehmen; Portable AT Profile |
| **Equity Monitoring Dashboard** | Disaggregierte Indikatoren (s. Risikoanalyse); OPD-validiert; öffentlich; maschinenlesbar |
| **OPD Governance Interface** | Requirements Review, Bias Audit, Testing Coordination, Monitoring Access, Veto-Recht |
| **Offline/Humanitarian Mode** | Offline-Assessment, Low-Tech Katalog, Mesh-Koordination, Priorisierungs-Framework |

### 6.3 Für KI-Einsatz in AT-Systemen (GA Res, CRPD Art. 4(1)(g), 20, IDA Forderung)

```
VERBOTEN:
☐ KI-gestützte Rationierung/Priorisierung von AT-Zugang (Scoring: "Wer braucht es am meisten?" basierend auf Kosten/Nutzen, QALY, SOFA)
☐ Automatische Produktzuweisung ohne Nutzer*innen-Präferenz & Supported Decision-Making
☐ Predictive Models, die AT-Bedarf basierend auf Diagnose/Kosten/Verwaltungskategorie vorhersagen (statt personenzentriert)
☐ KI-gestützte Assessment-Tools mit Bias (Ableism, Sanism, Audism, Cissexism) – ohne OPD-Bias-Audit
☐ Black-Box-Entscheidungen über Funding/Procurement ohne Erklärbarkeit & Anfechtbarkeit

ERLAUBT (mit Safeguards):
☐ KI für **Assessment Support**: ICF-Coding Assist, Bedarfs-Erkennung, multimodale Interview-Führung
☐ KI für **Funding Matching**: Regelbasiert, transparent, erklärbar, alle Quellen, Lücken sichtbar
☐ KI für **Product Matching**: Filter (Specs, Preis, Reimbursement, Qualität, Reparierbarkeit, lokal) – Nutzer*in entscheidet
☐ KI für **Predictive Maintenance**: Sensorik-opt-in, lokale Verarbeitung, Alert an Nutzer*in & Werkstatt
☐ KI für **Supply Chain Optimization**: Lokale Produktion, Teileverfügbarkeit, 3D-Druck-Bedarfsprognose
☐ KI für **Equity Analytics**: Disaggregierte Gap-Analyse, Intersectional Bias Detection, OPD-validiert
☐ KI für **Training/Fitting Support**: AR-Anleitungen, multimodal, nutzer*innen-gesteuertes Tempo
☐ KI für **Humanitarian AT**: Offline-Assessment, Low-Tech Matching, Mesh-Koordination, Ethisches Priorisierungs-Framework

SOFORT ABZUSCHALTEN (Immediate Cessation):
☐ Jedes Feature, das AT-Zugang algorithmisch rationiert, Nutzer*innenwahl untergräbt, OPD-Veto umgeht
```

---

## 7. Architekturs-Prinzipien (AT-Right-Compliant)

```yaml
# AT-Right-Compliant Architecture Principles
# Basis: UN GA Res A/RES/80/305, CRPD Art. 4(1)(g)(h), 20, 26(3), 28(2)(a), 32(1)(d), IDA 6 Points

principles:
  - name: "AT Access as Enforceable Right, Not Charity"
    description: |
      Systeme implementieren AT-Zugang als einklagbaren Rechtsanspruch (Universal & Equitable Access).
      Keine Rationierung, keine Wartelisten als Normalzustand, keine Einkommensgrenzen.
      "Unlocking the every day" ist der Maßstab – nicht Budgetverfügbarkeit.
    refs: [GA Res A/RES/80/305, CRPD Art. 20, 4(1)(g), IDA Standalone Right]

  - name: "Complete Service Pathway by Design"
    description: |
      Jedes AT-Feature ist eingebettet in den vollständigen Pfad:
      Accessible Information → Assessment → Selection → Fitting → Training → 
      Maintenance → Consumables → Repair → Timely Replacement → Transition Support.
      Keine Insellösungen. Pathway-Completeness als DoD-Kriterium.
    refs: [IDA Point 2, CRPD Art. 26(3), Country Examples: FR, LV, LT, MD, RW]

  - name: "Affordability Throughout Use – Zero Barrier Finance"
    description: |
      Finanzierung deckt: Anschaffung (Zero Upfront via Advance-Invoice/Voucher), 
      Verbrauchsmaterial, Wartung, Reparatur, Ersatz, Anpassung.
      Reimbursement-Ceilings auto-angepasst an Marktpreise (jährlich).
      Out-of-Pocket Costs < Schwellenwert (z.B. 5% verfügbares Einkommen).
    refs: [IDA Point 3, Country Examples: LT (Advance-Invoice), SK (Ceiling Update), FR (Single Payer), JP (Income Barrier Removal)]

  - name: "Quality, Sustainability & Right to Repair"
    description: |
      Standards: Sicherheit, Leistung, Haltbarkeit, Eignung in Nutzer*innen-Umgebung.
      Procurement gewichtet: lokale Reparaturfähigkeit, offene Reparaturdaten, 3D-Druck-Files,
      Teileverfügbarkeit (SLA), Herstellergarantie vs. Community Repair.
      Geplante Obsoleszenz vertraglich ausgeschlossen.
    refs: [IDA Point 4, Country Examples: RW (Local Production), MN (Maintenance Centres), SV (Training/Production)]

  - name: "User Choice & Autonomy – No Lock-in"
    description: |
      Nutzer*innen wählen: Anbieter, Produkt, Fitting-Partner, Reparaturwerkstatt.
      Voucher/Reimbursement als Standard (nicht Direktbeschaffung).
      Datenportabilität (AT Profile, Einstellungen, Verbrauchsmaterial-Historie) bei Wechsel.
      Keine proprietären Formate, die Lock-in erzeugen.
    refs: [IDA Point 5, Country Examples: LV (Voucher), LT (Foreign Reimbursement), FR (Pathway)]

  - name: "OPD Governance with Veto Power"
    description: |
      OPDs partizipieren an: Requirements, Product Catalogue, Procurement Policy, 
      Bias Audit, Testing, Monitoring, Evaluation.
      Formales Vetorecht bei Go-Live & Major Changes.
      Budgetierte Teilnahme (Stundensätze, Assistenz, Reise, Kinderbetreuung).
      Kein Tokenism – "Nothing About Us Without Us" operationalisiert.
    refs: [GA Res (Meaningful Participation), IDA Point 5, Country Examples: RW (NUDOR Monitoring), KE (Strategy)]

  - name: "Intersectional Equity by Design"
    description: |
      Systeme erfassen & adressieren: Disability × Age × Gender × Region × Income × Migration × SOGIE.
      Assessment-Tools auf Bias geprüft (Ableism, Sanism, Audism, Cissexism, Racism, Sexism, Ageism).
      Disaggregierte Indikatoren für jeden Schritt im Pathway.
      Spezifische Maßnahmen für unterrepräsentierte Gruppen (intellektuell, psychosozial, Mehrfachbehinderung, ländlich, humanitär).
    refs: [IDA Point 1, CRPD Art. 6, 7, 23, 25, GA Res (Disaggregated Data)]

  - name: "Accountability & Effective Remedies"
    description: |
      Klare Zulassungsregeln, verbindliche Fristen (Assessment→Delivery ≤ X Tage),
      zugängliche Beschwerdewege (unabhängig vom Anbieter),
      Daten zu Unmet Need, Expenditure, Quality, User Outcomes öffentlich.
      Independent Monitoring mit OPD-Beteiligung.
      "Fewer Complaints" NICHT als Erfolgsindikator.
    refs: [IDA Point 6, CRPD Art. 13, 16, Annex E CRPD/C/8]

  - name: "Humanitarian & Offline-First Resilience"
    description: |
      AT-Systeme funktionieren in Krisen: Offline-Assessment, Low-Tech Alternativen,
      Mesh-Netzwerk für Versorgungskoordination, dezentrale Lagerhaltung.
      Ethisches Priorisierungs-Framework (OPD-konsentiert) bei Knappheit.
      Daten-Sync nur bei sicherer Verbindung; minimale Metadaten.
    refs: [GA Res (Humanitarian AT), CRPD Art. 11, 32, Country Examples: KE, UG Strategies]

  - name: "Local Production, Repair & Skills Transfer"
    description: |
      Offene Reparaturdaten (Schema.org RepairAction), 3D-Druck-Files (CC-BY-SA),
      AR-Training für lokale Techniker*innen, Micro-Grants für Social Enterprises.
      Teileverfügbarkeits-Monitoring mit Early Warning.
      Right to Repair vertraglich durchgesetzt (Hersteller-Pflichten).
    refs: [IDA Point 4, Country Examples: RW (FABLAB), MN (Centres), SV (ICRC), NE (PPP)]

  - name: "Education & Work Transition Continuity"
    description: |
      AT-Bedarf wird bei Lebensübergängen mitgenommen: Schule → Ausbildung → Beruf → Rente.
      Ressourcenzentrum-Netzwerke (wie Serbien) für Leihgabe, Beratung, Training.
      Portable AT Profile (Interoperabel: MCP, A2A, FHIR).
      BYOD-Support in Bildungs-/Arbeitsplatz-Infrastruktur.
    refs: [Country Examples: RS (Resource Centres), KR (Education Centres), CZ (Free AT in Education)]

  - name: "Open Standards & Interoperability (MCP/A2A/FHIR)"
    description: |
      AT-Ökosystem basiert auf offenen Protokollen: MCP für Skills, A2A für Agent-Kommunikation,
      FHIR für Health/AT-Daten, OpenAPI für Kataloge/Procurement.
      Keine Vendor-Specific Silos. Nationale Essential AT List als Open Data (API-first).
    refs: [GA Res (International Cooperation, Tech Transfer), CRPD Art. 32(1)(d)]

  - name: "Immediate Cessation of Exclusionary Features"
    description: |
      Features, die AT-Zugang algorithmisch rationieren, Nutzer*innenwahl untergraben,
      OPD-Veto umgehen, finanzielle Barrieren errichten – werden SOFORT deaktiviert.
      Progressive Realisierung (Art. 4(2)) gilt NICHT für Kernverpflichtungen (Non-Discrimination, 
      Reasonable Accommodation, Essential Levels).
      CI-Gate: PR mit exclusionary patterns = blocked.
    refs: [CRPD Art. 4(2), 5, GA Res (Immediate Obligations), IDA Point 3]
```

---

## 8. Sofort umsetzbare Artefakte

| Artefakt | Basis | Nutzen | Format |
|----------|-------|--------|--------|
| **AT Assessment Tool (Open Source)** | ICF, Person-Centred, Multimodal, OPD-Bias-Audited | Standardisiertes, portables Assessment für alle Kantone/IV-Stellen | Code (React/TypeScript), MCP Skill |
| **Funding Navigator (National)** | IV, EL, KVG, Kantone, Stiftungen, Advance-Invoice | Transparente Finanzierung, Antragsgenerierung, Lücken-Visible | Code, MCP Skill |
| **National Essential AT List Platform** | ISO 9999, API-first, OPD-Governed, Review-Cycles | Offener Produktkatalog mit Preis, Qualität, Reimbursement, Reparierbarkeit | Code (Backend/API + Frontend), Open Data |
| **Voucher/Reimbursement Engine** | User Choice, No Lock-in, Single Payer Option | Digitale Abwicklung: Voucher → Anbieterwahl → Fitting → Abrechnung | Code, MCP Skill |
| **Complete Pathway Case Management** | Assessment→Fitting→Training→Maintenance→Repair→Replacement | Durchgängiger Prozess, keine Lücken, Transition-Support | Code, Workflow Engine |
| **Predictive Maintenance & Repair Portal** | IoT-opt-in, Local Repair Network, 3D Print Files, Right to Repair | Nachhaltige Nutzung, lokale Wertschöpfung, Empowerment | Code, IoT Integration |
| **Equity Monitoring Dashboard** | Disaggregated Indicators (IDA 6 Points + Annex E CRPD/C/8) | Unmet Need sichtbar, Intersectional Gaps, OPD-validiert, Public | Code (Dashboard + API), Spec |
| **OPD Governance Interface** | Veto Power, Bias Audit, Testing Coordination, Monitoring Access | Echte Partizipation, nicht Tokenism | Code, MCP Skill |
| **Humanitarian AT Toolkit** | Offline-First, Low-Tech Catalog, Mesh, Ethical Framework | Krisenfeste AT-Versorgung | Code (PWA + Mesh), Docs |
| **Local Repair & Production Platform** | Open Repair Data, 3D Print Files, AR Training, Parts Monitoring | Right to Repair durchgesetzt, Skills Transfer | Code, Open Data, Hardware Specs |
| **Portable AT Profile Standard** | MCP, A2A, FHIR, OpenAPI | Datenportabilität bei Anbieter-/Lebensübergang | Spec, Reference Implementation |
| **Transition Planning Module** | School→Work, Relocation, Aging | AT-Bedarf lebenslang mitgenommen | Code, Workflow |

---

## 9. Nächste Schritte

### Priorität 0 (Sofort / Blocking)
- [ ] **Immediate Cessation CI-Gate** für AT-Systeme: PRs mit Rationierung, Lock-in, OPD-Veto-Umgehung = blocked
- [ ] **National Essential AT List als Open Data** definieren (ISO 9999, API-Spec, Governance-Modell mit OPD-Veto)

### Priorität 1 (Diese Woche)
- [ ] **AT Assessment Tool** Protoyp bauen (ICF, Multimodal, OPD-Bias-Audit) – `packages/at-assessment/`
- [ ] **Funding Navigator** Datenmodell (IV, EL, KVG, Kantone, Stiftungen) – `docs/at-funding-model.md`
- [ ] **Procurement Clauses für AT** als `PROCUREMENT_AT_CLAUSES.md` (Voucher, Advance-Invoice, Pathway, OPD Veto, Local Repair)

### Priorität 2 (Nächster Sprint)
- [ ] **Complete Pathway Case Management** Design – `docs/at-pathway-workflow.md`
- [ ] **Equity Monitoring Dashboard Spec** – `docs/at-equity-dashboard-spec.md` (Indikatoren 1:1 aus IDA + Annex E)
- [ ] **OPD Governance Interface** – `packages/at-opd-governance/`
- [ ] **Portable AT Profile Standard** (MCP/A2A/FHIR) – `specs/at-portable-profile.md`

### Priorität 3 (Laufend)
- [ ] **Local Repair & Production Platform** Community aufbauen (Maker-Spaces, FABLABs, Orthopädie-Werkstätten)
- [ ] **Humanitarian AT Toolkit** mit Schweizer Humanitärer Hilfe & OPDs pilotieren
- [ ] **Ressourcenzentrum-Netzwerk** für Bildung/Arbeit (Serbien-Modell) in CH-Kontext adaptieren
- [ ] **Quarterly Equity Review** mit OPDs (disaggregierte Daten, Unmet Need, Pathway Completeness)
- [ ] **International Cooperation** – Technologietransfer, Offene Standards mit EU/UN/WHO abstimmen

---

## 10. Anhänge: Glossar, Referenzen, Schweizer Rechtsbezug

### A. Glossar Schlüsselbegriffe

| Begriff | Definition |
|---------|------------|
| **Assistive Technology (AT)** | Jedes Produkt, Instrument, Gerät oder System, das von Menschen mit Behinderungen genutzt wird, um Funktion, Autonomie, Teilhabe zu ermöglichen (ISO 9999, CRPD Art. 4(1)(g)) |
| **Complete Service Pathway** | Durchgängiger Prozess: Accessible Info → Assessment → Selection → Fitting → Training → Maintenance → Consumables → Repair → Replacement → Transition Support (IDA Point 2) |
| **Essential AT List / Priority AT List** | Nationaler, regelmäßig geprüfter Katalog von AT-Produkten, die als Mindestversorgung garantiert sind (GA Res A/RES/80/305) |
| **Voucher Model / Reimbursement Model** | Finanzierungsmodelle, die Nutzer*innenwahl ermöglichen: Gutschein für Anbieterwahl oder Erstattung nach Marktpreisen (Lettland, Litauen) |
| **Advance-Invoice Procedure** | Nutzer*in erhält Erstattung *vor* Bezahlung beim Anbieter – vermeidet finanzielle Vorleistung (Litauen) |
| **Right to Repair** | Recht auf: Reparaturanleitungen, Ersatzteile, Diagnose-Software, 3D-Druck-Files, freie Werkstattwahl, keine Software-Locks |
| **Local Production/Repair Ecosystem** | Dezentrale Kapazitäten: Maker-Spaces, FABLABs, Orthopädie-Werkstätten, 3D-Druck, AR-Training, Parts Monitoring |
| **Portable AT Profile** | Interoperabler Datensatz: AT-Bedarf, Geräte-Konfiguration, Einstellungen, Verbrauchsmaterial, Fitting-Protokoll, Finanzierungs-Historie – migrierbar bei Anbieter-/Lebensübergang |
| **Equity Monitoring (Disaggregated)** | Indikatoren aufgeschlüsselt nach: Disability Type × Age × Gender × Region × Income × Migration × SOGIE – nicht nur Aggregate |
| **OPD Governance with Veto** | Organisationen von Menschen mit Behinderungen haben formales Vetorecht bei: Product Catalogue, Procurement Policy, Go-Live, Major Changes |
| **Unmet Need** | Dokumentierter AT-Bedarf, der *nicht* durch vollständigen Service Pathway gedeckt ist (Kernindikator, nicht "ausgelieferte Geräte") |
| **Humanitarian AT** | AT-Versorgung in Krisen: Offline-First, Low-Tech Alternativen, Mesh-Netzwerke, Ethisches Priorisierungs-Framework |
| **Immediate Cessation** | Ausschlusserzeugende Features (Rationierung, Lock-in, Barrieren) werden SOFORT deaktiviert – nicht "Roadmap" |

### B. Referenzen (Kurz)

- **UN GA Resolution A/RES/80/305** – Access to assistive technology (2. Sept. 2026)
- **CRPD** – Art. 4(1)(g)(h), 5, 6, 7, 9, 11, 13, 16, 19, 20, 21, 24–30, 32(1)(d), 33(3)
- **CRPD General Comment No. 6** – Equality and non-discrimination (2018)
- **CRPD Concluding Observations** – 16 Länder (2013–2023): LV, LT, MD, RW, SK, FR, JP, NP, IN, MN, SV, RS, KR, KE, UG, CZ
- **IDA** – "CRPD jurisprudence on Assistive Technologies through Concluding Observations: An analysis from Global South perspectives" (25. Okt. 2023)
- **IDA** – "Assistive technology and persons with disabilities – from General Assembly resolution, CRPD Concluding Observations, to unlocking the every day" (4. Dez. 2026)
- **WHO/GATE** – Global Report on Assistive Technology (2022), Priority Assistive Products List
- **ISO 9999** – Assistive products classification and terminology
- **ISO 15223-1** – Medical device symbols

### C. Verknüpfung zu Schweizer Recht / BIT-Kontext

| Bereich | Schweizer Bezug | Handlungsbedarf |
|---------|-----------------|-----------------|
| **IV / EL / Assistenzbeiträge** | IVG, ELG, BESA; Reimbursement-Ceilings oft veraltet; Vorauszahlungspflicht | **Voucher/Advance-Invoice einführen; Ceilings jährl. an Marktpreise anpassen; Zero Out-of-Pocket Option** |
| **KVG / Hilfsmittelverordnung (HMiV)** | MiGeL-Liste, Tarife, Vorauszahlung, Anbieterbindung | **Single Payer Modus (wie FR); Anbieterwahl; Datenportabilität; Reparatur-SLA** |
| **Kantonale Behindertengesetze / Behindertengleichstellungsgesetz (BehiG)** | Unterschiedliche Vollzugsstandards; AT oft nicht als Recht, sondern Ermessen | **Bundesweit verbindliche Essential AT List; OPD Governance; Equity Monitoring** |
| **Bildung (EDK, kantonale Schulgesetze)** | AT in Schule: oft bürokratisch, Leihgabe begrenzt, Transition ungelöst | **Ressourcenzentrum-Netzwerk (Serbien-Modell); Portable AT Profile; BYOD-Support** |
| **Arbeit / IV-Berufliche Massnahmen** | AT für Arbeitsplatz: IV finanziert, aber Assessment/Procurement fragmentiert | **One-Stop Funding Navigator; Case Management Integration; Employer Portal** |
| **Digitalisierung Verwaltung / E-Gov-Gesetz / BGÖV** | WCAG 2.2 AA Pflicht; AT-Kompatibilität oft nachrangig | **AT-Kompatibilität als Anforderung in allen Ausschreibungen; AT-Testing mit OPDs** |
| **KI-Einsatz Behörden / KI-Leitlinien Bund** | Algorithmic Transparency, Non-Discrimination | **Keine AT-Rationierung via KI; Bias Audit für AT-Assessment-Tools; OPD Veto** |
| **Humanitäre Hilfe / DEZA / SRK** | AT in Krisen oft vergessen; Spenden-basiert, nicht rechtsbasiert | **Humanitarian AT Toolkit in CH-Hilfe integrieren; Offline-First; Mesh; Ethical Framework** |
| **Forschung / Innosuisse / SNF** | AT-Innovation oft nicht nutzer*innenzentriert; Kommerzialisierung vor Recht | **Participatory R&D Funding; OPD als Co-PI; Open Source / Right to Repair als Förderkriterium** |

---

*Ende des Dokuments. Für Fragen: Nik (they/them / dey/dem) – bit-a11y Team*