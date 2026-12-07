# Task: Review aktuelle Änderungen

Änderungen:
- verify-quotes.ts: offline mode with local fixtures, correct GitHub paths (understanding/20|21|22/)
- config.ts: exports for getApplicableMappings, getDeadlinesForOrg, getLawCategory, getCantonalLaws
- expected.json: Goal-Texte aus W3C Understanding statt Test Rules
- CANTONAL_LAW_MAPPINGS: Nur BL, BS, FR, NE, VS (EBGB April 2026)

Review criteria:
- All tests green (vitest, verify-quotes offline)
- Keine erfundenen Gesetze
- Unverifizierte Fixtures haben text: null
