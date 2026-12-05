# Coding-Agent Bericht — Arbeitspaket: AAA Test-Need entfernt (nicht im AA-Profil)

## Zusammenfassung
Der AAA-spezifische Test-Need für 1.3.1 (Heading Structure AAA) wurde entfernt, da er nicht zum AA-Profil gehört.

## Änderungen
- `heading.wcag22-aa.expected.json`: AAA Test-Need für 1.3.1 gelöscht

## Behauptungen (zu prüfen)

1. **Profil-Konformität**: wcag22-aa Profil enthält nur A/AA Kriterien. AAA-Tests gehören nicht in AA-Fixtures.

2. **Kein Funktionsverlust**: AA-Tests für 1.3.1 (Heading Structure) bleiben erhalten.

3. **Bereinigung**: Entfernt Inkonsistenz zwischen Profil und Fixture.

## Verifikation
- `deriveTestNeeds()` für wcag22-aa Profil: erzeugt keine AAA-Test-Needs mehr.
- Tests laufen grün.