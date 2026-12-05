# Task: Review aktuelle Änderungen

Änderungen:
- verify-quotes.ts: Offline-Modus mit lokalen Fixtures, korrekte GitHub-Pfade (understanding/20|21|22/)
- config.ts: Exports für getApplicableMappings, getDeadlinesForOrg, getLawCategory, getCantonalLaws
- expected.json: Goal-Texte aus W3C Understanding statt Test Rules
- CANTONAL_LAW_MAPPINGS: Nur BL, BS, FR, NE, VS (EBGB April 2026)

Prüfkriterien:
- Alle Tests grün (vitest, verify-quotes offline)
- Keine erfundenen Gesetze
- Unverifizierte Fixtures haben text: null
