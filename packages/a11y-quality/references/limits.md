# Grenzen & Limitationen – a11y-quality Toolkit

**Stand:** 5. Dezember 2026
**Version:** 1.0

---

## 1. Statistische Grenzen automatisierter Tests

> **Kernbotschaft:** „Grüne Tests heißen nicht barrierefrei.“

| Quelle | Jahr | Methode | Ergebnis | Einschränkung |
|--------|------|---------|----------|---------------|
| [GOV.UK](https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/) | 2017 | 143 Fehler auf 1 Seite, 10 Tools | Alle Tools zusammen: **71%** gefunden, bestes einzelnes Tool: **41%** | Künstliche Testseite, Tool-Stand 2017 |
| [Deque](https://www.deque.com/automated-accessibility-coverage-report/) | 2023 | axe-core Coverage Report | **57,38%** der Fehler automatisch gefunden, aber nur in **16 von 50 AA-Kriterien** | Deque entwickelt axe-core (Eigeninteresse) |
| [DWP](https://accessibility-manual.dwp.gov.uk/best-practice/manual-accessibility-testing) | 2022 | Mehrere Tools kombiniert | Bestes Tool ~**40%**, drei Tools zusammen bis zu **50%** | Keine Methodik veröffentlicht |
| [WebAIM #11](https://webaim.org/projects/screenreadersurvey11/) | 2026 | 1.780 Antworten | SR-Nutzung: JAWS 55%, NVDA 32,9%, VO Mobile 72,2% | 54,1% Nordamerika, unkontrollierte Stichprobe |

### Interpretation für das Toolkit

- **Automatische Tests decken ca. 1/3 der AA-Kriterien ab** (16/50 nach Deque für WCAG 2.1; bei WCAG 2.2 AA: 59 Kriterien)
- **Kombination mehrerer Tools** erhöht Detection Rate, aber nie 100%
- **Manuelle + SR-Tests sind unverzichtbar** für die restlichen ~2/3 der Kriterien
- **Tool-Versionen fixieren**: Neue axe-Versionen verschieben Ergebnisse ohne Code-Änderung

---

## 2. Tool-spezifische Limitationen

### 2.1 axe-core
| Limitation | Auswirkung | Workaround |
|------------|------------|------------|
| Keine Kontext-Prüfung | „Link Purpose“ nur in Kontext prüfbar | Manuelle Ergänzung |
| Keine kognitive Barrieren | Plain Language, Einfache Sprache nicht prüfbar | Manual Review |
| Keine PDF-Prüfung | PDF/UA separat nötig | PAC Tool |
| False Positives bei komplexen ARIA | Übermäßige Warnungen | Suppression Register mit Begründung |

### 2.2 Playwright Accessibility
| Limitation | Auswirkung | Workaround |
|------------|------------|------------|
| Nur Chromium/WebKit/Firefox Engines | Safari/Edge Unterschiede möglich | Multi-Browser CI |
| ARIA-Snapshot friert Fehler ein | Erst nach Review freigeben | Process-Gate |
| Keine echte SR-Simulation | Nur Accessibility Tree | Guidepup VSR + echte SR |

### 2.3 Guidepup Virtual Screen Reader (VSR)
| Limitation | Auswirkung | Workaround |
|------------|------------|------------|
| **Keine Spezifikation** für SR-Ausgaben | Ergebnisse nicht normativ | Nur Unit-Test, nie Nachweis |
| Simuliert nur Basisfunktionen | Komplexe Interaktionen fehlen | Echte SR für Regression |
| Browser-unabhängig | Browser-spezifisches Verhalten fehlt | Echte SR in Browser testen |

### 2.4 Guidepup Echte Screenreader (NVDA, VoiceOver)
| Limitation | Auswirkung | Workaround |
|------------|------------|------------|
| **Nur NVDA (Windows) + VoiceOver (macOS)** | JAWS, TalkBack, VO iOS fehlen | Manuelle Tests |
| **TCC/SIP auf macOS** | Automatisierung kann blockiert sein | CI-Check für TCC-Zugriff |
| **SR-Versionen ändern Ansagen** | Snapshots brechen bei SR-Update | Version in Metadaten, Review vor Freigabe |
| **Kein exakter Wortlaut normativ** (APG Support Tables) | Gleiches Element = unterschiedliche Ansagen | Prüfen: Rolle, Name, Zustand |

### 2.5 W3C ACT Rules
| Limitation | Auswirkung |
|------------|------------|
| „Passed“ ≠ Konform | Kriterium kann trotzdem verletzt sein |
| Testcases decken nicht alle Randfälle ab | Ergänzung durch Seeded Pages nötig |
| Regel-Implementierung tool-abhängig | Cross-Tool-Vergleich nötig |

---

## 3. Methodische Grenzen

### 3.1 WCAG-EM Konformität
- **Tool-only Audit ist nicht WCAG-EM konform** (EM verlangt menschliche Bewertung)
- Toolkit muss `cantTell` / `untested` je Kriterium ausweisen
- **Audit-Subagent** erzeugt nur *Entwurf* – Mensch muss prüfen/unterschreiben

### 3.2 Repräsentativität von Tests
| Aspekt | Grenze |
|--------|--------|
| **Eine behinderte Person ≠ alle** | W3C WAI: Verschiedene Behinderungen einbeziehen |
| **Testumgebung ≠ Produktion** | Echte Daten, echtes Netz, echte Last |
| **Komponenten-Test ≠ User Journey** | WCAG-EM verlangt Prozesse als Prüfeinheit |
| **Snapshot ≠ Live-Verhalten** | Dynamische Inhalte, Personalisierung |

### 3.3 Rechtliche Grenzen
- **Skill ist keine Rechtsberatung** (jede Antwort mit Disclaimer)
- **Gesetze veralten** – Stand-Datum Pflicht
- **Bundesrecht ≠ Kantonsrecht** – Kantonale Adapter nötig
- **W013 Weisung** – Volltext nicht verifiziert (nur Präsentation)

---

## 4. Ethische Grenzen

| Prinzip | Grenze | Toolkit-Umsetzung |
|---------|--------|-------------------|
| **Nothing About Us Without Us** | Keine Tests *über* Betroffene ohne Betroffene | Bezahlte Expert*innen, keine Probanden |
| **Faire Vergütung** | Keine Gutscheine, keine „Aufwandsentschädigung“ | Stundenhonorar, Spesen, Steuerklärung |
| **Eigene Hilfsmittel** | Persönliche SR-Einstellungen nicht nachbaubar | BYO-AT bei manuellen Tests |
| **Flexibilität** | Termine an Energie/Sorgearbeit anpassen | Async-Optionen, Zeitfenster |
| **Datenschutz** | Medizinische Daten, PII in Tests | Testdaten, Anonymisierung, Consent |

---

## 5. Awareness-Botschaften (für `advising-a11y-obligations`)

### 5.1 Statistische Limits
> **„Grüne Tests heißen nicht barrierefrei. Je nach Studie finden automatische Tools 40 bis 71 % der Fehler, aber nur in etwa einem Drittel der AA-Kriterien.“**
> *Quellen: GOV.UK 2017, Deque 2023, DWP 2022*

### 5.2 Ethische Beteiligung
> **„Bezahlt mindestens eine Person, die selbst auf einen Screenreader angewiesen ist, und bezahlt sie fair.“**
> *Quellen: W3C WAI, Scope*

### 5.3 Repräsentativität
> **„Eine Person spricht nicht für alle. Beteiligt Menschen mit verschiedenen Behinderungen.“**
> *Quelle: W3C WAI*

### 5.4 Tool-Limitationen
> **„Bestanden heißt nicht konform. Ein bestandener ACT-Test bedeutet nur, dass keine Verstöße gefunden wurden. Das Kriterium kann trotzdem verletzt sein.“**
> *Quelle: W3C ACT Rules*

### 5.5 Rechtliche Klarstellung
> **„Dieses Toolkit ersetzt keine Rechtsberatung. Alle Angaben mit Stand-Datum. Verbindlich sind die jeweils geltenden Gesetzestexte.“**

---

## 6. Bekannte Lücken im Toolkit (Stand 12/2026)

| Lücke | Priorität | Geplante Lösung |
|-------|-----------|-----------------|
| PDF/UA (PAC) Integration | P1 | `scripts/check-pdf.ts` + EARL Extension |
| Kantonale Gesetze (ZH, BE, VD, GE, TI) | P1 | `cantonal-law-lookup` Package |
| Mobile SR (TalkBack, VO iOS) | P2 | Cloud-Device-Farm (BrowserStack/SauceLabs) |
| JAWS Automatisierung | P3 | Nicht via Guidepup – manuell |
| Kognitive Barrieren (Plain Language) | P2 | Separate Skill / Manual Review |
| W013 Volltext verifizieren | P1 | Fedlex-Lookup + PDF-Download |
| HERMES / Beschaffung prüfen | P2 | BIT-intern klären |

---

## 7. Umgang mit Grenzen im Toolkit

### 7.1 In EARL
```json
{
  "mode": "cantTell",
  "result": { "outcome": "cantTell", "description": "Automatisch nicht prüfbar: kognitive Verständlichkeit" }
}
```

### 7.2 Im Audit-Report
- Jedes Kriterium mit `coverage: "manual"` oder `"untested"` explizit auflisten
- Begründung dokumentieren („Kein automatisiertes Testverfahren verfügbar“)

### 7.3 In Skills
- `advising-a11y-obligations` gibt **immer** Awareness-Botschaften mit aus
- `explaining-a11y-results` formuliert: „Automatische Tests decken X von 59 Kriterien ab (WCAG 2.2 AA)…“

---

## 8. Quellen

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